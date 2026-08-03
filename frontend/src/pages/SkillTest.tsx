import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Loader2, CheckCircle2, XCircle, Trophy, RotateCcw, ArrowRight, ArrowLeft, BrainCircuit, Star, AlertCircle, CameraOff, ShieldAlert, Clock, Eye, Maximize, Target, Search, Sparkles, Award } from 'lucide-react';
import Webcam from 'react-webcam';
import { useAuthStore } from '../store/useAuthStore';
import { ref, update } from 'firebase/database';
import { rtdb } from '../config/firebase';
import { CodingChallenge } from '../components/features/CodingChallenge';

// ─────────────────────────────────────────────────────────────
//  SECURITY CLASSES (adapted from proctoring.ts — no Next.js)
// ─────────────────────────────────────────────────────────────

class BrowserLockdown {
    private onViolation: (msg: string) => void;
    constructor(onViolation: (msg: string) => void) { this.onViolation = onViolation; }

    start() {
        document.addEventListener('contextmenu', this.noCtx);
        document.addEventListener('keydown', this.noKey);
        document.addEventListener('selectstart', this.noSelect);
        document.addEventListener('dragstart', this.noDrag);
    }
    stop() {
        document.removeEventListener('contextmenu', this.noCtx);
        document.removeEventListener('keydown', this.noKey);
        document.removeEventListener('selectstart', this.noSelect);
        document.removeEventListener('dragstart', this.noDrag);
    }

    private noCtx = (e: MouseEvent) => { e.preventDefault(); this.onViolation('Right-click is disabled during the test.'); };
    private noDrag = (e: DragEvent) => { e.preventDefault(); };
    private noSelect = (e: Event) => {
        const t = e.target as HTMLElement;
        if (!t.matches('input, textarea')) e.preventDefault();
    };
    private noKey = (e: KeyboardEvent) => {
        // Block DevTools, View Source, Print, Select All
        if (e.key === 'F12' || (e.ctrlKey && e.shiftKey && ['I', 'J', 'C', 'K'].includes(e.key.toUpperCase()))) {
            e.preventDefault(); this.onViolation('Developer tools are disabled during the test.'); return;
        }
        if (e.ctrlKey && ['u', 'p', 'a', 's'].includes(e.key.toLowerCase())) {
            e.preventDefault(); if (e.key !== 'a') this.onViolation(`Ctrl+${e.key.toUpperCase()} is disabled during the test.`);
        }
        if (e.key === 'PrintScreen') { this.onViolation('Screenshot attempt detected!'); }
    };
}

class MultiTabDetector {
    private channel: BroadcastChannel;
    private onDetected: () => void;
    private active = true;

    constructor(sessionId: string, onDetected: () => void) {
        this.onDetected = onDetected;
        this.channel = new BroadcastChannel(`g2g_test_${sessionId}`);
    }
    start() {
        this.channel.addEventListener('message', this.onMsg);
        this.channel.postMessage({ type: 'tab_opened' });
        setInterval(() => { if (this.active) this.channel.postMessage({ type: 'heartbeat' }); }, 2000);
    }
    stop() { this.active = false; this.channel.close(); }
    private onMsg = (e: MessageEvent) => {
        if (e.data.type === 'tab_opened' || e.data.type === 'heartbeat') this.onDetected();
    };
}

// ─────────────────────────────────────────────────────────────
//  WATERMARK OVERLAY
// ─────────────────────────────────────────────────────────────
const Watermark: React.FC<{ text: string }> = ({ text }) => (
    <div className="fixed inset-0 pointer-events-none z-[9998] select-none overflow-hidden" style={{ userSelect: 'none' }}>
        <div className="absolute inset-0 flex items-center justify-center">
            <div style={{ fontSize: 'clamp(2rem,7vw,5rem)', opacity: 0.05, transform: 'rotate(-45deg)', whiteSpace: 'nowrap', color: '#818cf8', letterSpacing: '0.5rem', fontWeight: 'bold' }}>
                {text}
            </div>
        </div>
        {Array.from({ length: 20 }).map((_, i) => {
            const row = Math.floor(i / 5); const col = i % 5;
            return (
                <div key={i} className="absolute text-xs font-semibold whitespace-nowrap"
                    style={{ top: `${(row / 4) * 100 + 10}%`, left: `${(col / 5) * 100 + 8}%`, transform: 'translate(-50%,-50%) rotate(-45deg)', opacity: 0.06, color: '#818cf8', pointerEvents: 'none' }}>
                    {text}
                </div>
            );
        })}
    </div>
);

// ─────────────────────────────────────────────────────────────
//  WEBCAM FEED (corner overlay)
// ─────────────────────────────────────────────────────────────
const CameraFeed: React.FC<{ visible: boolean }> = ({ visible }) => {
    const [err, setErr] = useState(false);
    const [ready, setReady] = useState(false);
    if (!visible) return null;
    return (
        <div className="fixed bottom-6 right-6 z-50 group">
            <div className="relative w-44 h-32 rounded-xl overflow-hidden border border-line-2 bg-panel transition-colors group-hover:border-brand">
                {!err ? (
                    <>
                        <Webcam audio={false} videoConstraints={{ width: 176, height: 128, facingMode: 'user' }}
                            onUserMedia={() => setReady(true)} onUserMediaError={() => setErr(true)}
                            className="w-full h-full object-cover" />
                        {!ready && <div className="absolute inset-0 flex items-center justify-center text-muted"><Loader2 size={20} className="animate-spin" /></div>}
                        <div className="absolute top-1.5 left-1.5 flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-danger/90 text-white text-[9px] font-bold uppercase">
                            <div className="w-1 h-1 rounded-full bg-white" /> Live
                        </div>
                    </>
                ) : (
                    <div className="flex flex-col items-center justify-center h-full gap-1 text-faint">
                        <CameraOff size={20} />
                        <p className="text-[9px] text-center px-2">Camera unavailable</p>
                    </div>
                )}
            </div>
            <div className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-brand border-2 border-ink" />
        </div>
    );
};

// ─────────────────────────────────────────────────────────────
//  VIOLATION TOAST
// ─────────────────────────────────────────────────────────────
const ViolationToast: React.FC<{ message: string; onClose: () => void }> = ({ message, onClose }) => {
    useEffect(() => { const t = setTimeout(onClose, 3500); return () => clearTimeout(t); }, [onClose]);
    return (
        <motion.div initial={{ opacity: 0, y: -20, x: '-50%' }} animate={{ opacity: 1, y: 0, x: '-50%' }} exit={{ opacity: 0, y: -20, x: '-50%' }}
            className="fixed top-5 left-1/2 z-[99999] flex items-center gap-3 px-5 py-3 bg-danger/90 text-white rounded-xl font-semibold text-sm border border-danger/40">
            <ShieldAlert size={18} /> {message}
        </motion.div>
    );
};

// ─────────────────────────────────────────────────────────────
//  TYPES
// ─────────────────────────────────────────────────────────────
interface Question { question: string; options: string[]; correct_answer: string; }

const PASS_THRESHOLD = 0.7;
const SECONDS_PER_QUESTION = 60;
const MAX_VIOLATIONS = 5;

// ─────────────────────────────────────────────────────────────
//  MAIN COMPONENT
// ─────────────────────────────────────────────────────────────
export const SkillTest: React.FC = () => {
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [topic, setTopic] = useState<string>(searchParams.get('topic') || 'JavaScript');
    const [resumeSkills, setResumeSkills] = useState<string[]>([]);
    const sessionId = useRef(`g2g_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`).current;
    const username = user?.name || 'G2G Student'; // watermark text

    useEffect(() => {
        const profile = user?.careerProfile;
        if (profile) {
            const all = [
                ...(profile.skillsFound || []),
                ...(profile.skills?.languages || []),
                ...(profile.skills?.frameworks || []),
                ...(profile.skills?.tools || [])
            ];
            if (all.length > 0) {
                setResumeSkills(Array.from(new Set(all)));
            }
        }
    }, [user]);

    // Quiz state
    const [questions, setQuestions] = useState<Question[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswers, setSelectedAnswers] = useState<Record<number, string>>({});
    const [submitted, setSubmitted] = useState(false);
    const [score, setScore] = useState(0);
    const [skillAwarded, setSkillAwarded] = useState(false);
    const [awardingSkill, setAwardingSkill] = useState(false);
    const [phase, setPhase] = useState<'MCQ' | 'CODING' | 'RESULTS'>('MCQ');
    const [codingScore, setCodingScore] = useState(0);

    // Hub & Pre-Flight Proctoring State
    const [searchQuery, setSearchQuery] = useState('');
    const [activeCategory, setActiveCategory] = useState<string>('All');
    const [preflightSkill, setPreflightSkill] = useState<string | null>(searchParams.get('topic') && searchParams.get('active') !== 'true' ? searchParams.get('topic') : null);
    const isRoadmapTest = searchParams.get('roadmapTest') === 'true';



    useEffect(() => {
        const initialTopic = searchParams.get('topic');
        const autoActive = searchParams.get('active') === 'true';
        if (initialTopic && autoActive) {
            setTopic(initialTopic);
            setPreflightSkill(null);
            setIsStarted(true);
            enterFullscreen();
            fetchQuestionsForTopic(initialTopic);
        }
    }, []);

    // New State for Fullscreen & Start
    const [isStarted, setIsStarted] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Security state
    const [violations, setViolations] = useState(0);
    const [toast, setToast] = useState<string | null>(null);
    const [disqualified, setDisqualified] = useState(false);
    const [tabViolation, setTabViolation] = useState(false);

    // Timer state
    const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);
    const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Security refs
    const lockdownRef = useRef<BrowserLockdown | null>(null);
    const multiTabRef = useRef<MultiTabDetector | null>(null);

    const showViolation = useCallback((msg: string) => {
        setToast(msg);
        setViolations(prev => {
            const next = prev + 1;
            if (next >= MAX_VIOLATIONS) setDisqualified(true);
            return next;
        });
    }, []);

    // ─── Start security on mount ───
    useEffect(() => {
        if (!isStarted) return;

        lockdownRef.current = new BrowserLockdown(showViolation);
        lockdownRef.current.start();

        multiTabRef.current = new MultiTabDetector(sessionId, () => {
            setTabViolation(true);
            setDisqualified(true);
        });
        multiTabRef.current.start();

        // Stricter Tab Switch & Blur detection
        const handleVisibilityChange = () => {
            if (document.hidden && !submitted) {
                showViolation('Tab switch detected! Stay on this page.');
            }
        };
        const handleBlur = () => {
            if (!submitted && isStarted) {
                showViolation('Window lost focus! Focus away is not allowed.');
            }
        };
        const handleFullscreenChange = () => {
            const isFull = !!(document.fullscreenElement || (document as any).webkitFullscreenElement || (document as any).mozFullScreenElement || (document as any).msFullscreenElement);
            setIsFullscreen(isFull);
            if (!isFull && !submitted && isStarted) {
                showViolation('Fullscreen mode exited! Fullscreen is required.');
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        window.addEventListener('blur', handleBlur);
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
        document.addEventListener('mozfullscreenchange', handleFullscreenChange);
        document.addEventListener('MSFullscreenChange', handleFullscreenChange);

        return () => {
            lockdownRef.current?.stop();
            multiTabRef.current?.stop();
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            window.removeEventListener('blur', handleBlur);
            document.removeEventListener('fullscreenchange', handleFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
            document.removeEventListener('mozfullscreenchange', handleFullscreenChange);
            document.removeEventListener('MSFullscreenChange', handleFullscreenChange);
        };
    }, [showViolation, submitted, isStarted, sessionId]);

    const enterFullscreen = async () => {
        try {
            const elem = document.documentElement as any;
            const requestFS = elem.requestFullscreen || elem.webkitRequestFullscreen || elem.mozRequestFullScreen || elem.msRequestFullscreen;
            if (requestFS) {
                await requestFS.call(elem);
                const isFull = !!(document.fullscreenElement || (document as any).webkitFullscreenElement || (document as any).mozFullScreenElement || (document as any).msFullscreenElement);
                if (isFull) setIsFullscreen(true);
            } else {
                // Browser doesn't support fullscreen API
                setIsFullscreen(true); 
            }
        } catch (err: any) {
            console.error(`Error attempting to enable full-screen mode: ${err?.message}`);
            // If it fails (e.g. already in F11, or browser blocks it), we might want to still let them proceed
            // to avoid blocking them permanently.
            alert("Could not enter fullscreen. Please maximize your window to continue.");
            setIsFullscreen(true);
        }
    };

    // ─── Reset timer on question change ───
    useEffect(() => {
        if (submitted || loading) return;
        setTimeLeft(SECONDS_PER_QUESTION);
        if (timerRef.current) clearInterval(timerRef.current);
        timerRef.current = setInterval(() => {
            setTimeLeft(t => {
                if (t <= 1) {
                    // Auto-advance on timeout
                    if (currentIndex < questions.length - 1) setCurrentIndex(i => i + 1);
                    return SECONDS_PER_QUESTION;
                }
                return t - 1;
            });
        }, 1000);
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [currentIndex, submitted, loading, questions.length]);

    const shuffleQuestionsAndOptions = (rawList: any[]): Question[] => {
        return rawList
            .map(q => {
                const shuffledOptions = [...(q.options || [])].sort(() => Math.random() - 0.5);
                return {
                    question: q.question,
                    options: shuffledOptions,
                    correct_answer: q.correct_answer
                };
            })
            .sort(() => Math.random() - 0.5);
    };

    const generateClientFallbackQuestions = (t: string): Question[] => {
        const lower = (t || '').toLowerCase();
        let baseQuestions: Question[] = [];

        if (lower.includes('react')) {
            baseQuestions = [
                {
                    question: 'What is the primary benefit of the Virtual DOM in React?',
                    options: [
                        'It minimizes direct browser DOM manipulation by diffing updates in memory',
                        'It completely eliminates the need for JavaScript',
                        'It converts React components directly into assembly code',
                        'It prevents CSS styles from cascading'
                    ],
                    correct_answer: 'It minimizes direct browser DOM manipulation by diffing updates in memory'
                },
                {
                    question: 'Which Hook is best suited for executing side effects such as data fetching after a component renders?',
                    options: [
                        'useEffect',
                        'useMemo',
                        'useCallback',
                        'useId'
                    ],
                    correct_answer: 'useEffect'
                },
                {
                    question: 'In React 18, what does automatic batching accomplish?',
                    options: [
                        'Groups multiple state updates into a single re-render for better performance',
                        'Automatically downloads external NPM dependencies',
                        'Merges multiple React components into a single file',
                        'Disables React DevTools during production builds'
                    ],
                    correct_answer: 'Groups multiple state updates into a single re-render for better performance'
                },
                {
                    question: 'What is the correct rule regarding calling React Hooks?',
                    options: [
                        'Hooks must be called at the top level of a React function component or custom Hook',
                        'Hooks can be called conditionally inside regular loops or if/else statements',
                        'Hooks can only be called inside class component constructors',
                        'Hooks must always return a Promise'
                    ],
                    correct_answer: 'Hooks must be called at the top level of a React function component or custom Hook'
                },
                {
                    question: 'Why should you include a unique "key" prop when rendering lists in React?',
                    options: [
                        'To help React identify which items have changed, been added, or been removed',
                        'To automatically encrypt the list items in the browser',
                        'To force the list items to display horizontally',
                        'To prevent the user from clicking on list items'
                    ],
                    correct_answer: 'To help React identify which items have changed, been added, or been removed'
                },
                {
                    question: 'What is the difference between useMemo and useCallback?',
                    options: [
                        'useMemo memoizes the result of a calculation, whereas useCallback memoizes a callback function instance',
                        'useMemo is for CSS animations while useCallback is for HTTP requests',
                        'useCallback replaces Redux while useMemo replaces useState',
                        'There is no difference; they are identical aliases'
                    ],
                    correct_answer: 'useMemo memoizes the result of a calculation, whereas useCallback memoizes a callback function instance'
                },
                {
                    question: 'In React Context API, what is the role of the Provider?',
                    options: [
                        'It supplies Context value to all nested component children that subscribe to it',
                        'It verifies user authentication credentials with a database',
                        'It compiles JSX into native mobile views',
                        'It intercepts network requests'
                    ],
                    correct_answer: 'It supplies Context value to all nested component children that subscribe to it'
                },
                {
                    question: 'What happens when a component calls state updater function with the same value as current state?',
                    options: [
                        'React bails out without re-rendering the children or firing effects',
                        'React throws an unhandled runtime error',
                        'React clears the local storage automatically',
                        'The component enters an infinite re-render loop'
                    ],
                    correct_answer: 'React bails out without re-rendering the children or firing effects'
                },
                {
                    question: 'Which technique helps optimize bundle size in a large React application?',
                    options: [
                        'Code splitting using React.lazy and Suspense',
                        'Inlining all image assets as base64 strings inside components',
                        'Disabling tree-shaking in Webpack configuration',
                        'Importing entire component libraries instead of named exports'
                    ],
                    correct_answer: 'Code splitting using React.lazy and Suspense'
                },
                {
                    question: 'What is a Controlled Component in React form handling?',
                    options: [
                        'A form element whose value is driven and updated entirely by React state',
                        'An input tag managed directly by document.getElementById',
                        'A component that requires administrator privileges to render',
                        'A form that submits automatically every 5 seconds'
                    ],
                    correct_answer: 'A form element whose value is driven and updated entirely by React state'
                }
            ];
        } else if (lower.includes('python')) {
            baseQuestions = [
                {
                    question: 'What is the output of the following Python snippet?\n```python\nnums = [10, 20, 30, 40]\nprint(nums[-2:])\n```',
                    options: [
                        '[30, 40]',
                        '[20, 30]',
                        '[40, 30]',
                        'IndexError: list index out of range'
                    ],
                    correct_answer: '[30, 40]'
                },
                {
                    question: 'What is the output of the following Python code snippet?\n```python\ndef foo(val, lst=[]):\n    lst.append(val)\n    return lst\n\nprint(foo(1), foo(2))\n```',
                    options: [
                        '[1, 2] [1, 2]',
                        '[1] [2]',
                        '[1] [1, 2]',
                        'TypeError: invalid default argument'
                    ],
                    correct_answer: '[1, 2] [1, 2]'
                },
                {
                    question: 'What will be printed by the following Python snippet?\n```python\nx = {1, 2, 3}\nx.add(2)\nprint(len(x))\n```',
                    options: [
                        '3',
                        '4',
                        '2',
                        'AttributeError: set object has no attribute add'
                    ],
                    correct_answer: '3'
                },
                {
                    question: 'What is the primary effect of the Global Interpreter Lock (GIL) in CPython?',
                    options: [
                        'It ensures that only one thread executes Python bytecode at a time inside a single process',
                        'It encrypts all variables stored in memory against unauthorized access',
                        'It prevents Python scripts from importing external modules',
                        'It limits Python numbers to 32-bit integers'
                    ],
                    correct_answer: 'It ensures that only one thread executes Python bytecode at a time inside a single process'
                },
                {
                    question: 'What is a Python decorator?',
                    options: [
                        'A higher-order function that takes another function and extends its behavior without modifying it',
                        'A GUI widget used in Tkinter windows',
                        'A keyword that marks variables as immutable constants',
                        'An automatic tool that formats code indentation'
                    ],
                    correct_answer: 'A higher-order function that takes another function and extends its behavior without modifying it'
                },
                {
                    question: 'Which data structure in Python offers O(1) average time complexity for key lookups?',
                    options: [
                        'dict (Dictionary)',
                        'list (List)',
                        'tuple (Tuple)',
                        'deque (Double-ended queue)'
                    ],
                    correct_answer: 'dict (Dictionary)'
                },
                {
                    question: 'What is the difference between list and tuple in Python?',
                    options: [
                        'Lists are mutable and can be changed, while tuples are immutable',
                        'Tuples can store strings whereas lists can only store numbers',
                        'Lists are immutable while tuples can grow dynamically',
                        'Tuples require explicit type declarations'
                    ],
                    correct_answer: 'Lists are mutable and can be changed, while tuples are immutable'
                },
                {
                    question: 'What is the purpose of the __init__ method in a Python class?',
                    options: [
                        'It initializes a newly created object instance and assigns initial attribute values',
                        'It deletes the class instance from system memory when garbage collected',
                        'It converts object references into JSON strings',
                        'It registers the class with the operating system kernel'
                    ],
                    correct_answer: 'It initializes a newly created object instance and assigns initial attribute values'
                },
                {
                    question: 'How does a Python generator differ from a regular function?',
                    options: [
                        'It uses the yield keyword to produce values lazily one at a time across iterations',
                        'It executes 100 times faster than standard functions',
                        'It cannot accept arguments or parameters',
                        'It must always return a dictionary'
                    ],
                    correct_answer: 'It uses the yield keyword to produce values lazily one at a time across iterations'
                },
                {
                    question: 'What is the best way to open and read a file safely in Python ensuring it always closes?',
                    options: [
                        'Using a context manager with the "with open(...)" statement',
                        'Opening the file globally and never calling .close()',
                        'Loading the raw inode reference via C-extensions',
                        'Disabling operating system file locks'
                    ],
                    correct_answer: 'Using a context manager with the "with open(...)" statement'
                },
                {
                    question: 'What does the *args syntax allow in a Python function definition?',
                    options: [
                        'Accepting a variable number of positional arguments passed as a tuple',
                        'Multiplying all parameters by two automatically',
                        'Converting arguments into keyword dictionary entries',
                        'Enforcing strict C-style static typing'
                    ],
                    correct_answer: 'Accepting a variable number of positional arguments passed as a tuple'
                },
                {
                    question: 'Which built-in module is standard for unit testing Python code?',
                    options: [
                        'unittest',
                        'testrunner',
                        'pycheck',
                        'assertlib'
                    ],
                    correct_answer: 'unittest'
                },
                {
                    question: 'In Python async/await (asyncio), how do coroutines run cooperatively?',
                    options: [
                        'An event loop switches between coroutines when await pauses on I/O operations',
                        'Each coroutine spawns a separate OS kernel process',
                        'All code blocks run simultaneously on GPU cores',
                        'Coroutines run sequentially blocking all tasks until completion'
                    ],
                    correct_answer: 'An event loop switches between coroutines when await pauses on I/O operations'
                }
            ];
        } else {
            const subj = t || 'Software Engineering';
            baseQuestions = [
                {
                    question: `Which architectural principle is core to building clean, scalable applications in ${subj}?`,
                    options: [
                        'Single Responsibility Principle & Separation of Concerns',
                        'Duplicating code logic across multiple files for speed',
                        'Hardcoding connection strings inside UI components',
                        'Avoiding automated testing to speed up initial release'
                    ],
                    correct_answer: 'Single Responsibility Principle & Separation of Concerns'
                },
                {
                    question: `When handling asynchronous operations or network calls in ${subj}, what is best practice?`,
                    options: [
                        'Using structured async/await with comprehensive try/catch error handling',
                        'Ignoring rejected promises and assuming network requests always succeed',
                        'Blocking the main UI thread indefinitely until server responds',
                        'Disabling network timeouts on production servers'
                    ],
                    correct_answer: 'Using structured async/await with comprehensive try/catch error handling'
                },
                {
                    question: `How should sensitive application secrets and API credentials be managed in ${subj}?`,
                    options: [
                        'In environment variables and secrets managers outside source control',
                        'Committed directly into public Git repositories',
                        'Passed in plain text URL query parameters',
                        'Hardcoded inside frontend client bundles'
                    ],
                    correct_answer: 'In environment variables and secrets managers outside source control'
                },
                {
                    question: `What is the primary benefit of writing automated unit tests in ${subj}?`,
                    options: [
                        'Detecting regressions early and verifying core business logic reliability',
                        'Eliminating the need for code reviews',
                        'Ensuring the compiler runs 5 times faster',
                        'Bypassing security scanning tools'
                    ],
                    correct_answer: 'Detecting regressions early and verifying core business logic reliability'
                },
                {
                    question: `Which technique best improves query lookup or data processing efficiency in ${subj}?`,
                    options: [
                        'Using proper indexing, caching layers, and optimal data structures',
                        'Loading entire database tables into application memory at once',
                        'Disabling garbage collection or memory management',
                        'Running nested synchronous loops over large datasets'
                    ],
                    correct_answer: 'Using proper indexing, caching layers, and optimal data structures'
                },
                {
                    question: `How do you maintain a healthy Git collaborative workflow when developing features in ${subj}?`,
                    options: [
                        'Creating short-lived feature branches and reviewing via Pull Requests',
                        'Pushing forcefully directly to the main production branch daily',
                        'Never committing code until project deadline day',
                        'Sharing source code modifications via compressed zip attachments'
                    ],
                    correct_answer: 'Creating short-lived feature branches and reviewing via Pull Requests'
                },
                {
                    question: `What is the recommended approach for debugging complex production issues in ${subj}?`,
                    options: [
                        'Inspecting structured application logs, metrics, and tracing telemetry',
                        'Randomly modifying variables until the bug temporarily disappears',
                        'Deleting error reporting modules to silence warnings',
                        'Restarting servers without preserving stack traces'
                    ],
                    correct_answer: 'Inspecting structured application logs, metrics, and tracing telemetry'
                },
                {
                    question: `What role does Continuous Integration / Continuous Deployment (CI/CD) play in ${subj}?`,
                    options: [
                        'Automating testing, linting, build verification, and safe release pipelines',
                        'Preventing developers from testing code on their local machines',
                        'Replacing operating system kernel modules automatically',
                        'Manually copying source files via unencrypted FTP'
                    ],
                    correct_answer: 'Automating testing, linting, build verification, and safe release pipelines'
                },
                {
                    question: `Which security measure is critical when accepting untrusted user input in ${subj}?`,
                    options: [
                        'Sanitizing, validating, and parameterizing all inputs before processing or querying',
                        'Trusting client-side form validation as adequate defense',
                        'Concatenating raw user strings directly into database queries',
                        'Disabling HTTPS encryption on submission endpoints'
                    ],
                    correct_answer: 'Sanitizing, validating, and parameterizing all inputs before processing or querying'
                },
                {
                    question: `How should stateless ${subj} services be horizontally scaled under high traffic loads?`,
                    options: [
                        'Running multiple replicated instances behind a load balancer',
                        'Storing user session tokens exclusively on local server disk',
                        'Running a single monolithic process without replication',
                        'Disabling database connection pooling'
                    ],
                    correct_answer: 'Running multiple replicated instances behind a load balancer'
                }
            ];
        }

        return shuffleQuestionsAndOptions(baseQuestions);
    };

    const fetchQuestionsForTopic = async (targetTopic: string) => {
        setLoading(true); setError(null); setCurrentIndex(0);
        setSelectedAnswers({}); setSubmitted(false); setSkillAwarded(false);
        setViolations(0); setDisqualified(false); setTabViolation(false);
        try {
            let fetchedQuestions: any[] | null = null;
            const roadmapApiUrl = import.meta.env.VITE_ROADMAP_API_URL || 'http://localhost:8003';
            const endpoints = [
                `${roadmapApiUrl}/api/generate-test`,
                'http://127.0.0.1:8003/api/generate-test'
            ];

            for (const url of endpoints) {
                try {
                    const res = await fetch(url, {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ topic: targetTopic }),
                    });
                    if (res.ok) {
                        const data = await res.json();
                        if (data.questions && data.questions.length > 0) {
                            fetchedQuestions = data.questions;
                            break;
                        }
                    }
                } catch (e) {
                    console.warn(`Could not fetch test questions from ${url}`);
                }
            }

            if (!fetchedQuestions || fetchedQuestions.length === 0) {
                setQuestions(generateClientFallbackQuestions(targetTopic));
            } else {
                setQuestions(shuffleQuestionsAndOptions(fetchedQuestions));
            }
        } catch (e: any) {
            console.error('Test generation fallback error:', e);
            setQuestions(generateClientFallbackQuestions(targetTopic));
        } finally {
            setLoading(false);
        }
    };

    const startTestForSkill = (skillName: string) => {
        setTopic(skillName);
        setPreflightSkill(null);
        setIsStarted(true);
        enterFullscreen();
        const params = new URLSearchParams(window.location.search);
        params.set('active', 'true');
        params.set('topic', skillName);
        navigate(`${window.location.pathname}?${params.toString()}`, { replace: true });
        fetchQuestionsForTopic(skillName);
    };

    const handleSelect = (option: string) => {
        if (submitted) return;
        setSelectedAnswers(prev => ({ ...prev, [currentIndex]: option }));
    };

    const handleSubmit = async () => {
        if (timerRef.current) clearInterval(timerRef.current);

        let correct = 0;
        questions.forEach((q, i) => { if (selectedAnswers[i] === q.correct_answer) correct++; });
        setScore(correct);

        const codingTopics = ['python', 'javascript', 'java', 'c++', 'react.js', 'node.js', 'typescript', 'sql'];
        if (codingTopics.includes(topic.toLowerCase()) && !disqualified) {
            setPhase('CODING');
        } else {
            finalizeTest(correct, 0);
        }
    };

    const finalizeTest = async (mcqCorrect: number, codingFinalScore: number) => {
        // Exit fullscreen on submit
        if (document.fullscreenElement) {
            document.exitFullscreen().catch(err => console.error('Error exiting fullscreen:', err));
        }

        // Add submitted param to show nav bar in DashboardLayout
        const params = new URLSearchParams(window.location.search);
        params.delete('active');
        params.set('submitted', 'true');
        navigate(`${window.location.pathname}?${params.toString()}`, { replace: true });

        setSubmitted(true);
        setPhase('RESULTS');

        const mcqPct = mcqCorrect / questions.length;
        const totalPct = codingFinalScore > 0 ? (mcqPct * 0.5 + (codingFinalScore / 100) * 0.5) : mcqPct;

        if (totalPct >= PASS_THRESHOLD && !disqualified) {
            setAwardingSkill(true);
            try {
                if (user?.id) {
                    await update(ref(rtdb, `users/${user.id}`), {
                        [`awardedSkills/${topic}`]: { awarded: true, score: Math.round(totalPct * 100), total: 100, date: new Date().toISOString() }
                    });
                }
                setSkillAwarded(true);
            }
            catch (e) { console.error('Failed to award skill', e); }
            finally { setAwardingSkill(false); }
        }
    };

    const handleCodingComplete = (cScore: number) => {
        setCodingScore(cScore);
        finalizeTest(score, cScore);
    };

    const answeredAll = Object.keys(selectedAnswers).length === questions.length;
    const pct = submitted ? Math.round((score / questions.length) * 100) : 0;
    const passed = submitted && pct >= PASS_THRESHOLD * 100 && !disqualified;
    const timerPct = (timeLeft / SECONDS_PER_QUESTION) * 100;
    const timerColor = timeLeft > 30 ? 'bg-brand' : timeLeft > 10 ? 'bg-warning' : 'bg-danger';

    // ─── Start Screen: Impressive Mock Test UI with Skill Cards ───
    if (!isStarted) {
        const defaultCards = [
            {
                name: 'React.js',
                category: 'Frontend & Web',
                level: 'Intermediate / Pro',
                desc: 'Virtual DOM, Hooks, Context API, Suspense, Concurrent Rendering, and Performance Optimization.',
            },
            {
                name: 'Python',
                category: 'Languages',
                level: 'Core Mastery',
                desc: 'GIL, Decorators, Generators, AsyncIO, Memory Management, OOP, and Core Data Structures.',
            },
            {
                name: 'JavaScript',
                category: 'Languages',
                level: 'Core Mastery',
                desc: 'ES6+, Event Loop, Promises, Closures, Prototypes, Modules, and Asynchronous Programming.',
            },
            {
                name: 'TypeScript',
                category: 'Languages',
                level: 'Advanced Types',
                desc: 'Generics, Type Narrowing, Utility Types, Interfaces, Decorators, and Advanced Compiler Architecture.',
            },
            {
                name: 'Node.js',
                category: 'Backend & Systems',
                level: 'Server & Runtime',
                desc: 'Event Loop, Streams, Cluster Module, Buffers, Worker Threads, and Asynchronous APIs.',
            },
            {
                name: 'System Design',
                category: 'Backend & Systems',
                level: 'Architecture',
                desc: 'Distributed Systems, Caching, CAP Theorem, Sharding, Load Balancing, and High Scalability.',
            },
            {
                name: 'Next.js',
                category: 'Frontend & Web',
                level: 'Fullstack Framework',
                desc: 'App Router, React Server Components, SSR/SSG, ISR, Caching Strategies, and API Routes.',
            },
            {
                name: 'MongoDB',
                category: 'Database & Cloud',
                level: 'NoSQL Database',
                desc: 'Aggregation Pipeline, Indexing Strategies, Replica Sets, Sharding, and Schema Design.',
            },
            {
                name: 'Docker',
                category: 'Database & Cloud',
                level: 'DevOps & Container',
                desc: 'Containers, Multi-stage Dockerfiles, Networking, Docker Compose, Volumes, and Orchestration.',
            },
            {
                name: 'C++',
                category: 'Languages',
                level: 'Systems & Performance',
                desc: 'Pointers, Memory Management, STL Containers, Move Semantics, Templates, and Object-Oriented Design.',
            },
            {
                name: 'SQL',
                category: 'Database & Cloud',
                level: 'Relational Database',
                desc: 'Complex Joins, Window Functions, Query Optimization, Indexing, Normalization, and ACID Transactions.',
            },
            {
                name: 'Java',
                category: 'Languages',
                level: 'Enterprise OOP',
                desc: 'JVM Architecture, Multithreading, Streams API, Garbage Collection, Generics, and OOP Patterns.',
            }
        ];

        const existingNames = new Set(defaultCards.map(c => c.name.toLowerCase()));
        const resumeCustomCards = resumeSkills
            .filter(sk => !existingNames.has(sk.toLowerCase()))
            .map(sk => ({
                name: sk,
                category: 'Resume Match',
                level: 'Resume Verified Skill',
                desc: `Comprehensive proctored assessment of ${sk}. Score ≥ 70% to automatically earn a verified badge on your profile.`,
            }));

        const allSkillCards = [...resumeCustomCards, ...defaultCards];
        const categories = ['All', 'Resume Skills', 'Languages', 'Frontend & Web', 'Backend & Systems', 'Database & Cloud'];

        const filteredCards = allSkillCards.filter(card => {
            const matchesSearch =
                card.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                card.desc.toLowerCase().includes(searchQuery.toLowerCase()) ||
                card.category.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesCat =
                activeCategory === 'All' ? true :
                activeCategory === 'Resume Skills' ? resumeSkills.some(sk => sk.toLowerCase() === card.name.toLowerCase()) :
                card.category === activeCategory;
            return matchesSearch && matchesCat;
        });

        return (
            <div className="min-h-[calc(100vh-80px)] w-full max-w-[1440px] mx-auto pb-16 space-y-10">
                {/* Hero Academy Certification Banner */}
                <div className="academy-card-featured p-6 sm:p-10">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                        <div className="max-w-2xl space-y-4">
                            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/20 border border-brand/40 text-brand-3 text-xs font-bold">
                                <Sparkles size={14} /> ACADEMY VERIFIED CERTIFICATION CENTER
                            </div>
                            <h1 className="text-2xl sm:text-4xl font-extrabold text-fg tracking-tight">
                                Skill Assessment &amp; <span className="text-brand-3">Certification Exams</span>
                            </h1>
                            <p className="text-xs sm:text-sm text-muted leading-relaxed">
                                Prove your engineering mastery. Complete proctored 10-question technical assessments to unlock official Academy Badges and earn +100 XP per certified skill.
                            </p>
                        </div>

                        {/* Quick Stats Grid */}
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 shrink-0">
                            {[
                                { label: 'Exam Format', value: '10 MCQs', icon: Target },
                                { label: 'XP Reward', value: '+100 XP', icon: Trophy },
                                { label: 'Passing Mark', value: '≥ 70%', icon: Award },
                                { label: 'Verification', value: 'AI Proctored', icon: Eye }
                            ].map((stat, i) => (
                                <div key={i} className="panel-inset p-4 min-w-[140px] bg-panel/80 border border-line">
                                    <stat.icon size={18} className="text-brand-3 mb-1.5" />
                                    <div className="text-lg sm:text-xl font-bold text-fg tracking-tight">{stat.value}</div>
                                    <div className="text-xs text-muted">{stat.label}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Filter & Search Controls */}
                <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
                    {/* Category Tabs */}
                    <div className="flex flex-wrap items-center gap-2">
                        {categories.map((cat) => {
                            const isSelected = activeCategory === cat;
                            const isResumeCat = cat === 'Resume Skills';
                            return (
                                <button
                                    key={cat}
                                    onClick={() => setActiveCategory(cat)}
                                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 border ${
                                        isSelected
                                            ? 'bg-brand text-white border-brand shadow-md'
                                            : 'bg-panel border-line text-muted hover:text-fg hover:border-line-2'
                                    }`}
                                >
                                    {isResumeCat && <Sparkles size={14} className={isSelected ? 'text-white' : 'text-brand-3'} />}
                                    {cat}
                                    {isResumeCat && resumeSkills.length > 0 && (
                                        <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${isSelected ? 'bg-white/20 text-white' : 'bg-brand/15 text-brand-3'}`}>
                                            {resumeSkills.length}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Search Input */}
                    <div className="relative w-full md:w-80">
                        <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none z-10">
                            <Search size={16} className="text-faint" />
                        </div>
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search certification tracks..."
                            className="field pl-10 text-xs py-2.5"
                        />
                    </div>
                </div>

                {/* Skill Cards Grid */}
                {filteredCards.length === 0 ? (
                    <div className="academy-card py-24 text-center">
                        <BrainCircuit size={48} className="text-faint mx-auto mb-3" />
                        <h3 className="section-title">No matching certifications found</h3>
                        <p className="text-sm text-muted mt-1">Try selecting another category or typing a different query</p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredCards.map((card) => {
                            const isInResume = resumeSkills.some(sk => sk.toLowerCase() === card.name.toLowerCase());
                            return (
                                <div
                                    key={card.name}
                                    onClick={() => setPreflightSkill(card.name)}
                                    className="group academy-card p-6 cursor-pointer flex flex-col justify-between"
                                >
                                    <div>
                                        {/* Top Row: Category + Resume Match Badge */}
                                        <div className="flex items-center justify-between gap-2 mb-4">
                                            <span className="chip uppercase tracking-wider !text-[10px]">
                                                {card.category}
                                            </span>
                                            {isInResume && (
                                                <span className="chip chip-brand !text-[10px] font-bold">
                                                    <Sparkles size={12} className="text-brand-3" /> Resume Match
                                                </span>
                                            )}
                                        </div>

                                        {/* Title & Level */}
                                        <div className="flex items-center justify-between">
                                            <h3 className="text-xl font-bold text-fg tracking-tight group-hover:text-brand-3 transition-colors">
                                                {card.name}
                                            </h3>
                                            <span className="text-xs font-semibold text-positive bg-positive/10 px-2 py-0.5 rounded">
                                                +100 XP
                                            </span>
                                        </div>

                                        {/* Description */}
                                        <p className="text-xs text-muted mt-2.5 leading-relaxed line-clamp-3">
                                            {card.desc}
                                        </p>
                                    </div>

                                    {/* Footer specs + Launch button */}
                                    <div className="mt-6 pt-4 border-t border-line">
                                        <div className="flex items-center justify-between text-[11px] font-semibold text-muted mb-4">
                                            <span className="flex items-center gap-1">
                                                <Target size={13} className="text-brand-3" /> 10 MCQs
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Clock size={13} className="text-brand-3" /> 10 Mins
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <Award size={13} className="text-brand-3" /> Pass ≥ 70%
                                            </span>
                                        </div>

                                        <button className="btn btn-primary w-full text-xs font-bold py-2.5">
                                            <span>Start Certification Exam</span>
                                            <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Pre-Flight Proctoring Modal */}
                <AnimatePresence>
                    {preflightSkill && (
                        <div className="fixed inset-0 z-[100] bg-ink/80 flex items-center justify-center p-4 overflow-y-auto">
                            <motion.div
                                initial={{ opacity: 0, scale: 0.98 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                className="panel max-w-2xl w-full p-6 sm:p-8 relative"
                            >
                                <div className="flex items-center gap-3.5 mb-6">
                                    <div className="w-12 h-12 rounded-xl bg-brand/12 border border-brand/25 flex items-center justify-center text-brand-3">
                                        <ShieldAlert size={26} />
                                    </div>
                                    <div>
                                        <h2 className="section-title text-xl">{preflightSkill} Proctored Assessment</h2>
                                        <p className="text-xs text-muted">Verify your technical skill to add an official badge to your profile</p>
                                    </div>
                                </div>

                                {/* Proctoring Rules Grid */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mb-6">
                                    {[
                                        { icon: Maximize, title: 'Fullscreen Required', desc: 'Test must remain in fullscreen mode throughout the attempt.' },
                                        { icon: Eye, title: 'Webcam Monitored', desc: 'Active webcam proctoring monitors for integrity.' },
                                        { icon: ShieldAlert, title: 'Focus Lock Protection', desc: 'Tab switching or leaving page records a violation.' },
                                        { icon: Clock, title: '10 MCQs • 60s Each', desc: 'Score at least 70% (7/10) to automatically verify.' }
                                    ].map((rule, i) => (
                                        <div key={i} className="flex gap-3 p-3.5 panel-inset">
                                            <rule.icon size={18} className="text-brand-3 shrink-0 mt-0.5" />
                                            <div>
                                                <h4 className="text-sm font-semibold text-fg">{rule.title}</h4>
                                                <p className="text-xs text-muted mt-0.5 leading-relaxed">{rule.desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                <div className="flex items-start gap-3 p-3.5 bg-warning/10 border border-warning/20 rounded-lg text-warning text-xs mb-6">
                                    <AlertCircle size={16} className="shrink-0 mt-0.5" />
                                    <span>Exceeding 5 violations (tab switching, right click, DevTools) will result in automatic disqualification.</span>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-3">
                                    <button
                                        onClick={() => setPreflightSkill(null)}
                                        className="btn btn-secondary flex-1"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={() => startTestForSkill(preflightSkill)}
                                        className="btn btn-primary flex-[2]"
                                    >
                                        <span>Start Proctored Test</span>
                                        <ArrowRight size={18} />
                                    </button>
                                </div>

                                <button
                                    onClick={() => setPreflightSkill(null)}
                                    className="absolute top-5 right-5 text-faint hover:text-fg text-sm"
                                >
                                    ✕
                                </button>
                            </motion.div>
                        </div>
                    )}
                </AnimatePresence>
            </div>
        );
    }

    // ─── Disqualified Screen ───
    if (disqualified && !submitted) return (
        <div className="flex flex-col items-center justify-center min-h-[70vh] gap-5 max-w-md mx-auto text-center">
            <ShieldAlert size={64} className="text-danger" />
            <h2 className="text-2xl font-bold text-danger tracking-tight">Test Terminated</h2>
            <p className="text-muted">
                {tabViolation
                    ? 'Multiple browser tabs detected. You cannot take the test in multiple tabs.'
                    : `You exceeded ${MAX_VIOLATIONS} security violations. Your test has been terminated.`}
            </p>
            <button onClick={() => navigate('/roadmap')} className="btn btn-primary">
                <ArrowLeft size={16} /> Back to Roadmap
            </button>
        </div>
    );

    // ─── Loading ───
    if (loading) return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5">
            <div className="relative w-20 h-20">
                <div className="absolute inset-0 border-2 border-line rounded-full" />
                <div className="absolute inset-0 border-2 border-brand rounded-full border-t-transparent animate-spin" />
                <BrainCircuit className="absolute inset-0 m-auto text-brand-3" size={28} />
            </div>
            <p className="text-fg font-medium text-lg">Generating your {topic} test...</p>
            <p className="text-muted text-sm">Crafting 10 challenging questions with AI</p>
        </div>
    );

    // ─── Error ───
    if (error) return (
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
            <AlertCircle size={48} className="text-danger" />
            <p className="text-danger font-medium">{error}</p>
            <button onClick={() => fetchQuestionsForTopic(topic)} className="btn btn-primary">
                <RotateCcw size={16} /> Retry
            </button>
        </div>
    );

    // ─── Results ───
    if (submitted) return (
        <>
            <Watermark text={`G2G • ${username}`} />
            <div className="flex flex-col items-center justify-center min-h-[70vh] max-w-2xl mx-auto gap-6">
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="w-full">
                    <div className={`panel p-8 text-center ${passed ? 'border-brand/40' : 'border-danger/30'}`}>
                        <div>
                            {passed ? <Trophy size={56} className="text-positive mx-auto mb-4" /> : <XCircle size={56} className="text-danger mx-auto mb-4" />}
                        </div>
                        <h2 className="text-3xl font-bold text-fg tracking-tight mb-1">
                            {disqualified ? '⚠️ Disqualified' : passed ? '🎉 You Passed!' : 'Keep Practicing'}
                        </h2>
                        <p className="text-muted mb-6">
                            {disqualified ? 'Security violations were detected during your test.'
                                : passed ? `You've demonstrated solid knowledge of ${topic}.`
                                    : 'You need 70% to earn this skill. Keep learning!'}
                        </p>
                        <div className="flex items-center justify-center gap-2 mb-6">
                            <span className={`text-7xl font-bold tracking-tight ${passed ? 'text-brand-3' : 'text-danger'}`}>{pct}%</span>
                        </div>
                        <div className="w-full h-3 panel-inset rounded-full overflow-hidden mb-6">
                            <motion.div className={`h-full rounded-full ${passed ? 'bg-brand' : 'bg-danger'}`}
                                initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, delay: 0.4 }} />
                        </div>
                        <p className="text-muted text-sm mb-2">{score} / {questions.length} correct MCQ answers</p>
                        {codingScore > 0 && <p className="text-muted text-sm mb-2">Coding Score: {Math.round(codingScore)}%</p>}
                        {violations > 0 && <p className="text-danger text-xs mb-4">⚠️ {violations} security violation{violations > 1 ? 's' : ''} recorded</p>}
                        <AnimatePresence>
                            {passed && (awardingSkill ? (
                                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center justify-center gap-2 text-brand-3 mb-6">
                                    <Loader2 size={16} className="animate-spin" /> Adding skill to profile...
                                </motion.div>
                            ) : skillAwarded ? (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                                    className="flex items-center justify-center gap-2 px-4 py-3 bg-positive/10 border border-positive/30 rounded-lg text-positive font-semibold mb-6">
                                    <Star size={18} fill="currentColor" /> "{topic}" skill added to your profile!
                                </motion.div>
                            ) : null)}
                        </AnimatePresence>
                        <div className="flex flex-col sm:flex-row gap-3 justify-center">
                            <button onClick={() => fetchQuestionsForTopic(topic)} className="btn btn-secondary">
                                <RotateCcw size={16} /> Retake Test
                            </button>
                            {isRoadmapTest ? (
                                <button onClick={() => navigate('/roadmap')} className="btn btn-primary">
                                    Return to Roadmap <ArrowRight size={16} />
                                </button>
                            ) : (
                                <button onClick={() => { setIsStarted(false); setSubmitted(false); setQuestions([]); }} className="btn btn-primary">
                                    Back to Skills Hub <ArrowRight size={16} />
                                </button>
                            )}
                        </div>
                    </div>
                    {/* Answer Review */}
                    <div className="mt-8 space-y-4">
                        <h3 className="section-title">Answer Review</h3>
                        {questions.map((q, i) => {
                            const chosen = selectedAnswers[i];
                            const isCorrect = chosen === q.correct_answer;
                            return (
                                <div key={i} className={`panel p-4 ${isCorrect ? 'border-positive/25' : 'border-danger/25'}`}>
                                    <div className="text-sm font-semibold text-fg mb-2">
                                        {i + 1}. {(() => {
                                            const text = q.question || '';
                                            const parts = text.split(/```(\w*)\n?([\s\S]*?)```/);
                                            if (parts.length === 1) return <span className="whitespace-pre-wrap">{text}</span>;
                                            const res = [];
                                            for (let idx = 0; idx < parts.length; idx += 3) {
                                                if (parts[idx]?.trim()) res.push(<span key={`t-${idx}`} className="whitespace-pre-wrap">{parts[idx]} </span>);
                                                if (idx + 2 < parts.length) {
                                                    res.push(
                                                        <pre key={`c-${idx}`} className="my-2 p-3 bg-ink border border-line rounded-lg font-mono text-xs text-brand-3 overflow-x-auto custom-scrollbar">{parts[idx + 2]}</pre>
                                                    );
                                                }
                                            }
                                            return <div>{res}</div>;
                                        })()}
                                    </div>
                                    {!isCorrect && chosen && <p className="text-xs text-danger flex items-center gap-1"><XCircle size={12} /> Your answer: {chosen}</p>}
                                    <p className="text-xs text-positive flex items-center gap-1 mt-1"><CheckCircle2 size={12} /> Correct: {q.correct_answer}</p>
                                </div>
                            );
                        })}
                    </div>
                </motion.div>
            </div>
        </>
    );

    // ─── Quiz Screen ───
    const currentQ = questions[currentIndex];
    const currentSelected = selectedAnswers[currentIndex];
    // Hide nav bar when not submitted, unless there is an error/loading
    const showNavHeader = submitted || loading || error;

    if (!currentQ || !currentQ.options) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                <AlertCircle size={48} className="text-warning" />
                <p className="text-fg font-medium">Preparing questions for {topic}...</p>
                <button onClick={() => fetchQuestionsForTopic(topic)} className="btn btn-primary">
                    <RotateCcw size={16} /> Load Questions
                </button>
            </div>
        );
    }

    if (phase === 'CODING' && !submitted && !disqualified) {
        return (
            <div className="min-h-full py-8">
                <Watermark text={`G2G • ${username}`} />
                <CameraFeed visible={true} />
                <CodingChallenge topic={topic} onComplete={handleCodingComplete} />
            </div>
        );
    }

    return (
        <>
            {/* Security overlays */}
            <Watermark text={`G2G • ${username}`} />
            <CameraFeed visible={isStarted && !submitted} />

            {/* Fullscreen Required Overlay */}
            {isStarted && !isFullscreen && !submitted && !disqualified && (
                <div className="fixed inset-0 z-[100000] bg-ink/95 flex flex-col items-center justify-center p-6 text-center">
                    <Maximize size={48} className="text-brand-3 mb-4" />
                    <h2 className="text-2xl font-bold text-fg tracking-tight mb-2">Fullscreen Required</h2>
                    <p className="text-muted mb-8 max-w-sm">To ensure test integrity, you must remain in fullscreen mode. This incident has been logged.</p>
                    <button onClick={enterFullscreen} className="btn btn-primary">
                        Re-enter Fullscreen
                    </button>
                </div>
            )}

            {/* Violation toast */}
            <AnimatePresence>
                {toast && <ViolationToast message={toast} onClose={() => setToast(null)} />}
            </AnimatePresence>

            {/* Main Wrapper */}
            <div className={`${!showNavHeader ? 'bg-ink min-h-full py-8' : 'max-w-3xl mx-auto pb-16'}`}>
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center justify-between mb-4">
                        <button onClick={() => {
                            if (document.fullscreenElement) document.exitFullscreen();
                            navigate('/roadmap');
                        }} className="flex items-center gap-2 text-muted hover:text-fg text-sm transition-colors">
                            <ArrowLeft size={16} /> Back
                        </button>
                        <div className="flex items-center gap-3">
                            {violations > 0 && (
                                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-danger/10 border border-danger/20 rounded-lg text-danger text-xs font-semibold">
                                    <ShieldAlert size={12} /> {violations} violation{violations > 1 ? 's' : ''}
                                </div>
                            )}
                            <div className="chip">
                                <Eye size={12} /> Proctored
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between">
                        <div className={!showNavHeader ? 'max-w-xl' : ''}>
                            <h1 className="text-2xl font-bold text-fg tracking-tight flex items-center gap-3">
                                <BrainCircuit className="text-brand-3" size={28} /> {topic} Test
                            </h1>
                            <p className="text-muted mt-1 text-sm">Score ≥ 70% to earn the skill badge · No cheating 😉</p>
                        </div>
                        <div className="text-right">
                            <span className="text-brand-3 font-bold text-2xl">{currentIndex + 1}</span>
                            <span className="text-faint font-semibold text-lg"> / {questions.length}</span>
                        </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="h-1.5 w-full panel-inset rounded-full overflow-hidden mt-4">
                        <motion.div className="h-full bg-brand rounded-full"
                            animate={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }} transition={{ duration: 0.3 }} />
                    </div>

                    {/* Timer Bar */}
                    <div className="flex items-center gap-3 mt-3">
                        <Clock size={14} className={`${timeLeft <= 10 ? 'text-danger' : 'text-muted'}`} />
                        <div className="flex-1 h-1.5 panel-inset rounded-full overflow-hidden">
                            <motion.div className={`h-full rounded-full ${timerColor}`}
                                animate={{ width: `${timerPct}%` }} transition={{ duration: 0.5 }} />
                        </div>
                        <span className={`text-xs font-bold tabular-nums ${timeLeft <= 10 ? 'text-danger' : 'text-muted'}`}>{timeLeft}s</span>
                    </div>
                </div>

                {/* Question Card Wrapper - constrained max width in fullscreen */}
                <div className={!showNavHeader ? 'max-w-3xl mx-auto' : ''}>
                    {/* Question Card */}
                    <AnimatePresence mode="wait">
                        <motion.div key={currentIndex} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
                            <div className="panel p-8 mb-6">
                                <p className="text-faint text-xs font-bold uppercase tracking-widest mb-4">Question {currentIndex + 1}</p>
                                <div className="text-lg font-semibold text-fg leading-relaxed">
                                    {(() => {
                                        const text = currentQ.question || '';
                                        const parts = text.split(/```(\w*)\n?([\s\S]*?)```/);
                                        if (parts.length === 1) return <span className="whitespace-pre-wrap">{text}</span>;
                                        const res = [];
                                        for (let i = 0; i < parts.length; i += 3) {
                                            if (parts[i]?.trim()) res.push(<p key={`t-${i}`} className="mb-3 whitespace-pre-wrap">{parts[i]}</p>);
                                            if (i + 2 < parts.length) {
                                                const lang = parts[i + 1] || 'code';
                                                res.push(
                                                    <div key={`c-${i}`} className="my-3 p-4 bg-ink border border-line rounded-lg font-mono text-sm text-brand-3 overflow-x-auto custom-scrollbar">
                                                        <div className="text-[10px] uppercase text-faint font-bold mb-1.5">{lang}</div>
                                                        <pre className="whitespace-pre leading-relaxed">{parts[i + 2]}</pre>
                                                    </div>
                                                );
                                            }
                                        }
                                        return <div>{res}</div>;
                                    })()}
                                </div>
                            </div>
                            <div className="space-y-3">
                                {currentQ.options.map((option, i) => {
                                    const letters = ['A', 'B', 'C', 'D'];
                                    const isSelected = currentSelected === option;
                                    return (
                                        <button key={i}
                                            onClick={() => handleSelect(option)}
                                            className={`w-full flex items-start gap-4 p-4 rounded-lg border text-left transition-colors ${isSelected ? 'border-brand bg-brand/10 text-fg' : 'panel-inset panel-hover text-muted'}`}>
                                            <span className={`flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg font-bold text-sm transition-colors ${isSelected ? 'bg-brand text-white' : 'bg-panel-2 text-faint'}`}>{letters[i]}</span>
                                            <span className={`text-sm leading-relaxed pt-1 ${isSelected ? 'text-fg font-medium' : 'text-muted'}`}>{option}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </motion.div>
                    </AnimatePresence>

                    {/* Navigation */}
                    <div className="flex items-center justify-between mt-8">
                        <button onClick={() => setCurrentIndex(i => Math.max(i - 1, 0))} disabled={currentIndex === 0}
                            className="btn btn-secondary">
                            <ArrowLeft size={16} /> Previous
                        </button>

                        <div className="flex items-center gap-1.5">
                            {questions.map((_, i) => (
                                <button key={i} onClick={() => setCurrentIndex(i)}
                                    className={`rounded-full transition-all ${i === currentIndex ? 'bg-brand w-5 h-2' : selectedAnswers[i] !== undefined ? 'bg-brand/50 w-2 h-2' : 'bg-line-2 w-2 h-2'}`} />
                            ))}
                        </div>

                        {currentIndex < questions.length - 1 ? (
                            <button onClick={() => setCurrentIndex(i => i + 1)} className="btn btn-primary">
                                Next <ArrowRight size={16} />
                            </button>
                        ) : (
                            <button onClick={handleSubmit} disabled={!answeredAll}
                                className="btn btn-primary">
                                Submit Test <CheckCircle2 size={16} />
                            </button>
                        )}
                    </div>

                    {!answeredAll && currentIndex === questions.length - 1 && (
                        <p className="text-center text-muted text-xs mt-4">
                            Answer all questions before submitting ({Object.keys(selectedAnswers).length}/{questions.length} answered)
                        </p>
                    )}
                </div>
            </div>
        </>
    );
};

export default SkillTest;
