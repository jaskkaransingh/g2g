import random
from langchain_groq import ChatGroq
from json_utils import extract_json

llm = ChatGroq(model="llama-3.1-8b-instant", temperature=0.7, max_tokens=8000)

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
    Generates 10 MCQ questions on the given topic using Groq.
    Returns: { "questions": [{ "question", "options": ["A..","B..","C..","D.."], "correct_answer": "A.." }] }
    """
    try:
        lang_keywords = ["python", "javascript", "typescript", "c++", "java", "c#", "go", "rust", "ruby", "php", "sql", "swift", "kotlin", "c language", "react", "node"]
        is_lang = any(kw in (topic or "").lower() for kw in lang_keywords)
        
        coding_guidelines = ""
        if is_lang:
            coding_guidelines = """
CRITICAL LANGUAGE REQUIREMENT:
At least 5 of the 10 questions MUST be CODING OUTPUT PREDICTION questions containing short code snippets formatted in markdown code blocks.
Example format:
"What is the output of the following snippet?\\n```python\\nx = [1, 2, 3]\\nprint(x[::-1])\\n```"
Options should list possible outputs or syntax errors."""

        seed_val = random.randint(100000, 999999)
        prompt = f"""You are an expert technical interviewer and educator.

Generate a FRESH, UNIQUE set of exactly 10 multiple-choice quiz questions to test a user's knowledge on: "{topic}" (Unique Test Seed #{seed_val}).
{coding_guidelines}

RULES:
1. Questions must test practical, real-world understanding — not trivia. Every test generation must have different questions.
2. Each question has exactly 4 options labelled as the full answer text (not "A", "B", etc.).
3. The "correct_answer" field must be the EXACT text of the correct option (copy it verbatim).
4. Vary difficulty: 3 easy, 4 medium, 3 hard questions.
5. Return ONLY raw JSON. No markdown, no explanation, no extra text.

FORMAT:
{{
  "questions": [
    {{
      "question": "What does...",
      "options": ["First option text", "Second option text", "Third option text", "Fourth option text"],
      "correct_answer": "First option text"
    }}
  ]
}}"""

        response = llm.invoke(prompt)
        data = extract_json(response.content)
        qs = data.get("questions", []) if isinstance(data, dict) else []
        if len(qs) > 0:
            return {"questions": shuffle_questions(qs)}
        return generate_fallback_test_questions(topic)
    except Exception as e:
        print(f"Generate test questions LLM error: {e}. Using fallback.")
        return generate_fallback_test_questions(topic)
