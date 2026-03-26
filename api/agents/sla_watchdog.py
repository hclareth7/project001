"""
Agent C — SLA Watchdog (SLA_Escalation_Redactor)

Monitors open cases against SLA deadlines.
If a case breaches the SLA, posts an escalation message in the
same Slack thread tagging @directManager.
Re-pings at configurable intervals until Thread Analyst detects activity.
"""

import os
import time
import requests
from dotenv import load_dotenv

load_dotenv()

SLACK_BOT_TOKEN = os.getenv("SLACK_BOT_TOKEN", "")
MODELS_CORP_API_KEY = os.getenv("MODELS_CORP_API_KEY", "")
MODELS_CORP_BASE_URL = os.getenv("MODELS_CORP_BASE_URL", "https://models.corp/api/v1")

ESCALATION_SYSTEM_PROMPT = """You are an Operations Communication Agent for the SBR Synergy Portal.
Draft a concise, professional escalation message for a Slack thread.
The message should:
- Explain that the SLA has been breached
- Summarize the original request briefly
- Tag the manager using @directManager
- Provide the case ID for reference
- Be under 100 words
Keep the tone professional and urgent but not alarming."""


def draft_escalation_message(case: dict) -> str:
    """Uses Models.corp (or fallback) to draft the escalation message."""
    context = (
        f"Case ID: {case.get('_id', 'N/A')}\n"
        f"Subject: {case.get('subject', '')}\n"
        f"SBR: {case.get('skill_target', '')}\n"
        f"Priority: {case.get('priority', '')}\n"
        f"Open since: {case.get('created_at', '')}"
    )

    if not MODELS_CORP_API_KEY or MODELS_CORP_API_KEY == "your-models-corp-api-key":
        return _fallback_message(case)

    try:
        response = requests.post(
            f"{MODELS_CORP_BASE_URL}/chat/completions",
            headers={
                "Authorization": f"Bearer {MODELS_CORP_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": "sandbox-latest",
                "messages": [
                    {"role": "system", "content": ESCALATION_SYSTEM_PROMPT},
                    {"role": "user", "content": context},
                ],
                "temperature": 0.3,
            },
            timeout=15,
        )
        response.raise_for_status()
        return response.json()["choices"][0]["message"]["content"].strip()
    except Exception as e:
        print(f"[SLAWatchdog] Models.corp unavailable ({e}), using fallback message.")
        return _fallback_message(case)


def _fallback_message(case: dict) -> str:
    return (
        f":rotating_light: *SLA Breach Alert* :rotating_light:\n"
        f"@directManager — Case *{case.get('_id', 'N/A')}* has exceeded the 1-hour SLA "
        f"with no response from the SBR team.\n"
        f"*Subject:* {case.get('subject', '')}\n"
        f"*Skill:* {case.get('skill_target', '')} | *Priority:* {case.get('priority', '')}\n"
        f"Immediate attention required."
    )


def post_to_slack(channel: str, thread_ts: str, message: str, retries: int = 3) -> bool:
    """
    Posts a message to a Slack thread with exponential backoff retries.
    Returns True if successful, False if all retries fail.
    """
    if not SLACK_BOT_TOKEN or SLACK_BOT_TOKEN == "xoxb-your-slack-bot-token":
        print(f"[SLAWatchdog] Slack token not configured. Would post to {channel}: {message[:80]}...")
        return False

    for attempt in range(1, retries + 1):
        try:
            response = requests.post(
                "https://slack.com/api/chat.postMessage",
                headers={
                    "Authorization": f"Bearer {SLACK_BOT_TOKEN}",
                    "Content-Type": "application/json",
                },
                json={
                    "channel": channel,
                    "thread_ts": thread_ts,
                    "text": message,
                },
                timeout=10,
            )
            data = response.json()
            if data.get("ok"):
                print(f"[SLAWatchdog] Message posted to {channel} (attempt {attempt}).")
                return True
            print(f"[SLAWatchdog] Slack error on attempt {attempt}: {data.get('error')}")
        except Exception as e:
            print(f"[SLAWatchdog] Request failed on attempt {attempt}: {e}")

        if attempt < retries:
            wait = 2 ** attempt
            print(f"[SLAWatchdog] Retrying in {wait}s...")
            time.sleep(wait)

    print(f"[SLAWatchdog] All {retries} retries failed for channel {channel}.")
    return False


def dispatch_initial_post(channel: str, message: str, retries: int = 3) -> str | None:
    """
    Posts the initial case message to a Slack channel (not a thread).
    Returns the thread_ts if successful, None otherwise.
    """
    if not SLACK_BOT_TOKEN or SLACK_BOT_TOKEN == "xoxb-your-slack-bot-token":
        print(f"[SLAWatchdog] Slack token not configured. Simulated post to {channel}.")
        return None

    for attempt in range(1, retries + 1):
        try:
            response = requests.post(
                "https://slack.com/api/chat.postMessage",
                headers={
                    "Authorization": f"Bearer {SLACK_BOT_TOKEN}",
                    "Content-Type": "application/json",
                },
                json={"channel": channel, "text": message},
                timeout=10,
            )
            data = response.json()
            if data.get("ok"):
                ts = data["message"]["ts"]
                print(f"[SLAWatchdog] Case posted to {channel}, ts={ts} (attempt {attempt}).")
                return ts
            print(f"[SLAWatchdog] Slack error on attempt {attempt}: {data.get('error')}")
        except Exception as e:
            print(f"[SLAWatchdog] Request failed on attempt {attempt}: {e}")

        if attempt < retries:
            wait = 2 ** attempt
            print(f"[SLAWatchdog] Retrying in {wait}s...")
            time.sleep(wait)

    print(f"[SLAWatchdog] All {retries} retries failed for initial post to {channel}.")
    return None
