"""
Unit tests for PatchPilot - Autonomous Incident Fixer.
"""
import asyncio
from datetime import datetime
from unittest.mock import patch

import pytest
from httpx import AsyncClient

# Import from main module
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from main import (
    app, incidents, IncidentResult, AgentStatus, CodeFix, Postmortem,
    create_initial_agent_status, IncidentInput
)


class TestRootEndpoint:
    """Tests for GET / endpoint."""

    @pytest.mark.anyio
    async def test_root_returns_correct_info(self, client: AsyncClient):
        """Test GET / returns correct application info."""
        response = await client.get("/")

        assert response.status_code == 200
        data = response.json()
        assert data["name"] == "PatchPilot"
        assert data["description"] == "Autonomous Incident Fixer"
        assert data["version"] == "1.0.0"

    @pytest.mark.anyio
    async def test_root_contains_endpoints(self, client: AsyncClient):
        """Test GET / returns endpoint documentation."""
        response = await client.get("/")

        data = response.json()
        endpoints = data["endpoints"]
        assert "POST /api/incidents" in endpoints
        assert "GET /api/incidents/{id}" in endpoints
        assert "GET /api/incidents/{id}/fix" in endpoints
        assert "GET /api/incidents/{id}/postmortem" in endpoints


class TestIncidentsEndpoint:
    """Tests for POST /api/incidents endpoint."""

    @pytest.mark.anyio
    async def test_incidents_creates_incident(self, client: AsyncClient):
        """Test POST /api/incidents creates a new incident."""
        payload = {
            "title": "Database connection timeout",
            "logs": "ERROR 2024-01-15 14:32:15 Connection timeout",
            "timeline": "14:32 - First errors\n14:35 - Alert triggered",
            "context": "Production database cluster",
            "repository_url": "https://github.com/example/repo"
        }

        response = await client.post("/api/incidents", json=payload)

        assert response.status_code == 200
        data = response.json()
        assert "incident_id" in data
        assert data["title"] == payload["title"]
        assert data["status"] == "pending"

    @pytest.mark.anyio
    async def test_incidents_minimal_payload(self, client: AsyncClient):
        """Test POST /api/incidents with minimal required fields."""
        payload = {
            "title": "Service outage",
            "logs": "Error logs here",
            "timeline": "Timeline here"
        }

        response = await client.post("/api/incidents", json=payload)

        assert response.status_code == 200
        data = response.json()
        assert data["title"] == payload["title"]

    @pytest.mark.anyio
    async def test_incidents_stores_in_memory(self, client: AsyncClient):
        """Test POST /api/incidents stores incident in memory."""
        payload = {
            "title": "Test incident",
            "logs": "logs",
            "timeline": "timeline"
        }

        response = await client.post("/api/incidents", json=payload)
        incident_id = response.json()["incident_id"]

        assert incident_id in incidents
        assert incidents[incident_id]["result"].title == payload["title"]

    @pytest.mark.anyio
    async def test_incidents_missing_required_fields(self, client: AsyncClient):
        """Test POST /api/incidents fails without required fields."""
        payload = {
            "title": "Test incident"
            # Missing logs and timeline
        }

        response = await client.post("/api/incidents", json=payload)

        assert response.status_code == 422

    @pytest.mark.anyio
    async def test_incidents_initializes_agents(self, client: AsyncClient):
        """Test POST /api/incidents initializes all agents."""
        payload = {
            "title": "Test incident",
            "logs": "logs",
            "timeline": "timeline"
        }

        response = await client.post("/api/incidents", json=payload)

        data = response.json()
        assert data["log_analyzer"]["status"] == "pending"
        assert data["root_cause_agent"]["status"] == "pending"
        assert data["fix_generator"]["status"] == "pending"
        assert data["test_runner"]["status"] == "pending"
        assert data["postmortem_writer"]["status"] == "pending"


class TestGetIncidentEndpoint:
    """Tests for GET /api/incidents/{id} endpoint."""

    @pytest.mark.anyio
    async def test_get_incident_returns_result(self, client: AsyncClient):
        """Test GET /api/incidents/{id} returns incident result."""
        # Create an incident first
        payload = {
            "title": "Test incident",
            "logs": "logs",
            "timeline": "timeline"
        }
        create_response = await client.post("/api/incidents", json=payload)
        incident_id = create_response.json()["incident_id"]

        # Get the incident
        response = await client.get(f"/api/incidents/{incident_id}")

        assert response.status_code == 200
        data = response.json()
        assert data["incident_id"] == incident_id
        assert data["title"] == payload["title"]

    @pytest.mark.anyio
    async def test_get_incident_not_found(self, client: AsyncClient):
        """Test GET /api/incidents/{id} returns 404 for non-existent incident."""
        response = await client.get("/api/incidents/non-existent-id")

        assert response.status_code == 404
        assert "Incident not found" in response.json()["detail"]

    @pytest.mark.anyio
    async def test_get_incident_after_processing(self, client: AsyncClient):
        """Test GET /api/incidents/{id} returns processed incident."""
        payload = {
            "title": "Test incident",
            "logs": "logs",
            "timeline": "timeline"
        }
        create_response = await client.post("/api/incidents", json=payload)
        incident_id = create_response.json()["incident_id"]

        # Wait for pipeline to complete
        await asyncio.sleep(6)

        response = await client.get(f"/api/incidents/{incident_id}")

        data = response.json()
        assert data["status"] in ["analyzing", "fixing", "testing", "completed"]


class TestGetFixEndpoint:
    """Tests for GET /api/incidents/{id}/fix endpoint."""

    @pytest.mark.anyio
    async def test_get_fix_not_found(self, client: AsyncClient):
        """Test GET /api/incidents/{id}/fix returns 404 for non-existent incident."""
        response = await client.get("/api/incidents/non-existent-id/fix")

        assert response.status_code == 404
        assert "Incident not found" in response.json()["detail"]

    @pytest.mark.anyio
    async def test_get_fix_returns_fixes(self, client: AsyncClient):
        """Test GET /api/incidents/{id}/fix returns generated fixes."""
        # Create an incident
        payload = {
            "title": "Test incident",
            "logs": "logs",
            "timeline": "timeline"
        }
        create_response = await client.post("/api/incidents", json=payload)
        incident_id = create_response.json()["incident_id"]

        # Wait for pipeline to complete
        await asyncio.sleep(6)

        # Get fixes
        response = await client.get(f"/api/incidents/{incident_id}/fix")

        assert response.status_code == 200
        data = response.json()
        assert "incident_id" in data
        assert "fixes" in data
        assert "pr_url" in data
        assert "test_results" in data

    @pytest.mark.anyio
    async def test_get_fix_structure(self, client: AsyncClient):
        """Test fix response has correct structure."""
        payload = {
            "title": "Test incident",
            "logs": "logs",
            "timeline": "timeline"
        }
        create_response = await client.post("/api/incidents", json=payload)
        incident_id = create_response.json()["incident_id"]

        await asyncio.sleep(6)

        response = await client.get(f"/api/incidents/{incident_id}/fix")

        data = response.json()
        if data["fixes"]:
            fix = data["fixes"][0]
            assert "file_path" in fix
            assert "original_code" in fix
            assert "fixed_code" in fix
            assert "explanation" in fix


class TestGetPostmortemEndpoint:
    """Tests for GET /api/incidents/{id}/postmortem endpoint."""

    @pytest.mark.anyio
    async def test_postmortem_not_found(self, client: AsyncClient):
        """Test GET /api/incidents/{id}/postmortem returns 404 for non-existent."""
        response = await client.get("/api/incidents/non-existent-id/postmortem")

        assert response.status_code == 404
        assert "Incident not found" in response.json()["detail"]

    @pytest.mark.anyio
    async def test_postmortem_not_generated_yet(self, client: AsyncClient):
        """Test GET /api/incidents/{id}/postmortem returns 400 if not ready."""
        # Directly create an incident in storage to avoid race conditions
        incident_id = "test-pending-incident"
        incident_input = IncidentInput(
            title="Test incident",
            logs="logs",
            timeline="timeline"
        )
        result = IncidentResult(
            incident_id=incident_id,
            title="Test incident",
            status="pending",
            created_at=datetime.utcnow(),
            log_analyzer=create_initial_agent_status("Log Analyzer"),
            root_cause_agent=create_initial_agent_status("Root Cause"),
            fix_generator=create_initial_agent_status("Fix Generator"),
            test_runner=create_initial_agent_status("Test Runner"),
            postmortem_writer=create_initial_agent_status("Postmortem Writer"),
            postmortem=None  # Explicitly no postmortem
        )
        incidents[incident_id] = {"input": incident_input, "result": result}

        # Try to get postmortem
        response = await client.get(f"/api/incidents/{incident_id}/postmortem")

        assert response.status_code == 400
        assert "not generated yet" in response.json()["detail"]

    @pytest.mark.anyio
    async def test_postmortem_returns_result(self, client: AsyncClient):
        """Test GET /api/incidents/{id}/postmortem returns postmortem."""
        payload = {
            "title": "Test incident",
            "logs": "logs",
            "timeline": "timeline"
        }
        create_response = await client.post("/api/incidents", json=payload)
        incident_id = create_response.json()["incident_id"]

        # Wait for pipeline to complete
        await asyncio.sleep(6)

        response = await client.get(f"/api/incidents/{incident_id}/postmortem")

        assert response.status_code == 200
        data = response.json()
        assert "summary" in data
        assert "root_cause" in data
        assert "impact" in data
        assert "timeline" in data
        assert "action_items" in data
        assert "lessons_learned" in data

    @pytest.mark.anyio
    async def test_postmortem_structure(self, client: AsyncClient):
        """Test postmortem response has correct structure."""
        payload = {
            "title": "Test incident",
            "logs": "logs",
            "timeline": "timeline"
        }
        create_response = await client.post("/api/incidents", json=payload)
        incident_id = create_response.json()["incident_id"]

        await asyncio.sleep(6)

        response = await client.get(f"/api/incidents/{incident_id}/postmortem")

        data = response.json()
        assert isinstance(data["timeline"], list)
        assert isinstance(data["action_items"], list)
        assert isinstance(data["lessons_learned"], list)


class TestAgentStatusModel:
    """Tests for AgentStatus model."""

    def test_create_initial_agent_status(self):
        """Test initial agent status creation."""
        status = create_initial_agent_status("Test Agent")

        assert status.agent_name == "Test Agent"
        assert status.status == "pending"
        assert status.output is None

    def test_agent_status_with_output(self):
        """Test AgentStatus with output."""
        status = AgentStatus(
            agent_name="Test Agent",
            status="completed",
            output="Analysis complete",
            started_at=datetime.utcnow(),
            completed_at=datetime.utcnow()
        )

        assert status.status == "completed"
        assert status.output == "Analysis complete"


class TestCodeFixModel:
    """Tests for CodeFix model."""

    def test_code_fix_creation(self):
        """Test CodeFix model can be created."""
        fix = CodeFix(
            file_path="src/main.py",
            original_code="def broken(): pass",
            fixed_code="def fixed(): return True",
            explanation="Fixed the broken function"
        )

        assert fix.file_path == "src/main.py"
        assert "broken" in fix.original_code
        assert "fixed" in fix.fixed_code


class TestPostmortemModel:
    """Tests for Postmortem model."""

    def test_postmortem_creation(self):
        """Test Postmortem model can be created."""
        postmortem = Postmortem(
            summary="Service was down for 30 minutes",
            root_cause="Database connection leak",
            impact="1000 users affected",
            timeline=[
                {"time": "14:00", "event": "First error"}
            ],
            action_items=["Fix connection leak"],
            lessons_learned=["Need better monitoring"]
        )

        assert postmortem.summary == "Service was down for 30 minutes"
        assert len(postmortem.timeline) == 1
        assert len(postmortem.action_items) == 1
