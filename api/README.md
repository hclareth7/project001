# SBR Synergy Portal — Flask API

## Setup

```bash
cp .env.example .env
# Fill in your tokens in .env

python -m venv venv
source venv/bin/activate
pip install -r requirements.txt

python app.py
```

API runs at `http://localhost:5000`.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/cases/validate` | Content Gatekeeper validation |
| POST | `/api/cases` | Create & dispatch case to Slack |
| GET | `/api/cases` | List cases (optional `?status=`) |
| GET | `/api/cases/<id>` | Get single case |
| GET | `/api/cases/<id>/thread` | Fetch & classify Slack thread |
| PATCH | `/api/cases/<id>/status` | Update case status |
| GET | `/api/settings` | Get SLA settings |
| PUT | `/api/settings` | Update SLA settings |

## Agents

- **Content Gatekeeper** — `agents/content_gatekeeper.py`
- **Thread Analyst** — `agents/thread_analyst.py`
- **SLA Watchdog** — `agents/sla_watchdog.py` + `scheduler.py`
