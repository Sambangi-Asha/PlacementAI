<div align="center">

# PlacementAI

### Multi-Agent AI Placement Assistant

**One platform. Six specialized agents. Personalized career preparation.**

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge&logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?style=for-the-badge&logo=google&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge&logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

[![Live Demo](https://img.shields.io/badge/Live_Demo-Launch_PlacementAI-7C3AED?style=for-the-badge&logo=vercel)](https://placement-ai-sepia.vercel.app)

[Overview](#overview) |
[Features](#key-features) |
[Architecture](#system-architecture) |
[Screenshots](#application-screenshots) |
[Installation](#local-installation)

</div>

---

## Overview

PlacementAI is a full-stack, AI-powered career preparation platform designed for students and fresh graduates.

It integrates resume analysis, coding practice, interview preparation, aptitude exercises, personalized learning roadmaps and company-specific preparation into a single responsive application.

The platform combines six specialized agents, an AI code evaluator and a parallel multi-agent orchestrator to deliver structured placement preparation.

> **Live Demo:** https://placement-ai-sepia.vercel.app
>
> The backend uses free cloud hosting. Initial requests may take longer during cold starts.

## Key Features

| Module | Capabilities |
|---|---|
| Resume Agent | Estimated ATS scoring, resume feedback and career recommendations |
| Coding Agent | Language-specific coding questions, examples and edge cases |
| AI Code Evaluator | Static code analysis, scoring and improvement suggestions |
| Interview Agent | Technical, behavioral and scenario-based interview questions |
| Learning Agent | Personalized roadmaps with configurable durations |
| Company Agent | Role-specific interview preparation and practice questions |
| Aptitude Agent | Topic-based questions with answers and explanations |
| AI Orchestrator | Parallel agent execution and integrated preparation plans |

### Additional Features

- Secure JWT-based authentication
- Persistent user progress tracking
- Interactive Monaco code editor
- Timed coding workspace
- Optional local Docker-based code execution
- Responsive desktop and mobile interfaces
- AI request retry and fallback handling
- Configurable API rate limiting

## System Architecture

```mermaid
flowchart TD
    U[User] --> F[React Frontend]
    F --> B[FastAPI Backend]
    B --> A[Authentication and Validation]
    A --> DB[(PostgreSQL / SQLite)]
    B --> O[Multi-Agent Orchestrator]
    B --> E[AI Code Evaluator]
    B --> D[Optional Local Docker Runner]

    O --> R[Resume Agent]
    O --> C[Coding Agent]
    O --> I[Interview Agent]
    O --> L[Learning Agent]
    O --> CO[Company Agent]
    O --> AP[Aptitude Agent]

    R --> G[Google Gemini API]
    C --> G
    I --> G
    L --> G
    CO --> G
    E --> G
    AP --> G
    AP --> P[Programmatic Calculations]
```

Individual agents can also be accessed directly through dedicated API endpoints.

## Multi-Agent Workflow

```mermaid
flowchart LR
    A[Candidate Inputs] --> B[Input Validation]
    B --> C[Parallel Agent Execution]
    C --> D[Collect Agent Reports]
    D --> E[Integrated Preparation Plan]
    E --> F[Personalized Results]
```

The orchestrator uses a bounded thread pool with two workers to coordinate agent execution.

- Executes independent agents concurrently.
- Skips resume analysis when no resume is supplied.
- Handles individual agent failures.
- Collects available results and execution metadata.
- Generates an integrated preparation schedule.

## Application Screenshots

### Dashboard and Mobile Experience

<table>
<tr>
<td width="72%">
<img src="docs/screenshots/dashboard.png" alt="Dashboard" width="100%">
</td>
<td width="28%">
<img src="docs/screenshots/mobile-dashboard.png" alt="Mobile Dashboard" width="100%">
</td>
</tr>
<tr>
<td align="center"><b>Desktop Dashboard</b></td>
<td align="center"><b>Mobile Dashboard</b></td>
</tr>
</table>

### Authentication and Profile

| Login | User Profile |
|---|---|
| ![Login](docs/screenshots/login.png) | ![Profile](docs/screenshots/profile.png) |

### Resume Analysis and Coding Practice

| Resume Analysis | Coding Agent |
|---|---|
| ![Resume](docs/screenshots/resume-analysis.png) | ![Coding](docs/screenshots/coding-agent.png) |

### Interactive Coding Workspace

![Coding Workspace](docs/screenshots/coding-workspace.png)

### Interview Preparation and Learning Roadmap

| Interview Agent | Learning Agent |
|---|---|
| ![Interview](docs/screenshots/interview-agent.png) | ![Learning](docs/screenshots/learning-roadmap.png) |

### Company Preparation and Aptitude Practice

| Company Agent | Aptitude Agent |
|---|---|
| ![Company](docs/screenshots/company-agent.png) | ![Aptitude](docs/screenshots/aptitude-agent.png) |

### Multi-Agent AI Hub

![Orchestrator](docs/screenshots/orchestrator.png)

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, Bootstrap, CSS |
| Backend | Python, FastAPI, Uvicorn |
| AI Integration | Google Gemini API |
| Agent Coordination | ThreadPoolExecutor |
| Database | PostgreSQL, SQLite |
| ORM | SQLAlchemy |
| Authentication | JWT, bcrypt |
| Code Editor | Monaco Editor |
| Local Code Execution | Docker |
| Resume Processing | PyMuPDF, python-docx |
| API Communication | Axios, REST API |
| Deployment | Vercel, Render, Neon |
| Version Control | Git, GitHub |

## Cloud Deployment

```mermaid
flowchart LR
    U[User Browser] --> V[Vercel Frontend]
    V --> R[Render Backend]
    R --> N[(Neon PostgreSQL)]
    R --> G[Google Gemini API]
```

| Service | Responsibility |
|---|---|
| Vercel | Frontend hosting |
| Render | Backend API hosting |
| Neon | Persistent cloud database |
| Google Gemini | AI content generation |

## Project Structure

```text
PlacementAI/
├── backend/
│   ├── agents/
│   ├── routers/
│   ├── services/
│   ├── database.py
│   ├── main.py
│   ├── models.py
│   ├── orchestrator.py
│   ├── rate_limiter.py
│   ├── schemas.py
│   ├── security.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── package.json
│   ├── vercel.json
│   └── .env.example
├── docs/
│   └── screenshots/
├── .gitignore
└── README.md
```

## Local Installation

### Prerequisites

- Python
- Node.js and npm
- Git
- Google Gemini API key
- Docker Desktop (optional)

### 1. Clone the repository

```bash
git clone https://github.com/Sambangi-Asha/PlacementAI.git
cd PlacementAI
```

### 2. Set up the backend

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

For Linux or macOS, activate the environment using:

```bash
source venv/bin/activate
```

### 3. Configure backend environment variables

Create `backend/.env` using `.env.example` as a reference.

```env
GOOGLE_API_KEY=your_api_key
GEMINI_MODEL=gemini-3.1-flash-lite
GEMINI_FALLBACK_MODEL=gemini-3.5-flash
SECRET_KEY=your_secure_random_secret
DATABASE_URL=
CORS_ORIGINS=
ENABLE_LOCAL_DOCKER_RUNNER=false
PUBLIC_DEMO_MODE=false
GEMINI_DAILY_REQUEST_LIMIT=100
```

Generate a secure secret:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

Leaving `DATABASE_URL` empty enables local SQLite storage.

Never commit actual credentials or API keys.

### 4. Start the backend

```bash
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

API documentation: http://127.0.0.1:8000/docs

### 5. Set up the frontend

Open another terminal from the project root.

```bash
cd frontend
npm install
```

Create `frontend/.env`:

```env
VITE_API_URL=http://127.0.0.1:8000
VITE_CLOUD_DEMO_MODE=false
```

Start the frontend:

```bash
npm run dev
```

Open http://localhost:5173.

### 6. Optional Docker code execution

Install and start Docker Desktop.

```bash
docker pull python:3.12-slim
docker pull gcc:14
docker pull eclipse-temurin:21-jdk
```

Set `ENABLE_LOCAL_DOCKER_RUNNER=true` in the backend environment and restart the backend.

Local execution supports Python, C, C++ and Java. This feature is disabled in the public cloud demonstration.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Backend status |
| POST | `/auth/register` | User registration |
| POST | `/auth/login` | Authentication |
| POST | `/resume/upload` | Upload resume |
| POST | `/resume/analyze` | Analyze resume |
| POST | `/coding/questions` | Generate coding questions |
| POST | `/evaluate` | Evaluate submitted code |
| POST | `/run-code` | Optional local execution |
| POST | `/interview/questions` | Interview preparation |
| POST | `/learning/roadmap` | Generate learning roadmap |
| POST | `/company/prepare` | Company preparation |
| POST | `/aptitude/questions` | Generate aptitude questions |
| POST | `/orchestrator/run` | Multi-agent preparation |
| GET | `/dashboard/progress` | Retrieve progress |
| POST | `/dashboard/progress` | Record completion |

## Testing and Performance

| Validation | Result |
|---|---|
| Backend regression testing | Passed |
| Authentication checks | Passed |
| Protected endpoint checks | Passed |
| Frontend lint and build | Passed |
| Individual agent testing | Passed |
| Multi-agent integration | Passed |
| Live functionality smoke tests | 8/8 passed |
| Dashboard persistence | Passed |
| Responsive interface | Passed |

### Performance Improvements

| Metric | Before | After | Reduction |
|---|---:|---:|---:|
| Main JavaScript bundle | 534.69 KB | 297.65 KB | 44.3% |
| Selected orchestration runs | 117.49 s | 19.05 s | 83.8% |

Optimizations include lazy-loaded frontend pages, bounded parallel execution and reduced unnecessary AI requests.

The execution times represent selected runs under different conditions, not a controlled benchmark. Actual latency varies.

### Aptitude Validation

A live Time and Work test produced 10 correct answers out of 10 questions. Supported mathematical question types use programmatic calculations rather than relying entirely on AI-generated arithmetic.

## Security Features

- JWT authentication and bcrypt password hashing
- Protected API endpoints
- Input validation and rate limiting
- Configurable CORS restrictions
- Environment-based secret management
- Temporary resume processing
- AI-generated HTML sanitization
- Restricted local Docker execution
- Disabled public cloud code execution

These safeguards do not constitute an independent security audit.

## Known Limitations

- AI-generated answers may contain factual or technical inaccuracies.
- ATS scores are estimates, not actual employer screening results.
- Code evaluation uses static analysis rather than verified hidden-test execution.
- Company preparation is AI-generated, not independently verified live research.
- Free hosting may introduce cold-start delays.
- AI availability depends on provider quotas and service availability.
- Rate limiting and temporary resume storage are process-local.
- Dashboard progress measures module usage, not skill mastery.
- Resume content is processed by an external AI provider. Avoid uploading sensitive information to the public demo.

## Future Enhancements

- Automated test-case-based coding assessments
- Real-time company research with citations
- Adaptive learning recommendations
- Advanced performance analytics
- Consistent programmatic ATS scoring
- Saved learning history and AI reports
- Voice-based mock interviews
- Distributed rate limiting

## Developer

**Sambangi Asha Jyothi**

B.Tech - Artificial Intelligence and Data Science

Interested in Artificial Intelligence, Machine Learning, multi-agent systems and full-stack development.

[GitHub Profile](https://github.com/Sambangi-Asha/)

---

<div align="center">

**Built to make placement preparation more personalized, structured and accessible.**

If you find this project useful, consider starring the repository.

</div>
