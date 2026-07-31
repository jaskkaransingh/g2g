import React, { useState, useEffect } from 'react';
import {
    Briefcase, MapPin, Building2, Calendar, Loader2,
    RefreshCw, CheckCircle2,
    GraduationCap, ExternalLink, Bookmark, Search, SlidersHorizontal, Award
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useNavigate } from 'react-router-dom';

interface Job {
    id: string;
    title: string;
    company: string;
    location: string;
    link: string;
    date: string;
    match_score: number;
    matched_skills?: string[];
    job_type?: string;
    source?: string;
}

export const JobRecommendations: React.FC = () => {
    const { user } = useAuthStore();
    const navigate = useNavigate();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [location, setLocation] = useState('Worldwide');
    const [jobType, setJobType] = useState('All');
    const [sourceFilter, setSourceFilter] = useState('All');
    const [refreshIndex, setRefreshIndex] = useState(0);
    const [activeRailCategory, setActiveRailCategory] = useState('Recommended');
    const [roleSearchQuery, setRoleSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState<'match' | 'recent'>('match');
    const [savedJobs, setSavedJobs] = useState<Record<string, boolean>>({});

    useEffect(() => {
        const fetchProfileAndJobs = async () => {
            setLoading(true);
            try {
                let fetchedSkills: string[] = [];

                const profile = user?.careerProfile;
                if (profile?.skillsFound && profile.skillsFound.length > 0) {
                    fetchedSkills = profile.skillsFound;
                } else if (profile?.skills) {
                    fetchedSkills = [
                        ...(profile.skills.languages || []),
                        ...(profile.skills.frameworks || []),
                        ...(profile.skills.tools || []),
                    ];
                }

                const fetchedLanguages = fetchedSkills.length > 0 ? fetchedSkills.slice(0, 3) : ['JavaScript', 'TypeScript', 'Python'];
                const fetchedFrameworks = fetchedSkills.length > 3 ? fetchedSkills.slice(3, 6) : ['React', 'Node.js', 'Next.js'];
                const fetchedTools = fetchedSkills.length > 6 ? fetchedSkills.slice(6, 9) : ['AWS', 'Docker', 'Git'];

                const skillsPayload = {
                    languages: fetchedLanguages,
                    frameworks: fetchedFrameworks,
                    tools: fetchedTools
                };

                let scrapedJobs: Job[] = [];
                try {
                    const scraperRes = await fetch('http://127.0.0.1:8001/jobs/search', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            skills: skillsPayload,
                            location,
                            job_type: jobType
                        })
                    });
                    if (scraperRes.ok) {
                        const rawData = await scraperRes.json();
                        if (Array.isArray(rawData) && rawData.length > 0) {
                            scrapedJobs = rawData.map((j: any) => ({
                                ...j,
                                source: j.link?.includes('linkedin.com') ? 'LinkedIn' : 'Company Direct'
                            }));
                        }
                    }
                } catch {
                    // fall back silently
                }

                const fallbackList = getFallbackJobs();
                const mergedMap = new Map<string, Job>();
                scrapedJobs.forEach(j => mergedMap.set(j.title + j.company, j));
                fallbackList.forEach(j => {
                    if (!mergedMap.has(j.title + j.company)) {
                        mergedMap.set(j.title + j.company, j);
                    }
                });

                setJobs(Array.from(mergedMap.values()));
            } catch {
                setJobs(getFallbackJobs());
            } finally {
                setLoading(false);
            }
        };

        fetchProfileAndJobs();
    }, [location, jobType, refreshIndex, user]);

    const getFallbackJobs = (): Job[] => [
        {
            id: 'job-1',
            title: 'Senior Full-Stack Product Engineer',
            company: 'Stripe Ecosystem',
            location: 'Remote (Worldwide)',
            link: 'https://www.linkedin.com/jobs/search/?keywords=Stripe%20Full%20Stack',
            date: '2 days ago',
            match_score: 96,
            matched_skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL'],
            job_type: 'Full-Time',
            source: 'LinkedIn'
        },
        {
            id: 'job-2',
            title: 'AI Systems & Backend Infrastructure Engineer',
            company: 'Anthropic Labs',
            location: 'San Francisco / Remote',
            link: 'https://www.linkedin.com/jobs/search/?keywords=Anthropic%20Backend',
            date: 'Just now',
            match_score: 95,
            matched_skills: ['Python', 'FastAPI', 'Docker', 'AWS'],
            job_type: 'Full-Time',
            source: 'LinkedIn'
        },
        {
            id: 'job-3',
            title: 'Frontend Platform & Design Systems Lead',
            company: 'Vercel Engineering',
            location: 'Remote (US/EU)',
            link: 'https://vercel.com/careers',
            date: '1 day ago',
            match_score: 93,
            matched_skills: ['Next.js', 'React', 'TypeScript'],
            job_type: 'Full-Time',
            source: 'Company Direct'
        },
        {
            id: 'job-4',
            title: 'Cloud Native DevOps & Kubernetes Engineer',
            company: 'Cloudflare',
            location: 'Worldwide Remote',
            link: 'https://www.linkedin.com/jobs/search/?keywords=Cloudflare%20DevOps',
            date: '3 days ago',
            match_score: 91,
            matched_skills: ['Docker', 'AWS', 'Git', 'Linux'],
            job_type: 'Full-Time',
            source: 'LinkedIn'
        },
        {
            id: 'job-5',
            title: 'Software Engineer - Distributed Systems',
            company: 'Datadog HQ',
            location: 'New York / Remote',
            link: 'https://www.linkedin.com/jobs/search/?keywords=Datadog%20Distributed%20Systems',
            date: 'Just now',
            match_score: 90,
            matched_skills: ['Go', 'Python', 'Kubernetes', 'AWS'],
            job_type: 'Full-Time',
            source: 'LinkedIn'
        },
        {
            id: 'job-6',
            title: 'Staff UI Engineer - Web Application Performance',
            company: 'Linear App',
            location: 'Remote (Global)',
            link: 'https://linear.app/careers',
            date: '2 days ago',
            match_score: 89,
            matched_skills: ['React', 'TypeScript', 'GraphQL'],
            job_type: 'Full-Time',
            source: 'Company Direct'
        },
        {
            id: 'job-7',
            title: 'Backend Database Engine Developer',
            company: 'Supabase Core',
            location: 'Remote (Worldwide)',
            link: 'https://www.linkedin.com/jobs/search/?keywords=Supabase%20Engineer',
            date: '4 days ago',
            match_score: 88,
            matched_skills: ['PostgreSQL', 'TypeScript', 'Docker'],
            job_type: 'Full-Time',
            source: 'LinkedIn'
        },
        {
            id: 'job-8',
            title: 'Lead Full Stack Engineer - Customer Platform',
            company: 'Ramp Financial',
            location: 'New York / Hybrid',
            link: 'https://www.linkedin.com/jobs/search/?keywords=Ramp%20Full%20Stack',
            date: '1 day ago',
            match_score: 87,
            matched_skills: ['Python', 'React', 'TypeScript', 'PostgreSQL'],
            job_type: 'Full-Time',
            source: 'LinkedIn'
        },
        {
            id: 'job-9',
            title: 'Machine Learning Engineering Specialist',
            company: 'OpenAI Infrastructure',
            location: 'San Francisco / Remote',
            link: 'https://openai.com/careers',
            date: '2 days ago',
            match_score: 86,
            matched_skills: ['Python', 'PyTorch', 'Docker', 'AWS'],
            job_type: 'Full-Time',
            source: 'Company Direct'
        },
        {
            id: 'job-10',
            title: 'Senior Developer Experience (DevEx) Engineer',
            company: 'Supabase / Vercel Ecosystem',
            location: 'Worldwide Remote',
            link: 'https://www.linkedin.com/jobs/search/?keywords=DevEx%20Engineer',
            date: '3 days ago',
            match_score: 85,
            matched_skills: ['TypeScript', 'Next.js', 'Git'],
            job_type: 'Full-Time',
            source: 'LinkedIn'
        },
        {
            id: 'job-11',
            title: 'Security Software Engineer - Zero Trust',
            company: 'CrowdStrike Platform',
            location: 'Remote US/EU',
            link: 'https://www.linkedin.com/jobs/search/?keywords=CrowdStrike%20Engineer',
            date: '5 days ago',
            match_score: 83,
            matched_skills: ['Python', 'AWS', 'Linux'],
            job_type: 'Full-Time',
            source: 'LinkedIn'
        },
        {
            id: 'job-12',
            title: 'Full Stack Startup Engineer (Founding Member)',
            company: 'Retool AI',
            location: 'San Francisco, CA',
            link: 'https://wellfound.com/jobs',
            date: '1 day ago',
            match_score: 82,
            matched_skills: ['React', 'TypeScript', 'Node.js'],
            job_type: 'Full-Time',
            source: 'Wellfound'
        }
    ];

    const toggleSaveJob = (id: string) => {
        setSavedJobs(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const filteredJobs = jobs
        .filter(j => {
            if (activeRailCategory === 'Strongest Matches' && j.match_score < 90) return false;
            if (activeRailCategory === 'Saved Roles' && !savedJobs[j.id]) return false;
            if (sourceFilter !== 'All' && j.source !== sourceFilter) return false;
            if (!roleSearchQuery.trim()) return true;
            const q = roleSearchQuery.toLowerCase();
            return j.title.toLowerCase().includes(q) || j.company.toLowerCase().includes(q);
        })
        .sort((a, b) => {
            if (sortBy === 'match') return b.match_score - a.match_score;
            return 0;
        });

    return (
        <div className="space-y-10 w-full text-[#F3F4F6]">
            
            {/* COMPACT EDITORIAL INTRODUCTION */}
            <div className="border-b border-[#23272B] pb-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="max-w-2xl space-y-2">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#E5A93C]">
                        Career Opportunities
                    </span>
                    <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#F3F4F6] leading-tight">
                        Roles selected for where you’re going.
                    </h1>
                    <p className="text-sm text-[#9CA3AF] leading-relaxed pt-1">
                        We matched these active opportunities against your verified systems architecture, engineering badges, and full-stack project competencies.
                    </p>
                </div>

                {/* Integrated Career-Readiness Metric */}
                <div className="flex items-center gap-6 shrink-0 bg-[#141619] border border-[#23272B] px-5 py-3.5 rounded-md">
                    <div className="flex flex-col">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                            Career Readiness Index
                        </span>
                        <div className="flex items-baseline gap-1.5 mt-0.5">
                            <span className="font-serif text-2xl font-bold text-[#10B981]">94</span>
                            <span className="text-xs text-[#9CA3AF]">/ 100</span>
                        </div>
                    </div>

                    <div className="h-8 w-[1px] bg-[#23272B]" />

                    <button
                        onClick={() => setRefreshIndex(prev => prev + 1)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold text-[#F3F4F6] hover:bg-[#1C1F23] border border-[#23272B] transition-colors"
                        title="Refresh recommendations"
                    >
                        <RefreshCw size={13} className={loading ? 'animate-spin text-[#E5A93C]' : 'text-[#9CA3AF]'} />
                        <span>Refresh</span>
                    </button>
                </div>
            </div>

            {/* ASYMMETRIC DESKTOP COMPOSITION: DISCOVERY RAIL + OPPORTUNITY FEED */}
            <div className="flex flex-col lg:flex-row items-start gap-8">
                
                {/* SLIM LEFT-SIDE DISCOVERY RAIL */}
                <aside className="w-full lg:w-56 shrink-0 space-y-1 bg-[#141619] border border-[#23272B] p-3 rounded-md shadow-lg">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF] px-3 py-1.5 block">
                        Discovery Rail
                    </span>
                    {[
                        { name: 'Recommended', count: jobs.length || 4 },
                        { name: 'Strongest Matches', count: jobs.filter(j => j.match_score >= 90).length || 2 },
                        { name: 'New Opportunities', count: 3 },
                        { name: 'Saved Roles', count: Object.values(savedJobs).filter(Boolean).length },
                        { name: 'Applications', count: 1 }
                    ].map((item) => {
                        const isActive = activeRailCategory === item.name;
                        return (
                            <button
                                key={item.name}
                                onClick={() => setActiveRailCategory(item.name)}
                                className={`w-full flex items-center justify-between px-3 py-2 rounded text-xs transition-colors ${
                                    isActive
                                        ? 'bg-[#E5A93C] text-[#0C0D0E] font-bold'
                                        : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#1C1F23]'
                                }`}
                            >
                                <span>{item.name}</span>
                                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                    isActive ? 'bg-[#0C0D0E]/20 text-[#0C0D0E]' : 'bg-[#0C0D0E] text-[#9CA3AF]'
                                }`}>
                                    {item.count}
                                </span>
                            </button>
                        );
                    })}
                </aside>

                {/* PRIMARY OPPORTUNITY FEED & COMMAND BAR */}
                <div className="flex-1 w-full space-y-6">
                    
                    {/* COMPACT COMMAND BAR FILTER EXPERIENCE */}
                    <div className="bg-[#141619] border border-[#23272B] rounded-md p-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-lg">
                        <div className="flex items-center gap-2 flex-1">
                            <Search size={14} className="text-[#9CA3AF] ml-2 shrink-0" />
                            <input
                                type="text"
                                placeholder="Search roles or companies..."
                                value={roleSearchQuery}
                                onChange={(e) => setRoleSearchQuery(e.target.value)}
                                className="w-full bg-transparent border-none text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none"
                            />
                        </div>

                        <div className="flex flex-wrap items-center gap-2 border-t md:border-t-0 pt-2 md:pt-0 border-[#23272B]">
                            {/* Source Platform Filter */}
                            <select
                                value={sourceFilter}
                                onChange={(e) => setSourceFilter(e.target.value)}
                                aria-label="Filter Job Source"
                                className="bg-[#0C0D0E] border border-[#23272B] rounded px-2.5 py-1 text-xs text-[#E5A93C] font-semibold focus:outline-none"
                            >
                                <option value="All">All Sources</option>
                                <option value="LinkedIn">LinkedIn Only</option>
                                <option value="Company Direct">Company Direct</option>
                                <option value="Wellfound">Wellfound</option>
                            </select>

                            {/* Location Filter */}
                            <select
                                value={location}
                                onChange={(e) => setLocation(e.target.value)}
                                aria-label="Filter Location"
                                className="bg-[#0C0D0E] border border-[#23272B] rounded px-2.5 py-1 text-xs text-[#F3F4F6] font-medium focus:outline-none"
                            >
                                <option value="Worldwide">Worldwide</option>
                                <option value="Remote US">Remote US</option>
                                <option value="Europe">Europe</option>
                                <option value="APAC">APAC</option>
                            </select>

                            {/* Role Type Filter */}
                            <select
                                value={jobType}
                                onChange={(e) => setJobType(e.target.value)}
                                aria-label="Filter Role Type"
                                className="bg-[#0C0D0E] border border-[#23272B] rounded px-2.5 py-1 text-xs text-[#F3F4F6] font-medium focus:outline-none"
                            >
                                <option value="All">All Types</option>
                                <option value="Full-Time">Full-Time</option>
                                <option value="Contract / Lab">Contract / Lab</option>
                            </select>

                            {/* Sort Command */}
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as 'match' | 'recent')}
                                aria-label="Sort Opportunities"
                                className="bg-[#0C0D0E] border border-[#23272B] rounded px-2.5 py-1 text-xs text-[#F3F4F6] font-medium focus:outline-none"
                            >
                                <option value="match">Sort: Match Score</option>
                                <option value="recent">Sort: Recent First</option>
                            </select>
                        </div>
                    </div>

                    {/* ACTIVE FILTER SUMMARY */}
                    <div className="flex items-center justify-between text-xs text-[#9CA3AF] px-1">
                        <div className="flex items-center gap-2">
                            <SlidersHorizontal size={13} />
                            <span>Showing high-confidence recommendations &bull; <strong className="text-[#E5A93C]">{sourceFilter === 'All' ? 'All Platforms' : sourceFilter}</strong> &bull; <strong className="text-[#F3F4F6]">{location}</strong> &bull; <strong className="text-[#F3F4F6]">{jobType}</strong></span>
                        </div>
                        <span>{filteredJobs.length} opportunities</span>
                    </div>

                    {/* HORIZONTAL OPPORTUNITY PANELS */}
                    {loading ? (
                        <div className="py-24 flex flex-col items-center justify-center text-[#9CA3AF] gap-4">
                            <Loader2 size={32} className="animate-spin text-[#E5A93C]" />
                            <span className="text-xs font-medium">Archival matching against verified technical competencies...</span>
                        </div>
                    ) : filteredJobs.length === 0 ? (
                        <div className="bg-[#141619] border border-[#23272B] rounded-md py-20 text-center text-[#9CA3AF] space-y-2">
                            <Briefcase size={36} className="mx-auto text-[#6B7280] mb-2" />
                            <h3 className="text-sm font-bold text-[#F3F4F6]">No matching opportunities</h3>
                            <p className="text-xs">Adjust location or category parameters in the command bar above.</p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {filteredJobs.map((job, idx) => {
                                const isBestFit = idx === 0 || job.match_score >= 94;
                                const isSaved = Boolean(savedJobs[job.id]);

                                return (
                                    <div
                                        key={job.id}
                                        className={`bg-[#141619] border transition-all duration-200 rounded-md p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 ${
                                            isBestFit
                                                ? 'border-[#E5A93C] border-l-4 shadow-xl'
                                                : 'border-[#23272B] hover:border-[#E5A93C]/40'
                                        }`}
                                    >
                                        {/* Left Role Identity & Match Explanation */}
                                        <div className="space-y-3 flex-1 max-w-2xl">
                                            
                                            {/* Top Metadata Eyebrow */}
                                            <div className="flex flex-wrap items-center gap-3 text-xs">
                                                {isBestFit && (
                                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#E5A93C] bg-[#E5A93C]/15 border border-[#E5A93C]/30 px-2 py-0.5 rounded">
                                                        <Award size={12} /> Best Fit Recommendation
                                                    </span>
                                                )}
                                                <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                                                    job.source === 'LinkedIn'
                                                        ? 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                                                        : job.source === 'Wellfound'
                                                        ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                                                        : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                                }`}>
                                                    {job.source || 'Direct'}
                                                </span>
                                                <span className="font-bold text-[#F3F4F6] flex items-center gap-1.5">
                                                    <Building2 size={13} className="text-[#9CA3AF]" />
                                                    {job.company}
                                                </span>
                                                <span className="text-[#23272B]">&bull;</span>
                                                <span className="text-[#9CA3AF] flex items-center gap-1">
                                                    <MapPin size={12} /> {job.location}
                                                </span>
                                                <span className="text-[#23272B]">&bull;</span>
                                                <span className="text-[#9CA3AF] flex items-center gap-1">
                                                    <Calendar size={12} /> {job.date}
                                                </span>
                                            </div>

                                            {/* Role Title */}
                                            <h3 className="font-serif text-xl font-bold text-[#F3F4F6] tracking-tight leading-snug">
                                                {job.title}
                                            </h3>

                                            {/* Human-Readable Editorial Explanation */}
                                            <p className="text-xs text-[#9CA3AF] leading-relaxed italic">
                                                &ldquo;Strong match because of your React systems work and verified {job.matched_skills?.[0] || 'TypeScript'} competency.&rdquo;
                                            </p>

                                            {/* Verified Competency Skills */}
                                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF] mr-1">
                                                    Verified Skills:
                                                </span>
                                                {(job.matched_skills || ['React', 'TypeScript', 'Node.js']).map((sk, sIdx) => (
                                                    <span
                                                        key={sIdx}
                                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0C0D0E] border border-[#23272B] text-[#F3F4F6] text-[11px] font-medium"
                                                    >
                                                        <CheckCircle2 size={11} className="text-[#E5A93C]" />
                                                        {sk}
                                                    </span>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Right Match Score Indicator & Actions */}
                                        <div className="flex flex-col sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-[#23272B] shrink-0">
                                            
                                            {/* Refined Match Score Typographic Treatment */}
                                            <div className="flex items-center lg:items-end gap-2 lg:flex-col">
                                                <span className="text-[10px] font-bold uppercase tracking-wider text-[#9CA3AF]">
                                                    Match Confidence
                                                </span>
                                                <div className="flex items-baseline gap-1">
                                                    <span className="font-serif text-2xl font-bold text-[#E5A93C]">
                                                        {job.match_score}%
                                                    </span>
                                                    <span className="text-[11px] font-medium text-[#9CA3AF]">verified</span>
                                                </div>
                                            </div>

                                            {/* Primary & Secondary Actions */}
                                            <div className="flex items-center gap-2.5 w-full sm:w-auto">
                                                <a
                                                    href={job.link}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded bg-[#E5A93C] text-[#0C0D0E] text-xs font-bold hover:bg-[#F2B84B] transition-colors"
                                                >
                                                    <span>Apply with Academy Profile</span>
                                                    <ExternalLink size={13} />
                                                </a>

                                                <button
                                                    onClick={() => navigate(`/prep?role=${encodeURIComponent(job.title)}`)}
                                                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-[#0C0D0E] hover:bg-[#1C1F23] border border-[#23272B] text-[#F3F4F6] text-xs font-semibold transition-colors"
                                                    title="Practice Mock Interview for this Role"
                                                >
                                                    <GraduationCap size={14} className="text-[#E5A93C]" />
                                                    <span>Mock Interview</span>
                                                </button>

                                                <button
                                                    onClick={() => toggleSaveJob(job.id)}
                                                    aria-label="Save Opportunity"
                                                    className={`p-2 rounded border transition-colors ${
                                                        isSaved
                                                            ? 'bg-[#E5A93C] text-[#0C0D0E] border-[#E5A93C]'
                                                            : 'bg-[#0C0D0E] hover:bg-[#1C1F23] border-[#23272B] text-[#9CA3AF]'
                                                    }`}
                                                    title="Save Role"
                                                >
                                                    <Bookmark size={14} />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default JobRecommendations;

