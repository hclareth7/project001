"""
Agent A — Content Gatekeeper (Content_Gatekeeper_v1)

Validates the user's form input against the technical requirements
of the selected SBR skill before dispatching to Slack.
"""

import os
import json
import requests
from dotenv import load_dotenv

load_dotenv()

MODELS_CORP_API_KEY = os.getenv("MODELS_CORP_API_KEY", "")
MODELS_CORP_BASE_URL = os.getenv("MODELS_CORP_BASE_URL", "https://models.corp/api/v1")

SYSTEM_PROMPT = """You are a Form Validation Agent for the SBR Synergy Portal.
Your task is to evaluate whether a support request form is technically sufficient
and actionable for the target SBR skill team.

Skill contexts:
- shift-networking: network issues, connectivity, DNS, firewall, VPN, routing
- sysmgmt: OS administration, patch management, server config, storage, monitoring
- shift-hosted: hosted services, SaaS operations, cloud-hosted environments, uptime

Rules:
1. The subject must be specific and describe the actual problem (not generic like "help needed").
2. The description must contain enough technical detail for the SBR to start working.
3. Priority must be one of: Low, Medium, High, Critical.
4. Flag fields that are vague, too short (< 20 chars), or off-topic for the selected skill.

Return ONLY valid JSON in this exact format:
{"is_valid": true/false, "missing_fields": [], "suggestions": []}"""


def validate_form(subject: str, description: str, priority: str, skill_target: str) -> dict:
    """
    Calls Models.corp to validate the form content.
    Falls back to a basic rule-based check if the API is unavailable.
    """
    payload = {
        "subject": subject,
        "description": description,
        "priority": priority,
        "skill_target": skill_target,
    }

    if not MODELS_CORP_API_KEY or MODELS_CORP_API_KEY == "your-models-corp-api-key":
        return _fallback_validation(payload)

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
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": json.dumps(payload)},
                ],
                "temperature": 0.1,
            },
            timeout=15,
        )
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
        return json.loads(content)
    except Exception as e:
        print(f"[ContentGatekeeper] Models.corp unavailable ({e}), using fallback.")
        return _fallback_validation(payload)


def _fallback_validation(payload: dict) -> dict:
    """Basic rule-based validation used when Models.corp is unreachable."""
    missing = []
    suggestions = []

    if not payload.get("subject") or len(payload["subject"].strip()) < 10:
        missing.append("subject")
        suggestions.append("Subject must be at least 10 characters and describe the actual problem.")

    if not payload.get("description") or len(payload["description"].strip()) < 20:
        missing.append("description")
        suggestions.append("Description must contain at least 20 characters with technical details.")

    valid_priorities = {"Low", "Medium", "High", "Critical"}
    if payload.get("priority") not in valid_priorities:
        missing.append("priority")
        suggestions.append(f"Priority must be one of: {', '.join(valid_priorities)}.")

    valid_skills = {"shift-networking", "sysmgmt", "shift-hosted"}
    if payload.get("skill_target") not in valid_skills:
        missing.append("skill_target")
        suggestions.append(f"skill_target must be one of: {', '.join(valid_skills)}.")

    return {
        "is_valid": len(missing) == 0,
        "missing_fields": missing,
        "suggestions": suggestions,
    }
