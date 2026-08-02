import os
import logging
import subprocess
import tempfile
import sys
from contextlib import asynccontextmanager
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional

# Setup logging
logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")

# Start preloading models at startup
from core.pdf_extractor import extract_text_from_pdf_bytes
from core.ats_scorer import ATSScorer
from models.llm_feedback import get_llm_feedback

scorer = None
llm = None

@asynccontextmanager
async def lifespan(app: FastAPI):
    global scorer, llm
    logging.info("Initializing ML models...")
    scorer = ATSScorer()
    llm = get_llm_feedback()
    logging.info("All models loaded successfully.")
    yield

app = FastAPI(title="HuggingFace ATS Microservice", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/analyze")
async def analyze_resume(
    file: UploadFile = File(...),
    jobDescription: Optional[str] = Form(None)
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")

    pdf_bytes = await file.read()
    
    # 1. Extract text
    resume_text = extract_text_from_pdf_bytes(pdf_bytes)
    if not resume_text:
        raise HTTPException(status_code=422, detail="Could not extract text from PDF")

    # 2. Score via Transformers
    jd = jobDescription or ""
    results = scorer.score(resume_text, jd)

    # 3. Generate LLM Feedback
    suggestions = llm.generate_suggestions(
        ats_score=results["overall_score"],
        missing_skills=results["missing_skills"],
        weaknesses=results["weaknesses"]
    )
    
    results["suggestions"] = suggestions
    
    return results


# --- Local Code Execution Endpoint -------------------------------------------
class RunCodeRequest(BaseModel):
    language: str   # "python" | "javascript" | "typescript" | "java" | "c++"
    code: str

LANGUAGE_CONFIG = {
    "python":     {"ext": "py",   "cmd": [sys.executable]},
    "javascript": {"ext": "js",   "cmd": ["node"]},
    "typescript": {"ext": "ts",   "cmd": ["ts-node"]},
    "java":       {"ext": "java", "cmd": None},   # handled specially
    "c++":        {"ext": "cpp",  "cmd": None},   # handled specially
}

@app.post("/api/run-code")
async def run_code(req: RunCodeRequest):
    lang = req.language.lower()
    if lang not in LANGUAGE_CONFIG:
        raise HTTPException(status_code=400, detail=f"Unsupported language: {lang}")

    config = LANGUAGE_CONFIG[lang]
    timeout = 10  # seconds

    try:
        with tempfile.TemporaryDirectory() as tmpdir:
            src_path = os.path.join(tmpdir, f"main.{config['ext']}")
            with open(src_path, "w", encoding="utf-8") as f:
                f.write(req.code)

            # Python / JavaScript / TypeScript
            if config["cmd"] is not None:
                result = subprocess.run(
                    config["cmd"] + [src_path],
                    capture_output=True, text=True, timeout=timeout, cwd=tmpdir
                )
                return {
                    "stdout": result.stdout,
                    "stderr": result.stderr,
                    "success": result.returncode == 0,
                }

            # Java
            elif lang == "java":
                compile_res = subprocess.run(
                    ["javac", src_path],
                    capture_output=True, text=True, timeout=timeout, cwd=tmpdir
                )
                if compile_res.returncode != 0:
                    return {"stdout": "", "stderr": compile_res.stderr, "success": False}
                run_res = subprocess.run(
                    ["java", "-cp", tmpdir, "Main"],
                    capture_output=True, text=True, timeout=timeout, cwd=tmpdir
                )
                return {
                    "stdout": run_res.stdout,
                    "stderr": run_res.stderr,
                    "success": run_res.returncode == 0,
                }

            # C++
            elif lang == "c++":
                out_path = os.path.join(tmpdir, "main.out")
                compile_res = subprocess.run(
                    ["g++", src_path, "-o", out_path],
                    capture_output=True, text=True, timeout=timeout, cwd=tmpdir
                )
                if compile_res.returncode != 0:
                    return {"stdout": "", "stderr": compile_res.stderr, "success": False}
                run_res = subprocess.run(
                    [out_path],
                    capture_output=True, text=True, timeout=timeout, cwd=tmpdir
                )
                return {
                    "stdout": run_res.stdout,
                    "stderr": run_res.stderr,
                    "success": run_res.returncode == 0,
                }

    except subprocess.TimeoutExpired:
        return JSONResponse(status_code=200, content={
            "stdout": "", "stderr": "Execution timed out (10s limit).", "success": False
        })
    except FileNotFoundError as e:
        return JSONResponse(status_code=200, content={
            "stdout": "", "stderr": f"Runtime not found on server: {e}", "success": False
        })
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
