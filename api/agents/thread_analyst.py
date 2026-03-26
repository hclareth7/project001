"""
Agent B — Thread Analyst (Response_Classifier_v1)

Analyzes Slack thread messages to determine if a valid human SBR
response has been posted (vs. automated bot messages).
"""

import os
import json
import requests
from dotenv import load_dotenv

load_dotenv()

MODELS_CORP_API_KEY = os.getenv("MODELS_CORP_API_KEY", "")
MODELS_CORP_BASE_URL = os.getenv("MODELS_CORP_BASE_URL", "https://models.corp/api/v1")
SLACK_BOT_TOKEN = os.getenv("SLACK_BOT_TOKEN", "")

SYSTEM_PROMPT = """You are a Support Collaboration Monitor for the SBR Synergy Portal.
Your task is to analyze a list of Slack messages from a support thread and determine
whether any message represents a genuine technical response from an SBR engineer.

Criteria for a valid SBR response:
- The message must be from a human user (not a bot, not an automated system notification).
- The message must acknowledge the request or provide technical guidance/action.
- Generic acknowledgements like "ok", "noted", or "looking into it" COUNT as valid responses.
- Automated messages from bots, webhooks, or CI/CD systems do NOT count.

Return ONLY valid JSON in this exact format:
{"is_responded": true/false, "confidence_score": 0.0}"""


def classify_thread(messages: list) -> dict:
    """
    Calls Models.corp to classify if the thread has a valid SBR response.
    Falls back to heuristic check if API is unavailable.
    """
    if not messages:
        return {"is_responded": False, "confidence_score": 0.0}

    if not MODELS_CORP_API_KEY or MODELS_CORP_API_KEY == "your-models-corp-api-key":
        return _fallback_classify(messages)

    try:
        response = requests.post(
            f"{MODELS_CORP_BASE_URL}/chat/completions",
            headers={
                "Authorization": f"Bearer {MODELS_CORP_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": "llm-tool-use-latest",
                "messages": [
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {"role": "user", "content": json.dumps(messages)},
                ],
                "temperature": 0.1,
            },
            timeout=15,
        )
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
        return json.loads(content)
    except Exception as e:
        print(f"[ThreadAnalyst] Models.corp unavailable ({e}), using fallback.")
        return _fallback_classify(messages)


def _fallback_classify(messages: list) -> dict:
    """Heuristic classifier: flags bot_id-less messages with sufficient text."""
    for msg in messages:
        is_bot = bool(msg.get("bot_id") or msg.get("subtype") == "bot_message")
        text = msg.get("text", "").strip()
        if not is_bot and len(text) > 5:
            return {"is_responded": True, "confidence_score": 0.75}
    return {"is_responded": False, "confidence_score": 0.9}


def fetch_thread_messages(channel: str, thread_ts: str) -> list:
    """Fetches all replies in a Slack thread."""
    if not SLACK_BOT_TOKEN or SLACK_BOT_TOKEN == "xoxb-your-slack-bot-token":
        print("[ThreadAnalyst] Slack token not configured, returning empty thread.")
        return []

    try:
        response = requests.get(
            "https://slack.com/api/conversations.replies",
            headers={"Authorization": f"Bearer {SLACK_BOT_TOKEN}"},
            params={"channel": channel, "ts": thread_ts},
            timeout=10,
        )
        data = response.json()
        if not data.get("ok"):
            print(f"[ThreadAnalyst] Slack API error: {data.get('error')}")
            return []
        # Exclude the first message (the original post) and return only replies
        return data.get("messages", [])[1:]
    except Exception as e:
        print(f"[ThreadAnalyst] Failed to fetch thread: {e}")
        return []
