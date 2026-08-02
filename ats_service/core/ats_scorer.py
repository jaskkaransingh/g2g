"""
Core logic for calculating the weighted ATS score.
Applies the 7-component formula as requested by the user.
"""

from __future__ import annotations
import logging
import re
from models.embedder import get_embedder
from models.reranker import get_reranker
from models.ner_extractor import get_ner_extractor

logger = logging.getLogger(__name__)

# The user's requested formula:
# Semantic similarity (35%)
# Skill match (25%)
# Experience match (15%)
# Education match (10%)
# Project relevance (5%)
# Certifications (5%)
# Resume formatting/readability (5%)
WEIGHTS = {
    "semantic": 0.35,
    "skills": 0.25,
    "experience": 0.15,
    "education": 0.10,
    "projects": 0.05,
    "certs": 0.05,
    "format": 0.05,
}

class ATSScorer:
    def __init__(self):
        self.embedder = get_embedder()
        self.reranker = get_reranker()
        self.ner = get_ner_extractor()

    def score(self, resume_text: str, job_description: str) -> dict:
        """
        Calculates the complete ATS score.
        If job_description is empty, evaluates the resume generically against standard SWE requirements.
        """
        # 1. Base entities extraction
        logger.info("Extracting NER entities...")
        entities_resume = self.ner.extract(resume_text)
        
        # Determine target skills
        if job_description.strip():
            entities_jd = self.ner.extract(job_description)
            target_skills = set(entities_jd.get("Skill", []) + 
                              entities_jd.get("Programming Language", []) + 
                              entities_jd.get("Framework", []) + 
                              entities_jd.get("Tool", []))
        else:
            # Fallback target skills for a generic SWE profile if no JD provided
            target_skills = {"Python", "JavaScript", "React", "Node.js", "SQL", "Git", "Docker", "AWS", "TypeScript", "REST APIs"}

        resume_skills = set(entities_resume.get("Skill", []) + 
                          entities_resume.get("Programming Language", []) + 
                          entities_resume.get("Framework", []) + 
                          entities_resume.get("Tool", []))

        # --- Component 1: Semantic similarity (35%) ---
        logger.info("Calculating semantic similarity...")
        if job_description.strip():
            semantic_score = self.embedder.pairwise_score(resume_text, job_description) * 100
        else:
            # Without a JD, semantic score is based on how much "engineering" vocabulary it has
            semantic_score = self.embedder.pairwise_score(resume_text, "Software Engineering, web development, scalable backend systems, algorithms, and full-stack applications.") * 100
            # boost slightly because the fallback target is short
            semantic_score = min(100.0, semantic_score * 1.5)

        # --- Component 2: Skill match (25%) ---
        matched_skills = resume_skills.intersection(target_skills)
        missing_skills = target_skills - resume_skills
        
        if target_skills:
            skill_score = (len(matched_skills) / len(target_skills)) * 100
        else:
            skill_score = 100.0 if len(resume_skills) > 5 else len(resume_skills) * 15.0
        
        skill_score = min(100.0, skill_score)

        # --- Component 3: Experience match (15%) ---
        # Look for duration entities or year mentions
        has_experience = len(entities_resume.get("Job Title", [])) > 0 or len(entities_resume.get("Company", [])) > 0
        if job_description.strip():
            # Rerank resume text against "experience" requirement
            exp_score = self.reranker.score_pair("professional work experience and job history", resume_text)
        else:
            exp_score = 85.0 if has_experience else 30.0

        # --- Component 4: Education match (10%) ---
        has_edu = len(entities_resume.get("University", [])) > 0 or len(entities_resume.get("Degree", [])) > 0
        edu_score = 100.0 if has_edu else (50.0 if "bachelor" in resume_text.lower() else 0.0)

        # --- Component 5: Project relevance (5%) ---
        if job_description.strip():
            proj_score = self.reranker.score_pair(job_description, "Projects: " + resume_text)
        else:
            proj_score = 80.0 if "project" in resume_text.lower() else 20.0

        # --- Component 6: Certifications (5%) ---
        has_cert = len(entities_resume.get("Certification", [])) > 0 or "certificat" in resume_text.lower()
        cert_score = 100.0 if has_cert else 0.0

        # --- Component 7: Format / Readability (5%) ---
        # Very rough heuristic: length, structure, lack of weird spacing
        words = len(resume_text.split())
        format_score = 100.0
        if words < 100: format_score -= 50
        if words > 1500: format_score -= 30
        
        lines = resume_text.split('\n')
        bullets = sum(1 for l in lines if l.strip().startswith(('•', '-', '*')))
        if bullets < 5: format_score -= 20

        format_score = max(0.0, format_score)

        # --- Final Calculation ---
        total_score = (
            semantic_score * WEIGHTS["semantic"] +
            skill_score * WEIGHTS["skills"] +
            exp_score * WEIGHTS["experience"] +
            edu_score * WEIGHTS["education"] +
            proj_score * WEIGHTS["projects"] +
            cert_score * WEIGHTS["certs"] +
            format_score * WEIGHTS["format"]
        )

        weaknesses = []
        if skill_score < 50: weaknesses.append("Lacking key targeted skills")
        if exp_score < 50: weaknesses.append("Experience section does not closely match requirements")
        if not has_edu: weaknesses.append("Missing explicit education or degree details")
        if not has_cert: weaknesses.append("No certifications detected")
        if format_score < 70: weaknesses.append("Formatting may be dense or lacking bulleted structure")

        return {
            "overall_score": round(total_score),
            "breakdown": {
                "semantic_match": round(semantic_score),
                "skill_match": round(skill_score),
                "experience_match": round(exp_score),
                "education_match": round(edu_score),
                "project_relevance": round(proj_score),
                "certifications": round(cert_score),
                "formatting": round(format_score)
            },
            "skills_found": sorted(list(resume_skills)),
            "missing_skills": sorted(list(missing_skills)),
            "weaknesses": weaknesses
        }
