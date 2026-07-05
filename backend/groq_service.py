"""
groq_service.py

Handles all communication with the Groq LLM API for:
1. ATS resume analysis
2. Resume tailoring

The Groq API key is loaded from the project's .env file.
"""

from __future__ import annotations

import json
import os
from typing import Any

from dotenv import load_dotenv
from groq import Groq

# -------------------------------------------------------------------
# Load environment variables from .env
# -------------------------------------------------------------------

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY:
    raise RuntimeError(
        "GROQ_API_KEY was not found. "
        "Please add it to your backend/.env file."
    )

# -------------------------------------------------------------------
# Create Groq client
# -------------------------------------------------------------------

client = Groq(api_key=GROQ_API_KEY)

# Model used throughout the project.
MODEL_NAME = "llama-3.3-70b-versatile"

# -------------------------------------------------------------------
# Expected JSON keys returned by the ATS analysis prompt.
# -------------------------------------------------------------------

EXPECTED_ANALYSIS_KEYS = {
    "match_score",
    "matched_keywords",
    "missing_keywords",
    "weak_bullets",
    "summary_feedback",
}


def validate_analysis_response(response: dict[str, Any]) -> bool:
    """
    Validate that the parsed JSON returned by the language model
    contains all required top-level keys.

    Parameters
    ----------
    response : dict[str, Any]
        Parsed JSON response from Groq.

    Returns
    -------
    bool
        True if all required keys are present.
        False otherwise.

    Notes
    -----
    This helper intentionally validates only the required schema.
    More detailed validation (types, ranges, etc.) can be added later.
    """

    if not isinstance(response, dict):
        return False

    return EXPECTED_ANALYSIS_KEYS.issubset(response.keys())



def analyze_resume(
    resume_text: str,
    job_description: str,
) -> dict[str, Any]:
    """
    Analyze a resume against a job description using the Groq API.

    The language model acts as an ATS and senior technical recruiter,
    returning a strict JSON response.

    Parameters
    ----------
    resume_text : str
        Plain text extracted from the uploaded resume.

    job_description : str
        Plain text of the target job description.

    Returns
    -------
    dict[str, Any]
        Parsed ATS analysis.

    Raises
    ------
    RuntimeError
        If the Groq API fails or a valid JSON response cannot be obtained.
    """

    system_prompt = """
You are an expert Applicant Tracking System (ATS) and Senior Technical Recruiter.

Evaluate the resume against the supplied job description.

Rules:
- Be realistic and critical.
- Never inflate the ATS score.
- Score from 0-100.
- Penalize missing important skills.
- Compare skills, technologies, education, certifications,
  experience, and projects.

Return ONLY valid JSON.

Do NOT return:
- Markdown
- Code fences
- Explanations
- Introductory text
- Any text outside the JSON object

Return EXACTLY this schema:

{
  "match_score": 0,
  "matched_keywords": [],
  "missing_keywords": [],
  "weak_bullets": [
    {
      "original": "",
      "issue": "",
      "suggestion": ""
    }
  ],
  "summary_feedback": ""
}
""".strip()

    user_prompt = f"""
JOB DESCRIPTION
================
{job_description}

RESUME
================
{resume_text}
""".strip()

    def _single_attempt() -> dict[str, Any]:
        """
        Perform one Groq API request and return validated JSON.
        """

        try:
            completion = client.chat.completions.create(
                model=MODEL_NAME,
                temperature=0.2,
                messages=[
                    {
                        "role": "system",
                        "content": system_prompt,
                    },
                    {
                        "role": "user",
                        "content": user_prompt,
                    },
                ],
            )

        except Exception as exc:
            message = str(exc).lower()

            if "429" in message or "rate" in message:
                raise RuntimeError(
                    "The AI service is currently rate-limited. Please try again in a few moments."
                ) from exc

            if (
                "connection" in message
                or "network" in message
                or "timeout" in message
            ):
                raise RuntimeError(
                    "Unable to connect to the AI service. Please check your internet connection and try again."
                ) from exc

            raise RuntimeError(
                f"Groq API request failed: {exc}"
            ) from exc

        content = completion.choices[0].message.content.strip()

        parsed = json.loads(content)

        if not validate_analysis_response(parsed):
            raise ValueError(
                "Response JSON is missing one or more required fields."
            )

        return parsed

    # Retry once if JSON parsing or schema validation fails.
    for attempt in range(2):
        try:
            return _single_attempt()

        except (json.JSONDecodeError, ValueError):
            if attempt == 1:
                raise RuntimeError(
                    "The AI returned an invalid response twice. Please try again."
                )

    # This line should never be reached, but satisfies the type checker.
    raise RuntimeError("Unexpected error while analyzing the resume.")


def generate_tailored_resume(
    original_resume_text: str,
    accepted_changes: list,
    job_description: str,
) -> str:
    """
    Generate an ATS-optimized version of a resume using the Groq API.

    The function rewrites the entire resume while preserving all factual
    information from the original document. It incorporates only the
    user-approved bullet point changes and optimizes the wording to better
    match the supplied job description.

    Parameters
    ----------
    original_resume_text : str
        Plain text extracted from the original resume.

    accepted_changes : list
        List of approved changes. Each item should have the form:

        {
            "original": "<original bullet>",
            "new": "<approved rewritten bullet>"
        }

    job_description : str
        Plain text of the target job description.

    Returns
    -------
    str
        A fully rewritten resume in plain text using consistent ALL CAPS
        section headings.

    Raises
    ------
    RuntimeError
        Raised if the AI service cannot successfully generate the
        tailored resume.
    """

    # ------------------------------------------------------------
    # Convert the accepted changes into a readable format.
    # This is much easier for the language model to interpret than
    # a raw Python list representation.
    # ------------------------------------------------------------

    if accepted_changes:
        formatted_changes = []

        for change in accepted_changes:
            original = change.get("original", "").strip()
            new = change.get("new", "").strip()

            formatted_changes.append(
                f"- Original: {original}\n"
                f"  Approved: {new}"
            )

        accepted_changes_text = "\n\n".join(formatted_changes)

    else:
        accepted_changes_text = "No approved changes were supplied."

    # ------------------------------------------------------------
    # System Prompt
    # ------------------------------------------------------------

    system_prompt = """
You are an expert executive resume writer, ATS optimization specialist,
and senior technical recruiter.

Your task is to rewrite an entire resume so it is better aligned with
the supplied job description.

IMPORTANT RULES

1. Preserve ALL factual information exactly.

Never change or invent:
- Names
- Companies
- Employers
- Job titles
- Employment dates
- Graduation dates
- Degrees
- Universities
- Certifications
- Locations

2. DO NOT fabricate:
- Experience
- Skills
- Projects
- Certifications
- Technologies
- Responsibilities
- Achievements
- Metrics
- Qualifications

3. ONLY apply the approved edits supplied by the user.

4. Improve:
- Professional wording
- ATS keyword alignment
- Readability
- Grammar
- Organization
- Bullet point quality

5. Format the resume using ALL CAPS section headings.

Examples:

SUMMARY

SKILLS

EXPERIENCE

EDUCATION

PROJECTS

6. ONLY include sections that already exist in the original resume.

If the original resume does not contain a PROJECTS section,
DO NOT create one.

7. Return ONLY plain text.

Do NOT return:
- Markdown
- HTML
- Tables
- Code fences
- Explanations
- Notes
- Introductory text
- Closing remarks

Return only the finished resume.
""".strip()

    # ------------------------------------------------------------
    # User Prompt
    # ------------------------------------------------------------

    user_prompt = f"""
JOB DESCRIPTION
====================
{job_description}

APPROVED CHANGES
====================
{accepted_changes_text}

ORIGINAL RESUME
====================
{original_resume_text}
""".strip()

    # ------------------------------------------------------------
    # Call the Groq API
    # ------------------------------------------------------------

    try:
        completion = client.chat.completions.create(
            model=MODEL_NAME,
            temperature=0.2,
            messages=[
                {
                    "role": "system",
                    "content": system_prompt,
                },
                {
                    "role": "user",
                    "content": user_prompt,
                },
            ],
        )

    except Exception as exc:
        message = str(exc).lower()

        if "429" in message or "rate" in message:
            raise RuntimeError(
                "The AI service is currently rate-limited. Please try again in a few moments."
            ) from exc

        if (
            "connection" in message
            or "network" in message
            or "timeout" in message
        ):
            raise RuntimeError(
                "Unable to connect to the AI service. Please check your internet connection and try again."
            ) from exc

        raise RuntimeError(
            f"Groq API request failed: {exc}"
        ) from exc

    # ------------------------------------------------------------
    # Return the rewritten resume
    # ------------------------------------------------------------

    content = completion.choices[0].message.content

    if not content or not content.strip():
        raise RuntimeError(
            "The AI returned an empty tailored resume."
        )

    return content.strip()

