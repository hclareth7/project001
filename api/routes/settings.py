"""
Routes: /api/settings
- GET  /api/settings   — Get current SLA and channel settings
- PUT  /api/settings   — Update SLA timeout and re-ping interval
"""

from flask import Blueprint, request, jsonify, current_app
from datetime import datetime

settings_bp = Blueprint("settings", __name__)


@settings_bp.route("", methods=["GET"])
def get_settings():
    db = current_app.db
    settings = db.settings.find_one({"_id": "global"})
    if not settings:
        settings = _default_settings()
    settings.pop("_id", None)
    return jsonify(settings), 200


@settings_bp.route("", methods=["PUT"])
def update_settings():
    db = current_app.db
    data = request.get_json(force=True)

    allowed_keys = {"sla_timeout_minutes", "sla_reping_interval_minutes"}
    update = {k: v for k, v in data.items() if k in allowed_keys}

    if not update:
        return jsonify({"error": "No valid fields provided."}), 400

    update["updated_at"] = datetime.utcnow().isoformat()

    db.settings.update_one(
        {"_id": "global"},
        {"$set": update},
        upsert=True,
    )
    return jsonify({"message": "Settings updated", **update}), 200


def _default_settings():
    return {
        "sla_timeout_minutes": 60,
        "sla_reping_interval_minutes": 15,
    }
