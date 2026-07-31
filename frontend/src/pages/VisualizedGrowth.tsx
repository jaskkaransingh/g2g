import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '../store/useAuthStore';
import {
    Video,
    Sparkles,
    Loader2,
    Play,
    Download,
    RotateCcw,
    ShieldCheck,
    Trophy,
    Star,
    Zap
} from 'lucide-react';

export const VisualizedGrowth: React.FC = () => {
    const { user } = useAuthStore();
    const [isGenerating, setIsGenerating] = useState(false);
    const [videoUrl, setVideoUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);

    // Map user skills to Manim payload
    const getSkillsData = () => {
        if (!user?.careerProfile?.skills) return { before: {}, after: {} };

        const { languages = [], frameworks = [], tools = [] } = user.careerProfile.skills;
        const allSkills = [...languages, ...frameworks, ...tools].slice(0, 5);

        const before: Record<string, number> = {};
        const after: Record<string, number> = {};

        allSkills.forEach(skill => {
            before[skill] = Math.floor(Math.random() * 4) + 2; // Mock before data
            after[skill] = Math.floor(Math.random() * 4) + 7;  // Mock after data
        });

        return { before, after };
    };

    const generateVideo = async () => {
        setIsGenerating(true);
        setError(null);
        setProgress(0);
        setVideoUrl(null);

        // Simulation of progress
        const interval = setInterval(() => {
            setProgress(prev => {
                if (prev >= 90) return prev;
                return prev + (Math.random() * 5);
            });
        }, 1000);

        try {
            const { before, after } = getSkillsData();
            const achievements = user?.careerProfile?.recommendations?.map(r => r.title).slice(0, 2) || ["Mastered Core Concepts"];

            const response = await fetch('http://127.0.0.1:8000/generate-growth-video', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    user_name: user?.name || 'Developer',
                    skills_before: before,
                    skills_after: after,
                    achievements: achievements,
                    certification_title: "AI-Powered Career Evolution"
                }),
            });

            if (!response.ok) throw new Error('Failed to generate video');

            const data = await response.json();
            if (data.error) throw new Error(data.details || data.error);

            // Manim backend returns video url relative to its media folder
            // Adding a cache-buster timestamp to ensure the latest render is fetched
            setVideoUrl(`http://127.0.0.1:8000${data.video_url}?t=${Date.now()}`);
            setProgress(100);
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred during rendering');
        } finally {
            clearInterval(interval);
            setIsGenerating(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto py-8 px-4">
            <header className="mb-12">
                <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-lg bg-brand/12 flex items-center justify-center text-brand-3">
                        <Video size={24} />
                    </div>
                    <div>
                        <h1 className="page-title">Visualized Growth</h1>
                        <p className="text-muted text-sm mt-1">See your career transformation in motion through AI-generated animations.</p>
                    </div>
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Left: Video Player Area */}
                <div className="lg:col-span-8">
                    <div className="relative aspect-video panel rounded-xl overflow-hidden group">
                        <AnimatePresence mode="wait">
                            {!videoUrl && !isGenerating ? (
                                <motion.div
                                    key="placeholder"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="absolute inset-0 flex flex-col items-center justify-center p-12 text-center"
                                >
                                    <div className="w-24 h-24 rounded-full bg-panel-2 border border-line flex items-center justify-center mb-6">
                                        <Play className="text-faint ml-1" size={40} />
                                    </div>
                                    <h3 className="text-xl font-semibold text-fg mb-2 tracking-tight">Ready to Visualize?</h3>
                                    <p className="text-muted text-sm max-w-sm mb-8">
                                        We'll analyze your skills and create a high-quality Manim animation documenting your growth journey.
                                    </p>
                                    <button
                                        onClick={generateVideo}
                                        className="btn btn-primary"
                                    >
                                        <Sparkles size={18} /> Generate My Video
                                    </button>
                                </motion.div>
                            ) : isGenerating ? (
                                <motion.div
                                    key="generating"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    exit={{ opacity: 0 }}
                                    className="absolute inset-0 flex flex-col items-center justify-center p-12 bg-ink/60"
                                >
                                    <div className="relative w-32 h-32 mb-8">
                                        <svg className="w-full h-full transform -rotate-90">
                                            <circle
                                                cx="64"
                                                cy="64"
                                                r="60"
                                                stroke="#232936"
                                                strokeWidth="4"
                                                fill="transparent"
                                            />
                                            <motion.circle
                                                cx="64"
                                                cy="64"
                                                r="60"
                                                stroke="#E5A93C"
                                                strokeWidth="4"
                                                fill="transparent"
                                                strokeDasharray="377"
                                                initial={{ strokeDashoffset: 377 }}
                                                animate={{ strokeDashoffset: 377 - (377 * progress) / 100 }}
                                            />
                                        </svg>
                                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                                            <span className="text-2xl font-bold text-fg">{Math.round(progress)}%</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2 text-brand-3 font-semibold mb-2">
                                        <Loader2 size={18} className="animate-spin" />
                                        Rendering Animation
                                    </div>
                                    <p className="text-muted text-sm">Manim is crafting your career story...</p>
                                </motion.div>
                            ) : (
                                <motion.div
                                    key="video"
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    className="absolute inset-0 bg-ink"
                                >
                                    <video
                                        src={videoUrl || ''}
                                        controls
                                        autoPlay
                                        muted
                                        className="w-full h-full object-contain"
                                    />
                                    <div className="absolute top-6 left-6 flex items-center gap-2 px-3 py-1.5 bg-positive/15 border border-positive/25 rounded-lg text-positive text-[10px] font-bold uppercase tracking-widest pointer-events-none">
                                        <Sparkles size={12} /> Render Complete
                                    </div>
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </div>

                    {error && (
                        <div className="mt-4 p-4 bg-danger/10 border border-danger/20 rounded-xl flex items-center gap-3 text-danger text-sm leading-relaxed">
                            <Zap size={18} className="shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}
                </div>

                {/* Right: Info & Controls */}
                <div className="lg:col-span-4 space-y-6">
                    <section className="panel p-6">
                        <h3 className="text-xs font-bold text-faint mb-4 uppercase tracking-widest flex items-center gap-2">
                            <Sparkles size={14} className="text-brand-3" />
                            Personalization
                        </h3>
                        <div className="space-y-4">
                            <div className="flex gap-4">
                                <div className="w-10 h-10 rounded-lg bg-brand/12 flex items-center justify-center shrink-0 text-brand-3">
                                    <Trophy size={18} />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-fg">Skill Transformation</p>
                                    <p className="text-xs text-muted leading-relaxed">Visualizes the "before and after" of your core competencies.</p>
                                </div>
                            </div>
                            <div className="flex gap-4">
                                <div className="w-10 h-10 rounded-lg bg-brand/12 flex items-center justify-center shrink-0 text-brand-3">
                                    <Star size={18} />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-fg">Achievement Radar</p>
                                    <p className="text-xs text-muted leading-relaxed">Charts your progress across 5 key industry domains.</p>
                                </div>
                            </div>
                            <div className="flex gap-4">
                                <div className="w-10 h-10 rounded-lg bg-brand/12 flex items-center justify-center shrink-0 text-brand-3">
                                    <ShieldCheck size={18} />
                                </div>
                                <div>
                                    <p className="text-sm font-semibold text-fg">Certification Card</p>
                                    <p className="text-xs text-muted leading-relaxed">Dynamic generation of your career master certification.</p>
                                </div>
                            </div>
                        </div>
                    </section>

                    <section className="panel p-6">
                        <h3 className="text-xs font-bold text-faint mb-4 uppercase tracking-widest flex items-center gap-2">
                            <Zap size={14} className="text-brand-3" />
                            Actions
                        </h3>
                        <div className="grid grid-cols-1 gap-3">
                            <button
                                disabled={!videoUrl || isGenerating}
                                onClick={() => videoUrl && window.open(videoUrl, '_blank')}
                                className="btn btn-secondary w-full"
                            >
                                <Download size={18} /> Download MP4
                            </button>
                            <button
                                onClick={generateVideo}
                                disabled={isGenerating}
                                className="btn btn-secondary w-full"
                            >
                                <RotateCcw size={18} /> Regenerate
                            </button>
                        </div>

                        {/* Mini Preview Section */}
                        {videoUrl && (
                            <div className="mt-6 pt-6 border-t border-line text-center">
                                <p className="text-xs text-faint uppercase tracking-widest font-bold mb-3">Preview</p>
                                <div className="rounded-lg overflow-hidden border border-line aspect-video bg-ink">
                                    <video
                                        src={videoUrl}
                                        autoPlay
                                        muted
                                        loop
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
};
