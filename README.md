# PatchPilot

[![Python 3.11+](https://img.shields.io/badge/python-3.11+-blue.svg)](https://www.python.org/downloads/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.109+-green.svg)](https://fastapi.tiangolo.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

> **Autonomous Incident Fixer** - AI SRE that ships PRs before the war room finishes arguing.

Paste an outage timeline, get a fix, tests, and postmortem in 30 minutes.

## Architecture

```
+------------------+     +-------------------+
|                  |     |                   |
|   Incident       +---->|   PatchPilot      |
|   Input          |     |   Orchestrator    |
|   (Logs/Timeline)|     |                   |
+------------------+     +--------+----------+
                                  |
         +------------------------+------------------------+
         |                        |                        |
         v                        v                        v
+--------+--------+     +---------+-------+     +----------+------+
|                 |     |                 |     |                 |
| Log Analyzer    |     | Root Cause      |     | Fix Generator   |
| (Gemini 1M)     |     | (Claude)        |     | (Codex)         |
|                 |     |                 |     |                 |
+-----------------+     +-----------------+     +-----------------+
                                  |
         +------------------------+------------------------+
         |                                                 |
         v                                                 v
+--------+--------+                              +---------+-------+
|                 |                              |                 |
| Test Runner     |                              | Postmortem      |
| (Codex)         |                              | Writer (Claude) |
|                 |                              |                 |
+-----------------+                              +-----------------+
         |                                                 |
         v                                                 v
+------------------+                             +------------------+
| GitHub PR        |                             | Postmortem Doc   |
+------------------+                             +------------------+
```

## Quick Start

### Installation

```bash
# Clone and navigate to project
cd patchpilot

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### Run the Server

```bash
uvicorn main:app --host 0.0.0.0 --port 8002 --reload
```

Server will be available at `http://localhost:8002`

### Using Docker

```bash
docker build -t patchpilot .
docker run -p 8002:8002 patchpilot
```

## API Endpoints

### Root

```
GET /
```

Returns API information and available endpoints.

### Submit Incident

```
POST /api/incidents
Content-Type: application/json

{
    "title": "Database connection pool exhaustion",
    "logs": "ERROR 14:32:15 ConnectionPool.getConnection() timeout...",
    "timeline": "14:32 - First errors, 14:35 - Alert triggered...",
    "context": "Recent traffic spike from marketing campaign",
    "repository_url": "https://github.com/org/repo"
}
```

**Response:**

```json
{
    "incident_id": "uuid",
    "title": "Database connection pool exhaustion",
    "status": "pending",
    "log_analyzer": {"agent_name": "Log Analyzer (Gemini)", "status": "pending"},
    "root_cause_agent": {"agent_name": "Root Cause (Claude)", "status": "pending"},
    "fix_generator": {"agent_name": "Fix Generator (Codex)", "status": "pending"},
    "test_runner": {"agent_name": "Test Runner (Codex)", "status": "pending"},
    "postmortem_writer": {"agent_name": "Postmortem Writer (Claude)", "status": "pending"}
}
```

### Get Incident Status

```
GET /api/incidents/{incident_id}
```

Returns full incident status with agent pipeline progress.

### Get Generated Fix

```
GET /api/incidents/{incident_id}/fix
```

Returns the generated code fix and PR URL.

### Get Postmortem

```
GET /api/incidents/{incident_id}/postmortem
```

Returns the auto-generated postmortem document.

## Agent Pipeline

| Stage | Agent | Model | Purpose |
|-------|-------|-------|---------|
| 1 | Log Analyzer | Gemini (1M context) | Parse and summarize logs |
| 2 | Root Cause | Claude | Identify root cause |
| 3 | Fix Generator | Codex | Generate code fix |
| 4 | Test Runner | Codex | Create and run tests |
| 5 | Postmortem Writer | Claude | Generate postmortem |

## Postmortem Output

The auto-generated postmortem includes:

- **Summary:** One-sentence incident description
- **Root Cause:** Technical explanation
- **Impact:** User/business impact metrics
- **Timeline:** Chronological event list
- **Action Items:** Follow-up tasks
- **Lessons Learned:** Key takeaways

## Screenshots

<!-- TODO: Add screenshots -->
```
[Screenshot: Incident Dashboard]
[Screenshot: Agent Pipeline Progress]
[Screenshot: Generated Fix]
[Screenshot: Postmortem Document]
```

## Tech Stack

- **Framework:** FastAPI
- **Runtime:** Python 3.11+
- **Async:** Built on ASGI/Uvicorn
- **Validation:** Pydantic v2
- **GitHub:** PyGithub for PR creation
- **AI SDKs:** anthropic, openai, google-generativeai

## Environment Variables

```bash
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
GOOGLE_API_KEY=...
GITHUB_TOKEN=ghp_...
```

## License

MIT License

---

**Author:** Ahmed Adel Bakr Alderai
