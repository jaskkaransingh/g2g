import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore';
import { ref, update } from 'firebase/database';
import { rtdb } from '../config/firebase';
import { analyzeResumePDF } from '../utils/resumeAnalyzer';
import { Upload, FileText, CheckCircle2, Loader2, ArrowRight, SkipForward } from 'lucide-react';

type Question = {
    id: string;
    title: string;
    subtitle: string;
    options: { label: string; value: string; icon?: string }[];
};

const questions: Question[] = [
    {
        id: 'interest',
        title: 'What is your primary tech interest?',
        subtitle: 'Let us customize your roadmap.',
        options: [
            { label: 'Frontend & UI Engineering', value: 'frontend', icon: '🎨' },
            { label: 'Backend & Systems', value: 'backend', icon: '⚙️' },
            { label: 'AI & Machine Learning', value: 'ai', icon: '🧠' },
            { label: 'Cloud & DevOps', value: 'cloud', icon: '☁️' },
        ]
    },
    {
        id: 'level',
        title: 'What\'s your current skill level?',
        subtitle: 'Be honest, we start from where you are.',
        options: [
            { label: 'Absolute Beginner', value: 'beginner', icon: '🌱' },
            { label: 'Some Experience (Junior)', value: 'junior', icon: '🚀' },
            { label: 'Solid Foundation (Mid)', value: 'mid', icon: '⚡' },
            { label: 'Advanced / Senior', value: 'senior', icon: '👑' },
        ]
    },
    {
        id: 'goal',
        title: 'What is your primary goal?',
        subtitle: 'What are we working towards?',
        options: [
            { label: 'Land my first tech job', value: 'first_job', icon: '💼' },
            { label: 'Upskill for a promotion', value: 'promotion', icon: '📈' },
            { label: 'Switch specializations', value: 'switch', icon: '🔄' },
            { label: 'Just learning for fun', value: 'fun', icon: '🎮' },
        ]
    },
    {
        id: 'style',
        title: 'How do you prefer to learn?',
        subtitle: 'We will adapt the content to your style.',
        options: [
            { label: 'Video Courses & Tutorials', value: 'video', icon: '📺' },
            { label: 'Reading Docs & Articles', value: 'reading', icon: '📚' },
            { label: 'Building Projects', value: 'projects', icon: '🛠️' },
            { label: 'Interactive Quizzes', value: 'quizzes', icon: '✨' },
        ]
    }
];

// --- Resume Upload Step ---
const RESUME_STEP = questions.length; // index 4

export const Onboarding: React.FC = () => {
    const { user, hasCompletedOnboarding, completeOnboarding, setResumeProcessed } = useAuthStore();
    const navigate = useNavigate();

    const [currentStep, setCurrentStep] = useState(0);
    const [answers, setAnswers] = useState<Record<string, string>>({});
    const [isSaving, setIsSaving] = useState(false);

    // Resume step state (kept for legacy but not used in quiz flow)
    const [resumeFile, setResumeFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
    const [uploadError, setUploadError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const isResumeStep = currentStep === RESUME_STEP;

    // When onboarding completes (now or on re-mount), navigate away
    useEffect(() => {
        if (hasCompletedOnboarding) {
            // hasCompletedOnboarding is the store-level flag set by completeOnboarding()
            if (user?.resumeProcessed) {
                navigate('/dashboard');
            } else {
                navigate('/upload-resume');
            }
        }
    }, [hasCompletedOnboarding]);

    // ── Question Handlers ──────────────────────────────────────
    const handleSelect = (questionId: string, value: string) => {
        setAnswers(prev => ({ ...prev, [questionId]: value }));
    };

    const handleNext = async () => {
        if (currentStep < questions.length - 1) {
            setCurrentStep(prev => prev + 1);
            return;
        }
        setIsSaving(true);
        try {
            if (user?.id) {
                await update(ref(rtdb, `users/${user.id}`), {
                    onboardingData: answers,
                    hasCompletedOnboarding: true
                });
            }
        } catch (err) {
            console.error('Onboarding save failed (non-fatal):', err);
        } finally {
            completeOnboarding();
            setIsSaving(false);
        }
    };

    const handleBack = () => {
        if (currentStep > 0) setCurrentStep(prev => prev - 1);
    };

    const handleFileDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && file.type === 'application/pdf') setResumeFile(file);
    };

    const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && file.type === 'application/pdf') setResumeFile(file);
    };

    const handleResumeUpload = async () => {
        if (!resumeFile) return;
        setUploadState('uploading');
        setUploadError(null);

        try {
            const generatedProfile = await analyzeResumePDF(resumeFile);

            if (user?.id) {
                await update(ref(rtdb, `users/${user.id}`), {
                    careerProfile: generatedProfile,
                    resumeProcessed: true,
                    hasCompletedOnboarding: true
                });
            }
            setUploadState('done');
            completeOnboarding();
            setResumeProcessed(true);
            setTimeout(() => {
                navigate('/dashboard');
            }, 1200);
        } catch (err: any) {
            setUploadError("Unable to analyze resume. Please try uploading a valid PDF.");
            setUploadState('error');
        }
    };

    const handleSkipResume = () => {
        completeOnboarding();
        navigate('/dashboard');
    };

    // ── Render ─────────────────────────────────────────────────
    const currentQ = questions[currentStep];
    const canProceed = isResumeStep ? false : !!answers[currentQ?.id];
    const totalSteps = questions.length + 1; // 4 questions + 1 resume

    return (
        <div className="min-h-screen flex items-center justify-center p-4 bg-ink">
            <div className="w-full max-w-2xl">
                {/* Progress Bar */}
                <div className="mb-8 max-w-md mx-auto">
                    <div className="flex justify-between text-xs text-muted mb-2 font-medium tracking-wide">
                        <span>Step {currentStep + 1} of {totalSteps}</span>
                        <span>{Math.round(((currentStep + 1) / totalSteps) * 100)}%</span>
                    </div>
                    <div className="h-1.5 w-full bg-panel-2 rounded-full overflow-hidden border border-line">
                        <motion.div
                            className="h-full bg-brand rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${((currentStep + 1) / totalSteps) * 100}%` }}
                            transition={{ duration: 0.4, ease: 'easeInOut' }}
                        />
                    </div>
                </div>

                <AnimatePresence mode="wait">
                    {/* ── Question Cards ── */}
                    {!isResumeStep && (
                        <motion.div
                            key={currentStep}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -12 }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                        >
                            <div className="panel p-8 md:p-12 flex flex-col min-h-[400px]">

                                <div className="text-center mb-10">
                                    <h1 className="text-2xl md:text-3xl font-bold text-fg tracking-tight pb-2">
                                        {currentQ.title}
                                    </h1>
                                    <p className="text-muted text-sm">{currentQ.subtitle}</p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 content-center">
                                    {currentQ.options.map((opt) => {
                                        const isSelected = answers[currentQ.id] === opt.value;
                                        return (
                                            <button
                                                key={opt.value}
                                                onClick={() => handleSelect(currentQ.id, opt.value)}
                                                className={`group p-4 rounded-lg border text-left flex items-center gap-4 transition-colors ${isSelected
                                                    ? 'bg-brand/10 border-brand'
                                                    : 'panel-inset panel-hover'
                                                    }`}
                                            >
                                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl shrink-0 transition-colors ${isSelected ? 'bg-brand/15 text-fg' : 'bg-panel-2 text-muted'}`}>
                                                    {opt.icon}
                                                </div>
                                                <span className={`font-medium text-sm ${isSelected ? 'text-fg' : 'text-muted group-hover:text-fg'}`}>
                                                    {opt.label}
                                                </span>
                                                <div className={`ml-auto w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isSelected ? 'border-brand' : 'border-line-2'}`}>
                                                    {isSelected && <div className="w-2.5 h-2.5 bg-brand rounded-full" />}
                                                </div>
                                            </button>
                                        );
                                    })}
                                </div>

                                <div className="flex items-center justify-between mt-12 pt-6 border-t border-line">
                                    <button
                                        onClick={handleBack}
                                        className={`btn btn-ghost ${currentStep === 0 ? 'opacity-0 pointer-events-none' : ''}`}
                                    >
                                        ← Back
                                    </button>

                                    <button
                                        onClick={handleNext}
                                        disabled={!canProceed || isSaving}
                                        className="btn btn-primary"
                                    >
                                        {isSaving ? 'Saving...' : (currentStep === questions.length - 1 ? 'Continue' : 'Continue')}
                                        {(!isSaving) && <ArrowRight size={14} />}
                                    </button>
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* ── Resume Upload Step ── */}
                    {isResumeStep && (
                        <motion.div
                            key="resume"
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -12 }}
                            transition={{ duration: 0.2, ease: 'easeOut' }}
                        >
                            <div className="panel p-8 md:p-12">

                                <div className="text-center mb-8">
                                    <h1 className="text-2xl md:text-3xl font-bold text-fg tracking-tight pb-2">
                                        Upload Your Resume
                                    </h1>
                                    <p className="text-muted text-sm">
                                        We'll analyze it with AI to generate your skill profile, ATS score, and personalized recommendations.
                                    </p>
                                </div>

                                {/* Drop Zone */}
                                {uploadState !== 'done' && (
                                    <div
                                        onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                                        onDragLeave={() => setIsDragging(false)}
                                        onDrop={handleFileDrop}
                                        onClick={() => fileInputRef.current?.click()}
                                        className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition-colors ${isDragging
                                            ? 'border-brand bg-brand/10'
                                            : resumeFile
                                                ? 'border-brand/60 bg-brand/5'
                                                : 'border-line-2 bg-panel-2 hover:border-brand/50'
                                            }`}
                                    >
                                        <input
                                            ref={fileInputRef}
                                            type="file"
                                            accept=".pdf"
                                            className="hidden"
                                            onChange={handleFileInput}
                                        />

                                        {resumeFile ? (
                                            <div className="flex flex-col items-center gap-3">
                                                <FileText size={40} className="text-brand-3" />
                                                <p className="text-fg font-semibold">{resumeFile.name}</p>
                                                <p className="text-faint text-sm">{(resumeFile.size / 1024).toFixed(1)} KB — Click to change</p>
                                            </div>
                                        ) : (
                                            <div className="flex flex-col items-center gap-3">
                                                <Upload size={40} className="text-faint" />
                                                <p className="text-muted font-medium">Drag & drop your PDF here</p>
                                                <p className="text-faint text-sm">or click to browse · Max 5MB</p>
                                            </div>
                                        )}
                                    </div>
                                )}

                                {/* Uploading / Done State */}
                                {uploadState === 'uploading' && (
                                    <div className="mt-6 flex flex-col items-center gap-3 text-muted">
                                        <Loader2 size={32} className="animate-spin text-brand-3" />
                                        <p className="text-sm">Analyzing your resume with AI...</p>
                                        <p className="text-xs text-faint">Extracting skills, ATS score, market gaps — this takes ~15 seconds</p>
                                    </div>
                                )}

                                {uploadState === 'done' && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.98 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ duration: 0.2 }}
                                        className="mt-6 flex flex-col items-center gap-3"
                                    >
                                        <CheckCircle2 size={48} className="text-positive" />
                                        <p className="text-fg font-semibold text-lg">Resume analyzed successfully!</p>
                                        <p className="text-muted text-sm">Redirecting to your dashboard...</p>
                                    </motion.div>
                                )}

                                {uploadState === 'error' && (
                                    <div className="mt-4 rounded-xl bg-danger/10 border border-danger/20 p-4 text-sm text-danger whitespace-pre-line">
                                        {uploadError}
                                        <div className="flex flex-wrap gap-2 mt-4">
                                            <button
                                                onClick={() => { setUploadState('idle'); setUploadError(null); }}
                                                className="btn btn-secondary"
                                            >
                                                Try Again
                                            </button>
                                            <button
                                                onClick={() => { completeOnboarding(); navigate('/dashboard'); }}
                                                className="btn btn-primary"
                                            >
                                                Go to Dashboard anyway →
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {/* Actions */}
                                {uploadState !== 'done' && (
                                    <div className="flex items-center justify-between mt-8 pt-6 border-t border-line">
                                        <button
                                            onClick={handleSkipResume}
                                            className="btn btn-ghost"
                                        >
                                            <SkipForward size={14} /> Skip for now
                                        </button>

                                        <button
                                            onClick={handleResumeUpload}
                                            disabled={!resumeFile || uploadState === 'uploading'}
                                            className="btn btn-primary"
                                        >
                                            {uploadState === 'uploading' ? (
                                                <><Loader2 size={14} className="animate-spin" /> Analyzing...</>
                                            ) : (
                                                <><Upload size={14} /> Analyze Resume</>
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};
