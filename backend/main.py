"""
main.py

FastAPI application for the ATS Resume Builder.

This server exposes two main endpoints:
  POST /analyze          — Upload a resume + job description, get ATS analysis
  POST /generate-resume  — Send accepted changes, get back a tailored PDF

Plus utility routes:
  GET  /       — Simple welcome message
  GET  /health — Health check for monitoring
"""

import os
import tempfile

from fastapi import FastAPI, File, Form, UploadFile, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel

# ---------------------------------------------------------------------------
# Import our project modules
# ---------------------------------------------------------------------------
# resume_parser  – extracts plain text from uploaded PDF/DOCX files
# groq_service   – sends text to the Groq LLM for analysis and tailoring
# pdf_generator  – converts the tailored plain-text resume into a PDF
from resume_parser import extract_resume_text
from groq_service import analyze_resume, generate_tailored_resume
from pdf_generator import generate_resume_pdf
from cover_letter_service import generate_cover_letter


# ===================================================================
# FastAPI App Setup
# ===================================================================

app = FastAPI(
    title="ATS Resume Builder API",
    description="AI-powered ATS Resume Builder using FastAPI and Groq",
    version="1.0.0"
)

# Allow React frontend to connect.
# allow_origins=["*"] is fine for local development; in production
# you would restrict this to your deployed frontend domain.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],      # We'll tighten this later
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ===================================================================
# Pydantic Models — used to validate JSON request bodies
# ===================================================================

class AcceptedChange(BaseModel):
    """One bullet-point change that the user accepted from the analysis.

    Fields:
        original: The original bullet text from the resume.
        new:      The improved/rewritten bullet text suggested by the LLM.
    """
    original: str
    new: str


class GenerateResumeRequest(BaseModel):
    """Request body for the /generate-resume endpoint.

    Fields:
        original_resume_text: The full plain text extracted from the
            user's uploaded resume (returned by /analyze).
        accepted_changes:     List of bullet changes the user accepted.
        job_description:      The target job description, so the LLM can
            tailor the resume content appropriately.
    """
    original_resume_text: str
    accepted_changes: list[AcceptedChange]
    job_description: str


class CoverLetterRequest(BaseModel):
    """Request body for the /generate-cover-letter endpoint.

    Fields:
        resume_text:     The plain text of the resume.
        job_description: The job description to tailor the cover letter for.
        tone:            Requested tone: "professional", "enthusiastic", or "concise".
    """
    resume_text: str
    job_description: str
    tone: str


# ===================================================================
# Utility Routes
# ===================================================================

@app.get("/")
def home():
    return {
        "message": "ATS Resume Builder API is running!"
    }


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "server": "running"
    }


# ===================================================================
# POST /analyze
# ===================================================================
# This is the first step in the user flow:
#   1. User uploads their resume file (PDF or DOCX) and pastes a job
#      description into the form.
#   2. We extract the resume text, send it + the JD to the Groq LLM,
#      and return the ATS analysis results.
#   3. The response includes `resume_text` so the frontend can hold
#      onto it for the next step (/generate-resume) without re-uploading.

@app.post("/analyze")
async def analyze(
    resume: UploadFile = File(..., description="PDF or DOCX resume file"),
    job_description: str = Form(..., description="Target job description"),
):
    try:
        # --- Step 1: Read the uploaded file ---
        file_bytes = await resume.read()
        filename = resume.filename or "resume.pdf"

        # --- Step 2: Extract plain text from the resume ---
        # extract_resume_text() raises ValueError for unsupported formats
        # or unreadable files, which we catch below.
        resume_text = extract_resume_text(filename, file_bytes)

        # --- Step 3: Send to Groq for ATS analysis ---
        # analyze_resume() raises RuntimeError if the LLM call fails.
        analysis = analyze_resume(resume_text, job_description)

        # --- Step 4: Return the analysis + extracted text ---
        # We include resume_text in the response so the frontend can
        # pass it back when requesting the tailored PDF, avoiding a
        # second file upload.
        return JSONResponse(
            status_code=200,
            content={
                "resume_text": resume_text,
                **analysis,
            },
        )

    except ValueError as e:
        # ValueError comes from resume_parser when the file format is
        # unsupported or the file is corrupt/unreadable.
        # HTTP 422 = Unprocessable Entity — the file was received but
        # we can't do anything useful with it.
        return JSONResponse(
            status_code=422,
            content={"detail": str(e)},
        )

    except RuntimeError as e:
        # RuntimeError comes from groq_service when the LLM API call
        # fails (network error, bad response, etc.).
        return JSONResponse(
            status_code=500,
            content={"detail": str(e)},
        )

    except Exception as e:
        # Catch-all for unexpected errors — log the real error server-side
        # but return a generic message to the client.
        print(f"[ERROR] Unexpected error in /analyze: {e}")
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected error occurred while analysing the resume."},
        )


# ===================================================================
# POST /generate-resume
# ===================================================================
# This is the second step in the user flow:
#   1. After reviewing the ATS analysis, the user picks which bullet
#      improvements to accept.
#   2. The frontend sends the original resume text, accepted changes,
#      and the job description as a JSON body.
#   3. We call the LLM to produce a tailored plain-text resume, convert
#      it to a PDF, and stream the PDF file back as a download.

@app.post("/generate-resume")
async def generate_resume(request: GenerateResumeRequest, background_tasks: BackgroundTasks):
    try:
        # --- Step 1: Generate the tailored resume text via LLM ---
        # generate_tailored_resume() returns plain text with ALL CAPS
        # section headers (SUMMARY, SKILLS, EXPERIENCE, …).
        # It raises RuntimeError if the LLM call fails.
        tailored_text = generate_tailored_resume(
            original_resume_text=request.original_resume_text,
            accepted_changes=[
                # Convert Pydantic models to plain dicts so groq_service
                # receives simple {"original": ..., "new": ...} objects.
                change.model_dump()
                for change in request.accepted_changes
            ],
            job_description=request.job_description,
        )

        # --- Step 2: Convert the plain text to an ATS-friendly PDF ---
        # We use a named temp file so the PDF lives on disk long enough
        # for FastAPI's FileResponse to read and stream it.
        # delete=False is required because FileResponse reads the file
        # *after* this function returns — if the file were auto-deleted
        # when the `with` block exits, the response would fail.
        tmp = tempfile.NamedTemporaryFile(
            suffix=".pdf",
            delete=False,
        )
        tmp_path = tmp.name
        tmp.close()  # Close the handle so reportlab can write to it

        # generate_resume_pdf() raises ValueError if the text is empty
        # or unparseable.
        generate_resume_pdf(tailored_text, tmp_path)

        # Register background task to remove the temp file after response is sent
        background_tasks.add_task(os.remove, tmp_path)

        # --- Step 3: Return the PDF as a downloadable file ---
        # FileResponse streams the file to the client with the correct
        # Content-Type header.  The `filename` kwarg sets the
        # Content-Disposition header so the browser suggests
        # "tailored_resume.pdf" as the download name.
        return FileResponse(
            path=tmp_path,
            media_type="application/pdf",
            filename="tailored_resume.pdf",
            background=background_tasks,
        )

    except ValueError as e:
        # ValueError from pdf_generator if the tailored text is empty
        # or couldn't be parsed into sections.
        return JSONResponse(
            status_code=422,
            content={"detail": str(e)},
        )

    except RuntimeError as e:
        # RuntimeError from groq_service if the LLM API call fails.
        return JSONResponse(
            status_code=500,
            content={"detail": str(e)},
        )

    except Exception as e:
        print(f"[ERROR] Unexpected error in /generate-resume: {e}")
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected error occurred while generating the resume PDF."},
        )


# ===================================================================
# POST /generate-cover-letter
# ===================================================================
# This endpoint generates a tailored cover letter based on the candidate's
# resume and the target job description. The tone can be customized by the user.

@app.post("/generate-cover-letter")
async def generate_cover_letter_endpoint(request: CoverLetterRequest):
    try:
        # Call cover_letter_service to generate the text
        cover_letter = generate_cover_letter(
            resume_text=request.resume_text,
            job_description=request.job_description,
            tone=request.tone,
        )

        return JSONResponse(
            status_code=200,
            content={"cover_letter": cover_letter},
        )

    except RuntimeError as e:
        # Catch and return rate limits or API failures
        return JSONResponse(
            status_code=500,
            content={"detail": str(e)},
        )

    except Exception as e:
        print(f"[ERROR] Unexpected error in /generate-cover-letter: {e}")
        return JSONResponse(
            status_code=500,
            content={"detail": "An unexpected error occurred while generating the cover letter."},
        )