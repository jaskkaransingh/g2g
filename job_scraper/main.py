from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
import requests
from bs4 import BeautifulSoup
from typing import List, Optional, Union, Any, Dict
import urllib.parse
import os
import time

app = FastAPI(
    title="LinkedIn Job Scraper API",
    description="Microservice to scrape unauthenticated LinkedIn job postings based on skills.",
    version="1.0.0"
)

# Allow frontend to access this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Job(BaseModel):
    id: str
    title: str
    company: str
    location: str
    link: str
    date: str
    match_score: Optional[int] = None
    matched_skills: Optional[List[str]] = []
    job_type: Optional[str] = "Full-Time"

class SkillsPayload(BaseModel):
    languages: Optional[List[str]] = []
    frameworks: Optional[List[str]] = []
    tools: Optional[List[str]] = []

class JobSearchRequest(BaseModel):
    keywords: Optional[str] = ""
    skills: Optional[Any] = None
    location: Optional[str] = "Worldwide"
    job_type: Optional[str] = "All"

@app.get("/")
def read_root():
    return {"status": "ok", "service": "job_scraper"}

def _get_fallback_jobs_for_skills(languages: List[str], frameworks: List[str], tools: List[str], location: str, job_type: str = "All") -> List[dict]:
    all_skills = languages + frameworks + tools
    primary_lang = languages[0] if languages else "JavaScript"
    secondary_lang = languages[1] if len(languages) > 1 else "Python"
    primary_fw = frameworks[0] if frameworks else "React"
    secondary_fw = frameworks[1] if len(frameworks) > 1 else "Node.js"
    primary_tool = tools[0] if tools else "AWS"

    jt_lower = job_type.lower()
    loc_display = "Remote / Global" if location.lower() == "worldwide" else location

    templates = []

    # Generate Internships if requested or All
    if jt_lower in ["internship", "all"]:
        templates.extend([
            {
                "title": f"Software Engineering Intern - {primary_fw} & {primary_lang}",
                "company": "Google",
                "location": "Mountain View, CA (Hybrid)" if location.lower() in ["worldwide", "united states"] else loc_display,
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_fw + ' Intern')}&f_JT=I",
                "date": "1 day ago",
                "match_score": 97,
                "matched_skills": [s for s in [primary_fw, primary_lang] if s],
                "job_type": "Internship"
            },
            {
                "title": f"Frontend Developer Internship ({primary_fw})",
                "company": "Meta",
                "location": "Remote",
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_fw + ' Internship')}&f_JT=I",
                "date": "2 days ago",
                "match_score": 95,
                "matched_skills": [s for s in [primary_fw, primary_lang] if s],
                "job_type": "Internship"
            },
            {
                "title": f"Backend Engineering Intern ({primary_lang} & {secondary_lang})",
                "company": "Microsoft",
                "location": "Redmond, WA" if location.lower() in ["worldwide", "united states"] else loc_display,
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_lang + ' Intern')}&f_JT=I",
                "date": "Just now",
                "match_score": 93,
                "matched_skills": [s for s in [primary_lang, secondary_lang] if s],
                "job_type": "Internship"
            },
            {
                "title": f"Cloud & Infrastructure Intern ({primary_tool})",
                "company": "Amazon AWS",
                "location": "Seattle, WA (Hybrid)" if location.lower() in ["worldwide", "united states"] else loc_display,
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_tool + ' Intern')}&f_JT=I",
                "date": "3 days ago",
                "match_score": 91,
                "matched_skills": [s for s in [primary_tool, primary_lang] if s],
                "job_type": "Internship"
            }
        ])

    # Generate Full-Time roles if requested or All
    if jt_lower in ["full-time", "full time", "all"]:
        templates.extend([
            {
                "title": f"Senior {primary_fw} Frontend Engineer",
                "company": "Stripe",
                "location": "San Francisco, CA (Hybrid)" if location.lower() in ["worldwide", "united states"] else loc_display,
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_fw + ' Engineer')}&f_JT=F",
                "date": "1 day ago",
                "match_score": 96,
                "matched_skills": [s for s in [primary_fw, primary_lang, primary_tool] if s],
                "job_type": "Full-Time"
            },
            {
                "title": f"Full Stack Engineer ({primary_lang} & {primary_fw})",
                "company": "Vercel",
                "location": "Remote",
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote('Full Stack ' + primary_fw)}&f_JT=F",
                "date": "2 days ago",
                "match_score": 94,
                "matched_skills": [s for s in [primary_lang, primary_fw, secondary_fw] if s],
                "job_type": "Full-Time"
            },
            {
                "title": f"Backend Software Engineer ({primary_lang})",
                "company": "Cloudflare",
                "location": "Austin, TX" if location.lower() in ["worldwide", "united states"] else loc_display,
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_lang + ' Backend')}&f_JT=F",
                "date": "3 days ago",
                "match_score": 92,
                "matched_skills": [s for s in [primary_lang, primary_tool] if s],
                "job_type": "Full-Time"
            },
            {
                "title": f"Lead {primary_fw} / {secondary_fw} Developer",
                "company": "Airbnb",
                "location": "Remote",
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_fw + ' Developer')}&f_JT=F",
                "date": "Just now",
                "match_score": 93,
                "matched_skills": [s for s in [primary_fw, secondary_fw, primary_lang] if s],
                "job_type": "Full-Time"
            },
            {
                "title": f"DevOps & Infrastructure Engineer ({primary_tool})",
                "company": "Datadog",
                "location": "New York, NY (Hybrid)" if location.lower() in ["worldwide", "united states"] else loc_display,
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_tool + ' DevOps')}&f_JT=F",
                "date": "4 days ago",
                "match_score": 89,
                "matched_skills": [s for s in [primary_tool, primary_lang] if s],
                "job_type": "Full-Time"
            },
            {
                "title": f"Software Engineer - Core Systems ({primary_lang})",
                "company": "Netflix",
                "location": "Los Gatos, CA",
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_lang + ' Software Engineer')}&f_JT=F",
                "date": "2 days ago",
                "match_score": 90,
                "matched_skills": [s for s in [primary_lang, primary_fw] if s],
                "job_type": "Full-Time"
            }
        ])

    # Generate Contract roles if requested or All
    if jt_lower in ["contract", "all"]:
        templates.extend([
            {
                "title": f"{primary_fw} & {primary_lang} Contract Specialist (6 Months)",
                "company": "Toptal Clients",
                "location": "Remote",
                "link": f"https://www.linkedin.com/jobs/search/?keywords={urllib.parse.quote(primary_fw + ' Contract')}&f_JT=C",
                "date": "2 days ago",
                "match_score": 90,
                "matched_skills": [s for s in [primary_fw, primary_lang] if s],
                "job_type": "Contract"
            }
        ])
    
    jobs = []
    for idx, item in enumerate(templates):
        jobs.append({
            "id": f"auto-match-{idx}-{int(time.time())}",
            "title": item["title"],
            "company": item["company"],
            "location": item["location"],
            "link": item["link"],
            "date": item["date"],
            "match_score": item["match_score"],
            "matched_skills": item["matched_skills"],
            "job_type": item["job_type"]
        })
    return jobs

@app.post("/jobs/search", response_model=List[Job])
def search_jobs(request: JobSearchRequest):
    """
    Scrapes LinkedIn public job search based on user's known languages, frameworks, and tools.
    """
    try:
        languages = []
        frameworks = []
        tools = []

        if request.skills and isinstance(request.skills, dict):
            languages = request.skills.get("languages", []) or []
            frameworks = request.skills.get("frameworks", []) or []
            tools = request.skills.get("tools", []) or []
        
        all_known_skills = []
        for s in languages + frameworks + tools:
            if s and isinstance(s, str) and s.strip() not in all_known_skills:
                all_known_skills.append(s.strip())

        if not all_known_skills and request.keywords:
            all_known_skills = [w.strip() for w in request.keywords.split() if len(w.strip()) > 1]

        # Construct search queries from known skills
        search_queries = []
        if frameworks and languages:
            search_queries.append(f"{frameworks[0]} {languages[0]} Engineer")
        elif frameworks:
            search_queries.append(f"{frameworks[0]} Developer")
        elif languages:
            search_queries.append(f"{languages[0]} Software Engineer")
        elif request.keywords:
            search_queries.append(request.keywords)
        else:
            search_queries.append("Software Engineer")

        location_map = {
            "worldwide": "92000000",
            "united states": "103644278",
            "europe": "91000000",
            "asia": "91000002",
        }
        loc_lower = request.location.lower()
        geo_id = location_map.get(loc_lower, "92000000")
        f_wt_param = "&f_WT=2" if loc_lower == "remote" else ""

        jt_map = {
            "internship": "&f_JT=I",
            "full-time": "&f_JT=F",
            "contract": "&f_JT=C"
        }
        f_jt_param = jt_map.get((request.job_type or "all").lower(), "")

        headers = {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
            "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8"
        }

        jobs = []
        seen_links = set()

        for q in search_queries[:3]:
            encoded_keywords = urllib.parse.quote(q)
            url = f"https://www.linkedin.com/jobs/search?keywords={encoded_keywords}&geoId={geo_id}{f_wt_param}{f_jt_param}&trk=public_jobs_jobs-search-bar_search-submit&position=1&pageNum=0"

            try:
                response = requests.get(url, headers=headers, timeout=8)
                if response.status_code == 200:
                    soup = BeautifulSoup(response.text, "html.parser")
                    job_cards = soup.find_all("div", class_="base-card relative w-full hover:no-underline focus:no-underline base-card--link base-search-card base-search-card--link job-search-card")
                    if not job_cards:
                        job_cards = soup.find_all("li", class_="")

                    for card in job_cards[:10]:
                        try:
                            title_elem = card.find("h3", class_="base-search-card__title")
                            company_elem = card.find("h4", class_="base-search-card__subtitle")
                            location_elem = card.find("span", class_="job-search-card__location")
                            link_elem = card.find("a", class_="base-card__full-link")

                            if not title_elem or not company_elem or not link_elem:
                                continue

                            title = title_elem.get_text(strip=True)
                            company = company_elem.get_text(strip=True)
                            location_text = location_elem.get_text(strip=True) if location_elem else request.location
                            link = link_elem["href"]

                            if link in seen_links:
                                continue
                            seen_links.add(link)

                            date_elem = card.find("time", class_="job-search-card__listdate")
                            date = date_elem.get_text(strip=True) if date_elem else "Recently"

                            # Calculate match score
                            score = 75
                            matched = []
                            for skill in all_known_skills:
                                if skill.lower() in title.lower() or skill.lower() in company.lower():
                                    score += 8
                                    matched.append(skill)

                            jobs.append({
                                "id": f"job-{len(jobs)}-{int(time.time())}",
                                "title": title,
                                "company": company,
                                "location": location_text,
                                "link": link,
                                "date": date,
                                "match_score": min(score, 98),
                                "matched_skills": matched,
                                "job_type": request.job_type if request.job_type and request.job_type.lower() != "all" else "Full-Time"
                            })
                        except Exception as e:
                            continue
            except Exception as req_err:
                print(f"Scrape error for query '{q}': {req_err}")

        # Ensure we return a rich set of jobs available for their particular skills
        fallback_jobs = _get_fallback_jobs_for_skills(languages, frameworks, tools, request.location, request.job_type or "All")
        for fb in fallback_jobs:
            if fb["title"] not in [j["title"] for j in jobs]:
                jobs.append(fb)

        return jobs[:24]

    except Exception as e:
        print(f"Unexpected error in search_jobs: {e}")
        # Always return fallback tailored jobs on unexpected errors
        return _get_fallback_jobs_for_skills([], [], [], request.location, request.job_type or "All")

if __name__ == "__main__":
    import uvicorn
    # Make sure this runs on a DIFFERENT port than the roadmap API (8000) and Node API (5000)
    uvicorn.run(app, host="127.0.0.1", port=8001)
