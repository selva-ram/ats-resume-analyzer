# ATS Resume Optimizer

ATS Resume Optimizer is a powerful web application that evaluates how well your resume matches a target job description. It extracts text from your PDF or DOCX resume, identifies missing keywords, analyzes weak bullet points with AI-driven improvement recommendations, and allows you to download a fully optimized, ATS-friendly tailored PDF resume.

---

## What You Need Before Starting

Before setting up the tool, make sure you have the following installed and ready:

1. **Python 3.10 or higher**: Required to run the backend server.
2. **Node.js 18 or higher**: Required to run the frontend interface.
3. **A free Groq API Key**: 
   - Go to [console.groq.com](https://console.groq.com/) and sign up.
   - Click on **API Keys** in the sidebar.
   - Click **Create API Key**, give it a name, and copy the key. (The Groq API has a generous free tier).

---

## Setup Instructions

Follow these step-by-step instructions to get the application running on your machine:

### Part 1: Start the Backend Server

1. **Open your terminal or PowerShell** and navigate to the backend folder:
   ```bash
   cd resume-ats-tool\backend
   ```

2. **Create a virtual environment** to keep dependencies isolated:
   ```bash
   python -m venv venv
   ```

3. **Activate the virtual environment**:
   - **Windows (PowerShell)**:
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   - **Mac/Linux**:
     ```bash
     source venv/bin/activate
     ```

4. **Install Python dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

5. **Create your environment configuration file** by copying the template:
   - **Windows**:
     ```cmd
     copy .env.example .env
     ```
   - **Mac/Linux**:
     ```bash
     cp .env.example .env
     ```

6. **Open the newly created `.env` file** in any text editor and replace the placeholder value with your actual Groq API key:
   ```env
   GROQ_API_KEY=your_actual_groq_api_key_here
   ```

7. **Start the backend server**:
   ```bash
   uvicorn main:app --reload
   ```
   *(Keep this terminal window open. The backend runs on http://127.0.0.1:8000).*

---

### Part 2: Start the Frontend Interface

8. **Open a NEW terminal/PowerShell window**, and navigate to the frontend folder:
   ```bash
   cd resume-ats-tool\frontend
   ```

9. **Install the frontend dependencies**:
   ```bash
   npm install
   ```

10. **Start the frontend application**:
    ```bash
    npm run dev
    ```

11. **Open your web browser** and go to:
    ```
    http://localhost:5173
    ```

---

## How to Use the Tool

1. **Upload your resume**: Drag & drop or click to browse and upload your current resume in PDF (`.pdf`) or Word (`.docx`) format.
2. **Paste the job description**: Copy and paste the full job description of the position you are targeting.
3. **Click "Analyze Resume"**: The AI will parse your resume, compare it to the job description, and generate an ATS match score.
4. **Review the analysis**: 
   - Check your overall **ATS Match Score**.
   - See which **matched keywords** were found and which **missing keywords** you should add.
   - Look at the identified **weak bullet points**, including the specific issue and suggested improvements.
5. **Refine and accept changes**: Edit any suggested improvements directly in the textboxes if needed, and click **Accept Change** on the ones you want to apply.
6. **Generate optimized resume**: Click **Generate Tailored Resume PDF** to instantly download your newly optimized, ATS-compliant resume as a PDF.
7. **Create a Cover Letter (Optional)**: Click **Generate Cover Letter**, choose a tone (Professional, Enthusiastic, or Concise), and copy the tailored cover letter to your clipboard.

---

## Troubleshooting

### "Backend not connecting"
Make sure the backend terminal is running `uvicorn main:app --reload` on port 8000. If you closed the window, open it and run the command again under your active virtual environment.

### "Invalid API key error"
Double-check your `backend/.env` file. Ensure that the key starts with `gsk_` and there are no accidental spaces, quotes, or line breaks around the key.

### "File upload error"
Verify that your resume file is in either `.pdf` or `.docx` format and is under 5MB in size. Other formats (like TXT or pages) are not supported.

### "No text extracted from PDF"
Your PDF might be image-based or scanned (containing only picture data instead of selectable text). Try converting it to a text-based format or upload a `.docx` version.

---

*Note: This tool runs entirely on your local machine. Your resume data is sent directly to Groq's secure API for analysis and is never stored on external databases or shared.*
