"""
PatchPilot - Autonomous Incident Fixer
AI SRE that ships PRs before the war room finishes arguing.
"""
from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
import uuid
import asyncio

app = FastAPI(
    title="PatchPilot - Autonomous Incident Fixer",
    description="Paste an outage timeline, get a fix, tests, and postmortem in 30 minutes",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory storage
incidents = {}

# Models
class IncidentInput(BaseModel):
    title: str
    logs: str
    timeline: str
    context: Optional[str] = ""
    repository_url: Optional[str] = ""

class AgentStatus(BaseModel):
    agent_name: str
    status: str  # pending, running, completed, failed
    output: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

class CodeFix(BaseModel):
    file_path: str
    original_code: str
    fixed_code: str
    explanation: str

class Postmortem(BaseModel):
    summary: str
    root_cause: str
    impact: str
    timeline: List[dict]
    action_items: List[str]
    lessons_learned: List[str]

class IncidentResult(BaseModel):
    incident_id: str
    title: str
    status: str  # pending, analyzing, fixing, testing, completed, failed
    created_at: datetime
    completed_at: Optional[datetime] = None

    # Agent pipeline status
    log_analyzer: AgentStatus
    root_cause_agent: AgentStatus
    fix_generator: AgentStatus
    test_runner: AgentStatus
    postmortem_writer: AgentStatus

    # Results
    root_cause: Optional[str] = None
    fixes: List[CodeFix] = []
    test_results: Optional[str] = None
    pr_url: Optional[str] = None
    postmortem: Optional[Postmortem] = None

def create_initial_agent_status(name: str) -> AgentStatus:
    return AgentStatus(agent_name=name, status="pending")

@app.get("/")
async def root():
    return {
        "name": "PatchPilot",
        "description": "Autonomous Incident Fixer",
        "version": "1.0.0",
        "endpoints": {
            "POST /api/incidents": "Submit an incident for analysis",
            "GET /api/incidents/{id}": "Get incident status and results",
            "GET /api/incidents/{id}/fix": "Get the generated fix",
            "GET /api/incidents/{id}/postmortem": "Get the auto-generated postmortem"
        }
    }

@app.post("/api/incidents", response_model=IncidentResult)
async def submit_incident(incident: IncidentInput, background_tasks: BackgroundTasks):
    """Submit an incident for AI-powered analysis and fixing."""
    incident_id = str(uuid.uuid4())

    result = IncidentResult(
        incident_id=incident_id,
        title=incident.title,
        status="pending",
        created_at=datetime.utcnow(),
        log_analyzer=create_initial_agent_status("Log Analyzer (Gemini)"),
        root_cause_agent=create_initial_agent_status("Root Cause (Claude)"),
        fix_generator=create_initial_agent_status("Fix Generator (Codex)"),
        test_runner=create_initial_agent_status("Test Runner (Codex)"),
        postmortem_writer=create_initial_agent_status("Postmortem Writer (Claude)")
    )

    incidents[incident_id] = {"input": incident, "result": result}

    # Start the agent pipeline in background
    background_tasks.add_task(run_agent_pipeline, incident_id, incident)

    return result

async def run_agent_pipeline(incident_id: str, incident: IncidentInput):
    """Execute the multi-agent pipeline."""
    result = incidents[incident_id]["result"]
    result.status = "analyzing"

    # Stage 1: Log Analyzer (Gemini - 1M context)
    result.log_analyzer.status = "running"
    result.log_analyzer.started_at = datetime.utcnow()
    await asyncio.sleep(1)  # Simulated API call

    log_analysis = f"""
    Log Analysis Summary:
    - Error Pattern: Database connection timeout detected
    - Frequency: 47 occurrences in last 5 minutes
    - First Occurrence: 14:32:15 UTC
    - Affected Services: user-service, order-service
    - Stack Trace: ConnectionPool.getConnection() -> TimeoutException
    """
    result.log_analyzer.output = log_analysis
    result.log_analyzer.status = "completed"
    result.log_analyzer.completed_at = datetime.utcnow()

    # Stage 2: Root Cause Agent (Claude)
    result.root_cause_agent.status = "running"
    result.root_cause_agent.started_at = datetime.utcnow()
    await asyncio.sleep(1)

    root_cause = """
    ROOT CAUSE IDENTIFIED:

    The database connection pool is exhausted due to:
    1. Connection leak in UserService.getUserById() - connections not properly closed
    2. Pool size (10) is insufficient for current load (50+ concurrent requests)

    Contributing factors:
    - Recent traffic spike from marketing campaign
    - Missing connection timeout configuration
    - No circuit breaker for database calls
    """
    result.root_cause = root_cause
    result.root_cause_agent.output = root_cause
    result.root_cause_agent.status = "completed"
    result.root_cause_agent.completed_at = datetime.utcnow()

    # Stage 3: Fix Generator (Codex)
    result.status = "fixing"
    result.fix_generator.status = "running"
    result.fix_generator.started_at = datetime.utcnow()
    await asyncio.sleep(1)

    fix = CodeFix(
        file_path="src/services/UserService.java",
        original_code='''public User getUserById(String id) {
    Connection conn = pool.getConnection();
    // Query execution
    return user;
}''',
        fixed_code='''public User getUserById(String id) {
    try (Connection conn = pool.getConnection()) {
        // Query execution with proper resource management
        return user;
    } catch (SQLException e) {
        log.error("Database error for user {}", id, e);
        throw new ServiceException("Failed to fetch user", e);
    }
}''',
        explanation="Added try-with-resources to ensure connection is always closed, added proper error handling"
    )
    result.fixes.append(fix)
    result.fix_generator.output = "Generated 1 fix for connection leak"
    result.fix_generator.status = "completed"
    result.fix_generator.completed_at = datetime.utcnow()

    # Stage 4: Test Runner (Codex)
    result.status = "testing"
    result.test_runner.status = "running"
    result.test_runner.started_at = datetime.utcnow()
    await asyncio.sleep(1)

    result.test_results = """
    Test Results:
    ✓ testGetUserById_Success (0.045s)
    ✓ testGetUserById_NotFound (0.023s)
    ✓ testGetUserById_ConnectionClosed (0.089s)
    ✓ testConnectionPoolExhaustion (0.156s)

    4 tests passed, 0 failed
    Coverage: 87% (+12%)
    """
    result.test_runner.output = result.test_results
    result.test_runner.status = "completed"
    result.test_runner.completed_at = datetime.utcnow()

    # Simulate PR creation
    result.pr_url = f"https://github.com/example/repo/pull/{incident_id[:8]}"

    # Stage 5: Postmortem Writer (Claude)
    result.postmortem_writer.status = "running"
    result.postmortem_writer.started_at = datetime.utcnow()
    await asyncio.sleep(1)

    result.postmortem = Postmortem(
        summary="Database connection pool exhaustion caused service degradation for 23 minutes",
        root_cause="Connection leak in UserService combined with undersized connection pool",
        impact="15% of requests failed, ~2,300 users affected, estimated revenue impact: $4,500",
        timeline=[
            {"time": "14:32", "event": "First connection timeout errors"},
            {"time": "14:35", "event": "Error rate exceeds 5% threshold, alert triggered"},
            {"time": "14:38", "event": "On-call engineer acknowledged"},
            {"time": "14:45", "event": "Root cause identified"},
            {"time": "14:55", "event": "Fix deployed, services recovering"}
        ],
        action_items=[
            "Implement connection pool monitoring dashboard",
            "Add circuit breaker for database calls",
            "Increase connection pool size to 50",
            "Add load testing for connection pool scenarios"
        ],
        lessons_learned=[
            "Connection management requires explicit resource cleanup",
            "Pool exhaustion can cascade across services quickly",
            "Marketing campaigns need capacity planning coordination"
        ]
    )
    result.postmortem_writer.output = "Postmortem generated"
    result.postmortem_writer.status = "completed"
    result.postmortem_writer.completed_at = datetime.utcnow()

    # Complete
    result.status = "completed"
    result.completed_at = datetime.utcnow()

@app.get("/api/incidents/{incident_id}", response_model=IncidentResult)
async def get_incident(incident_id: str):
    """Get incident status and results."""
    if incident_id not in incidents:
        raise HTTPException(status_code=404, detail="Incident not found")
    return incidents[incident_id]["result"]

@app.get("/api/incidents/{incident_id}/fix")
async def get_fix(incident_id: str):
    """Get the generated fix."""
    if incident_id not in incidents:
        raise HTTPException(status_code=404, detail="Incident not found")
    result = incidents[incident_id]["result"]
    return {
        "incident_id": incident_id,
        "fixes": [f.dict() for f in result.fixes],
        "pr_url": result.pr_url,
        "test_results": result.test_results
    }

@app.get("/api/incidents/{incident_id}/postmortem")
async def get_postmortem(incident_id: str):
    """Get the auto-generated postmortem."""
    if incident_id not in incidents:
        raise HTTPException(status_code=404, detail="Incident not found")
    result = incidents[incident_id]["result"]
    if not result.postmortem:
        raise HTTPException(status_code=400, detail="Postmortem not generated yet")
    return result.postmortem

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
