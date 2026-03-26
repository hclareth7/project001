"""
Routes: /api/cases
- POST   /api/cases/validate   — Content Gatekeeper (Agent A)
- POST   /api/cases            — Create & dispatch case to Slack
- GET    /api/cases            — List all cases
- GET    /api/cases/<id>       — Get single case
- GET    /api/cases/<id>/thread — Fetch & classify Slack thread
- PATCH  /api/cases/<id>/status — Manually update case status
"""

import os
from datetime import datetime, timedelta
from flask import Blueprint, request, jsonify, current_app
from bson import ObjectId
from agents.content_gatekeeper import validate_form
from agents.thread_analyst import fetch_thread_messages, classify_thread
from agents.sla_watchdog import dispatch_initial_post
from models.case import new_case, serialize_case

cases_bp = Blueprint("cases", __name__)

SKILL_TO_CHANNEL = {
    "shift-networking": os.getenv("SLACK_CHANNEL_NETWORKING", "#shift-networking"),
    "sysmgmt": os.getenv("SLACK_CHANNEL_SYSMGMT", "#sysmgmt"),
    "shift-hosted": os.getenv("SLACK_CHANNEL_HOSTED", "#shift-hosted"),
}

SLA_TIMEOUT_MINUTES = int(os.getenv("SLA_TIMEOUT_MINUTES", 60))


# ── POST /api/cases/validate ─────────────────────────────────────────────────
@cases_bp.route("/validate", methods=["POST"])
def validate():
    """Agent A: validate form before submission."""
    data = request.get_json(force=True)
    result = validate_form(
        subject=data.get("subject", ""),
        description=data.get("description", ""),
        priority=data.get("priority", ""),
        skill_target=data.get("skill_target", ""),
    )
    return jsonify(result), 200


# ── POST /api/cases ───────────────────────────────────────────────────────────
@cases_bp.route("", methods=["POST"])
def create_case():
    """Validate, dispatch to Slack, and persist the case."""
    data = request.get_json(force=True)

    # 1. Content Gatekeeper validation
    validation = validate_form(
        subject=data.get("subject", ""),
        description=data.get("description", ""),
        priority=data.get("priority", ""),
        skill_target=data.get("skill_target", ""),
    )
    if not validation["is_valid"]:
        return jsonify({"error": "Form validation failed", **validation}), 422

    skill = data.get("skill_target", "")
    channel = SKILL_TO_CHANNEL.get(skill)
    if not channel:
        return jsonify({"error": f"Unknown skill_target: {skill}"}), 400

    # 2. Build Slack message
    slack_message = (
        f":new: *New SBR Request* | *{data['priority']}* priority\n"
        f"*Subject:* {data['subject']}\n"
        f"*Requester:* {data.get('requester', 'Unknown')}\n"
        f"*Description:* {data['description']}"
    )

    # 3. Dispatch to Slack (with exponential backoff)
    thread_ts = dispatch_initial_post(channel, slack_message)

    # 4. Persist to MongoDB
    db = current_app.db
    now = datetime.utcnow()
    case_doc = new_case(
        subject=data["subject"],
        description=data["description"],
        priority=data["priority"],
        skill_target=skill,
        slack_channel=channel,
        slack_ts=thread_ts,
        requester=data.get("requester", ""),
    )
    case_doc["sla_deadline"] = now + timedelta(minutes=SLA_TIMEOUT_MINUTES)

    result = db.cases.insert_one(case_doc)
    case_doc["_id"] = result.inserted_id

    return jsonify(serialize_case(case_doc)), 201


# ── GET /api/cases ────────────────────────────────────────────────────────────
@cases_bp.route("", methods=["GET"])
def list_cases():
    db = current_app.db
    status_filter = request.args.get("status")
    query = {"status": status_filter} if status_filter else {}
    cases = [serialize_case(c) for c in db.cases.find(query).sort("created_at", -1)]
    return jsonify(cases), 200


# ── GET /api/cases/<id> ───────────────────────────────────────────────────────
@cases_bp.route("/<case_id>", methods=["GET"])
def get_case(case_id):
    db = current_app.db
    try:
        case = db.cases.find_one({"_id": ObjectId(case_id)})
    except Exception:
        return jsonify({"error": "Invalid case ID"}), 400

    if not case:
        return jsonify({"error": "Case not found"}), 404

    return jsonify(serialize_case(case)), 200


# ── GET /api/cases/<id>/thread ────────────────────────────────────────────────
@cases_bp.route("/<case_id>/thread", methods=["GET"])
def get_thread(case_id):
    """Fetch and classify the Slack thread for a case."""
    db = current_app.db
    try:
        case = db.cases.find_one({"_id": ObjectId(case_id)})
    except Exception:
        return jsonify({"error": "Invalid case ID"}), 400

    if not case:
        return jsonify({"error": "Case not found"}), 404

    messages = fetch_thread_messages(case.get("slack_channel", ""), case.get("slack_ts", ""))
    classification = classify_thread(messages)

    return jsonify({"messages": messages, "classification": classification}), 200


# ── PATCH /api/cases/<id>/status ──────────────────────────────────────────────
@cases_bp.route("/<case_id>/status", methods=["PATCH"])
def update_status(case_id):
    db = current_app.db
    data = request.get_json(force=True)
    new_status = data.get("status")

    valid_statuses = {"Open", "In Progress", "Escalated", "Resolved", "Closed"}
    if new_status not in valid_statuses:
        return jsonify({"error": f"Invalid status. Must be one of: {', '.join(valid_statuses)}"}), 400

    try:
        result = db.cases.update_one(
            {"_id": ObjectId(case_id)},
            {"$set": {"status": new_status, "updated_at": datetime.utcnow()}},
        )
    except Exception:
        return jsonify({"error": "Invalid case ID"}), 400

    if result.matched_count == 0:
        return jsonify({"error": "Case not found"}), 404

    return jsonify({"message": f"Case {case_id} updated to '{new_status}'"}), 200
