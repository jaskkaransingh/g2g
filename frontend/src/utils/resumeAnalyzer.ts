export interface DynamicCareerProfile {
    summary: string;
    metrics: {
        atsScore: number;
        keywordMatch: number;
        formattingScore: number;
        impactScore: number;
        marketRelevance: number;
        experienceLevel: string;
    };
    atsFeedback: string[];
    experience: {
        role: string;
        company: string;
        duration: string;
        highlights: string[];
    }[];
    education: {
        degree: string;
        institution: string;
        year: string;
    }[];
    skillsFound: string[];
    missingSkills: string[];
    recommendedRoles: string[];
    gaps?: string[];
    recommendations?: { title: string; reason: string }[];
}

export async function extractTextFromPDF(file: File): Promise<string> {
    // No longer needed client-side; keeping stub for compatibility if used elsewhere.
    return file.name;
}

export async function analyzeResumePDF(file: File, jobDescription?: string): Promise<DynamicCareerProfile> {
    const backendUrl = import.meta.env.VITE_ATS_SERVICE_URL || 'http://localhost:8000';
    
    const formData = new FormData();
    formData.append('file', file);
    if (jobDescription) {
        formData.append('jobDescription', jobDescription);
    }

    try {
        const response = await fetch(`${backendUrl}/api/analyze`, {
            method: 'POST',
            body: formData,
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`ATS Service Error: ${errorText}`);
        }

        const data = await response.json();
        
        // Map backend response back to our frontend profile structure
        return {
            summary: "AI-generated profile from your resume.",
            metrics: {
                atsScore: data.overall_score || 0,
                keywordMatch: data.breakdown?.skill_match || 0,
                formattingScore: data.breakdown?.formatting || 0,
                impactScore: data.breakdown?.experience_match || 0,
                marketRelevance: data.breakdown?.semantic_match || 0,
                experienceLevel: data.breakdown?.experience_match > 70 ? 'Advanced' : 'Intermediate',
            },
            atsFeedback: [
                `Semantic Match: ${data.breakdown?.semantic_match}%`,
                `Education Match: ${data.breakdown?.education_match}%`,
                `Project Match: ${data.breakdown?.project_relevance}%`,
            ],
            // Extracting full structured history would require another endpoint/model,
            // but for now we leave these empty as the user mainly wants the score.
            experience: [],
            education: [],
            skillsFound: data.skills_found || [],
            missingSkills: data.missing_skills || [],
            recommendedRoles: [], // omitted for brevity
            gaps: data.weaknesses || [],
            recommendations: data.suggestions || []
        };
    } catch (err) {
        console.error('Failed to analyze resume:', err);
        throw err;
    }
}
