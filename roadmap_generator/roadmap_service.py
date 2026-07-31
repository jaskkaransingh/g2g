import urllib.parse
from document_content_service import get_document_chunks
from langchain_groq import ChatGroq
from json_utils import extract_json
from typing import Dict

llm = ChatGroq(
    model="llama-3.1-8b-instant",
    temperature=0.2,
    max_tokens=8000,
    model_kwargs={"response_format": {"type": "json_object"}}
)


def compress_syllabus(text: str) -> str:
    prompt = f"""
You are extracting syllabus structure.

From the text below, keep ONLY:
- Module names
- Unit titles
- Topic lists

Remove:
- Descriptions
- Assessment rules
- Repetitions

Return clean bullet-style text.

Text:
{text}
"""
    return llm.invoke(prompt).content.strip()


def generate_fallback_roadmap(topic: str) -> dict:
    title = topic.strip().title() if topic else "Mastering Technical Engineering"
    encoded = urllib.parse.quote(topic or "Engineering")
    return {
        "title": f"Complete 4-Week Roadmap: {title}",
        "weeks": [
            {
                "week_number": 1,
                "focus": f"Week 1: Core Fundamentals & Environment Setup for {title}",
                "checkpoints": [
                    {
                        "id": "w1-1",
                        "title": f"Core Concepts & Architecture of {title}",
                        "description": f"Understand the foundational theory, core terminology, and underlying architecture of {title}.",
                        "youtube_links": [
                            {"title": f"{title} Complete Beginner Guide", "url": f"https://www.youtube.com/results?search_query={encoded}+crash+course"},
                            {"title": f"Architecture & Principles of {title}", "url": f"https://www.youtube.com/results?search_query={encoded}+architecture+explained"}
                        ],
                        "doc_links": [
                            {"title": f"Official Guide & Documentation for {title}", "url": f"https://www.google.com/search?q={encoded}+official+documentation"},
                            {"title": f"{title} Interactive Learning Roadmap", "url": "https://roadmap.sh"}
                        ]
                    },
                    {
                        "id": "w1-2",
                        "title": "Development Environment Setup & CLI Tools",
                        "description": "Install essential tools, configure IDE extensions, dependencies, and set up your local workspace.",
                        "youtube_links": [
                            {"title": "Environment Setup & Workspace Tutorial", "url": f"https://www.youtube.com/results?search_query={encoded}+setup+tutorial"},
                            {"title": "Best Tools & Workflow Tips", "url": f"https://www.youtube.com/results?search_query=best+tools+for+{encoded}"}
                        ],
                        "doc_links": [
                            {"title": "Getting Started Quickstart Guide", "url": f"https://www.google.com/search?q={encoded}+getting+started+tutorial"},
                            {"title": "Tooling & Command Reference", "url": "https://devdocs.io"}
                        ]
                    },
                    {
                        "id": "w1-3",
                        "title": "Building Your First Starter Project",
                        "description": "Write, run, and inspect your first practical implementation to verify your environment and understand syntax.",
                        "youtube_links": [
                            {"title": "Hands-On Starter Project", "url": f"https://www.youtube.com/results?search_query={encoded}+first+project+tutorial"},
                            {"title": "Code Walkthrough & Explanation", "url": f"https://www.youtube.com/results?search_query={encoded}+step+by+step+tutorial"}
                        ],
                        "doc_links": [
                            {"title": "Starter Code Repositories", "url": f"https://github.com/search?q={encoded}+starter+template"},
                            {"title": "Syntax & Core Cheat Sheet", "url": f"https://www.google.com/search?q={encoded}+cheat+sheet"}
                        ]
                    }
                ]
            },
            {
                "week_number": 2,
                "focus": f"Week 2: Intermediate Patterns, Architecture & Data Flow",
                "checkpoints": [
                    {
                        "id": "w2-1",
                        "title": "Data Modeling, State & Core Patterns",
                        "description": "Learn how data is structured, transformed, and shared across modular components in scalable systems.",
                        "youtube_links": [
                            {"title": f"Intermediate {title} Design Patterns", "url": f"https://www.youtube.com/results?search_query={encoded}+intermediate+tutorial"},
                            {"title": "Deep Dive into System Flow", "url": f"https://www.youtube.com/results?search_query={encoded}+deep+dive"}
                        ],
                        "doc_links": [
                            {"title": "Design Patterns Guide", "url": f"https://www.google.com/search?q={encoded}+design+patterns"},
                            {"title": "Architecture Handbook", "url": "https://refactoring.guru"}
                        ]
                    },
                    {
                        "id": "w2-2",
                        "title": "Networking, API Integration & Async Operations",
                        "description": "Integrate external APIs, handle asynchronous operations gracefully, and implement robust error recovery.",
                        "youtube_links": [
                            {"title": "API & Async Best Practices", "url": f"https://www.youtube.com/results?search_query={encoded}+API+integration"},
                            {"title": "Error Handling Masterclass", "url": f"https://www.youtube.com/results?search_query={encoded}+error+handling"}
                        ],
                        "doc_links": [
                            {"title": "Async & Networking Guide", "url": f"https://www.google.com/search?q={encoded}+async+tutorial"},
                            {"title": "API Reference Documentation", "url": "https://developer.mozilla.org"}
                        ]
                    }
                ]
            },
            {
                "week_number": 3,
                "focus": f"Week 3: Performance Optimization & Testing Strategies",
                "checkpoints": [
                    {
                        "id": "w3-1",
                        "title": "Performance Tuning & Profiling",
                        "description": "Identify bottlenecks, optimize resource usage, reduce latency, and follow best practices.",
                        "youtube_links": [
                            {"title": f"Advanced {title} Optimization", "url": f"https://www.youtube.com/results?search_query={encoded}+performance+optimization"},
                            {"title": "Production Performance Tips", "url": f"https://www.youtube.com/results?search_query={encoded}+production+tips"}
                        ],
                        "doc_links": [
                            {"title": "Performance Tuning Handbook", "url": f"https://www.google.com/search?q={encoded}+performance+guide"},
                            {"title": "Optimization Checklist", "url": f"https://www.google.com/search?q={encoded}+best+practices"}
                        ]
                    },
                    {
                        "id": "w3-2",
                        "title": "Automated Testing (Unit, Integration & E2E)",
                        "description": "Write comprehensive unit and integration tests to ensure system reliability and prevent regressions.",
                        "youtube_links": [
                            {"title": f"Testing {title} Applications", "url": f"https://www.youtube.com/results?search_query={encoded}+testing+tutorial"},
                            {"title": "TDD & Test Automation", "url": f"https://www.youtube.com/results?search_query={encoded}+automated+testing"}
                        ],
                        "doc_links": [
                            {"title": "Testing Best Practices Guide", "url": f"https://www.google.com/search?q={encoded}+testing+docs"},
                            {"title": "CI/CD Pipeline Reference", "url": "https://docs.github.com/en/actions"}
                        ]
                    }
                ]
            },
            {
                "week_number": 4,
                "focus": f"Week 4: Capstone Implementation & Production Deployment",
                "checkpoints": [
                    {
                        "id": "w4-1",
                        "title": "Portfolio Capstone Project Architecture",
                        "description": "Design and implement an end-to-end production-grade project incorporating all concepts learned in Weeks 1-3.",
                        "youtube_links": [
                            {"title": f"Full Capstone Project Walkthrough", "url": f"https://www.youtube.com/results?search_query=full+project+build+in+{encoded}"},
                            {"title": "Portfolio Architecture Guide", "url": f"https://www.youtube.com/results?search_query={encoded}+capstone+tutorial"}
                        ],
                        "doc_links": [
                            {"title": "Open Source Examples", "url": f"https://github.com/search?q={encoded}+production+project"},
                            {"title": "Deployment & Cloud Hosting Guide", "url": "https://vercel.com/docs"}
                        ]
                    },
                    {
                        "id": "w4-2",
                        "title": "Production Deployment & Observability",
                        "description": "Deploy your project to production infrastructure, configure logging, monitoring, and ongoing maintenance.",
                        "youtube_links": [
                            {"title": f"Deploying {title} to Production", "url": f"https://www.youtube.com/results?search_query=deploy+{encoded}+production"},
                            {"title": "Observability & Monitoring", "url": f"https://www.youtube.com/results?search_query={encoded}+monitoring+logging"}
                        ],
                        "doc_links": [
                            {"title": "Production Deployment Manual", "url": f"https://www.google.com/search?q={encoded}+deployment+guide"},
                            {"title": "DevOps Handbook", "url": "https://devdocs.io"}
                        ]
                    }
                ]
            }
        ]
    }


def generate_roadmap(user_input: str, document_id: str | dict | None = None) -> dict:
    # Normalize document_id
    if isinstance(document_id, dict):
        document_id = document_id.get("document_id")

    if document_id is not None and not isinstance(document_id, str):
        raise TypeError("document_id must be a string UUID")

    context = user_input

    if document_id:
        chunks = get_document_chunks(document_id, k=15)
        raw_context = "\n".join(chunks)
        syllabus_context = compress_syllabus(raw_context)
        if user_input:
            context = f"{syllabus_context}\nAdditional input: {user_input}"
        else:
            context = syllabus_context


    if not context.strip():
        raise ValueError("User input or document_id required")

    prompt = f"""
You are an expert curriculum designer and STEM educator.

Your task is to create a structured 1-MONTH LEARNING ROADMAP (4 weeks) 
based on the provided subject or document context.

The roadmap MUST be formatted as a chronological checklist of conceptual checkpoints,
designed so a student can tick off boxes as they progress day by day or concept by concept.

──────────
CORE RULES
──────────
1. Academic correctness is mandatory. Use standard terminology.
2. Structure exactly into 4 "weeks".
3. Each week must have a "focus" (a string summarizing the week's goal).
4. Each week must contain a list of 4-7 actionable "checkpoints".
5. Each checkpoint must have a "title", a brief "description", and resource links. DO NOT use double quotes inside any text values (use single quotes instead to avoid JSON parsing errors).
6. Provide exactly AT LEAST 2 "youtube_links" and AT LEAST 2 "doc_links" per checkpoint. These should be real or highly plausible search/resource URLs.
7. CRITICAL JSON RULE: NEVER use unescaped double quotes inside of string values. Use single quotes ('like this') instead of double quotes for any inner quotations or dialogue. 
8. The entire output must be STRICT JSON ONLY. Do NOT use markdown code blocks (e.g. no ```json). Return ONLY the raw JSON object. Ensure no trailing commas.

──────────
OUTPUT SCHEMA
──────────
{{
  "title": "<Main Subject Title>",
  "weeks": [
    {{
      "week_number": 1,
      "focus": "Week 1 Goal/Topic",
      "checkpoints": [
        {{
          "id": "w1-1",
          "title": "Checkpoint 1 Title",
          "description": "Actionable description of what to learn or do.",
          "youtube_links": [
            {{"title": "Video title 1", "url": "https://youtube.com/..."}},
            {{"title": "Video title 2", "url": "https://youtube.com/..."}}
          ],
          "doc_links": [
            {{"title": "Doc title 1", "url": "https://..."}},
            {{"title": "Doc title 2", "url": "https://..."}}
          ]
        }},
        ...
      ]
    }},
    ... // Must have exactly weeks 1-4
  ]
}}

──────────
INPUT CONTENT
──────────
{context}

Return ONLY the JSON.
"""

    try:
        response = llm.invoke(prompt.strip())
        roadmap = extract_json(response.content)

        if "title" not in roadmap or "weeks" not in roadmap:
            raise ValueError("Invalid roadmap schema returned by LLM")

        return roadmap
    except Exception as llm_err:
        print(f"Groq LLM error: {llm_err}. Using fallback roadmap generator.")
        return generate_fallback_roadmap(user_input)