# \# 🎓 PlacementAI — Multi-Agent AI Placement Assistant

# 

# An intelligent, full-stack career preparation platform powered by specialized AI agents, designed to help students and fresh graduates prepare for technical interviews, coding assessments, aptitude tests and placement opportunities.

# 

# !\[Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge\&logo=python\&logoColor=white)

# !\[FastAPI](https://img.shields.io/badge/FastAPI-009688?style=for-the-badge\&logo=fastapi\&logoColor=white)

# !\[React](https://img.shields.io/badge/React-20232A?style=for-the-badge\&logo=react\&logoColor=61DAFB)

# !\[PostgreSQL](https://img.shields.io/badge/PostgreSQL-316192?style=for-the-badge\&logo=postgresql\&logoColor=white)

# !\[Gemini](https://img.shields.io/badge/Google\_Gemini-4285F4?style=for-the-badge\&logo=google\&logoColor=white)

# !\[Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge\&logo=docker\&logoColor=white)

# 

# \## 🌐 Live Demonstration

# 

# \*\*\[Launch PlacementAI](https://placement-ai-sepia.vercel.app)\*\*

# 

# Create an account to explore the AI-powered placement preparation modules.

# 

# > The backend is hosted on a free cloud instance. Initial requests may take longer when the service is waking up.

# 

# \---

# 

# \## 📌 Project Overview

# 

# Placement preparation often requires students to use multiple disconnected platforms for resume analysis, coding practice, interview preparation, aptitude exercises and company-specific guidance.

# 

# PlacementAI integrates these activities into a unified platform using six specialized agents, an AI code evaluator and a parallel multi-agent orchestrator.

# 

# The platform provides personalized preparation guidance, structured learning roadmaps and persistent module completion tracking through a responsive web interface.

# 

# \## ✨ Key Features

# 

# \- AI-powered resume analysis with estimated ATS scoring.

# \- Programming questions customized by language and difficulty.

# \- Interactive coding workspace with Monaco Editor.

# \- AI-based static code evaluation with detailed feedback.

# \- Local Docker-based code execution for Python, C, C++ and Java.

# \- Role-specific technical and behavioral interview preparation.

# \- Personalized learning roadmaps with configurable durations.

# \- Company-specific interview preparation guidance.

# \- Aptitude questions with explanations and deterministic calculations for supported topics.

# \- Parallel multi-agent orchestration.

# \- Integrated placement preparation schedules.

# \- JWT-based authentication and persistent user progress.

# \- Responsive desktop and mobile interfaces.

# 

# \---

# 

# \## 🤖 Specialized AI Agents

# 

# | Agent | Functionality |

# |---|---|

# | Resume Agent | Resume analysis, estimated ATS scoring, improvement suggestions and career recommendations |

# | Coding Agent | Programming questions, constraints, examples and edge cases |

# | Interview Agent | Technical, practical, behavioral and scenario-based questions |

# | Learning Agent | Personalized learning schedules, resources, exercises and milestones |

# | Company Research Agent | Role-specific preparation, suggested interview stages and practice questions |

# | Aptitude Agent | Topic-based aptitude questions, answers and explanations |

# 

# \### Additional Intelligent Components

# 

# \*\*AI Code Evaluator:\*\* Evaluates submitted solutions based on correctness, edge-case handling, efficiency and readability using AI-based static analysis.

# 

# \*\*Multi-Agent Orchestrator:\*\* Coordinates multiple agents through bounded parallel execution and combines available results into an integrated preparation plan.

# 

# \---

# 

# \## 🏗️ System Architecture

# 

# ```mermaid

# flowchart TD

# &#x20;   U\[Student or Job Seeker] --> F\[React Frontend]

# &#x20;   F --> API\[FastAPI REST API]

# &#x20;   API --> AUTH\[JWT Authentication]

# &#x20;   AUTH --> DB\[(PostgreSQL or SQLite)]

# &#x20;   API --> O\[Multi-Agent Orchestrator]

# &#x20;   API --> A\[Individual Agent Endpoints]

# &#x20;   API --> E\[AI Code Evaluator]

# &#x20;   API --> C\[Local Docker Code Runner]

# &#x20;   O --> R\[Resume Agent]

# &#x20;   O --> CO\[Coding Agent]

# &#x20;   O --> I\[Interview Agent]

# &#x20;   O --> L\[Learning Agent]

# &#x20;   O --> CR\[Company Research Agent]

# &#x20;   O --> AP\[Aptitude Agent]

# &#x20;   A --> R

# &#x20;   A --> CO

# &#x20;   A --> I

# &#x20;   A --> L

# &#x20;   A --> CR

# &#x20;   A --> AP

# &#x20;   R --> G\[Google Gemini API]

# &#x20;   CO --> G

# &#x20;   I --> G

# &#x20;   L --> G

# &#x20;   CR --> G

# &#x20;   AP --> P\[Programmatic Rules]

# &#x20;   AP --> G

# &#x20;   E --> G

# &#x20;   API --> DB

# ```

# 

# \## 🔄 Multi-Agent Workflow

# 

# ```mermaid

# flowchart TD

# &#x20;   A\[Candidate Preparation Inputs] --> B\[Input Validation]

# &#x20;   B --> C\[Multi-Agent Orchestrator]

# &#x20;   C --> D\[Bounded Parallel Execution]

# &#x20;   D --> E\[Resume Analysis if Provided]

# &#x20;   D --> F\[Coding Preparation]

# &#x20;   D --> G\[Interview Preparation]

# &#x20;   D --> H\[Learning Roadmap]

# &#x20;   D --> I\[Company Preparation]

# &#x20;   D --> J\[Aptitude Practice]

# &#x20;   E --> K\[Collect Available Agent Results]

# &#x20;   F --> K

# &#x20;   G --> K

# &#x20;   H --> K

# &#x20;   I --> K

# &#x20;   J --> K

# &#x20;   K --> L\[Generate Integrated Schedule]

# &#x20;   L --> M\[Display Reports and Execution Status]

# ```

# 

# The orchestrator uses a bounded thread pool with two workers to coordinate agent execution while limiting concurrent requests.

# 

# Agent failures and skipped modules are handled independently, allowing available results to be returned when appropriate.

# 

# \---

# 

# \## 📸 Application Screenshots

# 

# \### Authentication

# 

# !\[Login](docs/screenshots/login.png)

# 

# \### Dashboard

# 

# !\[Dashboard](docs/screenshots/dashboard.png)

# 

# \### Resume Analysis

# 

# !\[Resume Analysis](docs/screenshots/resume-analysis.png)

# 

# \### Coding Practice

# 

# !\[Coding Agent](docs/screenshots/coding-agent.png)

# 

# \### Interactive Coding Workspace

# 

# !\[Coding Workspace](docs/screenshots/coding-workspace.png)

# 

# \### Interview Preparation

# 

# !\[Interview Agent](docs/screenshots/interview-agent.png)

# 

# \### Personalized Learning Roadmap

# 

# !\[Learning Roadmap](docs/screenshots/learning-roadmap.png)

# 

# \### Company Preparation

# 

# !\[Company Agent](docs/screenshots/company-agent.png)

# 

# \### Aptitude Practice

# 

# !\[Aptitude Agent](docs/screenshots/aptitude-agent.png)

# 

# \### Multi-Agent AI Hub

# 

# !\[Orchestrator](docs/screenshots/orchestrator.png)

# 

# \### User Profile

# 

# !\[Profile](docs/screenshots/profile.png)

# 

# \### Mobile Experience

# 

# <img src="docs/screenshots/mobile-dashboard.png" alt="Mobile Dashboard" width="300">

# 

# \---

# 

# \## 🛠️ Technology Stack

# 

# | Layer | Technologies |

# |---|---|

# | Frontend | React, Vite, Bootstrap, CSS |

# | Backend | Python, FastAPI, Uvicorn |

# | Artificial Intelligence | Google Gemini API |

# | Multi-Agent Coordination | ThreadPoolExecutor |

# | Database | PostgreSQL, SQLite |

# | ORM | SQLAlchemy |

# | Authentication | JWT, bcrypt |

# | Code Editor | Monaco Editor |

# | Code Execution | Docker |

# | Resume Processing | PyMuPDF, python-docx |

# | API Communication | Axios, REST API |

# | Frontend Hosting | Vercel |

# | Backend Hosting | Render |

# | Cloud Database | Neon |

# | Version Control | Git and GitHub |

# 

# \---

# 

# \## 📁 Project Structure

# 

# ```text

# PlacementAI/

# ├── backend/

# │   ├── agents/

# │   ├── routers/

# │   ├── services/

# │   ├── database.py

# │   ├── main.py

# │   ├── models.py

# │   ├── orchestrator.py

# │   ├── rate\_limiter.py

# │   ├── schemas.py

# │   ├── security.py

# │   ├── requirements.txt

# │   └── .env.example

# ├── frontend/

# │   ├── src/

# │   │   ├── pages/

# │   │   └── services/

# │   ├── package.json

# │   ├── vercel.json

# │   └── .env.example

# ├── docs/

# │   └── screenshots/

# ├── .gitignore

# └── README.md

# ```

# 

# \---

# 

# \## 🚀 Local Installation

# 

# \### Prerequisites

# 

# \- Python

# \- Node.js and npm

# \- Git

# \- Google Gemini API key

# \- Docker Desktop (optional, for local code execution)

# 

# \### 1. Clone the Repository

# 

# ```bash

# git clone https://github.com/Sambangi-Asha/PlacementAI.git

# cd PlacementAI

# ```

# 

# \### 2. Configure the Backend

# 

# ```bash

# cd backend

# python -m venv venv

# ```

# 

# Activate the virtual environment on Windows PowerShell:

# 

# ```powershell

# .\\venv\\Scripts\\Activate.ps1

# ```

# 

# On Linux or macOS:

# 

# ```bash

# source venv/bin/activate

# ```

# 

# Install dependencies:

# 

# ```bash

# pip install -r requirements.txt

# ```

# 

# \### 3. Configure Environment Variables

# 

# Create a `.env` file inside the backend directory using `.env.example` as a reference.

# 

# ```env

# GOOGLE\_API\_KEY=your\_gemini\_api\_key

# GEMINI\_MODEL=gemini-3.1-flash-lite

# GEMINI\_FALLBACK\_MODEL=gemini-3.5-flash

# SECRET\_KEY=your\_secure\_random\_secret

# DATABASE\_URL=

# CORS\_ORIGINS=

# ENABLE\_LOCAL\_DOCKER\_RUNNER=false

# PUBLIC\_DEMO\_MODE=false

# GEMINI\_DAILY\_REQUEST\_LIMIT=100

# ```

# 

# Generate a secure JWT secret:

# 

# ```bash

# python -c "import secrets; print(secrets.token\_hex(32))"

# ```

# 

# Leaving `DATABASE\_URL` empty enables local SQLite storage. A PostgreSQL connection string can be supplied for cloud database integration.

# 

# Never commit actual API keys, database credentials or JWT secrets.

# 

# \### 4. Start the Backend

# 

# ```bash

# python -m uvicorn main:app --host 127.0.0.1 --port 8000

# ```

# 

# Backend: http://127.0.0.1:8000

# 

# Interactive API documentation: http://127.0.0.1:8000/docs

# 

# \### 5. Configure the Frontend

# 

# Open another terminal from the project root.

# 

# ```bash

# cd frontend

# npm install

# ```

# 

# Create a `.env` file inside the frontend directory:

# 

# ```env

# VITE\_API\_URL=http://127.0.0.1:8000

# VITE\_CLOUD\_DEMO\_MODE=false

# ```

# 

# Start the development server:

# 

# ```bash

# npm run dev

# ```

# 

# Open http://localhost:5173 in your browser.

# 

# \### 6. Optional Local Code Execution

# 

# Install and start Docker Desktop.

# 

# Pull the required runtime images:

# 

# ```bash

# docker pull python:3.12-slim

# docker pull gcc:14

# docker pull eclipse-temurin:21-jdk

# ```

# 

# Set the following backend environment variable:

# 

# ```env

# ENABLE\_LOCAL\_DOCKER\_RUNNER=true

# ```

# 

# Restart the backend.

# 

# Docker-based execution is intended for local development. It is disabled in the public cloud demonstration.

# 

# \---

# 

# \## 📡 REST API Endpoints

# 

# | Method | Endpoint | Purpose |

# |---|---|---|

# | GET | `/` | Backend status |

# | POST | `/auth/register` | User registration |

# | POST | `/auth/login` | User authentication |

# | POST | `/resume/upload` | Resume upload |

# | POST | `/resume/analyze` | Resume analysis |

# | POST | `/coding/questions` | Coding question generation |

# | POST | `/evaluate` | AI code evaluation |

# | POST | `/run-code` | Optional local code execution |

# | POST | `/interview/questions` | Interview preparation |

# | POST | `/learning/roadmap` | Learning roadmap |

# | POST | `/company/prepare` | Company preparation |

# | POST | `/aptitude/questions` | Aptitude practice |

# | POST | `/orchestrator/run` | Integrated multi-agent preparation |

# | GET | `/dashboard/progress` | Retrieve user progress |

# | POST | `/dashboard/progress` | Record module completion |

# 

# Protected endpoints require a valid authentication token.

# 

# \---

# 

# \## ☁️ Cloud Deployment

# 

# ```mermaid

# flowchart LR

# &#x20;   U\[User Browser] --> V\[Vercel React Frontend]

# &#x20;   V --> R\[Render FastAPI Backend]

# &#x20;   R --> N\[(Neon PostgreSQL)]

# &#x20;   R --> G\[Google Gemini API]

# ```

# 

# The deployed architecture separates the frontend, backend and persistent database.

# 

# | Service | Responsibility |

# |---|---|

# | Vercel | Frontend hosting |

# | Render | Backend API hosting |

# | Neon | Persistent PostgreSQL database |

# | Google Gemini | AI-generated content |

# 

# \*\*Live Application:\*\* https://placement-ai-sepia.vercel.app

# 

# \---

# 

# \## 🔐 Security and Reliability

# 

# The application includes:

# 

# \- JWT-based authentication.

# \- bcrypt password hashing.

# \- Protected API endpoints.

# \- Input validation.

# \- Configurable CORS restrictions.

# \- Request rate limiting.

# \- Configurable AI request budgets.

# \- Temporary resume processing.

# \- Sanitization of AI-generated HTML.

# \- Environment-based secret management.

# \- AI request retry and fallback handling.

# \- Restricted local Docker execution.

# \- Disabled code execution in the public demonstration.

# 

# These measures provide application-level safeguards but do not constitute an independent security audit.

# 

# \---

# 

# \## 🧪 Testing and Validation

# 

# | Test Area | Result |

# |---|---|

# | Local backend regression checks | Passed |

# | Authentication regression checks | Passed |

# | Protected endpoint checks | Passed |

# | Frontend linting | Passed |

# | Frontend production build | Passed |

# | Individual agent functionality | Passed |

# | Multi-agent integration | Passed |

# | Cloud functionality smoke tests | 8/8 passed |

# | Dashboard progress persistence | Passed |

# | Responsive interface verification | Passed |

# | Public demo code execution restriction | Passed |

# 

# \### Aptitude Calculation Testing

# 

# A live Time and Work test containing ten questions produced ten mathematically correct answers.

# 

# Supported mathematical question types use programmatic rules and exact calculations to improve answer consistency.

# 

# \### Performance Optimization

# 

# | Metric | Earlier Measurement | Optimized Measurement |

# |---|---:|---:|

# | Main frontend JavaScript bundle | 534.69 KB | 297.65 KB |

# | Multi-agent execution sample | 117.49 seconds | 19.05 seconds |

# 

# \- Approximately 44.3% reduction in the main frontend JavaScript bundle.

# \- Approximately 83.8% reduction in observed execution time between selected multi-agent runs.

# \- Lazy-loaded frontend pages.

# \- Bounded parallel agent execution.

# \- Reduced unnecessary AI requests.

# 

# The execution-time measurements were observed under different run conditions and are not a controlled performance benchmark. Actual latency depends on model availability, network conditions, hosting resources and request complexity.

# 

# \---

# 

# \## ⚠️ Known Limitations

# 

# \- AI-generated responses may contain technical or factual inaccuracies.

# \- ATS scores are estimates and do not represent actual employer screening results.

# \- AI code evaluation uses static analysis rather than verified hidden-test execution.

# \- Company preparation guidance does not include independently verified live company research.

# \- Local Docker code execution is disabled in the public cloud demonstration.

# \- Free cloud hosting may introduce cold-start delays.

# \- AI usage is subject to provider quotas and service availability.

# \- Rate-limiting and temporary resume storage are process-local.

# \- Dashboard completion tracks successful module usage, not demonstrated skill mastery.

# \- Resume content submitted for AI analysis is processed through the external AI provider. Avoid uploading sensitive information to the public demo.

# 

# PlacementAI is an educational and career preparation project, not a guarantee of employment or placement success.

# 

# \---

# 

# \## 🔮 Future Enhancements

# 

# \- Automated test-case execution and verified coding assessments.

# \- Real-time company research with cited sources.

# \- Adaptive learning recommendations.

# \- Detailed skill assessment and analytics.

# \- Resume scoring with a consistently enforced rubric.

# \- Persistent learning history and saved AI reports.

# \- Distributed rate limiting.

# \- Voice-based mock interviews.

# \- Expanded aptitude question diversity.

# \- Additional automated integration and security testing.

# 

# \---

# 

# \## 👩‍💻 Developer

# 

# \*\*Sambangi Asha Jyothi\*\*

# 

# B.Tech — Artificial Intelligence and Data Science

# 

# Passionate about Artificial Intelligence, Machine Learning, intelligent agent systems and full-stack application development.

# 

# \*\*GitHub:\*\* https://github.com/Sambangi-Asha/

# 

# \---

# 

# \## ⭐ Support

# 

# If you find this project useful, consider starring the repository.

# 

# Built with a focus on practical AI integration, personalized learning and accessible placement preparation.

