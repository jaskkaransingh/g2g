from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import os
import shutil
from dotenv import load_dotenv
from loaders import RepoLoader
from rag_pipeline import RAGPipeline
from chains import get_qa_chain
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

app = FastAPI(title="GitHub Repository RAG Assistant")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global state for the RAG system
rag_pipeline = RAGPipeline()
current_vector_store = None
qa_chain = None

class IngestRequest(BaseModel):
    repo_url: str

class AskRequest(BaseModel):
    question: str

@app.post("/ingest")
async def ingest_repo(request: IngestRequest):
    global current_vector_store, qa_chain
    print(f"--- INGESTION START: {request.repo_url} ---")
    
    loader = RepoLoader(request.repo_url)
    try:
        print("Cloning repo...")
        temp_dir = loader.clone_repo()
        print("Loading code...")
        documents = loader.load_code()
        
        if not documents:
            print("No documents found!")
            raise HTTPException(status_code=400, detail="No source code files found in the repository.")
        
        print("Processing documents (Embedding & FAISS)...")
        current_vector_store = rag_pipeline.process_documents(documents)
        print("Building QA chain...")
        qa_chain = get_qa_chain(current_vector_store)
        
        # Cleanup cloned repo (non-blocking)
        try:
            print("Cleaning up repo loader...")
            loader.cleanup()
        except Exception as cleanup_error:
            print(f"Cleanup warning: {cleanup_error}")
        
        print(f"--- INGESTION SUCCESS ---")
        return {"message": f"Successfully ingested {len(documents)} files from {request.repo_url}"}
    
    except Exception as e:
        print(f"!!! INGESTION ERROR !!! -> {e}")
        loader.cleanup()
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/ask")
async def ask_question(request: AskRequest):
    global qa_chain
    
    if not qa_chain:
        raise HTTPException(status_code=400, detail="No repository ingested yet. Please call /ingest first.")
    
    try:
        response = qa_chain.invoke({"query": request.question})
        return {
            "answer": response["result"],
            "sources": [doc.metadata.get("source") for doc in response["source_documents"]]
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

import tempfile
import asyncio

class PistonFile(BaseModel):
    name: str
    content: str

class PistonExecuteRequest(BaseModel):
    language: str
    version: str
    files: list[PistonFile]

@app.post("/api/piston/execute")
async def execute_code(request: PistonExecuteRequest):
    # This is a local mock of the Piston API since the public API is now whitelist-only.
    lang = request.language
    if not request.files:
        raise HTTPException(status_code=400, detail="No files provided")
    code = request.files[0].content
    
    run_result = {"stdout": "", "stderr": "", "code": 0, "output": ""}
    compile_result = None
    
    with tempfile.TemporaryDirectory() as temp_dir:
        file_path = os.path.join(temp_dir, request.files[0].name)
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(code)
            
        import sys
        import shutil
        cmd = []
        if lang == "python":
            cmd = [sys.executable, file_path]
        elif lang == "javascript":
            node_path = shutil.which("node") or "node"
            cmd = [node_path, file_path]
        elif lang == "java":
            javac_path = shutil.which("javac") or "javac"
            compile_cmd = [javac_path, file_path]
            try:
                proc = await asyncio.create_subprocess_exec(
                    *compile_cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE, cwd=temp_dir
                )
                stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=5.0)
                if proc.returncode != 0:
                    compile_result = {"code": proc.returncode, "output": stderr.decode('utf-8'), "stderr": stderr.decode('utf-8')}
                    return {"language": lang, "version": request.version, "compile": compile_result, "run": run_result}
            except Exception as e:
                compile_result = {"code": 1, "output": str(e), "stderr": str(e)}
                return {"language": lang, "version": request.version, "compile": compile_result, "run": run_result}
            cmd = [shutil.which("java") or "java", request.files[0].name.replace(".java", "")]
        elif lang == "c++":
            out_file = os.path.join(temp_dir, "a.exe" if os.name == "nt" else "a.out")
            gpp_path = shutil.which("g++") or "g++"
            compile_cmd = [gpp_path, file_path, "-o", out_file]
            try:
                proc = await asyncio.create_subprocess_exec(
                    *compile_cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.PIPE, cwd=temp_dir
                )
                stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=5.0)
                if proc.returncode != 0:
                    compile_result = {"code": proc.returncode, "output": stderr.decode('utf-8'), "stderr": stderr.decode('utf-8')}
                    return {"language": lang, "version": request.version, "compile": compile_result, "run": run_result}
            except Exception as e:
                compile_result = {"code": 1, "output": str(e), "stderr": str(e)}
                return {"language": lang, "version": request.version, "compile": compile_result, "run": run_result}
            cmd = [out_file]
        else:
            node_path = shutil.which("node") or "node"
            cmd = [node_path, file_path] # default to node
            
        if cmd:
            try:
                proc = await asyncio.create_subprocess_exec(
                    *cmd,
                    stdout=asyncio.subprocess.PIPE,
                    stderr=asyncio.subprocess.PIPE,
                    cwd=temp_dir
                )
                stdout, stderr = await asyncio.wait_for(proc.communicate(), timeout=5.0)
                
                run_result["stdout"] = stdout.decode('utf-8')
                run_result["stderr"] = stderr.decode('utf-8')
                run_result["code"] = proc.returncode
                run_result["output"] = run_result["stdout"] + run_result["stderr"]
            except asyncio.TimeoutError:
                proc.kill()
                run_result["stderr"] = "Execution timed out (5s limit)"
                run_result["code"] = 124
            except Exception as e:
                run_result["stderr"] = str(e)
                run_result["code"] = 1
                
    return {
        "language": lang,
        "version": request.version,
        "run": run_result
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8002)
