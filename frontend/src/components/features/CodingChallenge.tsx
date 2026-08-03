import React, { useState, useCallback } from 'react';
import { Play, Loader2, ArrowRight, CheckCircle2, XCircle, Clock, FlaskConical } from 'lucide-react';
import Editor from '@monaco-editor/react';

// ─── Language config ──────────────────────────────────────────────────────────
const PISTON_LANGS: Record<string, { language: string; version: string; monaco: string; ext: string; label: string }> = {
    python:     { language: 'python',     version: '3.10.0', monaco: 'python',     ext: 'py',   label: 'Python 3.10' },
    javascript: { language: 'javascript', version: '18.15.0',monaco: 'javascript', ext: 'js',   label: 'Node.js 18' },
    typescript: { language: 'typescript', version: '5.0.3',  monaco: 'typescript', ext: 'ts',   label: 'TypeScript 5' },
    java:       { language: 'java',       version: '15.0.2', monaco: 'java',       ext: 'java', label: 'Java 15' },
    'c++':      { language: 'c++',        version: '10.2.0', monaco: 'cpp',        ext: 'cpp',  label: 'C++ GCC 10' },
    javascript_sql: { language: 'javascript', version: '18.15.0', monaco: 'sql', ext: 'sql', label: 'SQL (JS sim.)' },
};

const atsUrl = import.meta.env.VITE_ATS_SERVICE_URL || 'http://localhost:8000';
const LOCAL_EXEC_URL = `${atsUrl}/api/run-code`;
// ─── Test Case Types ──────────────────────────────────────────────────────────
export interface TestCase {
    label: string;
    /** Exact string that must appear in stdout for this case to pass */
    expected: string;
    /** Human-readable hint shown when the test fails */
    hint: string;
}

export interface CodingQuestion {
    id: string;
    title: string;
    description: string;
    initialCode: string;
    langKey: string;
    monacoLanguage: string;
    fileExt: string;
    testCases: TestCase[];
}

interface CodingChallengeProps {
    topic: string;
    onComplete: (score: number) => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────
const getLang = (topic: string) => {
    const t = topic.toLowerCase();
    if (t.includes('python'))                         return PISTON_LANGS.python;
    if (t.includes('java') && !t.includes('script')) return PISTON_LANGS.java;
    if (t.includes('typescript'))                     return PISTON_LANGS.typescript;
    if (t.includes('c++') || t.includes('cpp'))      return PISTON_LANGS['c++'];
    if (t.includes('sql'))                            return PISTON_LANGS.javascript_sql;
    return PISTON_LANGS.javascript;
};

/** Normalize a string for comparison: trim, collapse whitespace, lowercase */
const normalizeOutput = (s: string) =>
    s.replace(/\r/g, '').trim().toLowerCase().replace(/\s+/g, ' ');

/** Check whether the actual stdout satisfies an expected string */
const checkTestCase = (stdout: string, tc: TestCase): boolean => {
    const norm = normalizeOutput(stdout);
    return norm.includes(normalizeOutput(tc.expected));
};

// ─── Question builder ─────────────────────────────────────────────────────────
const buildQuestions = (lang: ReturnType<typeof getLang>): CodingQuestion[] => {
    const py   = lang.language === 'python';
    const java = lang.language === 'java';

    return [
        {
            id: 'q1',
            title: 'Reverse a String',
            description: `Write a function \`${py ? 'reverse_string(s)' : java ? 'reverseString(String s)' : 'reverseString(s)'}\` that takes a string and **returns** the reversed version.\n\nDo NOT just print inside the function — you must RETURN the result. The test cases below will print it.\n\nExample: "hello" → "olleh"`,
            initialCode: py
                ? `def reverse_string(s):\n    # Your code here — must RETURN a string\n    pass\n\n# --- DO NOT MODIFY BELOW ---\nprint("Test 1:", reverse_string("hello"))\nprint("Test 2:", reverse_string("world"))`
                : java
                ? `public class Main {\n    public static String reverseString(String s) {\n        // Your code here — must RETURN a String\n        return "";\n    }\n\n    // --- DO NOT MODIFY BELOW ---\n    public static void main(String[] args) {\n        System.out.println("Test 1: " + reverseString("hello"));\n        System.out.println("Test 2: " + reverseString("world"));\n    }\n}`
                : `function reverseString(s) {\n    // Your code here — must RETURN a string\n}\n\n// --- DO NOT MODIFY BELOW ---\nconsole.log("Test 1:", reverseString("hello"));\nconsole.log("Test 2:", reverseString("world"));`,
            langKey: lang.label,
            monacoLanguage: lang.monaco,
            fileExt: lang.ext,
            testCases: [
                { label: 'reverseString("hello") → "olleh"', expected: 'test 1: olleh', hint: 'Reverse each character: "hello" should become "olleh"' },
                { label: 'reverseString("world") → "dlrow"', expected: 'test 2: dlrow', hint: 'Reverse each character: "world" should become "dlrow"' },
            ],
        },
        {
            id: 'q2',
            title: 'FizzBuzz',
            description: `Print numbers from 1 to 20, each on a new line:\n- Multiples of 3 → print "Fizz"\n- Multiples of 5 → print "Buzz"\n- Multiples of both → print "FizzBuzz"\n- Otherwise → print the number\n\nPRINT directly (no return needed).`,
            initialCode: py
                ? `# FizzBuzz 1 to 20\nfor i in range(1, 21):\n    # Your code here — PRINT results\n    pass`
                : java
                ? `public class Main {\n    public static void main(String[] args) {\n        // FizzBuzz 1 to 20\n        for (int i = 1; i <= 20; i++) {\n            // Your code here — PRINT results\n        }\n    }\n}`
                : `// FizzBuzz 1 to 20\nfor (let i = 1; i <= 20; i++) {\n    // Your code here — PRINT results\n}`,
            langKey: lang.label,
            monacoLanguage: lang.monaco,
            fileExt: lang.ext,
            testCases: [
                { label: 'i=3 prints "Fizz"',     expected: 'fizz',     hint: 'Numbers divisible by 3 should print "Fizz"' },
                { label: 'i=5 prints "Buzz"',     expected: 'buzz',     hint: 'Numbers divisible by 5 should print "Buzz"' },
                { label: 'i=15 prints "FizzBuzz"',expected: 'fizzbuzz', hint: 'Numbers divisible by both 3 and 5 should print "FizzBuzz"' },
                { label: 'i=7 prints "7"',        expected: '7',        hint: 'Non-special numbers should print their value' },
            ],
        },
        {
            id: 'q3',
            title: 'Check Palindrome',
            description: `Write a function that checks if a string is a palindrome (reads the same forwards and backwards).\n\nMust RETURN a boolean (true/false). Test cases will print your return value.\n\nExamples:\n"racecar" → true\n"hello" → false`,
            initialCode: py
                ? `def is_palindrome(s):\n    # Your code here — must RETURN True or False\n    pass\n\n# --- DO NOT MODIFY BELOW ---\nprint("racecar:", is_palindrome("racecar"))\nprint("hello:",   is_palindrome("hello"))\nprint("level:",    is_palindrome("level"))`
                : java
                ? `public class Main {\n    public static boolean isPalindrome(String s) {\n        // Your code here — must RETURN true or false\n        return false;\n    }\n\n    // --- DO NOT MODIFY BELOW ---\n    public static void main(String[] args) {\n        System.out.println("racecar: " + isPalindrome("racecar"));\n        System.out.println("hello: "   + isPalindrome("hello"));\n        System.out.println("level: "   + isPalindrome("level"));\n    }\n}`
                : `function isPalindrome(s) {\n    // Your code here — must RETURN true or false\n}\n\n// --- DO NOT MODIFY BELOW ---\nconsole.log("racecar:", isPalindrome("racecar"));\nconsole.log("hello:",   isPalindrome("hello"));\nconsole.log("level:",   isPalindrome("level"));`,
            langKey: lang.label,
            monacoLanguage: lang.monaco,
            fileExt: lang.ext,
            testCases: [
                { label: '"racecar" → true',  expected: 'racecar: true',  hint: '"racecar" reads the same forward and backward — should return true' },
                { label: '"hello" → false',   expected: 'hello: false',   hint: '"hello" is not a palindrome — should return false' },
                { label: '"level" → true',    expected: 'level: true',    hint: '"level" reads the same forward and backward — should return true' },
            ],
        },
    ];
};

// ─── Local execution ──────────────────────────────────────────────────────────
async function runCodeLocally(
    sourceCode: string,
    lang: ReturnType<typeof getLang>,
): Promise<{ stdout: string; stderr: string; success: boolean }> {
    const res = await fetch(LOCAL_EXEC_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language: lang.language, code: sourceCode }),
    });

    if (!res.ok) {
        const txt = await res.text();
        throw new Error(`Execution error ${res.status}: ${txt}`);
    }

    return await res.json();
}

// ─── Component ────────────────────────────────────────────────────────────────
export const CodingChallenge: React.FC<CodingChallengeProps> = ({ topic, onComplete }) => {
    const lang = getLang(topic);
    const questions = buildQuestions(lang);

    const [currentIndex, setCurrentIndex] = useState(0);
    const [code, setCode] = useState(questions[0].initialCode);
    const [output, setOutput] = useState('');
    const [isRunning, setIsRunning] = useState(false);
    const [runStatus, setRunStatus] = useState<'idle' | 'success' | 'error'>('idle');
    const [attempted, setAttempted] = useState<Record<number, boolean>>({});

    // Per-question test-case results: null = not yet run
    const [tcResults, setTcResults] = useState<Record<number, boolean[]>>({});

    const currentQ = questions[currentIndex];
    const currentTcResults = tcResults[currentIndex] ?? null;

    const handleRunCode = useCallback(async () => {
        setIsRunning(true);
        setOutput('⏳ Running on local execution engine…');
        setRunStatus('idle');
        setTcResults(prev => ({ ...prev, [currentIndex]: [] }));

        try {
            const result = await runCodeLocally(code, lang);

            if (result.stderr && !result.stdout) {
                setOutput(`⚠️ Error:\n${result.stderr}`);
                setRunStatus('error');
                setTcResults(prev => ({
                    ...prev,
                    [currentIndex]: currentQ.testCases.map(() => false),
                }));
            } else {
                const out = result.stdout || '(No output — add print/console.log to see results)';
                setOutput(out + (result.stderr ? `\n\n⚠️ Stderr:\n${result.stderr}` : ''));

                // ── Evaluate test cases ──
                const results = currentQ.testCases.map(tc => checkTestCase(out, tc));
                setTcResults(prev => ({ ...prev, [currentIndex]: results }));

                const allPassed = results.every(Boolean);
                setRunStatus(allPassed ? 'success' : 'error');
                if (allPassed) setAttempted(prev => ({ ...prev, [currentIndex]: true }));
            }
        } catch (e: any) {
            setOutput(`❌ ${e?.message || 'Could not reach local execution service. Is the ATS service running on port 8000?'}`);
            setRunStatus('error');
            setTcResults(prev => ({
                ...prev,
                [currentIndex]: currentQ.testCases.map(() => false),
            }));
        } finally {
            setIsRunning(false);
        }
    }, [code, lang, currentIndex, currentQ]);

    const handleNext = () => {
        if (currentIndex < questions.length - 1) {
            const next = currentIndex + 1;
            setCurrentIndex(next);
            setCode(questions[next].initialCode);
            setOutput('');
            setRunStatus('idle');
        } else {
            const passed = Object.values(attempted).filter(Boolean).length;
            onComplete((passed / questions.length) * 100);
        }
    };

    const borderColor =
        runStatus === 'success' ? 'border-positive/30' :
        runStatus === 'error'   ? 'border-danger/30'   : 'border-line';

    const passedCount = currentTcResults ? currentTcResults.filter(Boolean).length : 0;
    const totalTc     = currentQ.testCases.length;

    return (
        <div className="w-full max-w-6xl mx-auto flex flex-col gap-4 px-2">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <span className="chip uppercase tracking-widest text-[10px] font-bold">
                        Coding Round — Q{currentIndex + 1} / {questions.length}
                    </span>
                    <span className="text-xs text-muted font-mono bg-panel border border-line px-2 py-0.5 rounded">
                        {lang.label}
                    </span>
                </div>
                <div className="flex items-center gap-2">
                    {questions.map((_, i) => (
                        <div key={i} className={`w-2 h-2 rounded-full transition-all ${
                            i === currentIndex ? 'bg-brand w-5' :
                            attempted[i] ? 'bg-positive' : 'bg-line-2'
                        }`} />
                    ))}
                </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-4" style={{ height: '70vh' }}>
                {/* Left: Problem + Test Cases + Output */}
                <div className="flex-1 flex flex-col gap-3 min-w-0 overflow-y-auto">
                    {/* Problem */}
                    <div className="panel p-5 flex-shrink-0">
                        <h2 className="text-lg font-bold text-fg mb-2">{currentQ.title}</h2>
                        <p className="text-sm text-muted leading-relaxed whitespace-pre-line">{currentQ.description}</p>

                        <div className="flex items-center gap-3 mt-4">
                            <button
                                onClick={handleRunCode}
                                disabled={isRunning}
                                className="btn btn-primary !bg-positive !border-positive/60 hover:opacity-90 font-bold"
                            >
                                {isRunning
                                    ? <><Loader2 size={15} className="animate-spin" /> Running…</>
                                    : <><Play size={15} fill="currentColor" /> Run Code</>}
                            </button>
                            <button onClick={handleNext} className="btn btn-secondary border-brand/40 text-brand-3 hover:bg-brand/10">
                                {currentIndex === questions.length - 1 ? 'Finish Round' : 'Next Question'}
                                <ArrowRight size={15} />
                            </button>
                        </div>

                        {/* Local execution notice */}
                        <div className="mt-3 p-3 rounded-lg bg-brand/5 border border-brand/20 text-xs text-faint">
                            ⚡ Code runs locally on your machine via the ATS service. No external API needed.
                        </div>
                    </div>

                    {/* ── Test Cases Panel ── */}
                    <div className="panel p-4 flex-shrink-0">
                        <div className="flex items-center gap-2 mb-3">
                            <FlaskConical size={14} className="text-brand-3" />
                            <h3 className="text-xs font-bold text-faint uppercase">Test Cases</h3>
                            {currentTcResults && (
                                <span className={`ml-auto text-xs font-bold px-2 py-0.5 rounded-full ${
                                    passedCount === totalTc
                                        ? 'bg-positive/15 text-positive'
                                        : 'bg-danger/15 text-danger'
                                }`}>
                                    {passedCount}/{totalTc} passed
                                </span>
                            )}
                        </div>

                        <div className="flex flex-col gap-2">
                            {currentQ.testCases.map((tc, i) => {
                                const passed = currentTcResults ? currentTcResults[i] : null;
                                return (
                                    <div
                                        key={i}
                                        className={`flex items-start gap-2.5 p-2.5 rounded-lg border text-xs transition-colors ${
                                            passed === null
                                                ? 'border-line bg-panel-2'
                                                : passed
                                                ? 'border-positive/30 bg-positive/8'
                                                : 'border-danger/30 bg-danger/8'
                                        }`}
                                    >
                                        <div className="mt-0.5 flex-shrink-0">
                                            {passed === null ? (
                                                <div className="w-4 h-4 rounded-full border-2 border-line-2" />
                                            ) : passed ? (
                                                <CheckCircle2 size={16} className="text-positive" />
                                            ) : (
                                                <XCircle size={16} className="text-danger" />
                                            )}
                                        </div>
                                        <div className="min-w-0">
                                            <p className={`font-mono font-semibold ${
                                                passed === null ? 'text-muted' : passed ? 'text-positive' : 'text-danger'
                                            }`}>
                                                {tc.label}
                                            </p>
                                            {passed === false && (
                                                <p className="text-faint mt-0.5">💡 {tc.hint}</p>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    {/* Output */}
                    <div className={`panel flex-shrink-0 min-h-[250px] p-4 flex flex-col border ${borderColor} overflow-hidden`}>
                        <div className="flex items-center gap-2 mb-2">
                            <h3 className="text-xs font-bold text-faint uppercase">Output</h3>
                            {runStatus === 'success' && <CheckCircle2 size={13} className="text-positive" />}
                            {runStatus === 'error'   && <XCircle size={13} className="text-danger" />}
                            {isRunning && <Clock size={13} className="text-brand-3 animate-pulse" />}
                        </div>
                        <pre className="flex-1 overflow-auto text-xs font-mono text-muted p-3 rounded-lg bg-ink/60 custom-scrollbar whitespace-pre-wrap">
                            {output || 'Click "Run Code" to execute your solution.'}
                        </pre>
                    </div>
                </div>

                {/* Right: Monaco Editor */}
                <div className="flex-[1.4] rounded-xl border border-[#333] overflow-hidden bg-[#1E1E1E] flex flex-col">
                    <div className="flex items-center justify-between px-4 py-2 border-b border-[#333] bg-[#252526] shrink-0">
                        <span className="text-xs text-[#999] font-mono">main.{currentQ.fileExt}</span>
                        <span className="text-[10px] text-[#666] uppercase tracking-widest">{lang.label}</span>
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <Editor
                            height="100%"
                            language={currentQ.monacoLanguage}
                            theme="vs-dark"
                            value={code}
                            onChange={(val) => setCode(val || '')}
                            options={{
                                minimap: { enabled: false },
                                fontSize: 14,
                                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                                scrollBeyondLastLine: false,
                                padding: { top: 16, bottom: 16 },
                                lineNumbers: 'on',
                                glyphMargin: false,
                                folding: true,
                                tabSize: 4,
                            }}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CodingChallenge;
