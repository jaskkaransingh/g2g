import random
import os
import urllib.request
import json
from langchain_groq import ChatGroq
from json_utils import extract_json

# Free-tier Groq limit: 6000 TPM — keep well under with max_tokens=2048
llm = ChatGroq(model="llama-3.1-8b-instant", temperature=0.7, max_tokens=2048)

def shuffle_questions(questions: list) -> list:
    shuffled = []
    for q in questions:
        opts = list(q.get("options", []))
        random.shuffle(opts)
        shuffled.append({
            "question": q.get("question"),
            "options": opts,
            "correct_answer": q.get("correct_answer")
        })
    random.shuffle(shuffled)
    return shuffled

def generate_fallback_test_questions(topic: str) -> dict:
    t = topic or "Software Engineering"
    questions = [
        {
            "question": f"Which principle is core to writing clean, maintainable code in {t}?",
            "options": [
                "Single Responsibility Principle (DRY/SOLID)",
                "Duplicating code across modules for speed",
                "Avoiding automated testing to save time",
                "Hardcoding configuration values directly in code"
            ],
            "correct_answer": "Single Responsibility Principle (DRY/SOLID)"
        },
        {
            "question": f"When handling async operations or network requests in {t}, what is best practice?",
            "options": [
                "Using try/catch blocks or structured error callbacks",
                "Ignoring errors and assuming requests always succeed",
                "Blocking the main thread indefinitely until response arrives",
                "Disabling timeouts on production services"
            ],
            "correct_answer": "Using try/catch blocks or structured error callbacks"
        },
        {
            "question": f"How should sensitive application credentials or API keys be managed in a {t} project?",
            "options": [
                "Stored in environment variables outside source control",
                "Committed directly into public Git repositories",
                "Sent in plain text over HTTP query parameters",
                "Hardcoded inside client-side JavaScript bundles"
            ],
            "correct_answer": "Stored in environment variables outside source control"
        },
        {
            "question": f"What is the primary benefit of writing unit tests for {t} functions?",
            "options": [
                "Validating business logic and preventing regression bugs",
                "Eliminating the need for code reviews",
                "Ensuring code executes 10 times faster",
                "Bypassing compiler syntax checks"
            ],
            "correct_answer": "Validating business logic and preventing regression bugs"
        },
        {
            "question": f"Which strategy best improves query or data processing performance in {t} applications?",
            "options": [
                "Using indexing, caching, and efficient data structures",
                "Loading entire databases into client memory at once",
                "Disabling garbage collection or memory cleanup",
                "Executing synchronous nested loops for all lookups"
            ],
            "correct_answer": "Using indexing, caching, and efficient data structures"
        },
        {
            "question": f"How do you ensure proper version control workflow when developing a new {t} feature?",
            "options": [
                "Creating dedicated feature branches and using pull requests",
                "Pushing directly and forcefully to the main production branch",
                "Never committing code until release day",
                "Emailing zip files of code to team members"
            ],
            "correct_answer": "Creating dedicated feature branches and using pull requests"
        },
        {
            "question": f"What is the recommended approach for debugging complex issues in {t}?",
            "options": [
                "Using structured logging, breakpoints, and diagnostic profilers",
                "Randomly changing variables until the error goes away",
                "Deleting error handling blocks so warnings disappear",
                "Restarting servers without inspecting stack traces"
            ],
            "correct_answer": "Using structured logging, breakpoints, and diagnostic profilers"
        },
        {
            "question": f"In {t}, what role does Continuous Integration / Continuous Deployment (CI/CD) play?",
            "options": [
                "Automating testing, linting, and deployment pipelines",
                "Preventing developers from running tests locally",
                "Replacing the operating system kernel",
                "Manually copying files to production via FTP"
            ],
            "correct_answer": "Automating testing, linting, and deployment pipelines"
        },
        {
            "question": f"Which security measure is critical when accepting user input in {t} apps?",
            "options": [
                "Sanitizing and validating all input before processing or querying",
                "Trusting client-side validation as sufficient defense",
                "Concatenating raw user strings into SQL queries",
                "Disabling HTTPS encryption on submission endpoints"
            ],
            "correct_answer": "Sanitizing and validating all input before processing or querying"
        },
        {
            "question": f"What is the most effective way to scale a high-traffic {t} service horizontally?",
            "options": [
                "Deploying stateless instances behind a load balancer",
                "Storing user session state exclusively on one local disk",
                "Running a single monolithic process without replication",
                "Disabling network connection pooling"
            ],
            "correct_answer": "Deploying stateless instances behind a load balancer"
        }
    ]
    return {"questions": shuffle_questions(questions)}

def generate_test_questions(topic: str) -> dict:
    """
    Generates 10 MCQ questions on the given topic using Groq + optional Tavily context.
    Falls back to the built-in question bank if any remote call fails.
    Returns: { "questions": [{ "question", "options": [...], "correct_answer": "..." }] }
    """
    # ── Step 1: Try to get a small web-search snippet for freshness ──────────
    web_context = ""
    tavily_key = os.getenv("TAVILY_API_KEY")
    if tavily_key:
        try:
            url = "https://api.tavily.com/search"
            payload = json.dumps({
                "api_key": tavily_key,
                "query": f"{topic} advanced concepts interview questions",
                "max_results": 2,
                "include_answer": False
            }).encode("utf-8")
            req = urllib.request.Request(
                url, data=payload, headers={"Content-Type": "application/json"}
            )
            with urllib.request.urlopen(req, timeout=5) as response:
                res_data = json.loads(response.read().decode())
                results = res_data.get("results", [])
                # Trim each snippet to 300 chars to stay well within token budget
                for i, r in enumerate(results[:2]):
                    snippet = (r.get("content") or "")[:300]
                    web_context += f"[Source {i+1}]: {r.get('title', '')}\n{snippet}\n\n"
        except Exception as e:
            print(f"Tavily search skipped (non-fatal): {e}")
            web_context = ""

    # ── Step 2: Build a compact prompt ───────────────────────────────────────
    lang_keywords = [
        "python", "javascript", "typescript", "c++", "java", "c#",
        "go", "rust", "ruby", "php", "sql", "swift", "kotlin", "react", "node"
    ]
    is_lang = any(kw in (topic or "").lower() for kw in lang_keywords)

    coding_guidelines = ""
    if is_lang:
        coding_guidelines = (
            "\nAt least 3 questions MUST be code-output prediction questions "
            "with a short snippet in a markdown code block."
        )

    seed_val = random.randint(100000, 999999)
    context_block = f"\nWeb context (optional reference):\n{web_context}" if web_context else ""

    prompt = f"""You are an expert technical interviewer. Generate exactly 10 unique MCQ questions on: "{topic}" (seed #{seed_val}).{context_block}{coding_guidelines}

Rules:
1. Practical, real-world questions — vary difficulty (3 easy, 4 medium, 3 hard).
2. Each question has exactly 4 options (full answer text, not A/B/C/D).
3. "correct_answer" must be the EXACT text of one of the options.
4. Return ONLY raw JSON — no markdown fences, no explanation.

Format:
{{"questions":[{{"question":"...","options":["...","...","...","..."],"correct_answer":"..."}}]}}"""

    # ── Step 3: Call LLM, fall back to built-ins if anything goes wrong ───────
    try:
        response = llm.invoke(prompt)
        data = extract_json(response.content)
        qs = data.get("questions", []) if isinstance(data, dict) else []
        if len(qs) >= 5:
            return {"questions": shuffle_questions(qs)}
        print("LLM returned too few questions — using fallback bank.")
    except Exception as e:
        print(f"LLM question generation failed (non-fatal): {e}")

    return generate_fallback_test_questions(topic)
