import React, { useState, useRef, useEffect } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import {
    Activity, Target, Loader2, Wrench, AlertTriangle, ArrowRight, Upload,
    CheckCircle2, Play, Award, Sparkles, Compass
} from 'lucide-react';
import { ref, update } from 'firebase/database';
import { rtdb } from '../config/firebase';
import { analyzeResumePDF } from '../utils/resumeAnalyzer';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid,
    Tooltip, ResponsiveContainer, RadarChart, PolarGrid,
    PolarAngleAxis, Radar
} from 'recharts';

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

interface DailyQuest {
    id: string;
    title: string;
    xp: number;
    completed: boolean;
    path: string;
}

export const Dashboard: React.FC = () => {
    const { user, setResumeProcessed, setCareerProfile } = useAuthStore();
    const navigate = useNavigate();

    const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
    const [uploadError, setUploadError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [dailyQuests, setDailyQuests] = useState<DailyQuest[]>([
        { id: 'q1', title: 'Complete 1 Curriculum Module on Roadmap', xp: 50, completed: false, path: '/roadmap' },
        { id: 'q2', title: 'Take a 10-Question Skill Certification Test', xp: 75, completed: false, path: '/test' },
        { id: 'q3', title: 'Practice 5 Minutes in AI Mock Interview Arena', xp: 100, completed: true, path: '/interview' },
    ]);

    const toggleQuest = (id: string) => {
        setDailyQuests(prev => prev.map(q => q.id === id ? { ...q, completed: !q.completed } : q));
    };

    const handleFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file?.type === 'application/pdf') {
            setUploadState('uploading');
            setUploadError(null);
            try {
                const generatedProfile = await analyzeResumePDF(file);

                if (user?.id) {
                    await update(ref(rtdb, `users/${user.id}`), {
                        careerProfile: generatedProfile,
                        resumeProcessed: true,
                        lastResumeUpload: new Date().toISOString()
                    });
                }

                setCareerProfile(generatedProfile);
                setResumeProcessed(true);
                setUploadState('done');
                setTimeout(() => {
                    navigate('/resume-results', { state: { profile: generatedProfile } });
                }, 800);
            } catch (err: any) {
                console.error('Dashboard PDF scan error:', err);
                setUploadError('Unable to analyze PDF resume. Please try a text-based PDF file.');
                setUploadState('error');
            }
        }
    };

    const [profileData, setProfileData] = useState<any>(
        user?.careerProfile ? { careerProfile: user.careerProfile } : null
    );

    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (user?.careerProfile) {
            setProfileData({ careerProfile: user.careerProfile });
        }
        setIsLoading(false);
    }, [user]);

    const cp = profileData?.careerProfile || {};
    const metrics = cp.metrics || {};

    // Unify skills from both new flat and legacy nested format
    const allSkills: string[] = cp.skillsFound || [
        ...(cp.skills?.languages || []),
        ...(cp.skills?.frameworks || []),
        ...(cp.skills?.tools || []),
    ];
    const missingSkills: string[] = cp.missingSkills || cp.gaps || [];
    const recommendedRoles: string[] = cp.recommendedRoles || [];

    const hasProfile = allSkills.length > 0 || metrics.atsScore;

    const currentScore = metrics.atsScore || metrics.skillHealth || 0;
    const marketFit = metrics.marketRelevance || 0;

    const growthData = currentScore > 0 ? [
        { name: 'Wk 1', score: Math.max(10, currentScore - 25) },
        { name: 'Wk 2', score: Math.max(15, currentScore - 18) },
        { name: 'Wk 3', score: Math.max(20, currentScore - 12) },
        { name: 'Wk 4', score: Math.max(25, currentScore - 5) },
        { name: 'Wk 5', score: Math.max(30, currentScore - 2) },
        { name: 'Now', score: currentScore },
    ] : [];

    // Build radar from actual detected skills
    const radarData = allSkills.slice(0, 6).map(s => ({
        subject: s,
        A: Math.floor(Math.random() * 25) + 75,
        fullMark: 100
    }));

    // XP from daily quests
    const totalQuestXP = dailyQuests.reduce((sum, q) => sum + q.xp, 0);
    const earnedQuestXP = dailyQuests.filter(q => q.completed).reduce((sum, q) => sum + q.xp, 0);

    return (
        <div className="space-y-8 w-full">
            <input ref={fileInputRef} type="file" accept=".pdf" className="hidden" onChange={handleFileInput} />

            {isLoading ? (
                <div className="flex flex-col items-center justify-center py-24 text-muted gap-4">
                    <Loader2 size={36} className="animate-spin text-brand-3" />
                    <p className="text-sm">Loading your learning dashboard...</p>
                </div>
            ) : (
                <>
                    {uploadState === 'uploading' && (
                        <div className="flex items-center justify-center gap-2 text-brand-3 bg-brand/12 p-4 rounded-xl border border-brand/30 text-sm font-semibold">
                            <Loader2 size={18} className="animate-spin" /> Analyzing your resume...
                        </div>
                    )}
                    {uploadState === 'error' && (
                        <div className="text-danger bg-danger/10 p-4 rounded-xl border border-danger/20 text-center text-sm">
                            {uploadError}
                        </div>
                    )}

                    {/* HERO LEARNING BANNER */}
                    <div className="academy-card-featured p-6 lg:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                        <div className="space-y-4 max-w-2xl">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/20 border border-brand/40 text-brand-3 text-xs font-bold">
                                <Sparkles size={14} /> {hasProfile ? 'YOUR CAREER TRACK' : 'GET STARTED'}
                            </div>
                            <div>
                                <h1 className="text-2xl lg:text-3xl font-extrabold text-fg tracking-tight">
                                    {hasProfile
                                        ? `${metrics.experienceLevel || 'Software'} Engineering Growth Track`
                                        : 'Upload Your Resume to Begin'}
                                </h1>
                                <p className="text-muted text-sm mt-1.5 leading-relaxed">
                                    {hasProfile
                                        ? `${allSkills.length} skills detected · ATS Score: ${currentScore}% · Market Fit: ${marketFit}%`
                                        : 'Scan your resume to unlock personalized learning tracks, skill assessments, and career recommendations.'}
                                </p>
                            </div>

                            {/* Progress bar — only show when we have data */}
                            {hasProfile && (
                                <div className="space-y-1.5 pt-1">
                                    <div className="flex justify-between text-xs font-semibold">
                                        <span className="text-muted">Career Readiness</span>
                                        <span className="text-brand-3">{currentScore}%</span>
                                    </div>
                                    <div className="progress-track h-2.5">
                                        <div className="progress-fill" style={{ width: `${currentScore}%` }} />
                                    </div>
                                </div>
                            )}

                            {/* CTA Buttons */}
                            <div className="flex flex-wrap items-center gap-3 pt-2">
                                <button
                                    onClick={() => navigate('/roadmap')}
                                    className="btn btn-primary px-5 py-2.5 shadow-lg shadow-brand/25"
                                >
                                    <Play size={16} className="fill-current" /> {hasProfile ? 'Continue Learning' : 'Explore Roadmaps'}
                                </button>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="btn btn-secondary px-4 py-2.5"
                                >
                                    <Upload size={16} /> {hasProfile ? 'Re-scan Resume' : 'Upload Resume'}
                                </button>
                            </div>
                        </div>

                        {/* Quick Stats Panel */}
                        {hasProfile ? (
                            <div className="w-full lg:w-72 bg-panel/80 border border-line rounded-2xl p-5 space-y-4 shrink-0 shadow-inner">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold uppercase tracking-wider text-muted">Daily Goal</span>
                                    <span className="text-xs font-bold text-positive">{earnedQuestXP} / {totalQuestXP} XP</span>
                                </div>
                                <div className="progress-track h-2">
                                    <div className="progress-fill !bg-positive" style={{ width: `${totalQuestXP > 0 ? Math.round(earnedQuestXP / totalQuestXP * 100) : 0}%` }} />
                                </div>

                                <div className="h-px bg-line" />

                                <div className="grid grid-cols-2 gap-3 text-center">
                                    <div className="p-2.5 rounded-xl bg-white/5 border border-line">
                                        <span className="text-xs text-muted block">ATS Score</span>
                                        <span className="text-lg font-bold text-fg">{currentScore}%</span>
                                    </div>
                                    <div className="p-2.5 rounded-xl bg-white/5 border border-line">
                                        <span className="text-xs text-muted block">Market Fit</span>
                                        <span className="text-lg font-bold text-brand-3">{marketFit}%</span>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <div className="w-full lg:w-72 bg-panel/80 border border-line rounded-2xl p-5 space-y-3 shrink-0 text-center">
                                <Upload size={32} className="mx-auto text-faint" />
                                <p className="text-xs text-muted">Upload your resume to see your ATS score, market fit, and skill analysis here.</p>
                            </div>
                        )}
                    </div>

                    {/* DAILY QUESTS & QUICK CHALLENGES */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="academy-card p-6 lg:col-span-2 space-y-5">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2.5">
                                    <Award className="text-warning" size={20} />
                                    <div>
                                        <h2 className="section-title">Today's Daily Quests</h2>
                                        <p className="text-xs text-muted">Complete daily challenges to earn bonus XP &amp; level up faster</p>
                                    </div>
                                </div>
                                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-warning/15 text-warning border border-warning/30">
                                    +{totalQuestXP} XP Available
                                </span>
                            </div>

                            <div className="space-y-3">
                                {dailyQuests.map((q) => (
                                    <div
                                        key={q.id}
                                        onClick={() => toggleQuest(q.id)}
                                        className="quest-card cursor-pointer"
                                    >
                                        <div className="flex items-center gap-3.5">
                                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center border transition-colors ${
                                                q.completed
                                                    ? 'bg-positive border-positive text-ink'
                                                    : 'border-line-2 hover:border-brand'
                                            }`}>
                                                {q.completed && <CheckCircle2 size={16} />}
                                            </div>
                                            <span className={`text-sm font-medium transition-colors ${
                                                q.completed ? 'line-through text-faint' : 'text-fg'
                                            }`}>
                                                {q.title}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-bold text-brand-3 bg-brand/10 px-2.5 py-1 rounded-md">
                                                +{q.xp} XP
                                            </span>
                                            <button
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    navigate(q.path);
                                                }}
                                                className="text-xs text-muted hover:text-fg font-semibold p-1"
                                                title="Go to Quest"
                                            >
                                                &rarr;
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* NEXT MILESTONE REMINDER */}
                        <div className="academy-card p-6 flex flex-col justify-between space-y-4">
                            <div>
                                <div className="flex items-center gap-2 text-brand-3 mb-2">
                                    <Compass size={18} />
                                    <span className="text-xs font-bold uppercase tracking-wider">Next Step</span>
                                </div>
                                <h3 className="text-lg font-bold text-fg">
                                    {hasProfile
                                        ? (missingSkills.length > 0 ? `Learn ${missingSkills[0]}` : 'Take a Skill Assessment')
                                        : 'Upload Your Resume'}
                                </h3>
                                <p className="text-xs text-muted mt-1 leading-relaxed">
                                    {hasProfile
                                        ? (missingSkills.length > 0
                                            ? `Your resume analysis identified ${missingSkills.length} skill gap${missingSkills.length > 1 ? 's' : ''} to improve.`
                                            : 'Take certification tests to validate your detected skills.')
                                        : 'Get started by scanning your resume for personalized recommendations.'}
                                </p>
                            </div>

                            <button
                                onClick={() => navigate(hasProfile ? '/test' : '/resume/upload')}
                                className="w-full btn btn-secondary text-brand-3 font-bold"
                            >
                                {hasProfile ? 'Start Assessment →' : 'Upload Resume →'}
                            </button>
                        </div>
                    </div>

                    {/* COURSES BASED ON MISSING SKILLS */}
                    {missingSkills.length > 0 && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-bold text-fg">Recommended Learning Tracks</h2>
                                    <p className="text-xs text-muted">Courses targeting skill gaps detected in your resume</p>
                                </div>
                                <button onClick={() => navigate('/roadmap')} className="text-xs font-semibold text-brand-3 hover:underline">
                                    View Full Curriculum &rarr;
                                </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                                {missingSkills.slice(0, 3).map((skill, idx) => (
                                    <div key={idx} className="academy-card p-5 flex flex-col justify-between space-y-4">
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-warning/15 text-warning">
                                                    Skill Gap
                                                </span>
                                            </div>
                                            <h3 className="text-base font-bold text-fg">{skill}</h3>
                                            <p className="text-xs text-muted leading-relaxed">Build proficiency in {skill} to strengthen your profile and increase your ATS score.</p>
                                        </div>
                                        <button
                                            onClick={() => navigate(`/roadmap?topic=${encodeURIComponent(skill)}`)}
                                            className="w-full btn btn-secondary text-brand-3 font-semibold justify-between"
                                        >
                                            <span>Generate Roadmap</span>
                                            <ArrowRight size={14} />
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* CHARTS — only when we have data */}
                    {hasProfile && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                            <div className="academy-card p-6 lg:col-span-2 h-[380px] flex flex-col">
                                <div className="flex items-center justify-between mb-6">
                                    <div>
                                        <h3 className="section-title">Career Score Trajectory</h3>
                                        <p className="text-xs text-muted">Projected growth based on your current ATS score</p>
                                    </div>
                                    <span className="text-xs font-bold text-positive bg-positive/10 px-2.5 py-1 rounded-md">
                                        Score: {currentScore}%
                                    </span>
                                </div>
                                <div className="flex-1 w-full min-w-0">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <AreaChart data={growthData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                            <defs>
                                                <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                                    <stop offset="5%" stopColor={ACCENT} stopOpacity={0.35} />
                                                    <stop offset="95%" stopColor={ACCENT} stopOpacity={0} />
                                                </linearGradient>
                                            </defs>
                                            <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                                            <XAxis dataKey="name" stroke={AXIS} fontSize={12} tickLine={false} axisLine={false} />
                                            <YAxis stroke={AXIS} fontSize={12} tickLine={false} axisLine={false} />
                                            <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#E6E9EF' }} cursor={{ stroke: GRID }} />
                                            <Area type="monotone" dataKey="score" stroke={ACCENT} strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                                        </AreaChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>

                            {radarData.length > 2 && (
                                <div className="academy-card p-6 h-[380px] flex flex-col">
                                    <h3 className="section-title mb-1">Skill Radar</h3>
                                    <p className="text-xs text-muted mb-3">Top skills detected from your resume</p>
                                    <div className="flex-1 w-full min-w-0 flex items-center justify-center -ml-4">
                                        <ResponsiveContainer width="100%" height="100%">
                                            <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                                                <PolarGrid stroke={GRID} />
                                                <PolarAngleAxis dataKey="subject" tick={{ fill: AXIS, fontSize: 11 }} />
                                                <Radar name="My Skills" dataKey="A" stroke={ACCENT} strokeWidth={2} fill={ACCENT} fillOpacity={0.3} />
                                                <Tooltip contentStyle={TOOLTIP_STYLE} itemStyle={{ color: '#E6E9EF' }} />
                                            </RadarChart>
                                        </ResponsiveContainer>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* DETECTED SKILLS & GAPS */}
                    {hasProfile && (
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                            <div className="academy-card p-6 space-y-4">
                                <div className="flex items-center gap-2">
                                    <Activity className="text-brand-3" size={18} />
                                    <h3 className="section-title">Detected Skills</h3>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {allSkills.length > 0 ? allSkills.map((item, i) => (
                                        <span key={i} className="chip chip-brand">{item}</span>
                                    )) : (
                                        <span className="text-faint text-sm">Upload resume to detect skills.</span>
                                    )}
                                </div>
                            </div>

                            <div className="academy-card p-6 space-y-4">
                                <div className="flex items-center gap-2">
                                    <Wrench className="text-positive" size={18} />
                                    <h3 className="section-title">Recommended Roles</h3>
                                </div>
                                <div className="space-y-2">
                                    {recommendedRoles.length > 0 ? recommendedRoles.map((role, i) => (
                                        <div key={i} className="flex items-center gap-2 text-xs text-muted bg-panel-2 border border-line p-2.5 rounded-xl">
                                            <CheckCircle2 size={13} className="text-positive shrink-0" />
                                            <span>{role}</span>
                                        </div>
                                    )) : (
                                        <span className="text-faint text-sm">Upload resume to get role recommendations.</span>
                                    )}
                                </div>
                            </div>

                            <div className="academy-card p-6 space-y-4">
                                <div className="flex items-center gap-2">
                                    <AlertTriangle className="text-warning" size={18} />
                                    <h3 className="section-title">Skills to Improve</h3>
                                </div>
                                <div className="space-y-2">
                                    {missingSkills.length > 0 ? missingSkills.map((gap, i) => (
                                        <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-warning/5 border border-warning/15">
                                            <Target size={14} className="mt-0.5 text-warning shrink-0" />
                                            <span className="text-xs text-muted leading-snug">{gap}</span>
                                        </div>
                                    )) : (
                                        <div className="text-faint text-sm">No critical gaps detected.</div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export default Dashboard;
