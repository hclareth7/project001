"""
APScheduler background jobs:
- Every minute: check open cases against SLA deadline (SLA Watchdog)
- Every minute: poll Slack threads for valid responses (Thread Analyst)
"""

import os
from datetime import datetime, timedelta
from apscheduler.schedulers.background import BackgroundScheduler
from dotenv import load_dotenv

load_dotenv()

SLA_TIMEOUT_MINUTES = int(os.getenv("SLA_TIMEOUT_MINUTES", 60))
SLA_REPING_INTERVAL_MINUTES = int(os.getenv("SLA_REPING_INTERVAL_MINUTES", 15))


def start_scheduler(app):
    scheduler = BackgroundScheduler()

    scheduler.add_job(
        func=lambda: _run_thread_analyst(app),
        trigger="interval",
        minutes=1,
        id="thread_analyst_job",
        replace_existing=True,
    )

    scheduler.add_job(
        func=lambda: _run_sla_watchdog(app),
        trigger="interval",
        minutes=1,
        id="sla_watchdog_job",
        replace_existing=True,
    )

    scheduler.start()
    print("[Scheduler] Background jobs started.")


def _run_thread_analyst(app):
    """Poll Slack threads for open cases and classify responses."""
    from agents.thread_analyst import fetch_thread_messages, classify_thread
    from db import get_db

    db = get_db()
    if db is None:
        return

    open_cases = list(db.cases.find({"status": {"$in": ["Open", "Escalated"]}}))

    for case in open_cases:
        channel = case.get("slack_channel")
        ts = case.get("slack_ts")

        if not channel or not ts:
            continue

        messages = fetch_thread_messages(channel, ts)
        result = classify_thread(messages)

        if result.get("is_responded"):
            db.cases.update_one(
                {"_id": case["_id"]},
                {
                    "$set": {
                        "status": "In Progress",
                        "updated_at": datetime.utcnow(),
                        "sla_breached": False,
                    }
                },
            )
            print(f"[ThreadAnalyst] Case {case['_id']} marked as In Progress.")


def _run_sla_watchdog(app):
    """Check for SLA breaches and send escalation pings."""
    from agents.sla_watchdog import draft_escalation_message, post_to_slack
    from db import get_db

    db = get_db()
    if db is None:
        return

    now = datetime.utcnow()

    # Find open cases that have exceeded the SLA deadline
    breached_cases = list(
        db.cases.find(
            {
                "status": "Open",
                "sla_deadline": {"$lte": now},
            }
        )
    )

    for case in breached_cases:
        message = draft_escalation_message({**case, "_id": str(case["_id"])})
        success = post_to_slack(case["slack_channel"], case["slack_ts"], message)

        db.cases.update_one(
            {"_id": case["_id"]},
            {
                "$set": {
                    "status": "Escalated",
                    "sla_breached": True,
                    "updated_at": now,
                },
                "$inc": {"ping_count": 1},
            },
        )
        print(f"[SLAWatchdog] Escalated case {case['_id']} (ping #{case.get('ping_count', 0) + 1}).")

    # Re-ping already escalated cases that still have no valid response
    escalated_cases = list(db.cases.find({"status": "Escalated"}))

    for case in escalated_cases:
        last_updated = case.get("updated_at", case["created_at"])
        minutes_since_last_ping = (now - last_updated).total_seconds() / 60

        if minutes_since_last_ping >= SLA_REPING_INTERVAL_MINUTES:
            message = draft_escalation_message({**case, "_id": str(case["_id"])})
            post_to_slack(case["slack_channel"], case["slack_ts"], message)
            db.cases.update_one(
                {"_id": case["_id"]},
                {
                    "$set": {"updated_at": now},
                    "$inc": {"ping_count": 1},
                },
            )
            print(f"[SLAWatchdog] Re-ping for case {case['_id']} (ping #{case.get('ping_count', 0) + 1}).")
