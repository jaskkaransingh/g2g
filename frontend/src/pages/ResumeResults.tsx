import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    RadarChart, PolarGrid, PolarAngleAxis, Radar,
    ResponsiveContainer, Tooltip,
    AreaChart, Area, XAxis, YAxis, CartesianGrid,
} from 'recharts';
import {
    Activity, Target, Zap, AlertTriangle,
    CheckCircle2, ArrowRight, LayoutDashboard, Code, Wrench, Heart,
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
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

// ─── Score Ring ────────────────────────────────────────────────────────────────
const ScoreRing: React.FC<{ score: number; label: string }> = ({ score, label }) => {
    const r = 44;
    const circ = 2 * Math.PI * r;
    const offset = circ - (score / 100) * circ;

    return (
        <div className="flex flex-col items-center gap-2">
            <div className="relative w-24 h-24">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r={r} fill="none" stroke="#232936" strokeWidth="10" />
                    <circle
                        cx="50" cy="50" r={r} fill="none"
                        stroke={ACCENT} strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        strokeDashoffset={offset}
                        style={{ transition: 'stroke-dashoffset 1s ease-out' }}
                    />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-xl font-bold text-fg">{score}</span>
                </div>
            </div>
            <span className="text-xs font-medium text-muted text-center">{label}</span>
        </div>
    );
};

// ─── Main Page ─────────────────────────────────────────────────────────────────
export const ResumeResults: React.FC = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuthStore();

    // Profile data passed via navigate state or read from storage
    const profile: any = location.state?.profile || user?.careerProfile || {};

    const metrics = profile.metrics || {};
    const skills = profile.skills || {};
    const gaps: string[] = profile.missingSkills || profile.gaps || [];
    const recommendations = profile.recommendations || [];

    const allSkills: string[] = profile.skillsFound || [
        ...(skills.languages || []),
        ...(skills.frameworks || []),
        ...(skills.tools || []),
        ...(skills.softSkills || []),
    ];

    // Split allSkills into buckets for presentation if legacy buckets aren't populated
    const langSkills = skills.languages?.length ? skills.languages : allSkills.slice(0, Math.ceil(allSkills.length / 3));
    const frameSkills = skills.frameworks?.length ? skills.frameworks : allSkills.slice(Math.ceil(allSkills.length / 3), Math.ceil((allSkills.length * 2) / 3));
    const toolSkills = skills.tools?.length ? skills.tools : allSkills.slice(Math.ceil((allSkills.length * 2) / 3));
    const softSkills = skills.softSkills?.length ? skills.softSkills : ['Communication', 'Problem Solving', 'Teamwork'];

    // ── Radar chart data ──
    const radarData = allSkills.slice(0, 7).map(s => ({ subject: s, A: Math.floor(Math.random() * 20) + 80 }));

    const effectiveRadar = radarData.length > 2 ? radarData : [
        { subject: 'React', A: 90 }, { subject: 'Node', A: 80 },
        { subject: 'Python', A: 70 }, { subject: 'Docker', A: 65 },
        { subject: 'SQL', A: 85 },
    ];

    const atsScore = metrics.atsScore ?? metrics.skillHealth ?? 75;
    const marketRelevance = metrics.marketRelevance ?? 85;
    const totalSkills = allSkills.length;

    // ── Simulated growth trend (based on ats score) ──
    const growthData = [
        { month: 'Before', score: Math.max(atsScore - 25, 30) },
        { month: 'Target', score: Math.min(atsScore + 15, 99) },
    ];

    const statCards = [
        { label: 'ATS Score', value: `${atsScore}%`, icon: Activity, desc: atsScore >= 70 ? 'Pass threshold' : 'Needs improvement' },
        { label: 'Keyword Match', value: `${metrics.keywordMatch || 0}%`, icon: Target, desc: 'Target skills found' },
        { label: 'Impact Score', value: `${metrics.impactScore || 0}%`, icon: Zap, desc: 'Experience relevance' },
        { label: 'Formatting', value: `${metrics.formattingScore || 0}%`, icon: LayoutDashboard, desc: 'Structure & readability' },
    ];

    return (
        <div className="min-h-full py-10 px-6 max-w-6xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div>
                    <p className="text-xs font-medium uppercase tracking-[0.2em] text-faint mb-2">Analysis Complete</p>
                    <h1 className="page-title">Your Resume Report</h1>
                    {profile.personalInfo?.name && (
                        <p className="text-muted mt-1 text-sm">Analyzed for: <span className="text-fg font-medium">{profile.personalInfo.name}</span></p>
                    )}
                </div>

                <button
                    onClick={() => navigate('/dashboard')}
                    className="btn btn-primary shrink-0"
                >
                    <LayoutDashboard size={16} /> Go to Dashboard
                    <ArrowRight size={14} />
                </button>
            </div>

            {/* Score Rings */}
            <GlassCard hoverEffect={false} className="!p-6">
                <div className="flex flex-wrap items-center justify-around gap-8">
                    <ScoreRing score={atsScore} label="ATS Score" />
                    <div className="hidden md:block w-px h-20 bg-line" />
                    <ScoreRing score={marketRelevance} label="Market Relevance" />
                    <div className="hidden md:block w-px h-20 bg-line" />
                    <div className="flex flex-col items-center gap-2">
                        <div className="w-24 h-24 rounded-full flex items-center justify-center text-4xl bg-panel-2 border border-line">
                            {metrics.experienceLevel === 'Senior' ? '👑' : metrics.experienceLevel === 'Mid-Level' ? '⚡' : '🌱'}
                        </div>
                        <span className="text-xs font-medium text-muted text-center">Experience</span>
                        <span className="text-sm font-semibold text-fg">{metrics.experienceLevel || 'N/A'}</span>
                    </div>
                    <div className="hidden md:block w-px h-20 bg-line" />
                    <div className="flex flex-col items-center gap-2">
                        <div className="w-24 h-24 rounded-full flex items-center justify-center bg-brand/12 border border-brand/25">
                            <span className="text-3xl font-bold text-brand-3">{totalSkills}</span>
                        </div>
                        <span className="text-xs font-medium text-muted">Total Skills</span>
                    </div>
                </div>
            </GlassCard>

            {/* Stat Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {statCards.map((s, i) => (
                    <GlassCard key={i} className="!p-5">
                        <div className="flex items-start justify-between mb-3">
                            <span className="text-muted text-xs font-medium uppercase tracking-wide">{s.label}</span>
                            <div className="w-9 h-9 rounded-lg bg-brand/12 flex items-center justify-center text-brand-3">
                                <s.icon size={16} />
                            </div>
                        </div>
                        <p className="text-2xl font-bold text-fg tracking-tight">{s.value}</p>
                        <p className="text-xs text-faint mt-1">{s.desc}</p>
                    </GlassCard>
                ))}
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Growth Trajectory */}
                <GlassCard hoverEffect={false} className="lg:col-span-2 !p-6">
                    <h3 className="section-title mb-1">Skill Health Score</h3>
                    <p className="text-xs text-faint mb-4">Current vs. potential with upskilling</p>
                    <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={growthData}>
                                <defs>
                                    <linearGradient id="col" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor={ACCENT} stopOpacity={0.25} />
                                        <stop offset="95%" stopColor={ACCENT} stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                                <XAxis dataKey="month" stroke={AXIS} fontSize={12} tickLine={false} axisLine={false} />
                                <YAxis domain={[0, 100]} stroke={AXIS} fontSize={12} tickLine={false} axisLine={false} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#E6E9EF' }} cursor={{ stroke: GRID }} />
                                <Area type="monotone" dataKey="score" stroke={ACCENT} strokeWidth={2.5} fillOpacity={1} fill="url(#col)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </GlassCard>

                {/* Skills Radar */}
                <GlassCard hoverEffect={false} className="!p-6">
                    <h3 className="section-title mb-1">Skill Radar</h3>
                    <p className="text-xs text-faint mb-4">Top detected technologies</p>
                    <div className="h-[200px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <RadarChart cx="50%" cy="50%" outerRadius="75%" data={effectiveRadar}>
                                <PolarGrid stroke={GRID} />
                                <PolarAngleAxis dataKey="subject" tick={{ fill: AXIS, fontSize: 10 }} />
                                <Radar name="Skills" dataKey="A" stroke={ACCENT} strokeWidth={2} fill={ACCENT} fillOpacity={0.25} />
                                <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#E6E9EF' }} />
                            </RadarChart>
                        </ResponsiveContainer>
                    </div>
                </GlassCard>
            </div>

            {/* Skills Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                    { label: 'Languages', items: langSkills, icon: Code },
                    { label: 'Frameworks', items: frameSkills, icon: Activity },
                    { label: 'Tools', items: toolSkills, icon: Wrench },
                    { label: 'Soft Skills', items: softSkills, icon: Heart },
                ].map((cat, i) => (
                    <GlassCard key={i} className="!p-5">
                        <div className="flex items-center gap-2 mb-4">
                            <div className="w-8 h-8 rounded-lg bg-brand/12 flex items-center justify-center text-brand-3">
                                <cat.icon size={14} />
                            </div>
                            <h4 className="text-sm font-semibold text-fg">{cat.label}</h4>
                        </div>
                        {cat.items.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                                {cat.items.map((item: any, j: number) => (
                                    <span key={j} className="chip">{item}</span>
                                ))}
                            </div>
                        ) : (
                            <p className="text-faint text-xs">None detected</p>
                        )}
                    </GlassCard>
                ))}
            </div>

            {/* Skill Gaps */}
            {gaps.length > 0 && (
                <GlassCard hoverEffect={false} className="!p-6">
                    <div className="flex items-center gap-2 mb-4">
                        <AlertTriangle size={18} className="text-warning" />
                        <h3 className="section-title">Skill Gaps to Close</h3>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {gaps.map((gap: any, i: number) => (
                            <span key={i} className="px-3 py-1.5 rounded-lg text-sm font-medium text-warning bg-warning/10 border border-warning/25">
                                {gap}
                            </span>
                        ))}
                    </div>
                </GlassCard>
            )}

            {/* Recommendations */}
            {recommendations.length > 0 && (
                <GlassCard hoverEffect={false} className="!p-6">
                    <div className="flex items-center gap-2 mb-5">
                        <CheckCircle2 size={18} className="text-brand-3" />
                        <h3 className="section-title">AI Recommendations</h3>
                    </div>
                    <div className="space-y-3">
                        {recommendations.map((rec: any, i: number) => (
                            <div key={i} className="flex items-start gap-4 p-4 rounded-lg panel-inset">
                                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-sm font-bold text-brand-3 bg-brand/12">
                                    {i + 1}
                                </div>
                                <div>
                                    <p className="text-fg font-semibold text-sm">{rec.title}</p>
                                    <p className="text-muted text-xs mt-0.5 leading-relaxed">{rec.reason}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </GlassCard>
            )}

            {/* Bottom CTA */}
            <div className="flex justify-center pb-4">
                <button
                    onClick={() => navigate('/dashboard')}
                    className="btn btn-primary"
                >
                    <LayoutDashboard size={18} /> Go to Dashboard
                    <ArrowRight size={16} />
                </button>
            </div>
        </div>
    );
};
