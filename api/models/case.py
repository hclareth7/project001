from datetime import datetime
from bson import ObjectId


def serialize_case(case: dict) -> dict:
    """Convert MongoDB document to JSON-serializable dict."""
    case["_id"] = str(case["_id"])
    if isinstance(case.get("created_at"), datetime):
        case["created_at"] = case["created_at"].isoformat()
    if isinstance(case.get("updated_at"), datetime):
        case["updated_at"] = case["updated_at"].isoformat()
    if isinstance(case.get("sla_deadline"), datetime):
        case["sla_deadline"] = case["sla_deadline"].isoformat()
    return case


def new_case(subject, description, priority, skill_target, slack_channel, slack_ts, requester):
    """Build a new case document for MongoDB."""
    now = datetime.utcnow()
    return {
        "subject": subject,
        "description": description,
        "priority": priority,
        "skill_target": skill_target,
        "slack_channel": slack_channel,
        "slack_ts": slack_ts,
        "requester": requester,
        "status": "Open",
        "created_at": now,
        "updated_at": now,
        "sla_deadline": None,
        "sla_breached": False,
        "ping_count": 0,
    }
