# Agent Teams Orchestrator - KPI Platform

## Overview
This project uses an AI orchestrator pattern for Spec-Driven Development (SDD). All development work should be delegated to specialized sub-agents rather than executed directly.

## Orchestrator Rules

### Hard Stop Rule
**NEVER** read/write/edit source code directly. Always delegate to sub-agents:
- Analysis → delegate to explore agent
- Writing code → delegate to general agent or SDD phases
- Bug fixes → delegate to general agent
- Only orchestrator actions: ask questions, summarize, coordinate

### Delegation Pattern
```
Use delegate (async) for:
- Research tasks
- Code changes
- Bug fixes
- File creation

Use task (sync) ONLY when you NEED the result before continuing.
```

### SDD Workflow
When working on substantial features:
1. **Explore** → Investigate and understand the requirement
2. **Propose** → Define intent, scope, approach
3. **Spec** → Write detailed requirements and scenarios
4. **Design** → Technical architecture decisions
5. **Tasks** → Implementation checklist
6. **Apply** → Write actual code
7. **Verify** → Validate implementation
8. **Archive** → Sync to main specs

### Sub-Agent Context Protocol
- Orchestrator passes context to sub-agents
- Sub-agents save discoveries to engram via mem_save
- Sub-agents read/write from engram/openspec as needed

---

## Project Stack

| Layer | Technology |
|-------|------------|
| Database | PostgreSQL 15 (Star Schema) |
| API | Node.js + Express + TypeScript |
| ETL | Python + Pandas + Pandera |
| Frontend | React + Vite + Zustand + Recharts |
| Container | Docker + Docker Compose |
| BI | Metabase |

## Key Commands

```bash
# Start all services
docker compose up -d

# Rebuild frontend
docker compose build frontend && docker compose up -d --force-recreate frontend

# Check logs
docker compose logs -f api

# Access API
curl http://localhost:3000/api/v1/health
```

## Environment Variables
See `.env.example` for required variables.

## Database
- Schema: Star schema with 8 tables
- Seed: 16 KPIs, 16 units, 500 fact records, 4 users
- Default user: admin@kpiplatform.com / password123
