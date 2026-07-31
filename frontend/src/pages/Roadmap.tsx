import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, Search, Map, Zap, CheckCircle2, ChevronDown, Youtube, BookOpen, Clock, Trophy, Trash2, GraduationCap, Sparkles } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ref, set, get } from 'firebase/database';
import { rtdb } from '../config/firebase';
import { useAuthStore } from '../store/useAuthStore';

interface ResourceLink {
    title: string;
    url: string;
}

interface Checkpoint {
    id: string;
    title: string;
    description: string;
    youtube_links: ResourceLink[];
    doc_links: ResourceLink[];
}

interface WeekPlan {
    week_number: number;
    focus: string;
    checkpoints: Checkpoint[];
}

interface RoadmapData {
    title: string;
    weeks: WeekPlan[];
}

interface SavedRoadmap {
    id: string;
    topic: string;
    roadmapData: RoadmapData;
    completedCheckpoints: string[];
    progressPercentage: number;
    createdAt: string;
}

export const Roadmap: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAuthStore();
    const [topic, setTopic] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [activeRoadmap, setActiveRoadmap] = useState<SavedRoadmap | null>(null);
    const [savedRoadmaps, setSavedRoadmaps] = useState<SavedRoadmap[]>([]);

    // Track checked progress
    const [expandedWeeks, setExpandedWeeks] = useState<Set<number>>(new Set([1]));

    useEffect(() => {
        // Auto-select topic from URL if passed (e.g. /roadmap?topic=Microservices)
        const params = new URLSearchParams(window.location.search);
        const urlTopic = params.get('topic');
        if (urlTopic) {
            setTopic(urlTopic);
        }
        fetchSavedRoadmaps(urlTopic || null);
    }, [user?.id]);

    const fetchSavedRoadmaps = async (targetTopic: string | null = null) => {
        let loadedRoadmaps: SavedRoadmap[] = [];

        if (user?.id) {
            try {
                const snapshot = await get(ref(rtdb, `users/${user.id}/savedRoadmaps`));
                if (snapshot.exists()) {
                    const rawVal = snapshot.val();
                    const rawList: any[] = Array.isArray(rawVal)
                        ? rawVal.filter(Boolean)
                        : Object.values(rawVal);

                    const userOnlyList = rawList.filter((item: any) => item?.id !== 'default-curriculum');

                    loadedRoadmaps = userOnlyList.map((item: any) => ({
                        ...item,
                        id: item?.id || `roadmap-${Math.random()}`,
                        topic: item?.topic || 'Architecture & Engineering',
                        roadmapData: normalizeRoadmapData(item?.roadmapData, item?.topic || 'Architecture & Engineering'),
                        completedCheckpoints: Array.isArray(item?.completedCheckpoints) ? item.completedCheckpoints : []
                    }));

                    // Clean up legacy default-curriculum from RTDB
                    if (userOnlyList.length !== rawList.length && user?.id) {
                        set(ref(rtdb, `users/${user.id}/savedRoadmaps`), loadedRoadmaps).catch(() => {});
                    }
                }
            } catch (err) {
                console.error('Failed to load roadmaps from RTDB:', err);
            }
        }

        if (loadedRoadmaps.length > 0) {
            setSavedRoadmaps(loadedRoadmaps);
            const matching = targetTopic ? loadedRoadmaps.find(r => r.topic.toLowerCase() === targetTopic.toLowerCase()) : null;
            setActiveRoadmap(matching || loadedRoadmaps[0]);
            return;
        }

        if (targetTopic) {
            const defaultFallback = generateClientFallbackRoadmap(targetTopic);
            const initialRoadmap: SavedRoadmap = {
                id: `roadmap-${Date.now()}`,
                topic: targetTopic,
                roadmapData: defaultFallback,
                completedCheckpoints: [],
                progressPercentage: 0,
                createdAt: new Date().toISOString(),
            };
            setSavedRoadmaps([initialRoadmap]);
            setActiveRoadmap(initialRoadmap);
            if (user?.id) {
                set(ref(rtdb, `users/${user.id}/savedRoadmaps`), [initialRoadmap]).catch(() => {});
            }
        } else {
            setSavedRoadmaps([]);
            setActiveRoadmap(null);
        }
    };

    const normalizeRoadmapData = (data: any, fallbackTopic: string): RoadmapData => {
        if (!data || typeof data !== 'object') {
            return generateClientFallbackRoadmap(fallbackTopic);
        }
        const rawWeeks = Array.isArray(data.weeks) ? data.weeks
                       : Array.isArray(data.modules) ? data.modules
                       : Array.isArray(data.curriculum) ? data.curriculum
                       : [];

        if (!rawWeeks || rawWeeks.length === 0) {
            return generateClientFallbackRoadmap(fallbackTopic);
        }

        const normalizedWeeks: WeekPlan[] = rawWeeks.map((w: any, idx: number) => {
            const rawCheckpoints = Array.isArray(w?.checkpoints) ? w.checkpoints
                                 : Array.isArray(w?.lessons) ? w.lessons
                                 : Array.isArray(w?.topics) ? w.topics
                                 : [];
            const normalizedCheckpoints: Checkpoint[] = rawCheckpoints.map((cp: any, cIdx: number) => ({
                id: cp?.id || `w${idx + 1}-${cIdx + 1}`,
                title: cp?.title || cp?.name || `Lesson ${cIdx + 1}`,
                description: cp?.description || cp?.summary || `Master key concepts and practical implementations.`,
                youtube_links: Array.isArray(cp?.youtube_links) ? cp.youtube_links : [
                    { title: `${fallbackTopic} Tutorial`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(fallbackTopic)}` }
                ],
                doc_links: Array.isArray(cp?.doc_links) ? cp.doc_links : [
                    { title: `Documentation Reference`, url: `https://www.google.com/search?q=${encodeURIComponent(fallbackTopic)}+docs` }
                ]
            }));

            return {
                week_number: w?.week_number || idx + 1,
                focus: w?.focus || w?.title || `Module ${idx + 1}: Key Fundamentals`,
                checkpoints: normalizedCheckpoints.length > 0 ? normalizedCheckpoints : [
                    {
                        id: `w${idx + 1}-1`,
                        title: `Core Principles of Module ${idx + 1}`,
                        description: `Understand the architecture and patterns.`,
                        youtube_links: [{ title: `${fallbackTopic} Guide`, url: `https://www.youtube.com/results?search_query=${encodeURIComponent(fallbackTopic)}` }],
                        doc_links: [{ title: `Official Reference`, url: `https://www.google.com/search?q=${encodeURIComponent(fallbackTopic)}` }]
                    }
                ]
            };
        });

        return {
            title: data.title || `Mastery Curriculum: ${fallbackTopic}`,
            weeks: normalizedWeeks
        };
    };

    const generateClientFallbackRoadmap = (subjectTopic: string): RoadmapData => {
        const query = subjectTopic.toLowerCase().trim();

        if (query.includes('sql') || query.includes('database') || query.includes('postgres') || query.includes('mysql')) {
            return {
                title: 'Mastery Curriculum: SQL & Relational Database Engineering',
                weeks: [
                    {
                        week_number: 1,
                        focus: 'Module 1: Relational Foundations, DDL & DML Schema Design',
                        checkpoints: [
                            {
                                id: 'sql-1-1',
                                title: 'Tables, Primary/Foreign Keys & Normalization (1NF to 3NF)',
                                description: 'Design robust relational schemas, enforce referential integrity, and master 1NF, 2NF, and 3NF normalization.',
                                youtube_links: [
                                    { title: 'Database Normalization 1NF 2NF 3NF Crash Course', url: 'https://www.youtube.com/watch?v=GFQaEYEc8_8' },
                                    { title: 'SQL Schema Design Best Practices', url: 'https://www.youtube.com/watch?v=HXV3zeJZ1EQ' }
                                ],
                                doc_links: [
                                    { title: 'PostgreSQL Official SQL Reference Manual', url: 'https://www.postgresql.org/docs/current/sql.html' },
                                    { title: 'W3Schools Complete SQL Reference & Interactive Editor', url: 'https://www.w3schools.com/sql/' }
                                ]
                            },
                            {
                                id: 'sql-1-2',
                                title: 'Filtering, Aggregations & GROUP BY Mastery',
                                description: 'Master aggregate functions (SUM, AVG, COUNT), GROUP BY groupings, HAVING filters, and NULL handling.',
                                youtube_links: [
                                    { title: 'Advanced SQL Aggregations & GROUP BY Explained', url: 'https://www.youtube.com/watch?v=1d3aO4s7h9U' },
                                    { title: 'HAVING vs WHERE Clause Deep Dive', url: 'https://www.youtube.com/watch?v=482D_4T_7gE' }
                                ],
                                doc_links: [
                                    { title: 'PostgreSQL Aggregate Functions Manual', url: 'https://www.postgresql.org/docs/current/functions-aggregate.html' },
                                    { title: 'SQL Interactive Practice Roadmap', url: 'https://roadmap.sh/sql' }
                                ]
                            }
                        ]
                    },
                    {
                        week_number: 2,
                        focus: 'Module 2: Multi-Table JOINS, Subqueries & Common Table Expressions (CTEs)',
                        checkpoints: [
                            {
                                id: 'sql-2-1',
                                title: 'INNER, LEFT, RIGHT, FULL OUTER Joins & Self-Joins',
                                description: 'Combine datasets across multiple tables with precision using inner/outer joins, cross joins, and self joins.',
                                youtube_links: [
                                    { title: 'SQL Joins Visualized & Explained in 12 Minutes', url: 'https://www.youtube.com/watch?v=9yeOJ0ZMUYw' }
                                ],
                                doc_links: [
                                    { title: 'PostgreSQL Table Expressions & JOIN Reference', url: 'https://www.postgresql.org/docs/current/queries-table-expressions.html' }
                                ]
                            },
                            {
                                id: 'sql-2-2',
                                title: 'Recursive CTEs & Window Functions (ROW_NUMBER, RANK, LEAD, LAG)',
                                description: 'Perform complex analytical queries over sliding rows using window partitions, ranks, and recursive CTE graphs.',
                                youtube_links: [
                                    { title: 'SQL Window Functions Deep Dive Tutorial', url: 'https://www.youtube.com/watch?v=Ww71knvhQ-s' },
                                    { title: 'Common Table Expressions & Recursive CTEs', url: 'https://www.youtube.com/watch?v=7_4Q-e1N-_k' }
                                ],
                                doc_links: [
                                    { title: 'PostgreSQL Window Functions Official Tutorial', url: 'https://www.postgresql.org/docs/current/tutorial-window.html' }
                                ]
                            }
                        ]
                    },
                    {
                        week_number: 3,
                        focus: 'Module 3: Indexing, B-Trees, Query Optimization & EXPLAIN ANALYZE',
                        checkpoints: [
                            {
                                id: 'sql-3-1',
                                title: 'Clustered vs Non-Clustered Indexes & Composite Index Strategies',
                                description: 'Understand B-Tree structure, composite index column ordering, covering indexes, and write-overhead trade-offs.',
                                youtube_links: [
                                    { title: 'Database Indexing Explained (B-Trees)', url: 'https://www.youtube.com/watch?v=-q5vrp6N1R4' }
                                ],
                                doc_links: [
                                    { title: 'Use The Index, Luke! Database Indexing Anatomy', url: 'https://use-the-index-luke.com/' }
                                ]
                            },
                            {
                                id: 'sql-3-2',
                                title: 'Reading EXPLAIN Plans & Eliminating Full Table Scans',
                                description: 'Analyze execution trees, sequential scans, index scans, hash joins, and query optimizer statistics.',
                                youtube_links: [
                                    { title: 'How to Read SQL EXPLAIN ANALYZE Output', url: 'https://www.youtube.com/watch?v=zws4A3jNngE' }
                                ],
                                doc_links: [
                                    { title: 'PostgreSQL EXPLAIN Documentation', url: 'https://www.postgresql.org/docs/current/using-explain.html' }
                                ]
                            }
                        ]
                    },
                    {
                        week_number: 4,
                        focus: 'Module 4: ACID Transactions, Concurrency Control & Stored Procedures',
                        checkpoints: [
                            {
                                id: 'sql-4-1',
                                title: 'Isolation Levels, Deadlocks & MVCC Architecture',
                                description: 'Master Read Committed, Repeatable Read, Serializable isolation, Multiversion Concurrency Control, and lock resolution.',
                                youtube_links: [
                                    { title: 'ACID Transactions & Isolation Levels Explained', url: 'https://www.youtube.com/watch?v=-8LzH-Cbf_w' }
                                ],
                                doc_links: [
                                    { title: 'PostgreSQL Concurrency Control & MVCC Manual', url: 'https://www.postgresql.org/docs/current/mvcc.html' }
                                ]
                            },
                            {
                                id: 'sql-4-2',
                                title: 'Triggers, Functions & Production Performance Tuning',
                                description: 'Write PL/pgSQL database functions, configure automated triggers, and tune buffer pool memory.',
                                youtube_links: [
                                    { title: 'SQL Database Performance Optimization Top Tips', url: 'https://www.youtube.com/watch?v=d_K2T4v6Xv4' }
                                ],
                                doc_links: [
                                    { title: 'PostgreSQL Performance Optimization Guide', url: 'https://www.postgresql.org/docs/current/performance-tips.html' }
                                ]
                            }
                        ]
                    }
                ]
            };
        }

        if (query.includes('react') || query.includes('next') || query.includes('frontend')) {
            return {
                title: 'Mastery Curriculum: Modern React 19 & Next.js Architecture',
                weeks: [
                    {
                        week_number: 1,
                        focus: 'Module 1: Advanced React Core & Custom Hook Engineering',
                        checkpoints: [
                            {
                                id: 'react-1-1',
                                title: 'Fiber Reconciliation, Virtual DOM & State Optimization',
                                description: 'Understand React Fiber architecture, render batching, useMemo/useCallback memory tradeoffs, and avoiding re-renders.',
                                youtube_links: [
                                    { title: 'How React 19 Fiber Actually Works Under The Hood', url: 'https://www.youtube.com/watch?v=0ympFIwQFJw' }
                                ],
                                doc_links: [
                                    { title: 'Official React Documentation & Architecture', url: 'https://react.dev/learn' }
                                ]
                            },
                            {
                                id: 'react-1-2',
                                title: 'Custom Hooks & Compound Component Patterns',
                                description: 'Build reusable, type-safe custom hooks and compound UI primitives using React Context and slots.',
                                youtube_links: [
                                    { title: 'Advanced React Compound Components & Patterns', url: 'https://www.youtube.com/watch?v=hEGg-3pIHlE' }
                                ],
                                doc_links: [
                                    { title: 'React Hooks API Reference', url: 'https://react.dev/reference/react' }
                                ]
                            }
                        ]
                    },
                    {
                        week_number: 2,
                        focus: 'Module 2: Next.js App Router, Server Components & Server Actions',
                        checkpoints: [
                            {
                                id: 'react-2-1',
                                title: 'React Server Components (RSC) vs Client Components',
                                description: 'Architect zero-bundle-size server components, streaming suspense boundaries, and selective client hydration.',
                                youtube_links: [
                                    { title: 'Next.js App Router & Server Components Complete Guide', url: 'https://www.youtube.com/watch?v=wm5gMKuwSYk' }
                                ],
                                doc_links: [
                                    { title: 'Next.js App Router Architecture Guide', url: 'https://nextjs.org/docs/app/building-your-application/routing' }
                                ]
                            },
                            {
                                id: 'react-2-2',
                                title: 'Server Actions, Cache Revalidation & Optimistic UI',
                                description: 'Handle secure server mutations, revalidatePath/revalidateTag cache clearing, and optimistic UI updates.',
                                youtube_links: [
                                    { title: 'Next.js Server Actions & Caching Deep Dive', url: 'https://www.youtube.com/watch?v=VblXgZ8ztr8' }
                                ],
                                doc_links: [
                                    { title: 'Next.js Data Fetching & Server Actions Manual', url: 'https://nextjs.org/docs/app/building-your-application/data-fetching/server-actions-and-mutations' }
                                ]
                            }
                        ]
                    }
                ]
            };
        }

        const title = subjectTopic.trim().replace(/\b\w/g, l => l.toUpperCase()) || "Software Architecture & Engineering";
        const encoded = encodeURIComponent(subjectTopic || "Engineering");
        return {
            title: `Mastery Curriculum: ${title}`,
            weeks: [
                {
                    week_number: 1,
                    focus: `Module 1: Core Principles, Foundations & Architecture`,
                    checkpoints: [
                        {
                            id: "w1-1",
                            title: `Core Architecture & Systems Design of ${title}`,
                            description: `Master the fundamental design decisions, system components, and architectural patterns of ${title}.`,
                            youtube_links: [
                                { title: `${title} Complete Architectural Guide & Deep Dive`, url: `https://www.youtube.com/results?search_query=${encoded}+architecture+tutorial` },
                                { title: `System Patterns & Best Practices in ${title}`, url: `https://www.youtube.com/results?search_query=${encoded}+best+practices` }
                            ],
                            doc_links: [
                                { title: `Official Documentation & Reference Manual`, url: `https://www.google.com/search?q=${encoded}+official+documentation` },
                                { title: `Interactive Learning Roadmap`, url: `https://roadmap.sh` }
                            ]
                        },
                        {
                            id: "w1-2",
                            title: "Production Tooling, Environment & CLI Workflows",
                            description: "Configure high-performance developer tooling, linting, testing harnesses, and environment variables.",
                            youtube_links: [
                                { title: "Modern Environment Setup & Production Tooling", url: `https://www.youtube.com/results?search_query=${encoded}+production+setup` }
                            ],
                            doc_links: [
                                { title: "Getting Started & Developer Guide", url: `https://www.google.com/search?q=${encoded}+developer+guide` }
                            ]
                        }
                    ]
                },
                {
                    week_number: 2,
                    focus: `Module 2: Advanced Engineering Patterns & Data Flow`,
                    checkpoints: [
                        {
                            id: "w2-1",
                            title: "Scalable Data Modeling & Asynchronous Processing",
                            description: "Design fault-tolerant data pipelines, event-driven communication, and high-concurrency patterns.",
                            youtube_links: [
                                { title: "Advanced Patterns & Scalability Design", url: `https://www.youtube.com/results?search_query=${encoded}+advanced+patterns` }
                            ],
                            doc_links: [
                                { title: "Architecture & Scalability Reference", url: `https://www.google.com/search?q=${encoded}+architecture+reference` }
                            ]
                        }
                    ]
                },
                {
                    week_number: 3,
                    focus: `Module 3: Security, Hardening & Observability`,
                    checkpoints: [
                        {
                            id: "w3-1",
                            title: "Production Hardening, Authentication & Telemetry",
                            description: "Implement zero-trust authentication, distributed tracing, structured logging, and automated health checks.",
                            youtube_links: [
                                { title: "Production Security & Observability Best Practices", url: `https://www.youtube.com/results?search_query=${encoded}+security+observability` }
                            ],
                            doc_links: [
                                { title: "OWASP Hardening & Security Checklist", url: "https://owasp.org" }
                            ]
                        }
                    ]
                },
                {
                    week_number: 4,
                    focus: `Module 4: Production Deployment & Capstone Architecture`,
                    checkpoints: [
                        {
                            id: "w4-1",
                            title: "End-to-End Production Deployment & CI/CD Pipelines",
                            description: "Deploy to production cloud infrastructure with automated CI/CD pipelines, zero-downtime rollouts, and rollback strategies.",
                            youtube_links: [
                                { title: "Full Production Deployment Masterclass", url: `https://www.youtube.com/results?search_query=${encoded}+production+deployment` }
                            ],
                            doc_links: [
                                { title: "Cloud Deployment & Operations Manual", url: `https://www.google.com/search?q=${encoded}+deployment+guide` }
                            ]
                        }
                    ]
                }
            ]
        };
    };

    const handleGenerate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!topic.trim()) return;
        setIsGenerating(true);
        let newRoadmap: SavedRoadmap;
        try {
            let res = await fetch('http://127.0.0.1:8000/generate-roadmap', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ user_input: topic })
            }).catch(() => null);

            if (!res || !res.ok) {
                res = await fetch('http://127.0.0.1:8003/generate-roadmap', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ user_input: topic })
                }).catch(() => null);
            }

            if (res && res.ok) {
                const data = await res.json();
                newRoadmap = {
                    id: `roadmap-${Date.now()}`,
                    topic: topic,
                    roadmapData: normalizeRoadmapData(data, topic),
                    completedCheckpoints: [],
                    progressPercentage: 0,
                    createdAt: new Date().toISOString()
                };
            } else {
                throw new Error('Microservice fallback');
            }
        } catch (err: any) {
            console.warn('Microservice fallback, using rich dynamic curriculum:', err);
            const clientFallback = generateClientFallbackRoadmap(topic);
            newRoadmap = {
                id: `local-${Date.now()}`,
                topic: topic,
                roadmapData: clientFallback,
                completedCheckpoints: [],
                progressPercentage: 0,
                createdAt: new Date().toISOString()
            };
        }

        const nextSaved = [newRoadmap, ...savedRoadmaps];
        setSavedRoadmaps(nextSaved);
        setActiveRoadmap(newRoadmap);
        setTopic('');
        setIsGenerating(false);

        if (user?.id) {
            set(ref(rtdb, `users/${user.id}/savedRoadmaps`), nextSaved).catch(e => console.error(e));
        }
    };

    const toggleCheckpoint = async (checkpointId: string) => {
        if (!activeRoadmap) return;
        const currentCompleted = activeRoadmap.completedCheckpoints || [];
        const isCompleted = currentCompleted.includes(checkpointId);
        const nextCompleted = isCompleted
            ? currentCompleted.filter(id => id !== checkpointId)
            : [...currentCompleted, checkpointId];

        let totalCheckpoints = 0;
        const weeksArray = Array.isArray(activeRoadmap?.roadmapData?.weeks) ? activeRoadmap.roadmapData.weeks : [];
        weeksArray.forEach(w => {
            totalCheckpoints += Array.isArray(w?.checkpoints) ? w.checkpoints.length : 0;
        });
        const progress = totalCheckpoints > 0 ? Math.round((nextCompleted.length / totalCheckpoints) * 100) : 0;

        const updatedRoadmap = {
            ...activeRoadmap,
            completedCheckpoints: nextCompleted,
            progressPercentage: progress
        };
        setActiveRoadmap(updatedRoadmap);
        const nextSaved = savedRoadmaps.map(r => r.id === updatedRoadmap.id ? updatedRoadmap : r);
        setSavedRoadmaps(nextSaved);

        if (user?.id) {
            set(ref(rtdb, `users/${user.id}/savedRoadmaps`), nextSaved).catch(e => console.error(e));
        }
    };

    const toggleWeekExpand = (weekNum: number) => {
        setExpandedWeeks(prev => {
            const next = new Set(prev);
            if (next.has(weekNum)) next.delete(weekNum);
            else next.add(weekNum);
            return next;
        });
    };

    const handleDeleteRoadmap = (id: string, e?: React.MouseEvent) => {
        if (e) e.stopPropagation();
        const filtered = savedRoadmaps.filter(r => r.id !== id);
        setSavedRoadmaps(filtered);
        if (activeRoadmap?.id === id) {
            setActiveRoadmap(filtered.length > 0 ? filtered[0] : null);
        }
        if (user?.id) {
            set(ref(rtdb, `users/${user.id}/savedRoadmaps`), filtered).catch(() => {});
        }
    };

    const handleClearAllRoadmaps = () => {
        setSavedRoadmaps([]);
        setActiveRoadmap(null);
        if (user?.id) {
            set(ref(rtdb, `users/${user.id}/savedRoadmaps`), []).catch(() => {});
        }
    };

    return (
        <div className="space-y-8 w-full">
            {/* HERO CURRICULUM GENERATOR */}
            <div className="academy-card-featured p-6 lg:p-8 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/20 border border-brand/40 text-brand-3 text-xs font-bold mb-2">
                            <Sparkles size={14} /> AI ACADEMY CURRICULUM BUILDER
                        </div>
                        <h1 className="text-2xl lg:text-3xl font-extrabold text-fg tracking-tight">
                            Interactive Learning Roadmaps
                        </h1>
                        <p className="text-muted text-sm mt-1">
                            Step-by-step masterclass modules tailored to your target skills &amp; career role
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <div className="xp-badge">
                            <Trophy size={14} />
                            <span>+500 XP Course Completion</span>
                        </div>
                        <button
                            onClick={() => navigate('/test')}
                            className="btn btn-secondary text-xs"
                        >
                            <GraduationCap size={15} /> Take Assessment
                        </button>
                    </div>
                </div>

                {/* AI Topic Generator Form */}
                <form onSubmit={handleGenerate} className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                        <input
                            type="text"
                            placeholder="Generate custom course roadmap (e.g., Microservices, React 19, LLM Engineering)..."
                            value={topic}
                            onChange={(e) => setTopic(e.target.value)}
                            disabled={isGenerating}
                            className="field pl-11 py-3 text-sm"
                        />
                    </div>
                    <button
                        type="submit"
                        disabled={isGenerating || !topic.trim()}
                        className="btn btn-primary px-6 py-3 font-bold"
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 size={18} className="animate-spin" />
                                <span>Generating Curriculum...</span>
                            </>
                        ) : (
                            <>
                                <Zap size={18} />
                                <span>Create Track</span>
                            </>
                        )}
                    </button>
                </form>
            </div>

            {/* SAVED CURRICULUMS TABS */}
            {savedRoadmaps.length > 0 && (
                <div className="flex items-center justify-between gap-3 overflow-x-auto pb-2 custom-scrollbar">
                    <div className="flex items-center gap-2">
                        {savedRoadmaps.map((r) => {
                            const isSelected = activeRoadmap?.id === r.id;
                            return (
                                <div
                                    key={r.id}
                                    onClick={() => setActiveRoadmap(r)}
                                    className={`flex items-center gap-2 px-4 py-2 rounded-xl cursor-pointer border transition-all shrink-0 ${
                                        isSelected
                                            ? 'bg-brand/20 border-brand text-fg font-semibold shadow-md'
                                            : 'bg-panel border-line text-muted hover:text-fg hover:border-line-2'
                                    }`}
                                >
                                    <Map size={15} className={isSelected ? 'text-brand-3' : 'text-faint'} />
                                    <span className="text-xs truncate max-w-[160px]">{r.topic}</span>
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/10">
                                        {r.progressPercentage}%
                                    </span>
                                    <button
                                        type="button"
                                        onClick={(e) => handleDeleteRoadmap(r.id, e)}
                                        className="text-faint hover:text-danger p-1 transition-colors"
                                        title="Delete Track"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                    <button
                        type="button"
                        onClick={handleClearAllRoadmaps}
                        className="btn btn-secondary !py-1.5 !px-3 text-xs text-danger hover:bg-danger/10 border-danger/25 shrink-0 flex items-center gap-1.5"
                    >
                        <Trash2 size={13} />
                        <span>Clear All Tracks</span>
                    </button>
                </div>
            )}

            {/* ACTIVE ROADMAP DISPLAY */}
            {activeRoadmap ? (
                <div className="space-y-6">
                    {/* Curriculum Overall Progress Header */}
                    <div className="academy-card p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <div className="flex items-center gap-3">
                                <span className="text-xs font-bold text-brand-3 uppercase tracking-wider">
                                    Current Learning Track
                                </span>
                                <button
                                    type="button"
                                    onClick={() => handleDeleteRoadmap(activeRoadmap.id)}
                                    className="text-xs text-muted hover:text-danger flex items-center gap-1 transition-colors"
                                >
                                    <Trash2 size={13} /> Delete Track
                                </button>
                            </div>
                            <h2 className="text-xl font-bold text-fg">{activeRoadmap.roadmapData.title}</h2>
                        </div>
                        <div className="w-full md:w-80 space-y-1.5">
                            <div className="flex items-center justify-between text-xs font-bold">
                                <span className="text-muted">Mastery Progress</span>
                                <span className="text-positive">{activeRoadmap.progressPercentage}% Complete</span>
                            </div>
                            <div className="progress-track h-2.5">
                                <div
                                    className="progress-fill !bg-positive"
                                    style={{ width: `${activeRoadmap.progressPercentage}%` }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* MODULE TREE LIST */}
                    <div className="space-y-5">
                        {(Array.isArray(activeRoadmap?.roadmapData?.weeks) ? activeRoadmap.roadmapData.weeks : []).map((week, wIdx) => {
                            const checkpointsList = Array.isArray(week?.checkpoints) ? week.checkpoints : [];
                            const isExpanded = expandedWeeks.has(week?.week_number || wIdx + 1);
                            const completedCount = checkpointsList.filter(cp =>
                                (activeRoadmap.completedCheckpoints || []).includes(cp.id)
                            ).length;
                            const totalCount = checkpointsList.length;
                            const isModuleDone = totalCount > 0 && completedCount === totalCount;

                            return (
                                <div key={week?.week_number || wIdx} className="academy-card overflow-hidden">
                                    {/* Module Header Bar */}
                                    <div
                                        onClick={() => toggleWeekExpand(week.week_number)}
                                        className="p-5 flex items-center justify-between cursor-pointer select-none border-b border-line/50 hover:bg-panel-2 transition-colors"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm border ${
                                                isModuleDone
                                                    ? 'bg-positive/20 border-positive text-positive'
                                                    : 'bg-brand/15 border-brand/40 text-brand-3'
                                            }`}>
                                                {isModuleDone ? <CheckCircle2 size={20} /> : `M${week.week_number}`}
                                            </div>
                                            <div>
                                                <h3 className="text-base font-bold text-fg">{week.focus}</h3>
                                                <div className="flex items-center gap-3 text-xs text-muted mt-0.5">
                                                    <span className="flex items-center gap-1">
                                                        <Clock size={13} /> 3-4 Hours
                                                    </span>
                                                    <span>&bull;</span>
                                                    <span className="font-semibold text-brand-3">
                                                        {completedCount} / {totalCount} Lessons Done
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="flex items-center gap-3">
                                            <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-brand/15 text-brand-3">
                                                +150 XP
                                            </span>
                                            <ChevronDown
                                                size={18}
                                                className={`text-muted transition-transform duration-200 ${
                                                    isExpanded ? 'rotate-180' : ''
                                                }`}
                                            />
                                        </div>
                                    </div>

                                    {/* Module Checkpoint Lessons */}
                                    <AnimatePresence>
                                        {isExpanded && (
                                            <motion.div
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="divide-y divide-line"
                                            >
                                                {(Array.isArray(week?.checkpoints) ? week.checkpoints : []).map((cp) => {
                                                    const isChecked = (activeRoadmap.completedCheckpoints || []).includes(cp.id);
                                                    return (
                                                        <div key={cp.id} className="p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 hover:bg-panel-2/50">
                                                            <div className="flex items-start gap-4">
                                                                <button
                                                                    onClick={() => toggleCheckpoint(cp.id)}
                                                                    className={`w-6 h-6 rounded-lg mt-0.5 flex items-center justify-center border shrink-0 transition-all ${
                                                                        isChecked
                                                                            ? 'bg-positive border-positive text-ink'
                                                                            : 'border-line-2 hover:border-brand'
                                                                    }`}
                                                                >
                                                                    {isChecked && <CheckCircle2 size={16} />}
                                                                </button>
                                                                <div className="space-y-1">
                                                                    <h4 className={`text-sm font-bold ${isChecked ? 'line-through text-muted' : 'text-fg'}`}>
                                                                        {cp.title}
                                                                    </h4>
                                                                    <p className="text-xs text-muted leading-relaxed">
                                                                        {cp.description}
                                                                    </p>
                                                                </div>
                                                            </div>

                                                            {/* Interactive Learning Resources */}
                                                            <div className="flex flex-wrap items-center gap-2 pl-10 lg:pl-0">
                                                                {cp.youtube_links?.map((vid, vIdx) => (
                                                                    <a
                                                                        key={vIdx}
                                                                        href={vid.url}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="btn btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1.5 hover:text-danger"
                                                                    >
                                                                        <Youtube size={14} className="text-danger" />
                                                                        <span>Watch Lesson</span>
                                                                    </a>
                                                                ))}
                                                                {cp.doc_links?.map((doc, dIdx) => (
                                                                    <a
                                                                        key={dIdx}
                                                                        href={doc.url}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="btn btn-secondary !py-1.5 !px-3 text-xs flex items-center gap-1.5 hover:text-brand-3"
                                                                    >
                                                                        <BookOpen size={14} className="text-brand-3" />
                                                                        <span>Docs</span>
                                                                    </a>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </motion.div>
                                        )}
                                    </AnimatePresence>
                                </div>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <div className="academy-card p-10 lg:p-14 text-center space-y-6 border border-line/60">
                    <div className="w-16 h-16 rounded-2xl bg-brand/12 text-brand-3 flex items-center justify-center mx-auto border border-brand/25 shadow-lg">
                        <Map size={32} />
                    </div>
                    <div className="max-w-md mx-auto space-y-2">
                        <h3 className="text-xl font-bold text-fg">Start Your Custom AI Curriculum</h3>
                        <p className="text-xs text-muted leading-relaxed">
                            You have not generated any roadmaps yet. Enter a custom topic above or choose one of our high-demand career tracks below to instantly build a structured learning path.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 max-w-2xl mx-auto">
                        {[
                            'System Architecture & Cloud',
                            'Distributed Systems & Microservices',
                            'Kubernetes & Container Orchestration',
                            'LLM & RAG AI Systems',
                            'GraphQL & Advanced API Design'
                        ].map((preset, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => setTopic(preset)}
                                className="px-4 py-2 rounded-xl bg-panel border border-line text-xs font-semibold text-fg hover:border-brand hover:text-brand-3 transition-all shadow-sm"
                            >
                                + {preset}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Roadmap;
