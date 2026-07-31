import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, Loader2, CheckCircle2, SkipForward } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { ref, update } from 'firebase/database';
import { rtdb } from '../config/firebase';
import { analyzeResumePDF } from '../utils/resumeAnalyzer';

export const ResumeUpload: React.FC = () => {
    const navigate = useNavigate();
    const { user, setResumeProcessed, setCareerProfile } = useAuthStore();

    const [resumeFile, setResumeFile] = useState<File | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const [uploadState, setUploadState] = useState<'idle' | 'uploading' | 'done' | 'error'>('idle');
    const [uploadError, setUploadError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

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

    const handleUpload = async () => {
        if (!resumeFile) return;
        setUploadState('uploading');
        setUploadError(null);

        try {
            const generatedProfile = await analyzeResumePDF(resumeFile);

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
            setTimeout(() => navigate('/profile'), 1400);
        } catch (err: any) {
            console.error('Resume analysis error:', err);
            setUploadError("Unable to analyze resume PDF. Please try uploading a valid text-based PDF.");
            setUploadState('error');
        }
    };

    const handleSkip = () => navigate('/dashboard');

    return (
        <div className="min-h-screen flex items-center justify-center bg-ink px-4 py-12">
            <div className="w-full max-w-lg">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className="text-center mb-8"
                >
                    <div className="chip chip-brand mb-4">
                        <span>One last step</span>
                    </div>
                    <h1 className="page-title mb-2">Upload Your Resume</h1>
                    <p className="text-muted text-sm">
                        We'll analyze it with AI to generate your ATS score, skill profile, and personalized recommendations.
                    </p>
                </motion.div>

                {/* Card */}
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: 0.05 }}
                >
                    <div className="panel p-8">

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

                        {/* Uploading State */}
                        {uploadState === 'uploading' && (
                            <div className="mt-6 flex flex-col items-center gap-3 text-muted">
                                <Loader2 size={32} className="animate-spin text-brand-3" />
                                <p className="text-sm">Analyzing your resume with AI...</p>
                                <p className="text-xs text-faint">Extracting skills, ATS score, market gaps — ~15 seconds</p>
                            </div>
                        )}

                        {/* Done State */}
                        <AnimatePresence>
                            {uploadState === 'done' && (
                                <motion.div
                                    initial={{ opacity: 0, scale: 0.98 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    transition={{ duration: 0.2 }}
                                    className="mt-6 flex flex-col items-center gap-3"
                                >
                                    <CheckCircle2 size={48} className="text-positive" />
                                    <p className="text-fg font-semibold text-lg">Resume analyzed!</p>
                                    <p className="text-muted text-sm">Redirecting to your dashboard...</p>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Error State */}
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
                                        onClick={handleSkip}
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
                                    onClick={handleSkip}
                                    className="btn btn-ghost"
                                >
                                    <SkipForward size={14} /> Skip for now
                                </button>

                                <button
                                    onClick={handleUpload}
                                    disabled={!resumeFile || uploadState === 'uploading'}
                                    className="btn btn-primary"
                                >
                                    {uploadState === 'uploading' ? (
                                        <><Loader2 size={14} className="animate-spin" /> Analyzing...</>
                                    ) : (
                                        'Analyze Resume'
                                    )}
                                </button>
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>
        </div>
    );
};

export default ResumeUpload;
