import sys
import os

# Ensure we can import from the roadmap_generator folder
sys.path.append(os.path.dirname(__file__))

from project_service import generate_project_boilerplate
from dotenv import load_dotenv

load_dotenv(override=True)

test_idea = {
    "title": "Task Manager",
    "tech_stack": ["React", "Node", "MongoDB"],
    "description": "A simple fullstack task manager"
}

print("Invoking generate_project_boilerplate...")
try:
    result = generate_project_boilerplate(test_idea)
    print("SUCCESS! File tree generated:")
    with open("test_output.json", "w") as f:
        import json
        json.dump(result, f, indent=2)
except Exception as e:
    print(f"FAILED: {e}")
