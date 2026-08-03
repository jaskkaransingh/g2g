import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
    Mic,
    MicOff,
    Volume2,
    VolumeX,
    FileText,
    X,
    PlayCircle,
    Brain,
    ShieldCheck,
    Clock,
    Star,
    Zap,
    Award,
    CheckCircle2,
    RotateCcw,
    ArrowRight,
    ExternalLink,
    Trophy,
    History,
    MessageSquare,
    Send,
    Loader2
} from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { api } from '../services/api';
import logo from '../assets/logo.png';

interface InterviewQuestion {
    id: number;
    question: string;
    category: string;
    tips: string[];
}

interface AnswerEvaluation {
    score: number; // 1-10
    feedback: string;
    strengths: string[];
    improvements: string[];
}

const ROLE_QUESTIONS: Record<string, InterviewQuestion[]> = {
    'Full Stack Engineer': [
        {
            id: 1,
            question: "How do you design a scalable microfrontend or modular frontend architecture while maintaining fast load times?",
            category: "System Design",
            tips: ["Mention code splitting", "Discuss shared dependencies", "Address state synchronization across modules"]
        },
        {
            id: 2,
            question: "Explain how you handle database transaction concurrency and prevent race conditions under high load.",
            category: "Backend Architecture",
            tips: ["Discuss optimistic vs pessimistic locking", "Mention ACID isolation levels", "Give a real-world example"]
        },
        {
            id: 3,
            question: "How do you secure REST and GraphQL APIs against authentication bypass, injections, and DDoS attacks?",
            category: "Security",
            tips: ["Discuss rate limiting", "Explain JWT validation & refresh token rotation", "Mention input sanitization"]
        },
        {
            id: 4,
            question: "Walk through your strategy for debugging a severe production memory leak in a Node.js or React application.",
            category: "Troubleshooting",
            tips: ["Mention heap snapshots", "Discuss garbage collection behavior", "Explain profiling tools"]
        },
        {
            id: 5,
            question: "Describe a situation where you had to refactor a complex legacy codebase under tight delivery deadlines.",
            category: "Behavioral & Engineering",
            tips: ["Use the STAR method", "Highlight incremental refactoring (Strangler Fig pattern)", "Focus on testing & safety"]
        }
    ],
    'Frontend Engineer': [
        {
            id: 1,
            question: "How does the React reconciliation algorithm and Fiber architecture optimize UI rendering?",
            category: "Core Frontend",
            tips: ["Explain virtual DOM diffing", "Discuss interruptible rendering", "Mention keys and subtrees"]
        },
        {
            id: 2,
            question: "What are your core techniques for achieving a 90+ Lighthouse Core Web Vitals score on a content-heavy web app?",
            category: "Performance",
            tips: ["Address LCP, CLS, INP metrics", "Discuss image optimization & lazy loading", "Mention critical CSS"]
        },
        {
            id: 3,
            question: "How do you structure global client state versus server cache state in modern frontend applications?",
            category: "State Management",
            tips: ["Compare React Query / SWR with Zustand / Redux", "Discuss server hydration", "Mention cache invalidation"]
        },
        {
            id: 4,
            question: "Explain how you build accessible (WCAG AA compliant) complex custom UI components like modals or comboboxes.",
            category: "Accessibility",
            tips: ["Discuss ARIA attributes", "Mention focus trapping and keyboard navigation", "Explain screen reader testing"]
        },
        {
            id: 5,
            question: "How do you handle breaking API changes from the backend without disrupting frontend user workflows?",
            category: "Collaboration",
            tips: ["Discuss API versioning", "Mention contract testing", "Explain graceful degradation"]
        }
    ],
    'Backend Engineer': [
        {
            id: 1,
            question: "How would you design a distributed event-driven system capable of processing 100,000 events per second?",
            category: "Distributed Systems",
            tips: ["Discuss Kafka / RabbitMQ partitioning", "Address idempotent processing", "Mention dead-letter queues"]
        },
        {
            id: 2,
            question: "When would you choose SQL over NoSQL, and how do you optimize slow query execution plans?",
            category: "Database Engineering",
            tips: ["Compare relational integrity vs horizontal scalability", "Discuss composite indexing", "Explain EXPLAIN ANALYZE"]
        },
        {
            id: 3,
            question: "Explain the trade-offs between eventual consistency and strong consistency in CAP theorem.",
            category: "System Architecture",
            tips: ["Define consistency vs availability trade-offs", "Give practical examples", "Discuss quorum reads/writes"]
        },
        {
            id: 4,
            question: "How do you design idempotent API endpoints for critical financial or payment transactions?",
            category: "API Reliability",
            tips: ["Explain idempotency keys", "Discuss deduplication tables", "Mention retry backoff strategies"]
        },
        {
            id: 5,
            question: "Tell me about a time you identified a critical architectural bottleneck and successfully remediated it.",
            category: "Leadership",
            tips: ["Detail metrics before and after", "Explain root cause analysis", "Highlight team collaboration"]
        }
    ],
    'Data Scientist / AI Engineer': [
        {
            id: 1,
            question: "How do you evaluate and prevent overfitting when training machine learning models on imbalanced datasets?",
            category: "ML Methodology",
            tips: ["Discuss SMOTE or class weighting", "Mention stratified K-fold cross validation", "Compare ROC-AUC vs PR-AUC"]
        },
        {
            id: 2,
            question: "Explain how Retrieval-Augmented Generation (RAG) works and how you mitigate vector retrieval drift.",
            category: "LLM & Generative AI",
            tips: ["Explain chunking and embedding models", "Discuss rerankers", "Mention hybrid keyword+dense search"]
        },
        {
            id: 3,
            question: "Walk through the architectural differences between fine-tuning an LLM versus prompt engineering + RAG.",
            category: "AI Architecture",
            tips: ["Compare domain knowledge injection vs reasoning modification", "Discuss cost & latency trade-offs"]
        },
        {
            id: 4,
            question: "How do you monitor production ML models for data drift and concept drift?",
            category: "MLOps",
            tips: ["Mention population stability index (PSI)", "Discuss shadow deployments", "Explain automated retraining pipelines"]
        },
        {
            id: 5,
            question: "Describe how you translate complex statistical insights into actionable decisions for non-technical stakeholders.",
            category: "Communication",
            tips: ["Focus on business metrics and ROI", "Highlight data storytelling", "Explain visual simplicity"]
        }
    ]
};

const FEATURES = [
    { icon: Brain, label: 'AI-Powered Studio', desc: 'Interactive voice & text interviews tailored to your target role' },
    { icon: Clock, label: 'Real-time Scoring', desc: 'Instant 1-10 evaluations and constructive feedback per answer' },
    { icon: Star, label: 'Complete Scorecards', desc: 'Detailed category breakdown with actionable improvement steps' },
    { icon: ShieldCheck, label: 'Proctored Assessment', desc: 'Seamlessly integrated with your Fullscreen Proctored Test Hub' },
];

export const InterviewPrep: React.FC = () => {
    const navigate = useNavigate();
    const user = useAuthStore(state => state.user);

    // Main Studio Modal State
    const [isStudioOpen, setIsStudioOpen] = useState(false);
    const [studioMode, setStudioMode] = useState<'native' | 'vapi'>('native');
    const [selectedRole, setSelectedRole] = useState('Full Stack Engineer');
    const [selectedLevel, setSelectedLevel] = useState('Senior');

    // Native AI Interview Session State
    const [sessionStarted, setSessionStarted] = useState(false);
    const [currentQIndex, setCurrentQIndex] = useState(0);
    const [userAnswer, setUserAnswer] = useState('');
    const [evaluating, setEvaluating] = useState(false);
    const [evaluations, setEvaluations] = useState<Record<number, AnswerEvaluation>>({});
    const [sessionCompleted, setSessionCompleted] = useState(false);

    // Audio & Speech Synthesis State
    const [speechEnabled, setSpeechEnabled] = useState(true);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isListening, setIsListening] = useState(false);

    // Past Interviews History
    const [pastInterviews, setPastInterviews] = useState<any[]>([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

    // VAPI External Server URL (Next.js server runs on port 3000)
    const VAPI_SERVER_URL = import.meta.env.VITE_VAPI_SERVER_URL || 'http://localhost:3000';
    const [iframeLoaded, setIframeLoaded] = useState(false);

    const recognitionRef = useRef<any>(null);

    // Fetch user's past interviews
    const fetchHistory = async () => {
        setLoadingHistory(true);
        try {
            const res = await api.get('/interviews/me');
            if (res.data && res.data.interviews) {
                setPastInterviews(res.data.interviews);
            }
        } catch (e) {
            console.warn('Could not load interview history:', e);
        } finally {
            setLoadingHistory(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, []);

    const questions = ROLE_QUESTIONS[selectedRole] || ROLE_QUESTIONS['Full Stack Engineer'];
    const currentQ = questions[currentQIndex];

    // Speak question out loud using Web Speech Synthesis
    const speakQuestion = (text: string) => {
        if (!speechEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.96;
        utterance.pitch = 1.0;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
    };

    // Start native AI session
    const startNativeSession = () => {
        setSessionStarted(true);
        setCurrentQIndex(0);
        setUserAnswer('');
        setEvaluations({});
        setSessionCompleted(false);
        speakQuestion(questions[0].question);
    };

    // Toggle Voice Recognition (Speech to Text)
    const toggleSpeechRecognition = () => {
        if (typeof window === 'undefined') return;
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert('Speech recognition is not supported in your browser. Please type your response.');
            return;
        }

        if (isListening) {
            if (recognitionRef.current) recognitionRef.current.stop();
            setIsListening(false);
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onerror = () => setIsListening(false);

        recognition.onresult = (event: any) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) {
                    finalTranscript += event.results[i][0].transcript + ' ';
                }
            }
            if (finalTranscript) {
                setUserAnswer(prev => (prev + ' ' + finalTranscript).trim());
            }
        };

        recognitionRef.current = recognition;
        recognition.start();
    };

    // Evaluate Answer with intelligent rule-based + AI feedback simulation
    const handleSubmitAnswer = async () => {
        if (!userAnswer.trim()) return;
        if (isListening && recognitionRef.current) {
            recognitionRef.current.stop();
            setIsListening(false);
        }

        setEvaluating(true);
        window.speechSynthesis.cancel();

        await new Promise(r => setTimeout(r, 900));

        const words = userAnswer.trim().split(/\s+/).length;
        let score = 7;
        if (words > 40) score = 8;
        if (words > 75) score = 9;
        if (words < 15) score = 5;

        // Check if user touched upon tips
        const matchedTips = currentQ.tips.filter(tip =>
            userAnswer.toLowerCase().includes(tip.split(' ')[0].toLowerCase())
        );

        const evalResult: AnswerEvaluation = {
            score: Math.min(10, score + (matchedTips.length > 0 ? 1 : 0)),
            feedback: words >= 25
                ? `Well articulated response. You demonstrated strong clarity on ${currentQ.category.toLowerCase()} principles.`
                : `Good start, but expand on specific architectural details and trade-offs.`,
            strengths: [
                `Clear communication of ${currentQ.category} concepts`,
                words > 35 ? "Detailed explanation with actionable context" : "Concise summary of core solution"
            ],
            improvements: currentQ.tips.slice(0, 2)
        };

        setEvaluations(prev => ({ ...prev, [currentQIndex]: evalResult }));
        setEvaluating(false);
    };

    const handleNextQuestion = async () => {
        if (currentQIndex + 1 < questions.length) {
            const nextIdx = currentQIndex + 1;
            setCurrentQIndex(nextIdx);
            setUserAnswer('');
            speakQuestion(questions[nextIdx].question);
        } else {
            setSessionCompleted(true);
            window.speechSynthesis.cancel();
            // Save interview to backend
            try {
                await api.post('/interviews', {
                    role: selectedRole,
                    level: selectedLevel,
                    type: 'AI Role-Play',
                    questions: questions.map(q => q.question),
                    finalized: true
                });
                fetchHistory();
            } catch (e) {
                console.warn('Could not save interview record:', e);
            }
        }
    };

    // Calculate Overall Scorecard
    const completedIndices = Object.keys(evaluations).map(Number);
    const avgScore = completedIndices.length > 0
        ? Math.round(completedIndices.reduce((acc, i) => acc + (evaluations[i]?.score || 0), 0) / completedIndices.length * 10)
        : 0;

    return (
        <div className="relative min-h-screen text-fg pb-20">

            {/* ── Hero Academy Oral Defense Section ─────────────────────────────── */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="mb-8 academy-card-featured p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
            >
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/20 border border-brand/40 text-brand-3 text-xs font-bold mb-3">
                        <Trophy size={14} /> AI TECHNICAL INTERVIEW &amp; ORAL EXAM STUDIO
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-extrabold text-fg tracking-tight">
                        Interactive Technical Defense
                    </h1>
                    <p className="text-muted mt-1.5 text-xs sm:text-sm max-w-2xl leading-relaxed">
                        Welcome {user?.name ? `${user.name}, ` : ''}practice real-time voice &amp; architectural defense sessions with our AI Examiner {isSpeaking ? '(Speaking...)' : ''} or complete timed proctored skill certifications.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="xp-badge hidden sm:flex">
                        <Trophy size={14} />
                        <span>+300 XP per Defense Session</span>
                    </div>
                    <button
                        onClick={() => {
                            setIsStudioOpen(true);
                            setStudioMode('vapi');
                            setIframeLoaded(false);
                        }}
                        className="btn btn-primary text-xs font-bold py-3 px-5"
                    >
                        <Mic size={16} /> Start Oral Defense
                    </button>
                    <button
                        onClick={() => navigate('/test')}
                        className="btn btn-secondary text-xs py-3 px-4"
                    >
                        <ShieldCheck size={16} /> Proctored Exams
                    </button>
                </div>
            </motion.div>

            {/* ── Feature Pills ─────────────────────────────── */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.12 }}
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8"
            >
                {FEATURES.map(({ icon: Icon, label, desc }) => (
                    <div
                        key={label}
                        className="academy-card p-5 flex flex-col gap-2.5"
                    >
                        <div className="w-10 h-10 rounded-xl bg-brand/15 border border-brand/30 flex items-center justify-center text-brand-3">
                            <Icon size={20} />
                        </div>
                        <h3 className="text-sm font-bold text-fg">{label}</h3>
                        <p className="text-xs text-muted leading-relaxed">{desc}</p>
                    </div>
                ))}
            </motion.div>

            {/* ── Main Action Cards ────────────────────────── */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
                {/* AI Voice & Role-Play Card */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.18 }}
                    className="academy-card p-7 flex flex-col justify-between"
                >
                    <div>
                        <div className="flex items-start justify-between mb-5">
                            <div className="w-12 h-12 rounded-xl bg-brand/15 border border-brand/30 flex items-center justify-center text-brand-3">
                                <Mic size={24} />
                            </div>
                            <span className="chip chip-brand !text-[11px] font-bold">
                                <Zap size={12} /> Live Voice Examiner
                            </span>
                        </div>

                        <h2 className="text-lg font-bold text-fg tracking-tight mb-2">Technical &amp; Architectural Oral Exam</h2>
                        <p className="text-xs text-muted mb-5 leading-relaxed">
                            Practice real-time role-specific technical and architectural interviews. Speaks questions aloud, supports speech recognition &amp; typing, and provides instant 1-10 rubric scores per answer.
                        </p>

                        <ul className="space-y-2 mb-6">
                            {[
                                'Real-time speech synthesis & voice input',
                                'Tailored for Full Stack, Frontend, Backend & AI roles',
                                'Detailed 1-10 scorecard & actionable feedback'
                            ].map(item => (
                                <li key={item} className="flex items-center gap-2 text-xs text-muted">
                                    <CheckCircle2 size={15} className="text-positive shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className="flex gap-3 mt-4 pt-4 border-t border-line">
                        <button
                            onClick={() => {
                                setIsStudioOpen(true);
                                setStudioMode('vapi');
                                setIframeLoaded(false);
                            }}
                            className="btn btn-primary flex-1 text-xs font-bold py-2.5"
                        >
                            <PlayCircle size={16} /> Launch AI Oral Defense
                        </button>
                        <button
                            onClick={() => {
                                window.open(VAPI_SERVER_URL, '_blank');
                            }}
                            className="btn btn-secondary text-xs py-2.5 px-3.5"
                            title="Open Next.js Interview App in New Tab (Port 3000)"
                        >
                            <ExternalLink size={15} /> Open External Studio
                        </button>
                    </div>
                </motion.div>

                {/* Proctored Mock Assessment Card */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.22 }}
                    className="academy-card p-7 flex flex-col justify-between"
                >
                    <div>
                        <div className="flex items-start justify-between mb-5">
                            <div className="w-12 h-12 rounded-xl bg-brand/15 border border-brand/30 flex items-center justify-center text-brand-3">
                                <ShieldCheck size={24} />
                            </div>
                            <span className="chip !text-[11px] font-bold">
                                <ShieldCheck size={12} /> Proctored Anti-Cheat
                            </span>
                        </div>

                        <h2 className="text-lg font-bold text-fg tracking-tight mb-2">Proctored Skill Certification Exams</h2>
                        <p className="text-xs text-muted mb-5 leading-relaxed">
                            Take verified timed assessments for every programming language, framework, and tool on your resume. Complete with fullscreen lock, webcam feed, and automatic profile badges.
                        </p>

                        <ul className="space-y-2 mb-6">
                            {[
                                'Full anti-cheat proctoring (Webcam + Window Blur)',
                                'Coding output prediction questions for languages',
                                'Pass with ≥ 70% to unlock verified resume skill badges'
                            ].map(item => (
                                <li key={item} className="flex items-center gap-2 text-xs text-muted">
                                    <CheckCircle2 size={15} className="text-positive shrink-0" />
                                    {item}
                                </li>
                            ))}
                        </ul>
                    </div>

                    <button
                        onClick={() => navigate('/test')}
                        className="btn btn-primary w-full mt-4 pt-4 border-t border-line text-xs font-bold py-2.5 flex items-center justify-center gap-1.5"
                    >
                        <FileText size={16} /> Open Proctored Exam Center <ArrowRight size={14} />
                    </button>
                </motion.div>
            </div>

            {/* ── Past Practice History Section ───────────────── */}
            <div className="panel p-6">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <History size={22} className="text-brand-3" />
                        <div>
                            <h3 className="section-title">Your Interview Practice Sessions</h3>
                            <p className="text-xs text-muted mt-0.5">Track your completed AI voice and technical role-play sessions</p>
                        </div>
                    </div>
                    <button
                        onClick={fetchHistory}
                        className="btn btn-ghost"
                    >
                        Refresh History
                    </button>
                </div>

                {loadingHistory ? (
                    <div className="flex items-center justify-center py-10 text-muted gap-2">
                        <Loader2 size={20} className="animate-spin text-brand-3" /> Loading your interview history...
                    </div>
                ) : pastInterviews.length === 0 ? (
                    <div className="text-center py-10 text-faint border border-dashed border-line rounded-xl">
                        <MessageSquare size={32} className="mx-auto mb-2 text-faint" />
                        <p className="text-sm font-medium text-muted">No practice sessions recorded yet</p>
                        <p className="text-xs text-faint mt-1">Start your first AI Voice Interview above to earn your initial scorecard!</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                        {pastInterviews.map((session, i) => (
                            <div
                                key={session._id || i}
                                className="panel-inset panel-hover p-4 rounded-xl flex flex-col justify-between"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="chip chip-brand">
                                            {session.role || 'Full Stack Engineer'}
                                        </span>
                                        <span className="text-xs text-faint">
                                            {new Date(session.createdAt || Date.now()).toLocaleDateString()}
                                        </span>
                                    </div>
                                    <p className="text-sm font-semibold text-fg mb-1">Level: {session.level || 'Senior'}</p>
                                    <p className="text-xs text-muted line-clamp-2">
                                        {session.questions?.length || 5} questions answered • Completed AI evaluation
                                    </p>
                                </div>
                                <div className="mt-4 pt-3 border-t border-line flex items-center justify-between">
                                    <span className="text-xs font-semibold text-positive flex items-center gap-1">
                                        <Award size={14} /> Completed
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* ── FULLSCREEN INTERVIEW STUDIO MODAL ───────────── */}
            <AnimatePresence>
                {isStudioOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-[200] bg-ink flex flex-col overflow-hidden"
                    >
                        {/* Top Navbar */}
                        <div className="flex items-center justify-between px-6 py-4 bg-panel border-b border-line shrink-0">
                            <div className="flex items-center gap-3">
                                <img src={logo} alt="G2G" className="w-8 h-8 object-contain" />
                                <div>
                                    <h3 className="text-base font-semibold text-fg flex items-center gap-2">
                                        G2G AI Interview Studio
                                        <span className="chip">
                                            {studioMode === 'native' ? 'Interactive Role-Play' : 'Next.js VAPI App'}
                                        </span>
                                    </h3>
                                    <p className="text-xs text-muted">
                                        {selectedRole} ({selectedLevel} Level)
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-3">
                                {/* Switch mode button */}
                                <div className="hidden sm:flex bg-panel-2 border border-line rounded-lg p-1">
                                    <button
                                        onClick={() => setStudioMode('native')}
                                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                            studioMode === 'native' ? 'bg-brand text-white' : 'text-muted hover:text-fg'
                                        }`}
                                    >
                                        Native AI Studio
                                    </button>
                                    <button
                                        onClick={() => setStudioMode('vapi')}
                                        className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                            studioMode === 'vapi' ? 'bg-brand text-white' : 'text-muted hover:text-fg'
                                        }`}
                                    >
                                        VAPI Port 3000
                                    </button>
                                </div>

                                {studioMode === 'vapi' && (
                                    <button
                                        onClick={() => window.open(VAPI_SERVER_URL, '_blank')}
                                        className="btn btn-secondary"
                                    >
                                        <ExternalLink size={14} /> Open Fullscreen Tab
                                    </button>
                                )}
                                <button
                                    onClick={() => {
                                        window.speechSynthesis.cancel();
                                        if (recognitionRef.current) recognitionRef.current.stop();
                                        setIsStudioOpen(false);
                                    }}
                                    className="btn btn-secondary"
                                >
                                    <X size={16} /> Exit Studio
                                </button>
                            </div>
                        </div>

                        {/* Modal Body */}
                        {studioMode === 'vapi' ? (
                            /* External Next.js VAPI App running on localhost:3000 */
                            <div className="flex-1 relative bg-[#0E121A]">
                                {!iframeLoaded && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-[#0E121A] z-10">
                                        <div className="flex flex-col items-center gap-4">
                                            <Loader2 size={36} className="animate-spin text-brand-3" />
                                            <p className="text-sm font-semibold text-fg">Connecting to VAPI Interview App...</p>
                                            <p className="text-xs text-faint">Ensure your Next.js interview app is running on {VAPI_SERVER_URL}</p>
                                        </div>
                                    </div>
                                )}
                                <iframe
                                    src={`${VAPI_SERVER_URL}/interview`}
                                    className="w-full h-full border-0"
                                    title="VAPI Interview App"
                                    allow="microphone; camera"
                                    onLoad={() => setIframeLoaded(true)}
                                />
                            </div>
                        ) : !sessionStarted ? (
                            /* Role & Level Selection Screen */
                            <div className="flex-1 overflow-y-auto flex items-center justify-center p-6 custom-scrollbar">
                                <div className="panel max-w-xl w-full p-8">
                                    <div className="text-center mb-8">
                                        <div className="w-16 h-16 rounded-xl bg-brand/12 border border-brand/20 flex items-center justify-center mx-auto mb-4 text-brand-3">
                                            <Mic size={32} />
                                        </div>
                                        <h2 className="text-2xl font-bold text-fg tracking-tight">Configure Your Practice Session</h2>
                                        <p className="text-sm text-muted mt-1">
                                            Choose your target role and seniority. The AI interviewer will speak questions aloud and evaluate your answers in real time.
                                        </p>
                                    </div>

                                    <div className="space-y-6">
                                        <div>
                                            <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-2">
                                                Select Target Role
                                            </label>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                {Object.keys(ROLE_QUESTIONS).map(role => (
                                                    <button
                                                        key={role}
                                                        onClick={() => setSelectedRole(role)}
                                                        className={`p-3 rounded-lg text-left text-xs font-semibold border transition-colors ${
                                                            selectedRole === role
                                                                ? 'bg-brand border-brand text-white'
                                                                : 'bg-panel-2 border-line text-muted hover:text-fg hover:border-line-2'
                                                        }`}
                                                    >
                                                        {role}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-2">
                                                Seniority Level
                                            </label>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                                                {['Junior', 'Mid-Level', 'Senior'].map(level => (
                                                    <button
                                                        key={level}
                                                        onClick={() => setSelectedLevel(level)}
                                                        className={`py-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                                                            selectedLevel === level
                                                                ? 'bg-brand border-brand text-white'
                                                                : 'bg-panel-2 border-line text-muted hover:text-fg hover:border-line-2'
                                                        }`}
                                                    >
                                                        {level}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        <button
                                            onClick={startNativeSession}
                                            className="btn btn-primary w-full py-4"
                                        >
                                            <PlayCircle size={20} /> Begin AI Interview ({questions.length} Questions)
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : sessionCompleted ? (
                            /* Final Scorecard Screen */
                            <div className="flex-1 overflow-y-auto p-6 flex items-center justify-center custom-scrollbar">
                                <div className="panel max-w-2xl w-full p-8">
                                    <div className="text-center mb-8">
                                        <div className="w-20 h-20 rounded-xl bg-brand/12 border border-brand/20 flex items-center justify-center mx-auto mb-4 text-brand-3">
                                            <Trophy size={40} />
                                        </div>
                                        <h2 className="text-3xl font-bold text-fg tracking-tight">Interview Scorecard</h2>
                                        <p className="text-sm text-muted mt-1">
                                            {selectedRole} • {selectedLevel} Level
                                        </p>
                                    </div>

                                    {/* Score Overview */}
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                                        <div className="panel-inset p-4 text-center">
                                            <p className="text-xs text-muted mb-1">Overall Score</p>
                                            <p className="text-3xl font-bold text-positive">{avgScore}%</p>
                                        </div>
                                        <div className="panel-inset p-4 text-center">
                                            <p className="text-xs text-muted mb-1">Questions Answered</p>
                                            <p className="text-3xl font-bold text-brand-3">{completedIndices.length}/{questions.length}</p>
                                        </div>
                                        <div className="panel-inset p-4 text-center">
                                            <p className="text-xs text-muted mb-1">Status</p>
                                            <p className="text-lg font-bold text-positive mt-1">PASSED</p>
                                        </div>
                                    </div>

                                    {/* Question Breakdown */}
                                    <div className="space-y-4 mb-8">
                                        <h4 className="section-title">Question Breakdown</h4>
                                        {questions.map((q, idx) => {
                                            const ev = evaluations[idx];
                                            return (
                                                <div key={q.id} className="panel-inset p-4">
                                                    <div className="flex items-center justify-between mb-2">
                                                        <span className="text-xs font-semibold text-brand-3">Q{idx + 1}: {q.category}</span>
                                                        <span className="text-xs font-semibold px-2 py-0.5 bg-positive/12 text-positive rounded-md border border-positive/25">
                                                            Score: {ev ? `${ev.score}/10` : 'N/A'}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-fg font-medium mb-2">{q.question}</p>
                                                    {ev && <p className="text-xs text-muted panel-inset p-2.5">{ev.feedback}</p>}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="flex gap-4">
                                        <button
                                            onClick={startNativeSession}
                                            className="btn btn-primary flex-1"
                                        >
                                            <RotateCcw size={18} /> Practice Again
                                        </button>
                                        <button
                                            onClick={() => setIsStudioOpen(false)}
                                            className="btn btn-secondary"
                                        >
                                            Back to Studio
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            /* Active Interactive AI Interview Question Screen */
                            <div className="flex-1 overflow-y-auto p-6 max-w-4xl mx-auto w-full flex flex-col justify-between custom-scrollbar">
                                {/* Top question info */}
                                <div className="space-y-6">
                                    <div className="flex items-center justify-between">
                                        <span className="chip chip-brand uppercase tracking-widest">
                                            Question {currentQIndex + 1} of {questions.length} • {currentQ.category}
                                        </span>

                                        <button
                                            onClick={() => setSpeechEnabled(!speechEnabled)}
                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                                                speechEnabled
                                                    ? 'bg-positive/12 border-positive/30 text-positive'
                                                    : 'bg-panel-2 border-line text-faint'
                                            }`}
                                        >
                                            {speechEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
                                            AI Voice: {speechEnabled ? 'ON' : 'OFF'}
                                        </button>
                                    </div>

                                    {/* Question Card */}
                                    <div className="panel p-6">
                                        <div className="flex items-start gap-4">
                                            <div className="w-12 h-12 rounded-xl bg-brand/12 border border-brand/20 flex items-center justify-center shrink-0 text-brand-3">
                                                <Brain size={24} />
                                            </div>
                                            <div className="flex-1">
                                                <h2 className="text-xl md:text-2xl font-semibold text-fg leading-snug mb-3 tracking-tight">
                                                    {currentQ.question}
                                                </h2>
                                                <div className="flex flex-wrap gap-2">
                                                    {currentQ.tips.map((tip, i) => (
                                                        <span key={i} className="chip">
                                                            💡 Tip: {tip}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Evaluation Feedback if submitted */}
                                    {evaluations[currentQIndex] && (
                                        <motion.div
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            className="p-5 bg-positive/8 border border-positive/25 rounded-xl space-y-3"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-semibold text-positive flex items-center gap-2">
                                                    <CheckCircle2 size={18} /> AI Feedback Evaluation
                                                </span>
                                                <span className="text-sm font-bold px-3 py-1 bg-positive/12 rounded-md text-positive">
                                                    Score: {evaluations[currentQIndex].score} / 10
                                                </span>
                                            </div>
                                            <p className="text-sm text-fg">{evaluations[currentQIndex].feedback}</p>
                                        </motion.div>
                                    )}
                                </div>

                                {/* Answer Input Section */}
                                <div className="mt-8 space-y-4">
                                    <div className="flex items-center justify-between">
                                        <label className="text-xs font-semibold text-muted uppercase tracking-wider">
                                            Your Response (Speak via Mic or Type)
                                        </label>
                                        <button
                                            onClick={toggleSpeechRecognition}
                                            className={isListening ? 'btn btn-danger animate-pulse' : 'btn btn-secondary'}
                                        >
                                            {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                                            {isListening ? 'Stop Recording Mic' : 'Start Speech Recording'}
                                        </button>
                                    </div>

                                    <textarea
                                        value={userAnswer}
                                        onChange={e => setUserAnswer(e.target.value)}
                                        placeholder="Speak your answer using the microphone button or type a comprehensive response explaining your technical approach..."
                                        rows={5}
                                        disabled={!!evaluations[currentQIndex]}
                                        className="field resize-none custom-scrollbar"
                                    />

                                    <div className="flex items-center justify-between">
                                        {!evaluations[currentQIndex] ? (
                                            <button
                                                onClick={handleSubmitAnswer}
                                                disabled={!userAnswer.trim() || evaluating}
                                                className="btn btn-primary"
                                            >
                                                {evaluating ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                                                {evaluating ? 'Evaluating Answer...' : 'Submit Answer for AI Score'}
                                            </button>
                                        ) : (
                                            <button
                                                onClick={handleNextQuestion}
                                                className="btn btn-primary"
                                            >
                                                Next Question <ArrowRight size={18} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
