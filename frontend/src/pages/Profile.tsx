import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import {
    Code2,
    TrendingUp, TrendingDown, Minus, Loader2,
    Award, Target, Zap, Mail, User,
    CheckCircle2, Briefcase, GraduationCap, Upload, Sparkles, ShieldCheck,
    FileText, Download, Copy, ExternalLink, CheckCheck
} from 'lucide-react';
import { generateLatexResume } from '../utils/latexGenerator';

// ── Open Overleaf with LaTeX content via JS POST ──────────────────────────────
const openInOverleaf = (latex: string) => {
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = 'https://www.overleaf.com/docs';
    form.target = '_blank';
    form.style.display = 'none';
    const input = document.createElement('input');
    input.type = 'hidden';
    input.name = 'snip';
    input.value = latex;
    form.appendChild(input);
    document.body.appendChild(form);
    form.submit();
    document.body.removeChild(form);
};

// ── Download .tex file ────────────────────────────────────────────────────────
const downloadLatex = (latex: string, name: string) => {
    const blob = new Blob([latex], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${name.replace(/\s+/g, '_')}_Resume.tex`;
    a.click();
    URL.revokeObjectURL(url);
};

const SkillPill: React.FC<{ name: string; demand?: string }> = ({ name, demand }) => (
    <div className="chip !text-xs !py-1 !px-3 font-semibold">
        {name}
        {demand === 'High' && <TrendingUp size={11} className="text-positive shrink-0" />}
        {demand === 'Medium' && <Minus size={11} className="text-warning shrink-0" />}
        {demand === 'Low' && <TrendingDown size={11} className="text-danger shrink-0" />}
    </div>
);

const ScoreRing: React.FC<{ score: number; label: string }> = ({ score, label }) => {
    const r = 34;
    const circ = 2 * Math.PI * r;
    return (
        <div className="flex flex-col items-center gap-2">
            <div className="relative w-20 h-20">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r={r} fill="none" stroke="#23272B" strokeWidth="9" />
                    <motion.circle cx="50" cy="50" r={r} fill="none" stroke="#E5A93C" strokeWidth="9"
                        strokeLinecap="round" strokeDasharray={circ}
                        initial={{ strokeDashoffset: circ }}
                        animate={{ strokeDashoffset: circ - (score / 100) * circ }}
                        transition={{ duration: 1.1, ease: 'easeOut' }}
                    />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-lg font-bold text-fg">{score}</span>
                </div>
            </div>
            <span className="text-xs font-semibold text-muted">{label}</span>
        </div>
    );
};

export const Profile: React.FC = () => {
    const { user } = useAuthStore();
    const navigate = useNavigate();
    const [data, setData] = useState<any>(
        user?.careerProfile ? { careerProfile: user.careerProfile } : null
    );
    const [loading, setLoading] = useState(false);
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (user?.careerProfile) {
            setData({ careerProfile: user.careerProfile });
        }
        setLoading(false);
    }, [user]);

    const cp = data?.careerProfile || {};
    const metrics = cp.metrics || {};

    // Unify skills: support both new flat skillsFound[] and legacy nested skills.* 
    const allSkills: string[] = cp.skillsFound || [
        ...(cp.skills?.languages || []),
        ...(cp.skills?.frameworks || []),
        ...(cp.skills?.tools || []),
    ];
    const missingSkills: string[] = cp.missingSkills || cp.gaps || [];
    const recommendedRoles: string[] = cp.recommendedRoles || [];

    const initials = user?.name
        ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
        : 'ST';

    const expEmoji =
        metrics.experienceLevel === 'Advanced' || metrics.experienceLevel === 'Senior' || metrics.experienceLevel === 'Lead' ? '👑'
            : metrics.experienceLevel === 'Intermediate' || metrics.experienceLevel === 'Mid-Level' ? '⚡' : '🌱';

    const totalSkills = allSkills.length;

    const latexContent = generateLatexResume(user, cp);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(latexContent);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // fallback
        }
    };

    return (
        <div className="space-y-8 w-full">
            {/* HERO ACADEMIC TRANSCRIPT HEADER */}
            <div className="academy-card-featured p-6 lg:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/20 border border-brand/40 text-brand-3 text-xs font-bold mb-2">
                        <Sparkles size={14} /> OFFICIAL ACADEMIC DOSSIER &amp; TRANSCRIPT
                    </div>
                    <h1 className="text-2xl lg:text-3xl font-extrabold text-fg tracking-tight">
                        Learner Transcript &amp; Profile
                    </h1>
                    <p className="text-muted text-sm mt-1">
                        Verified ATS resume compatibility score, verified competencies, and academic achievement record
                    </p>
                </div>

                <button
                    onClick={() => navigate('/resume/upload')}
                    className="btn btn-primary text-xs font-bold py-3 px-5"
                >
                    <Upload size={15} /> Upload / Re-analyze Resume
                </button>
            </div>

            {/* ── RESUME GENERATOR PANEL (always visible) ─────────────────── */}
            <div className="academy-card p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-brand/15 border border-brand/30 flex items-center justify-center text-brand-3">
                            <FileText size={18} />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-fg">Resume Generator</h2>
                            <p className="text-xs text-muted mt-0.5">
                                {data?.careerProfile
                                    ? 'LaTeX resume generated from your profile — export or edit directly in Overleaf.'
                                    : 'Upload your resume first to auto-generate a polished LaTeX version.'}
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        {data?.careerProfile ? (
                            <>
                                <button
                                    onClick={handleCopy}
                                    className="btn btn-secondary text-xs font-semibold gap-2"
                                    title="Copy LaTeX source"
                                >
                                    {copied ? <CheckCheck size={14} className="text-positive" /> : <Copy size={14} />}
                                    {copied ? 'Copied!' : 'Copy LaTeX'}
                                </button>
                                <button
                                    onClick={() => downloadLatex(latexContent, user?.name || 'Resume')}
                                    className="btn btn-secondary text-xs font-semibold gap-2"
                                    title="Download as .tex file"
                                >
                                    <Download size={14} /> Download .tex
                                </button>
                                <button
                                    onClick={() => openInOverleaf(latexContent)}
                                    className="btn btn-primary text-xs font-semibold gap-2"
                                    title="Open in Overleaf"
                                >
                                    <ExternalLink size={14} /> Open in Overleaf
                                </button>
                            </>
                        ) : (
                            <button
                                onClick={() => navigate('/resume/upload')}
                                className="btn btn-primary text-xs font-semibold gap-2"
                            >
                                <Upload size={14} /> Upload Resume to Generate
                            </button>
                        )}
                    </div>
                </div>

                {data?.careerProfile ? (
                    <div className="rounded-xl bg-ink border border-line overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-2 border-b border-line bg-panel-2">
                            <span className="text-xs text-faint font-mono">{user?.name?.replace(/\s+/g, '_') || 'Resume'}.tex</span>
                            <span className="text-[10px] text-faint uppercase tracking-widest font-semibold">LaTeX · moderncv</span>
                        </div>
                        <pre className="text-xs font-mono text-muted p-4 overflow-x-auto max-h-48 custom-scrollbar leading-relaxed">
                            {latexContent.slice(0, 800)}{latexContent.length > 800 ? '\n\n  … (download to view full source)' : ''}
                        </pre>
                    </div>
                ) : (
                    <div className="rounded-xl border-2 border-dashed border-line-2 p-8 flex flex-col items-center gap-3 text-center">
                        <FileText size={36} className="text-faint" />
                        <p className="text-sm font-semibold text-muted">No resume data yet</p>
                        <p className="text-xs text-faint max-w-xs">
                            Upload and analyze your resume to auto-generate a professional LaTeX resume ready to export to Overleaf.
                        </p>
                        <button
                            onClick={() => navigate('/resume/upload')}
                            className="btn btn-primary mt-2 text-xs"
                        >
                            <Upload size={14} /> Upload Resume
                        </button>
                    </div>
                )}
            </div>

            {loading && !data ? (
                <div className="py-24 flex items-center gap-3 text-muted justify-center">
                    <Loader2 size={28} className="animate-spin text-brand-3" />
                    <span className="text-sm">Retrieving your official transcript record...</span>
                </div>
            ) : !data?.careerProfile ? (
                <div className="academy-card py-20 text-center space-y-3">
                    <ShieldCheck size={44} className="mx-auto text-faint" />
                    <p className="text-fg text-base font-bold">No academic transcript record generated yet.</p>
                    <p className="text-muted text-xs">Upload your resume to generate your ATS compatibility evaluation and transcript.</p>
                    <button onClick={() => navigate('/resume/upload')} className="btn btn-primary mt-4">
                        Upload Resume Profile
                    </button>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* ROW 1: STUDENT IDENTITY CARD & SCORE BREAKDOWN */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Identity Card */}
                        <div className="academy-card p-6 h-full flex flex-col justify-between">
                            <div className="flex flex-col items-center gap-3 pb-5 border-b border-line">
                                <div className="relative">
                                    <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-2xl font-extrabold bg-brand/20 border border-brand/40 text-brand-3">
                                        {initials}
                                    </div>
                                    <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center text-sm bg-panel border border-line">
                                        {expEmoji}
                                    </div>
                                </div>
                                <div className="text-center">
                                    <h2 className="text-lg font-bold text-fg">{user?.name || 'Student Learner'}</h2>
                                    <span className="chip chip-brand mt-1.5 font-bold">
                                        {metrics.experienceLevel || 'Active Student'} Tier
                                    </span>
                                </div>
                            </div>

                            <div className="mt-5 space-y-3">
                                <div className="flex items-center gap-2.5 text-xs text-muted">
                                    <User size={14} className="text-brand-3 shrink-0" />
                                    <span className="truncate">{user?.name}</span>
                                </div>
                                <div className="flex items-center gap-2.5 text-xs text-muted">
                                    <Mail size={14} className="text-brand-3 shrink-0" />
                                    <span className="truncate">{user?.email}</span>
                                </div>
                            </div>
                        </div>

                        {/* Scores & Stat Cards */}
                        <div className="lg:col-span-2 space-y-6">
                            <div className="academy-card p-6">
                                <p className="text-xs font-bold text-brand-3 uppercase tracking-wider mb-5">
                                    Academic Compatibility &amp; Market Alignment
                                </p>
                                <div className="flex items-center justify-around">
                                    <ScoreRing score={metrics.atsScore ?? metrics.skillHealth ?? 85} label="ATS Score" />
                                    <div className="w-px h-16 bg-line" />
                                    <ScoreRing score={metrics.marketRelevance ?? 92} label="Market Match" />
                                    <div className="w-px h-16 bg-line" />
                                    <div className="flex flex-col items-center gap-2">
                                        <div className="w-20 h-20 rounded-2xl flex items-center justify-center text-3xl bg-panel-2 border border-line">
                                            {expEmoji}
                                        </div>
                                        <span className="text-xs font-semibold text-muted">{metrics.experienceLevel || 'Student'}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-4">
                                {[
                                    { label: 'ATS Compatibility', value: `${metrics.atsScore ?? metrics.skillHealth ?? 85}%`, icon: Award },
                                    { label: 'Market Alignment', value: `${metrics.marketRelevance ?? 92}%`, icon: Target },
                                    { label: 'Verified Competencies', value: totalSkills, icon: Zap },
                                ].map(stat => (
                                    <div key={stat.label} className="academy-card p-4">
                                        <stat.icon size={16} className="mb-2 text-brand-3" />
                                        <p className="text-xl font-bold text-fg">{stat.value}</p>
                                        <p className="text-xs text-muted mt-0.5">{stat.label}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* ATS BREAKDOWN & RECOMMENDATIONS */}
                    <div className="academy-card p-6">
                        <div className="flex items-center justify-between mb-6">
                            <div className="flex items-center gap-2.5">
                                <Award size={18} className="text-brand-3" />
                                <h2 className="text-base font-bold text-fg">ATS Parser Audit &amp; Evaluation</h2>
                            </div>
                            <span className="chip chip-brand font-bold">
                                Overall ATS: {metrics.atsScore ?? metrics.skillHealth ?? 85}/100
                            </span>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-6">
                            {[
                                { title: 'Keyword Match', score: metrics.keywordMatch ?? 88 },
                                { title: 'Formatting & Structure', score: metrics.formattingScore ?? 84 },
                                { title: 'Impact & Quantifiable Results', score: metrics.impactScore ?? 80 }
                            ].map((item) => (
                                <div key={item.title} className="p-4 rounded-xl bg-panel-2 border border-line">
                                    <div className="flex justify-between text-xs font-bold mb-2">
                                        <span className="text-fg">{item.title}</span>
                                        <span className="text-brand-3">{item.score}%</span>
                                    </div>
                                    <div className="progress-track h-2">
                                        <div
                                            className="progress-fill"
                                            style={{ width: `${item.score}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {cp.atsFeedback && cp.atsFeedback.length > 0 && (
                            <div className="space-y-2.5 pt-4 border-t border-line">
                                <p className="text-xs font-bold text-brand-3 uppercase tracking-wider mb-2">
                                    Transcript Optimization Tips
                                </p>
                                {cp.atsFeedback.map((tip: string, idx: number) => (
                                    <div key={idx} className="flex items-start gap-2.5 text-xs text-muted bg-panel-2 border border-line p-3.5 rounded-xl">
                                        <CheckCircle2 size={15} className="text-positive shrink-0 mt-0.5" />
                                        <span>{tip}</span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* EXTRACTED ACADEMIC & WORK DOSSIER */}
                    <div className="academy-card p-6 space-y-6">
                        <div className="flex items-center gap-2.5">
                            <Briefcase size={18} className="text-brand-3" />
                            <h2 className="text-base font-bold text-fg">Verified Experience &amp; Projects</h2>
                        </div>

                        {cp.summary && (
                            <div className="p-4 rounded-xl bg-panel-2 border border-line">
                                <p className="text-xs font-bold text-brand-3 uppercase tracking-wider mb-1.5">Professional Summary</p>
                                <p className="text-xs text-muted leading-relaxed">{cp.summary}</p>
                            </div>
                        )}

                        {cp.experience && cp.experience.length > 0 && (
                            <div className="space-y-4">
                                <p className="text-xs font-bold text-muted uppercase tracking-wider">Work Experience Record</p>
                                {cp.experience.map((exp: any, i: number) => (
                                    <div key={i} className="p-4 rounded-xl bg-panel-2 border border-line">
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-2">
                                            <div>
                                                <h3 className="text-sm font-bold text-fg">{exp.role}</h3>
                                                <p className="text-xs text-brand-3 font-semibold">{exp.company}</p>
                                            </div>
                                            <span className="text-xs text-muted mt-1 sm:mt-0">{exp.duration}</span>
                                        </div>
                                        {exp.highlights && exp.highlights.length > 0 && (
                                            <ul className="space-y-1.5 mt-3">
                                                {exp.highlights.map((h: string, hi: number) => (
                                                    <li key={hi} className="text-xs text-muted flex items-start gap-2">
                                                        <span className="text-brand-3">•</span>
                                                        <span>{h}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {cp.education && cp.education.length > 0 && (
                                <div className="p-4 rounded-xl bg-panel-2 border border-line">
                                    <div className="flex items-center gap-2 mb-3">
                                        <GraduationCap size={15} className="text-brand-3" />
                                        <p className="text-xs font-bold text-muted uppercase tracking-wider">Education</p>
                                    </div>
                                    {cp.education.map((edu: any, i: number) => (
                                        <div key={i} className="space-y-0.5">
                                            <p className="text-sm font-bold text-fg">{edu.degree}</p>
                                            <p className="text-xs text-muted">{edu.institution}</p>
                                            <p className="text-xs text-faint">{edu.year}</p>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {cp.projects && cp.projects.length > 0 && (
                                <div className="p-4 rounded-xl bg-panel-2 border border-line">
                                    <div className="flex items-center gap-2 mb-3">
                                        <Code2 size={15} className="text-brand-3" />
                                        <p className="text-xs font-bold text-muted uppercase tracking-wider">Featured Project</p>
                                    </div>
                                    {cp.projects.map((proj: any, i: number) => (
                                        <div key={i} className="space-y-1">
                                            <p className="text-sm font-bold text-fg">{proj.title}</p>
                                            <p className="text-xs text-brand-3 font-semibold">{proj.techStack}</p>
                                            <p className="text-xs text-muted leading-relaxed">{proj.description}</p>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* COMPETENCIES & SKILLS MATRIX */}
                    <div>
                        <h2 className="text-base font-bold text-fg mb-4">Competency Transcript Matrix</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="academy-card p-5">
                                <div className="flex items-center gap-2 mb-4">
                                    <Code2 size={15} className="text-brand-3" />
                                    <h3 className="text-sm font-bold text-fg">Detected Skills</h3>
                                    <span className="ml-auto text-xs text-muted font-bold">{allSkills.length}</span>
                                </div>
                                {allSkills.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {allSkills.map((skill: string, i: number) => (
                                            <SkillPill key={i} name={skill} />
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-muted text-xs">Upload resume to detect skills.</p>
                                )}
                            </div>

                            <div className="academy-card p-5">
                                <div className="flex items-center gap-2 mb-4">
                                    <Target size={15} className="text-warning" />
                                    <h3 className="text-sm font-bold text-fg">Skills to Learn</h3>
                                    <span className="ml-auto text-xs text-muted font-bold">{missingSkills.length}</span>
                                </div>
                                {missingSkills.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {missingSkills.map((skill: string, i: number) => (
                                            <span key={i} className="chip !text-xs !py-1 !px-3 font-semibold !border-warning/30 !text-warning">{skill}</span>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-muted text-xs">No critical gaps detected.</p>
                                )}
                            </div>

                            <div className="academy-card p-5">
                                <div className="flex items-center gap-2 mb-4">
                                    <Zap size={15} className="text-positive" />
                                    <h3 className="text-sm font-bold text-fg">Recommended Roles</h3>
                                </div>
                                {recommendedRoles.length > 0 ? (
                                    <div className="space-y-2">
                                        {recommendedRoles.map((role: string, i: number) => (
                                            <div key={i} className="flex items-center gap-2 text-xs text-muted bg-panel-2 border border-line p-2.5 rounded-xl">
                                                <CheckCircle2 size={13} className="text-positive shrink-0" />
                                                <span>{role}</span>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-muted text-xs">Upload resume to see role recommendations.</p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Profile;
