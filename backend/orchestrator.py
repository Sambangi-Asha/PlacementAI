from concurrent.futures import ThreadPoolExecutor, as_completed


from time import perf_counter
from html import escape
from fastapi import HTTPException

from agents.resume_agent import analyze_resume

from agents.coding_agent import (
    generate_questions,
    validate_inputs as validate_coding_inputs
)

from agents.interview_agent import (
    interview_questions,
    validate_inputs as validate_interview_inputs
)

from agents.learning_agent import (
    generate_learning_plan,
    build_schedule,
    validate_inputs as validate_learning_inputs
)

from agents.company_agent import (
    company_preparation,
    validate_inputs as validate_company_inputs
)

from agents.aptitude_agent import aptitude_questions


# ==================================================
# CONFIGURATION
# ==================================================

AGENT_NAMES = {
    "resume": "Resume Agent",
    "coding": "Coding Agent",
    "interview": "Interview Agent",
    "learning": "Learning Agent",
    "company": "Company Research Agent",
    "aptitude": "Aptitude Agent"
}

VALID_DIFFICULTIES = {
    "easy",
    "medium",
    "hard"
}


# ==================================================
# CENTRALIZED INPUT VALIDATION
# ==================================================

def validate_orchestrator_inputs(data):

    if not isinstance(data, dict):
        raise HTTPException(
            status_code=422,
            detail="Invalid orchestrator request."
        )

    cleaned = {}

    required_fields = {
        "language": 50,
        "difficulty": 30,
        "role": 150,
        "experience": 100,
        "goal": 300,
        "company": 150,
        "topic": 200
    }

    for field, max_length in required_fields.items():

        value = data.get(field)

        if not isinstance(value, str):
            raise HTTPException(
                status_code=422,
                detail=f"Invalid field: {field}"
            )

        value = value.strip()

        if not value:
            raise HTTPException(
                status_code=422,
                detail=f"{field.title()} is required."
            )

        if len(value) > max_length:
            raise HTTPException(
                status_code=422,
                detail=(
                    f"{field.title()} must not exceed "
                    f"{max_length} characters."
                )
            )

        cleaned[field] = value

    # Skills are optional.

    skills = data.get("skills")

    if skills is None:
        skills = ""

    if not isinstance(skills, str):
        raise HTTPException(
            status_code=422,
            detail="Skills must be text."
        )

    skills = skills.strip()

    if len(skills) > 1500:
        raise HTTPException(
            status_code=422,
            detail="Skills must not exceed 1500 characters."
        )

    cleaned["skills"] = skills

    # Resume is optional.

    resume_text = data.get("resume_text")

    if resume_text is None:
        resume_text = ""

    if not isinstance(resume_text, str):
        raise HTTPException(
            status_code=422,
            detail="Resume text must be text."
        )

    resume_text = resume_text.strip()

    if len(resume_text) > 30000:
        raise HTTPException(
            status_code=422,
            detail="Resume text must not exceed 30000 characters."
        )

    cleaned["resume_text"] = resume_text

    # Normalize difficulty.

    difficulty = cleaned["difficulty"].casefold()

    if difficulty not in VALID_DIFFICULTIES:
        raise HTTPException(
            status_code=422,
            detail="Difficulty must be Easy, Medium or Hard."
        )

    cleaned["difficulty"] = difficulty.title()

    # Validate the coding inputs.

    language, difficulty = validate_coding_inputs(
        cleaned["language"],
        cleaned["difficulty"]
    )

    cleaned["language"] = language
    cleaned["difficulty"] = difficulty

    # Validate interview inputs.

    role, experience, skills = validate_interview_inputs(
        cleaned["role"],
        cleaned["experience"],
        cleaned["skills"]
    )

    cleaned["role"] = role
    cleaned["experience"] = experience
    cleaned["skills"] = skills

    # Validate learning inputs.

    level = data.get("level")

    if level is None:
        level = "Beginner"

    if not isinstance(level, str):
        raise HTTPException(
            status_code=422,
            detail="Invalid learning level."
        )

    goal, level, days = validate_learning_inputs(
        cleaned["goal"],
        level,
        data.get("days")
    )

    cleaned["goal"] = goal
    cleaned["level"] = level
    cleaned["days"] = days

    cleaned["duration_defaulted"] = (
        data.get("days") is None
    )

    # Validate company inputs.

    company, role = validate_company_inputs(
        cleaned["company"],
        cleaned["role"]
    )

    cleaned["company"] = company
    cleaned["role"] = role

    return cleaned


# ==================================================
# INDEPENDENT AGENT EXECUTION
# ==================================================

def execute_agent(
    agent_key,
    function,
    *args,
    **kwargs
):

    start_time = perf_counter()

    print(
        f"[Orchestrator] Starting "
        f"{AGENT_NAMES[agent_key]}"
    )

    try:

        output = function(*args, **kwargs)

        if (
            not isinstance(output, str)
            or not output.strip()
        ):
            raise ValueError(
                "Agent returned an invalid response."
            )

        elapsed = round(
            perf_counter() - start_time,
            2
        )

        metadata = {
            "name": AGENT_NAMES[agent_key],
            "status": "success",
            "duration_seconds": elapsed
        }

        print(
            f"[Orchestrator] "
            f"{AGENT_NAMES[agent_key]} completed "
            f"in {elapsed}s"
        )

        return output, metadata

    except HTTPException as exc:

        elapsed = round(
            perf_counter() - start_time,
            2
        )

        message = (
            exc.detail
            if isinstance(exc.detail, str)
            else "Agent request failed."
        )

        metadata = {
            "name": AGENT_NAMES[agent_key],
            "status": "failed",
            "duration_seconds": elapsed,
            "status_code": exc.status_code
        }

        print(
            f"[Orchestrator] "
            f"{AGENT_NAMES[agent_key]} failed "
            f"with status {exc.status_code}"
        )

        return {"error": message}, metadata

    except Exception as exc:

        elapsed = round(
            perf_counter() - start_time,
            2
        )

        # Log the exception type without exposing
        # internal errors or sensitive input data.

        print(
            f"[Orchestrator] "
            f"{AGENT_NAMES[agent_key]} failed: "
            f"{type(exc).__name__}"
        )

        metadata = {
            "name": AGENT_NAMES[agent_key],
            "status": "failed",
            "duration_seconds": elapsed,
            "status_code": 500
        }

        return {
            "error": (
                "Agent failed unexpectedly. "
                "Please retry this module."
            )
        }, metadata


# ==================================================
# SAFE TEXT FORMATTING
# ==================================================

def safe_text(value):

    return escape(
        str(value),
        quote=False
    )


# ==================================================
# DETERMINISTIC INTEGRATED PLACEMENT PLAN
# ==================================================

def build_integrated_plan(data, agent_status):

    days = data["days"]

    schedule = build_schedule(days)

    successful_agents = {
        key
        for key, metadata in agent_status.items()
        if metadata["status"] == "success"
    }

    failed_agents = [
        AGENT_NAMES[key]
        for key, metadata in agent_status.items()
        if metadata["status"] == "failed"
    ]

    lines = [
        "# Integrated Placement Preparation Plan",

        f"**Target Role:** "
        f"{safe_text(data['role'])}",

        f"**Target Company:** "
        f"{safe_text(data['company'])}",

        f"**Experience:** "
        f"{safe_text(data['experience'])}",

        f"**Programming Language:** "
        f"{safe_text(data['language'])}",

        f"**Difficulty:** "
        f"{safe_text(data['difficulty'])}",

        f"**Learning Goal:** "
        f"{safe_text(data['goal'])}",

        f"**Learning Level:** "
        f"{safe_text(data['level'])}",

        f"**Preparation Duration:** {days} days"
    ]

    if data["duration_defaulted"]:

        lines.append(
            "*A default 30-day duration was used.*"
        )

    lines.extend([
        "> This plan organizes the available agent "
        "reports into a preparation schedule. "
        "It does not represent a verified assessment "
        "of your abilities.",

        "---",

        "## 1. Candidate Skill Information"
    ])

    if data["skills"]:

        lines.extend([
            "**Self-reported skills:**",

            safe_text(data["skills"]),

            "These skills were supplied by the "
            "candidate and have not been independently "
            "assessed."
        ])

    else:

        lines.append(
            "No existing skills were supplied. "
            "Current proficiency cannot be determined."
        )

    if "resume" in successful_agents:

        lines.append(
            "Review the Resume Agent report for "
            "resume-specific recommendations. "
            "Its findings are AI-generated estimates."
        )

    else:

        lines.append(
            "A successful resume assessment is not "
            "available. No resume-based skill gaps "
            "have been inferred."
        )

    lines.extend([
        "---",

        "## 2. Preparation Priorities"
    ])

    priorities = {
        "resume": (
            "Resume improvement",
            "Review the resume feedback and correct "
            "unsupported claims, formatting problems "
            "and unclear project descriptions."
        ),

        "coding": (
            "Coding practice",
            f"Attempt the generated "
            f"{safe_text(data['difficulty'])} coding "
            f"questions using "
            f"{safe_text(data['language'])}. "
            "Test solutions with relevant inputs."
        ),

        "interview": (
            "Technical and behavioral interviews",
            "Practice answering the generated questions "
            "without memorizing answers word for word."
        ),

        "learning": (
            "Targeted skill development",
            "Follow the Learning Agent roadmap and "
            "complete its practical deliverables."
        ),

        "company": (
            "Company-specific preparation",
            "Review suggested role-related topics and "
            "verify recruitment information through "
            "official company sources."
        ),

        "aptitude": (
            "Aptitude practice",
            f"Practice questions related to "
            f"{safe_text(data['topic'])} and "
            "review incorrect answers."
        )
    }

    priority_number = 1

    for key, (title, description) in priorities.items():

        if key in successful_agents:

            lines.extend([
                f"### Priority {priority_number}: {title}",

                description
            ])

            priority_number += 1

    if not successful_agents:

        lines.append(
            "No agent reports are available. "
            "Retry the failed modules before using "
            "this preparation plan."
        )

    lines.extend([
        "---",

        "## 3. Integrated Preparation Schedule",

        "Use the corresponding Learning Agent phase "
        "as the primary study plan when available. "
        "Other activities are supplementary and should "
        "be adjusted to your available study hours."
    ])

    for index, phase in enumerate(schedule):

        phase_id = phase["id"]

        start_day = phase["start_day"]

        end_day = phase["end_day"]

        duration = phase["duration"]

        if start_day == end_day:

            day_label = f"Day {start_day}"

        else:

            day_label = (
                f"Days {start_day}-{end_day}"
            )

        is_first = index == 0

        is_last = index == len(schedule) - 1

        if len(schedule) == 1:

            focus = "Essential preparation and review"

        elif is_first:

            focus = "Foundation and baseline assessment"

        elif is_last:

            focus = "Revision and interview readiness"

        else:

            focus = "Skill development and applied practice"

        lines.extend([
            f"### Phase {phase_id}: {focus}",

            f"**Schedule:** {day_label}",

            f"**Duration:** {duration} "
            f"{'day' if duration == 1 else 'days'}",

            "**Suggested Activities:**"
        ])

        tasks = []

        if "learning" in successful_agents:

            tasks.append(
                f"Follow Phase {phase_id} of the "
                "Learning Agent roadmap."
            )

        if "coding" in successful_agents:

            if is_last:

                tasks.append(
                    "Reattempt previously incorrect "
                    "coding questions and review "
                    "their complexity."
                )

            else:

                tasks.append(
                    "Practice a suitable subset of the "
                    "generated coding questions and "
                    "test the solutions."
                )

        if "aptitude" in successful_agents:

            tasks.append(
                "Practice aptitude questions and "
                "record mistakes for revision."
            )

        if "interview" in successful_agents:

            if is_last:

                tasks.append(
                    "Conduct a self-assessed mock "
                    "interview using the generated "
                    "technical and behavioral questions."
                )

            else:

                tasks.append(
                    "Review selected interview questions "
                    "and explain the answers aloud."
                )

        if "company" in successful_agents:

            if is_first or is_last:

                tasks.append(
                    "Review the company preparation "
                    "guide and confirm relevant details "
                    "using official sources."
                )

        if "resume" in successful_agents and is_first:

            tasks.append(
                "Review resume recommendations and "
                "make evidence-based improvements."
            )

        if not tasks:

            tasks.append(
                "Retry unavailable agents and identify "
                "relevant official learning materials."
            )

        for task in tasks:

            lines.append(f"- {task}")

        if is_last:

            checkpoint = (
                "Review completed activities, "
                "unresolved questions and remaining "
                "preparation needs."
            )

        else:

            checkpoint = (
                "Record completed exercises, "
                "concepts understood and topics "
                "requiring further practice."
            )

        lines.extend([
            f"**Checkpoint:** {checkpoint}",

            "---"
        ])

    lines.extend([
        "## 4. Progress Tracking",

        "- Record coding questions attempted and solved.",

        "- Track aptitude answers and recurring mistakes.",

        "- Record learning deliverables completed.",

        "- Assess interview answers against technical "
        "accuracy and clarity.",

        "- Maintain a list of topics requiring revision.",

        "Progress must be based on completed work, "
        "not simply on opening an agent report.",

        "---",

        "## 5. Agent Availability"
    ])

    for key, metadata in agent_status.items():

        status = metadata["status"].title()

        lines.append(
            f"- **{AGENT_NAMES[key]}:** {status}"
        )

    if failed_agents:

        lines.extend([
            "**Modules requiring a retry:**"
        ])

        for name in failed_agents:

            lines.append(f"- {name}")

    lines.extend([
        "---",

        "## 6. Final Preparation Checklist",

        "- Review relevant technical fundamentals.",

        "- Practice explaining project contributions "
        "honestly and clearly.",

        "- Test coding solutions against valid "
        "boundary cases.",

        "- Verify the current job description and "
        "recruitment instructions.",

        "- Review unresolved questions before the interview.",

        f"**Total Scheduled Duration:** {days} days",

        "*Disclaimer: This integrated schedule is "
        "generated programmatically. Individual agent "
        "reports may contain AI-generated inaccuracies. "
        "The plan does not guarantee placement success.*"
    ])

    return "\n\n".join(lines)


# ==================================================
# MAIN MULTI-AGENT ORCHESTRATOR
# ==================================================

def run_all_agents(data):

    # Validate before making any Gemini requests.

    data = validate_orchestrator_inputs(data)

    start_time = perf_counter()

    result = {}

    agent_status = {}

    max_workers = 2

    print(
        "[Orchestrator] Validated request | "
        f"Parallel workers: {max_workers}"
    )

    # --------------------------------------------------
    # Build independent agent tasks
    # --------------------------------------------------

    tasks = {}

    if data["resume_text"]:

        tasks["resume"] = (
            analyze_resume,
            (data["resume_text"],)
        )

    else:

        agent_status["resume"] = {
            "name": AGENT_NAMES["resume"],
            "status": "skipped",
            "duration_seconds": 0,
            "reason": "No resume supplied"
        }

        print(
            "[Orchestrator] Resume Agent skipped"
        )

    tasks["coding"] = (
        generate_questions,
        (
            data["language"],
            data["difficulty"]
        )
    )

    tasks["interview"] = (
        interview_questions,
        (
            data["role"],
            data["experience"],
            data["skills"]
        )
    )

    tasks["learning"] = (
        generate_learning_plan,
        (
            data["goal"],
            data["level"],
            data["days"]
        )
    )

    tasks["company"] = (
        company_preparation,
        (
            data["company"],
            data["role"]
        )
    )

    tasks["aptitude"] = (
        aptitude_questions,
        (
            data["topic"],
            data["difficulty"]
        )
    )

    # --------------------------------------------------
    # Execute independent agents in parallel
    # --------------------------------------------------

    with ThreadPoolExecutor(
        max_workers=max_workers,
        thread_name_prefix="placement-agent"
    ) as executor:

        futures = {
            executor.submit(
                execute_agent,
                key,
                function,
                *args
            ): key
            for key, (function, args) in tasks.items()
        }

        for future in as_completed(futures):

            key = futures[future]

            try:

                output, metadata = future.result()

                result[key] = output

                agent_status[key] = metadata

            except Exception as exc:

                print(
                    f"[Orchestrator] Worker failure: "
                    f"{AGENT_NAMES[key]} | "
                    f"{type(exc).__name__}"
                )

                result[key] = {
                    "error": (
                        "Agent execution failed. "
                        "Please retry this module."
                    )
                }

                agent_status[key] = {
                    "name": AGENT_NAMES[key],
                    "status": "failed",
                    "duration_seconds": None,
                    "status_code": 500
                }

    # --------------------------------------------------
    # Restore stable agent ordering
    # --------------------------------------------------

    result = {
        key: result[key]
        for key in AGENT_NAMES
        if key in result
    }

    agent_status = {
        key: agent_status[key]
        for key in AGENT_NAMES
        if key in agent_status
    }

    # --------------------------------------------------
    # Aggregate execution statistics
    # --------------------------------------------------

    successful = sum(
        item["status"] == "success"
        for item in agent_status.values()
    )

    failed = sum(
        item["status"] == "failed"
        for item in agent_status.values()
    )

    skipped = sum(
        item["status"] == "skipped"
        for item in agent_status.values()
    )

    attempted = successful + failed

    if successful == 0:

        overall_status = "failed"

    elif failed > 0:

        overall_status = "partial"

    else:

        overall_status = "complete"

    # --------------------------------------------------
    # Generate integrated plan without a Gemini call
    # --------------------------------------------------

    if successful > 0:

        result["plan"] = build_integrated_plan(
            data,
            agent_status
        )

    else:

        result["plan"] = {
            "error": (
                "No agent completed successfully. "
                "Please retry the preparation workflow."
            )
        }

    elapsed = round(
        perf_counter() - start_time,
        2
    )

    # Preserve the existing agent response keys.

    result["metadata"] = {
        "status": overall_status,
        "total_agents": len(AGENT_NAMES),
        "attempted_agents": attempted,
        "successful_agents": successful,
        "failed_agents": failed,
        "skipped_agents": skipped,
        "duration_seconds": elapsed,
        "preparation_days": data["days"],
        "duration_defaulted": data["duration_defaulted"],
        "execution_mode": "parallel",
        "max_workers": max_workers,
        "plan_generation": "programmatic",
        "agents": agent_status
    }

    print(
        f"[Orchestrator] Completed | "
        f"Success: {successful} | "
        f"Failed: {failed} | "
        f"Skipped: {skipped} | "
        f"Duration: {elapsed}s"
    )

    return result
