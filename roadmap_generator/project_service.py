from langchain_groq import ChatGroq
from json_utils import extract_json
import os

# Initialize Groq LLM
llm = ChatGroq(
    model="llama-3.1-8b-instant",
    temperature=0.7, # Higher temperature for ideation
    max_tokens=8000
)

def generate_fallback_project_ideas(skills_context: str) -> dict:
    skills = [s.strip() for s in skills_context.split(',') if s.strip()]
    main_skill = skills[0] if skills else "JavaScript"
    return {
        "projects": [
            {
                "id": "proj-1",
                "title": f"AI-Powered {main_skill} Task Automator",
                "difficulty": "Beginner",
                "description": f"Build a clean command-line and web interface using {main_skill} that automates repetitive file organization and data processing tasks.",
                "tech_stack": [main_skill, "HTML5", "CSS3", "REST API"]
            },
            {
                "id": "proj-2",
                "title": "Real-Time Collaborative Code & Markdown Editor",
                "difficulty": "Intermediate",
                "description": "Develop a responsive browser-based editor with syntax highlighting, live preview, and collaborative room state sync.",
                "tech_stack": [main_skill, "React", "WebSockets", "Node.js"]
            },
            {
                "id": "proj-3",
                "title": "Full-Stack Analytics & Observability Dashboard",
                "difficulty": "Intermediate",
                "description": "Create an interactive metrics dashboard featuring real-time charting, customizable widgets, and exportable reports.",
                "tech_stack": [main_skill, "TypeScript", "Chart.js", "Express"]
            },
            {
                "id": "proj-4",
                "title": "Distributed RAG Knowledge Base Engine",
                "difficulty": "Advanced",
                "description": "Architect a full-stack document search and Q&A engine with vector search indexing and instant semantic retrieval.",
                "tech_stack": [main_skill, "FastAPI", "Vector DB", "Docker"]
            }
        ]
    }


def generate_fallback_project_boilerplate(project_idea: dict) -> dict:
    title = project_idea.get("title", "Project Boilerplate")
    tech_stack = ", ".join(project_idea.get("tech_stack", ["JavaScript", "HTML", "CSS"]))
    desc = project_idea.get("description", "Full-stack project starter template.")
    
    file_tree = [
        {
            "type": "folder",
            "name": "src",
            "children": [
                {
                    "type": "file",
                    "name": "index.js",
                    "content": f"// Core Entry Point for {title}\n// Tech Stack: {tech_stack}\n\nconsole.log('Initializing {title}...');\n"
                },
                {
                    "type": "file",
                    "name": "app.js",
                    "content": f"// Main Application Module\nexport class App {{\n    constructor() {{\n        this.appName = '{title}';\n    }}\n\n    init() {{\n        console.log(`${{this.appName}} initialized successfully.`);\n    }}\n}}\n"
                }
            ]
        },
        {
            "type": "file",
            "name": "package.json",
            "content": f'{{\n  "name": "{title.lower().replace(" ", "-")}",\n  "version": "1.0.0",\n  "description": "{desc}",\n  "main": "src/index.js",\n  "scripts": {{\n    "start": "node src/index.js"\n  }}\n}}\n'
        },
        {
            "type": "file",
            "name": "README.md",
            "content": f"# {title}\n\n## Description\n{desc}\n\n## Tech Stack\n{tech_stack}\n\n## Getting Started\n1. Run `npm install`\n2. Run `npm start`\n"
        }
    ]
    return {"fileTree": file_tree}


def generate_project_ideas(skills_context: str) -> dict:
    """
    Generates 3-5 project ideas based on the user's skills.
    Returns a strict JSON list of project concepts.
    """
    try:
        if not skills_context.strip():
            skills_context = "General Software Engineering"

        prompt = f"""
You are an expert Senior Developer and Career Mentor.
The user has the following skills:
{skills_context}

Create 4 exciting, modern, and resume-worthy project ideas that heavily utilize these specific skills. 
The projects should range from beginner-friendly to advanced.

RULES:
1. Return EXACTLY a JSON object with a "projects" array.
2. Each project must have an "id" (string), "title" (string), "difficulty" (string: Beginner, Intermediate, or Advanced), "description" (2-3 sentences), and an array of "tech_stack" (strings).
3. Do NOT use markdown blocks or conversational text. Return ONLY raw JSON.

FORMAT:
{{
  "projects": [
    {{
      "id": "proj-1",
      "title": "...",
      "difficulty": "...",
      "description": "...",
      "tech_stack": ["...", "..."]
    }}
  ]
}}
"""
        response = llm.invoke(prompt)
        return extract_json(response.content)
    except Exception as e:
        print(f"Project ideas generation LLM error: {e}. Using fallback.")
        return generate_fallback_project_ideas(skills_context)


def generate_project_boilerplate(project_idea: dict) -> dict:
    """
    Generates a structured file tree and boilerplate code for a specific project idea.
    """
    try:
        title = project_idea.get("title", "Project")
        tech_stack = ", ".join(project_idea.get("tech_stack", []))
        desc = project_idea.get("description", "")
        
        prompt = f"""
You are an expert Software Architect CLI tool.
The user wants to start a project called "{title}".
Tech Stack constraints: {tech_stack}
Project Description: {desc}

Generate a complete, minimal but functional boilerplate file structure for this application.
Provide structural folders and the essential starting entry files (e.g. package.json, main.py, index.js, vite.config.ts, depending on the stack).
Write the ACTUAL starter code for these files.

CRITICAL: You MUST include a README.md file in the root directory. This README.md MUST explicitly list the tech stack ({tech_stack}) and provide basic setup instructions.

RULES:
1. Return EXACTLY a JSON array of objects representing the file tree. 
2. Use this exact schema for every item in the array:
    - "type": "file" or "folder"
    - "name": string (the folder or file name)
    - "content": string (the full code content if it's a file, or empty string if it's a folder)
    - "children": array (an array of these exact same objects if it's a folder. If it's a file, leave it empty or exclude it.)
3. Do NOT use markdown blocks. Return ONLY raw JSON. Do not escape newlines artificially unless inside JSON strings.
4. Keep the boilerplate realistic but minimal (max 6-8 core files, plus the required README.md).

EXAMPLE FORMAT:
[
  {{
    "type": "folder",
    "name": "src",
    "children": [
      {{
        "type": "file",
        "name": "index.js",
        "content": "console.log('Hello World');"
      }}
    ]
  }},
  {{
    "type": "file",
    "name": "README.md",
    "content": "# Project Start"
  }}
]
"""

        llm_coder = ChatGroq(model="llama-3.1-8b-instant", temperature=0.1, max_tokens=8000)
        response = llm_coder.invoke(prompt)
        
        files_json = extract_json(response.content)
        return {"fileTree": files_json}
    except Exception as e:
        print(f"Project boilerplate generation LLM error: {e}. Using fallback.")
        return generate_fallback_project_boilerplate(project_idea)
