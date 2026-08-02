export const generateLatexResume = (user: any, cp: any): string => {
    const name = user?.name || "Student Name";
    const email = user?.email || "student@example.com";
    const summary = cp?.summary || "Driven professional with a strong foundation in modern technologies.";
    
    // Format Skills
    const allSkills = cp?.skillsFound || [
        ...(cp?.skills?.languages || []),
        ...(cp?.skills?.frameworks || []),
        ...(cp?.skills?.tools || []),
    ];
    const skillsList = allSkills.join(', ');

    // Format Experience
    let experienceLatex = "";
    if (cp?.experience && cp.experience.length > 0) {
        experienceLatex = `\\section*{Experience}\n` + cp.experience.map((exp: any) => `
\\noindent
\\textbf{${exp.role}} \\hfill ${exp.duration || ''}\\\\
\\textit{${exp.company}}\\\\
\\begin{itemize}
${(exp.highlights || []).map((h: string) => `  \\item ${h}`).join('\n')}
\\end{itemize}
`).join('\n');
    }

    // Format Education
    let educationLatex = "";
    if (cp?.education && cp.education.length > 0) {
        educationLatex = `\\section*{Education}\n` + cp.education.map((edu: any) => `
\\noindent
\\textbf{${edu.institution}} \\hfill ${edu.year || ''}\\\\
\\textit{${edu.degree}}
`).join('\n\\vspace{1mm}\n');
    }

    // Format Projects
    let projectsLatex = "";
    if (cp?.projects && cp.projects.length > 0) {
        projectsLatex = `\\section*{Projects}\n` + cp.projects.map((proj: any) => `
\\noindent
\\textbf{${proj.title}} | \\textit{${proj.techStack || ''}}\\\\
${proj.description}
`).join('\n\\vspace{2mm}\n');
    }

    // Return full LaTeX template
    return `\\documentclass[11pt,a4paper,sans]{moderncv}
\\moderncvstyle{classic}
\\moderncvcolor{blue}
\\usepackage[scale=0.85]{geometry}

\\name{${name.split(' ')[0]}}{${name.split(' ').slice(1).join(' ')}}
\\email{${email}}

\\begin{document}
\\makecvtitle

\\section*{Summary}
${summary}

\\section*{Skills}
\\textbf{Technical Skills:} ${skillsList}

${experienceLatex}
${educationLatex}
${projectsLatex}

\\end{document}
`;
};
