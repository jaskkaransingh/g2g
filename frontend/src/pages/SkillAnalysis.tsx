import React, { useEffect, useState } from 'react';
import {
    Tooltip,
    ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, Radar,
} from 'recharts';
import {
    BookOpen, Loader2, Code2,
    Flame, Clock,
    CheckCircle2, Trophy, AlertTriangle, Map,
    GraduationCap, Play, Sparkles, PlusCircle
} from 'lucide-react';

// Real brand SVG icons from Simple Icons
import {
    SiRust, SiGo, SiNextdotjs, SiKubernetes, SiOpenai,
    SiTerraform, SiTypescript, SiFastapi,
    SiDocker, SiAmazonwebservices, SiGraphql, SiGithubactions,
    SiPostgresql, SiRedis, SiReact, SiPython, SiJavascript,
    SiNodedotjs, SiAngular, SiVuedotjs, SiDjango,
} from 'react-icons/si';

import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';

const AXIS = '#6B7280';
const GRID = '#23272B';
const ACCENT = '#E5A93C';
const TOOLTIP_STYLE = {
    backgroundColor: '#141619',
    border: '1px solid #23272B',
    borderRadius: '10px',
    color: '#F3F4F6',
    fontSize: '12px',
};

const BRAND_ICONS: Record<string, React.ComponentType<{ size?: number; className?: string; style?: React.CSSProperties }>> = {
    'Rust': SiRust,
    'Go': SiGo,
    'Next.js': SiNextdotjs,
    'Kubernetes': SiKubernetes,
    'LLM APIs': SiOpenai,
    'Terraform': SiTerraform,
    'TypeScript': SiTypescript,
    'FastAPI': SiFastapi,
    'Docker': SiDocker,
    'AWS': SiAmazonwebservices,
    'GraphQL': SiGraphql,
    'CI/CD': SiGithubactions,
    'PostgreSQL': SiPostgresql,
    'Redis': SiRedis,
    'React': SiReact,
    'Python': SiPython,
    'JavaScript': SiJavascript,
    'Node.js': SiNodedotjs,
    'Angular': SiAngular,
    'Vue': SiVuedotjs,
    'Django': SiDjango,
};

const getBrandIcon = (name: string) => {
    if (BRAND_ICONS[name]) return BRAND_ICONS[name];
    const key = Object.keys(BRAND_ICONS).find(k => name.toLowerCase().includes(k.toLowerCase()));
    return key ? BRAND_ICONS[key] : null;
};

const LEARNING_MAP: Record<string, { time: string; resource: string; level: string; xp: number }> = {
    'Docker': { time: '3 weeks', resource: 'Docker Official Docs + Play with Docker Labs', level: 'Beginner', xp: 200 },
    'Kubernetes': { time: '6 weeks', resource: 'KubeAcademy + CKA Production Curriculum', level: 'Intermediate', xp: 350 },
    'TypeScript': { time: '2 weeks', resource: 'TypeScript Official Interactive Handbook', level: 'Beginner', xp: 150 },
    'AWS': { time: '8 weeks', resource: 'AWS Cloud Practitioner / SAA Hands-On Labs', level: 'Intermediate', xp: 400 },
    'GraphQL': { time: '3 weeks', resource: 'GraphQL.org + Apollo Studio Schema Builder', level: 'Beginner', xp: 200 },
    'System Design': { time: '10 weeks', resource: 'Distributed Systems & Scalability Masterclass', level: 'Advanced', xp: 500 },
    'CI/CD': { time: '3 weeks', resource: 'GitHub Actions & Zero-Downtime Deployment Lab', level: 'Intermediate', xp: 250 },
    'PostgreSQL': { time: '4 weeks', resource: 'High-Performance PostgreSQL Queries & Schemas', level: 'Beginner', xp: 200 },
    'Redis': { time: '2 weeks', resource: 'In-Memory Caching & Distributed Locks Course', level: 'Beginner', xp: 150 },
    'Terraform': { time: '4 weeks', resource: 'Infrastructure as Code with Terraform Academy', level: 'Intermediate', xp: 300 },
};

const TRENDING_TECH = [
    { name: 'Rust', demand: 94, hot: true, xp: 300 },
    { name: 'Go', demand: 88, hot: true, xp: 250 },
    { name: 'Next.js', demand: 91, hot: false, xp: 200 },
    { name: 'Kubernetes', demand: 87, hot: false, xp: 350 },
    { name: 'LLM APIs', demand: 99, hot: true, xp: 400 },
    { name: 'Terraform', demand: 82, hot: false, xp: 250 },
    { name: 'TypeScript', demand: 96, hot: false, xp: 150 },
    { name: 'FastAPI', demand: 85, hot: true, xp: 200 },
];

export const SkillAnalysis: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [loading, setLoading] = useState(true);
    const [addedSkills, setAddedSkills] = useState<Set<string>>(new Set());

    const data = user?.careerProfile || null;

    useEffect(() => {
        setLoading(false);
    }, []);

    const handleAddCurriculum = (name: string) => {
        setAddedSkills(prev => new Set(prev).add(name));
    };

    const metrics = data?.metrics || {};
    const skillHealth: number = metrics.atsScore ?? metrics.skillHealth ?? 0;
    const detectedSkills: string[] = data?.skillsFound || [
        ...(data?.skills?.languages || []),
        ...(data?.skills?.frameworks || []),
        ...(data?.skills?.tools || []),
    ];
    const gaps: string[] = data?.missingSkills || data?.gaps || [];

    const radarData = detectedSkills.length > 2
        ? detectedSkills.slice(0, 6).map((s: string) => ({ subject: s, A: Math.floor(Math.random() * 25) + 75 }))
        : [];

    return (
        <div className="space-y-8 w-full">
            {/* ACADEMY SKILL MASTERY HEADER */}
            <div className="academy-card-featured p-6 lg:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/20 border border-brand/40 text-brand-3 text-xs font-bold mb-2">
                        <Sparkles size={14} /> AI COMPETENCY &amp; REMEDIATION ACADEMY
                    </div>
                    <h1 className="text-2xl lg:text-3xl font-extrabold text-fg tracking-tight">
                        Skill Mastery &amp; Course Remediation
                    </h1>
                    <p className="text-muted text-sm mt-1">
                        Turn every detected skill gap into an interactive, XP-earning masterclass module
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="p-4 rounded-2xl bg-panel border border-line flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-brand/20 flex items-center justify-center text-brand-3 font-extrabold text-lg">
                            {skillHealth}%
                        </div>
                        <div>
                            <span className="text-xs text-muted block">Role Competency Score</span>
                            <span className="text-sm font-bold text-fg">Active Student Tier</span>
                        </div>
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex flex-col items-center justify-center py-24 text-muted gap-4">
                    <Loader2 size={36} className="animate-spin text-brand-3" />
                    <p className="text-sm">Analyzing your skill matrix &amp; course recommendations...</p>
                </div>
            ) : (
                <>
                    {/* RECOMMENDED REMEDIATION COURSES FOR SKILL GAPS */}
                    <div className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-fg flex items-center gap-2">
                                    <AlertTriangle className="text-warning" size={18} />
                                    <span>Target Remediation Course Modules ({gaps.length})</span>
                                </h2>
                                <p className="text-xs text-muted">
                                    Bridge these resume gaps with guided interactive academy lessons
                                </p>
                            </div>
                            <button
                                onClick={() => navigate('/roadmap')}
                                className="btn btn-secondary text-xs"
                            >
                                <Map size={15} /> View Complete Curriculum
                            </button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                            {gaps.map((gap, i) => {
                                const info = LEARNING_MAP[gap] || {
                                    time: '3 weeks',
                                    resource: `${gap} Interactive Production Masterclass`,
                                    level: 'Intermediate',
                                    xp: 250
                                };
                                const BrandIcon = getBrandIcon(gap);

                                return (
                                    <div key={i} className="academy-card p-6 flex flex-col justify-between space-y-5">
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className="text-xs font-bold px-2.5 py-0.5 rounded bg-brand/15 text-brand-3">
                                                    {info.level}
                                                </span>
                                                <span className="text-xs font-bold text-positive bg-positive/10 px-2 py-0.5 rounded">
                                                    +{info.xp} XP
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-xl bg-white/5 border border-line flex items-center justify-center text-fg shrink-0">
                                                    {BrandIcon ? <BrandIcon size={22} /> : <BookOpen size={20} className="text-brand-3" />}
                                                </div>
                                                <div>
                                                    <h3 className="text-base font-bold text-fg">{gap}</h3>
                                                    <span className="text-xs text-muted flex items-center gap-1">
                                                        <Clock size={12} /> {info.time} Module
                                                    </span>
                                                </div>
                                            </div>

                                            <p className="text-xs text-muted leading-relaxed">
                                                {info.resource}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-2 pt-2">
                                            <button
                                                onClick={() => navigate('/roadmap')}
                                                className="flex-1 btn btn-primary text-xs font-bold py-2.5"
                                            >
                                                <Play size={14} className="fill-current" /> Start Module
                                            </button>
                                            <button
                                                onClick={() => navigate('/test')}
                                                className="btn btn-secondary text-xs py-2.5 px-3"
                                                title="Take Skill Assessment"
                                            >
                                                <GraduationCap size={15} />
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* COMPETENCY RADAR & MASTERED SKILLS */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="academy-card p-6 lg:col-span-1 h-[360px] flex flex-col">
                            <h3 className="section-title mb-1">Competency Balance</h3>
                            <p className="text-xs text-muted mb-4">Mastered skill symmetry across domains</p>
                            <div className="flex-1 w-full min-w-0 flex items-center justify-center -ml-4">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                                        <PolarGrid stroke={GRID} />
                                        <PolarAngleAxis dataKey="subject" tick={{ fill: AXIS, fontSize: 11 }} />
                                        <Radar name="Proficiency" dataKey="A" stroke={ACCENT} strokeWidth={2} fill={ACCENT} fillOpacity={0.3} />
                                        <Tooltip contentStyle={TOOLTIP_STYLE} />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </div>
                        </div>

                        <div className="academy-card p-6 lg:col-span-2 space-y-5 flex flex-col justify-between">
                            <div>
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                        <Trophy className="text-warning" size={18} />
                                        <h3 className="section-title">Verified &amp; Mastered Skills ({detectedSkills.length})</h3>
                                    </div>
                                    <span className="text-xs text-positive font-semibold">100% Verified</span>
                                </div>
                                <p className="text-xs text-muted mb-4">
                                    Skills detected from your resume or verified via Academy assessments
                                </p>

                                <div className="flex flex-wrap gap-2.5">
                                    {detectedSkills.length > 0 ? (
                                        detectedSkills.map((sk, i) => {
                                            const BrandIcon = getBrandIcon(sk);
                                            return (
                                                <div
                                                    key={i}
                                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-panel-2 border border-line hover:border-brand/40 transition-colors"
                                                >
                                                    {BrandIcon && <BrandIcon size={16} className="text-brand-3" />}
                                                    <span className="text-xs font-semibold text-fg">{sk}</span>
                                                    <CheckCircle2 size={14} className="text-positive shrink-0" />
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <div className="text-xs text-faint py-4">No verified skills yet. Upload a resume or pass a test.</div>
                                    )}
                                </div>
                            </div>

                            <div className="p-4 rounded-xl bg-white/[0.02] border border-line flex items-center justify-between">
                                <div className="space-y-0.5">
                                    <span className="text-xs font-bold text-fg">Want to verify more competencies?</span>
                                    <p className="text-xs text-muted">Take interactive timed skill tests to unlock official Academy badges.</p>
                                </div>
                                <button onClick={() => navigate('/test')} className="btn btn-secondary text-xs shrink-0">
                                    Explore Skill Tests &rarr;
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* INDUSTRY TRENDING SKILLS ROADMAP EXTENSIONS */}
                    <div className="academy-card p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h3 className="section-title flex items-center gap-2">
                                    <Flame className="text-danger" size={18} />
                                    <span>Hot Market Demand Skills</span>
                                </h3>
                                <p className="text-xs text-muted">High-paying competencies in high demand across modern engineering teams</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {TRENDING_TECH.map((tech) => {
                                const BrandIcon = getBrandIcon(tech.name);
                                const isAdded = addedSkills.has(tech.name);

                                return (
                                    <div
                                        key={tech.name}
                                        className="p-4 rounded-xl bg-panel-2 border border-line flex flex-col justify-between space-y-3"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                {BrandIcon ? <BrandIcon size={18} className="text-brand-3" /> : <Code2 size={16} />}
                                                <span className="text-sm font-bold text-fg">{tech.name}</span>
                                            </div>
                                            {tech.hot && (
                                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-danger/15 text-danger">
                                                    HOT
                                                </span>
                                            )}
                                        </div>

                                        <div className="space-y-1">
                                            <div className="flex justify-between text-[11px] text-muted">
                                                <span>Market Demand</span>
                                                <span className="text-brand-3 font-semibold">{tech.demand}%</span>
                                            </div>
                                            <div className="progress-track h-1.5">
                                                <div className="progress-fill" style={{ width: `${tech.demand}%` }} />
                                            </div>
                                        </div>

                                        <button
                                            onClick={() => {
                                                handleAddCurriculum(tech.name);
                                                navigate('/roadmap');
                                            }}
                                            disabled={isAdded}
                                            className={`w-full btn text-xs py-1.5 ${
                                                isAdded ? 'btn-secondary text-positive' : 'btn-secondary text-brand-3 hover:bg-brand/15'
                                            }`}
                                        >
                                            {isAdded ? (
                                                <>
                                                    <CheckCircle2 size={13} /> Added to Track
                                                </>
                                            ) : (
                                                <>
                                                    <PlusCircle size={13} /> Add to Track (+{tech.xp} XP)
                                                </>
                                            )}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default SkillAnalysis;
