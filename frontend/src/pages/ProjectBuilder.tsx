import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Sparkles, Folder, FileCode2, Download, ArrowLeft, Loader2,
    X, Send, MessageSquare,
    Play, Trophy
} from 'lucide-react';
import { api } from '../services/api';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

interface ProjectIdea {
    id: string;
    title: string;
    difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
    description: string;
    tech_stack: string[];
    xp?: number;
}

interface FileNode {
    type: 'file' | 'folder';
    name: string;
    content?: string;
    children?: FileNode[];
}

const getDiffColor = (diff: string) => {
    switch (diff.toLowerCase()) {
        case 'beginner': return 'text-positive bg-positive/15 border-positive/30';
        case 'intermediate': return 'text-warning bg-warning/15 border-warning/30';
        case 'advanced': return 'text-danger bg-danger/15 border-danger/30';
        default: return 'text-brand-3 bg-brand/15 border-brand/30';
    }
};

const getXPForDiff = (diff: string) => {
    switch (diff.toLowerCase()) {
        case 'beginner': return 300;
        case 'intermediate': return 450;
        case 'advanced': return 650;
        default: return 400;
    }
};

export const ProjectBuilder: React.FC = () => {
    const [ideas, setIdeas] = useState<ProjectIdea[]>([]);
    const [loadingIdeas, setLoadingIdeas] = useState(false);
    const [selectedIdea, setSelectedIdea] = useState<ProjectIdea | null>(null);
    const [fileTree, setFileTree] = useState<FileNode[] | null>(null);
    const [loadingTree, setLoadingTree] = useState(false);
    const [activeFile, setActiveFile] = useState<FileNode | null>(null);
    const [isDownloading, setIsDownloading] = useState(false);

    const [chatOpen, setChatOpen] = useState(false);
    const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant', content: string }[]>([]);
    const [chatInput, setChatInput] = useState('');
    const [isThinking, setIsThinking] = useState(false);

    const generateClientFallbackIdeas = (): ProjectIdea[] => {
        return [
            {
                id: 'lab-1',
                title: 'Event-Driven Microservices Notification Engine',
                difficulty: 'Intermediate',
                description: 'Build a distributed notification system with Kafka/RabbitMQ message ingestion, webhook retries, and high availability worker pools.',
                tech_stack: ['Node.js', 'Kafka', 'PostgreSQL', 'Docker'],
                xp: 450
            },
            {
                id: 'lab-2',
                title: 'AI RAG Document Copilot & Vector Pipeline',
                difficulty: 'Advanced',
                description: 'Architect a production-grade PDF knowledge retrieval pipeline featuring pgvector embeddings, semantic search, and streaming LLM answers.',
                tech_stack: ['Python', 'FastAPI', 'pgvector', 'React'],
                xp: 650
            },
            {
                id: 'lab-3',
                title: 'Real-Time Collaborative Engineering Canvas',
                difficulty: 'Intermediate',
                description: 'Develop a WebSocket-based interactive architectural design canvas with CRDT conflict resolution and instant cursor sync.',
                tech_stack: ['TypeScript', 'React', 'WebSockets', 'Tailwind'],
                xp: 450
            },
            {
                id: 'lab-4',
                title: 'Production API Gateway & Rate Limiter',
                difficulty: 'Beginner',
                description: 'Implement a resilient reverse proxy with Redis token-bucket rate limiting, JWT verification, and Prometheus metrics.',
                tech_stack: ['Go', 'Redis', 'Docker', 'REST API'],
                xp: 300
            }
        ];
    };

    const generateClientFallbackTree = (idea: ProjectIdea): FileNode[] => {
        const title = idea.title || 'Project Boilerplate';
        return [
            {
                type: 'file',
                name: 'README.md',
                content: `# ${title}\n\n## Academy Learning Lab & Architecture Guide\n\nThis project provides a clean production blueprint for ${title}.\n\n### Step-by-Step Lab Tasks:\n1. Configure your environment variables in \`.env.example\`\n2. Run \`docker-compose up -d\` to initialize local services\n3. Review the architecture patterns in \`src/index.ts\`\n4. Execute tests to verify end-to-end functionality.\n`
            },
            {
                type: 'folder',
                name: 'src',
                children: [
                    {
                        type: 'file',
                        name: 'index.ts',
                        content: `// Main entry point for ${title}\nconsole.log("Initializing Academy Lab Service...");\n\nexport async function bootstrap() {\n  // Implementation logic here\n}\n`
                    },
                    {
                        type: 'file',
                        name: 'config.ts',
                        content: `export const config = {\n  port: process.env.PORT || 3000,\n  env: 'development',\n};\n`
                    }
                ]
            },
            {
                type: 'file',
                name: 'package.json',
                content: `{\n  "name": "academy-lab-project",\n  "version": "1.0.0",\n  "main": "src/index.ts"\n}`
            }
        ];
    };

    const fetchIdeas = async () => {
        setLoadingIdeas(true);
        try {
            const res = await api.get('/projects/ideas');
            const data = res.data?.ideas || [];
            if (data.length > 0) {
                setIdeas(data.map((item: any) => ({
                    ...item,
                    xp: item.xp || getXPForDiff(item.difficulty || 'Intermediate')
                })));
            } else {
                setIdeas(generateClientFallbackIdeas());
            }
        } catch {
            setIdeas(generateClientFallbackIdeas());
        } finally {
            setLoadingIdeas(false);
        }
    };

    useEffect(() => {
        fetchIdeas();
    }, []);

    const handleSelectIdea = async (idea: ProjectIdea) => {
        setSelectedIdea(idea);
        setLoadingTree(true);
        try {
            const res = await api.post('/projects/generate', {
                title: idea.title,
                description: idea.description,
                tech_stack: idea.tech_stack
            });
            const tree = res.data?.fileTree || generateClientFallbackTree(idea);
            setFileTree(tree);
            const firstFile = findFirstFile(tree);
            setActiveFile(firstFile);
        } catch {
            const tree = generateClientFallbackTree(idea);
            setFileTree(tree);
            setActiveFile(findFirstFile(tree));
        } finally {
            setLoadingTree(false);
        }
    };

    const findFirstFile = (nodes: FileNode[]): FileNode | null => {
        for (const n of nodes) {
            if (n.type === 'file') return n;
            if (n.children) {
                const found = findFirstFile(n.children);
                if (found) return found;
            }
        }
        return null;
    };

    const handleDownloadZip = async () => {
        if (!fileTree || !selectedIdea) return;
        setIsDownloading(true);
        try {
            const zip = new JSZip();
            const addToZip = (nodes: FileNode[], parentPath = '') => {
                nodes.forEach(node => {
                    const path = parentPath ? `${parentPath}/${node.name}` : node.name;
                    if (node.type === 'file') {
                        zip.file(path, node.content || '');
                    } else if (node.children) {
                        addToZip(node.children, path);
                    }
                });
            };
            addToZip(fileTree);
            const blob = await zip.generateAsync({ type: 'blob' });
            saveAs(blob, `${selectedIdea.title.toLowerCase().replace(/\s+/g, '-')}-lab.zip`);
        } finally {
            setIsDownloading(false);
        }
    };

    const handleSendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!chatInput.trim() || isThinking) return;
        const msg = chatInput.trim();
        setChatInput('');
        setChatMessages(prev => [...prev, { role: 'user', content: msg }]);
        setIsThinking(true);

        try {
            const res = await api.post('/projects/chat', {
                question: msg,
                contextTitle: selectedIdea?.title || 'Engineering Lab'
            });
            const ans = res.data?.answer || "I'm your AI Architectural Mentor. Review the project structure and let me know how I can guide your implementation!";
            setChatMessages(prev => [...prev, { role: 'assistant', content: ans }]);
        } catch {
            setChatMessages(prev => [...prev, {
                role: 'assistant',
                content: "I recommend starting with the `README.md` lab checklist and building out the core service module step by step!"
            }]);
        } finally {
            setIsThinking(false);
        }
    };

    return (
        <div className="space-y-8 w-full">
            {/* HERO ACADEMY LAB STUDIO HEADER */}
            <div className="academy-card-featured p-6 lg:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/20 border border-brand/40 text-brand-3 text-xs font-bold mb-2">
                        <Sparkles size={14} /> HANDS-ON ENGINEERING LAB STUDIO
                    </div>
                    <h1 className="text-2xl lg:text-3xl font-extrabold text-fg tracking-tight">
                        Guided Architectural Projects
                    </h1>
                    <p className="text-muted text-sm mt-1">
                        Build production-grade systems, inspect generated boilerplates, and learn architectural patterns
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <div className="xp-badge">
                        <Trophy size={14} />
                        <span>Up to +650 XP per Completed Build</span>
                    </div>
                    {selectedIdea && (
                        <button
                            onClick={() => { setSelectedIdea(null); setFileTree(null); }}
                            className="btn btn-secondary text-xs"
                        >
                            <ArrowLeft size={15} /> Back to Lab Catalog
                        </button>
                    )}
                </div>
            </div>

            {/* STAGE 1: LAB CATALOG & IDEATION */}
            {!selectedIdea ? (
                <div className="space-y-6">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-fg">Featured Engineering Labs</h2>
                            <p className="text-xs text-muted">Select an architectural project to open the interactive workspace &amp; AI mentor</p>
                        </div>
                        <button onClick={fetchIdeas} className="btn btn-secondary text-xs">
                            {loadingIdeas ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                            <span>Refresh Lab Catalog</span>
                        </button>
                    </div>

                    {loadingIdeas ? (
                        <div className="py-24 flex flex-col items-center justify-center text-muted gap-3">
                            <Loader2 size={32} className="animate-spin text-brand-3" />
                            <span className="text-sm">Generating tailored engineering labs...</span>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {ideas.map((idea) => {
                                const diffColor = getDiffColor(idea.difficulty);
                                const xpReward = idea.xp || getXPForDiff(idea.difficulty);

                                return (
                                    <div
                                        key={idea.id}
                                        className="academy-card p-6 flex flex-col justify-between space-y-6"
                                    >
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between">
                                                <span className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${diffColor}`}>
                                                    {idea.difficulty}
                                                </span>
                                                <span className="text-xs font-bold text-positive bg-positive/10 px-2.5 py-1 rounded-lg border border-positive/20">
                                                    +{xpReward} XP Reward
                                                </span>
                                            </div>

                                            <h3 className="text-lg font-bold text-fg leading-snug">{idea.title}</h3>
                                            <p className="text-xs text-muted leading-relaxed">{idea.description}</p>
                                        </div>

                                        <div className="space-y-4">
                                            <div className="flex flex-wrap gap-1.5">
                                                {idea.tech_stack.map((tech, idx) => (
                                                    <span key={idx} className="chip !text-[11px]">
                                                        {tech}
                                                    </span>
                                                ))}
                                            </div>

                                            <button
                                                onClick={() => handleSelectIdea(idea)}
                                                className="w-full btn btn-primary font-bold py-3"
                                            >
                                                <Play size={16} className="fill-current" /> Start Interactive Lab Workspace
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            ) : (
                /* STAGE 2 & 3: LAB WORKSPACE & CODE STUDIO */
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* File Tree Explorer Panel */}
                    <div className="academy-card p-5 lg:col-span-1 flex flex-col h-[600px]">
                        <div className="flex items-center justify-between pb-3 border-b border-line mb-3">
                            <div className="flex items-center gap-2">
                                <Folder className="text-brand-3" size={18} />
                                <span className="text-sm font-bold text-fg">Project Blueprint</span>
                            </div>
                            <button
                                onClick={handleDownloadZip}
                                disabled={isDownloading}
                                className="btn btn-secondary !py-1.5 !px-3 text-xs"
                            >
                                {isDownloading ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />}
                                <span>ZIP</span>
                            </button>
                        </div>

                        {loadingTree ? (
                            <div className="flex-1 flex flex-col items-center justify-center text-muted gap-3">
                                <Loader2 size={24} className="animate-spin text-brand-3" />
                                <span className="text-xs">Generating lab boilerplate...</span>
                            </div>
                        ) : (
                            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-1">
                                {fileTree?.map((node, i) => (
                                    <FileTreeNode
                                        key={i}
                                        node={node}
                                        activeFile={activeFile}
                                        onSelect={(f) => setActiveFile(f)}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Code Viewer Panel */}
                    <div className="academy-card p-5 lg:col-span-2 flex flex-col h-[600px]">
                        <div className="flex items-center justify-between pb-3 border-b border-line mb-3">
                            <div className="flex items-center gap-2">
                                <FileCode2 className="text-brand-3" size={18} />
                                <span className="text-sm font-bold text-fg">
                                    {activeFile ? activeFile.name : 'Select a file to inspect'}
                                </span>
                            </div>
                            <button
                                onClick={() => setChatOpen(!chatOpen)}
                                className="btn btn-secondary !py-1.5 !px-3 text-xs text-brand-3 border-brand/30"
                            >
                                <MessageSquare size={14} />
                                <span>AI Architectural Mentor</span>
                            </button>
                        </div>

                        <div className="flex-1 overflow-auto custom-scrollbar bg-ink/70 border border-line rounded-xl p-4 font-mono text-xs text-fg leading-relaxed">
                            {activeFile ? (
                                <pre className="whitespace-pre-wrap">{activeFile.content || '// Empty file'}</pre>
                            ) : (
                                <div className="h-full flex items-center justify-center text-muted">
                                    Select a file from the left explorer to view code.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* AI Architectural Mentor Drawer / Chat */}
            <AnimatePresence>
                {chatOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 20 }}
                        className="fixed bottom-6 right-6 w-96 max-h-[480px] bg-panel border border-line-2 rounded-2xl shadow-2xl shadow-black/80 flex flex-col z-50 overflow-hidden"
                    >
                        <div className="p-4 bg-panel-2 border-b border-line flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Sparkles className="text-brand-3" size={16} />
                                <span className="text-sm font-bold text-fg">AI Architectural Mentor</span>
                            </div>
                            <button onClick={() => setChatOpen(false)} className="text-muted hover:text-fg">
                                <X size={18} />
                            </button>
                        </div>

                        <div className="flex-1 p-4 overflow-y-auto custom-scrollbar space-y-3 max-h-[320px]">
                            {chatMessages.length === 0 && (
                                <p className="text-xs text-muted leading-relaxed text-center py-4">
                                    Ask any design, scaling, or implementation question about this lab!
                                </p>
                            )}
                            {chatMessages.map((msg, i) => (
                                <div
                                    key={i}
                                    className={`p-3 rounded-xl text-xs leading-relaxed max-w-[85%] ${
                                        msg.role === 'user'
                                            ? 'bg-brand/20 text-fg ml-auto border border-brand/30'
                                            : 'bg-panel-2 text-fg mr-auto border border-line'
                                    }`}
                                >
                                    {msg.content}
                                </div>
                            ))}
                            {isThinking && (
                                <div className="text-xs text-brand-3 flex items-center gap-2 py-1">
                                    <Loader2 size={14} className="animate-spin" /> Thinking...
                                </div>
                            )}
                        </div>

                        <form onSubmit={handleSendMessage} className="p-3 border-t border-line bg-panel flex gap-2">
                            <input
                                type="text"
                                placeholder="Ask AI mentor..."
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                className="flex-1 field !py-2 text-xs"
                            />
                            <button type="submit" className="btn btn-primary !p-2 shrink-0">
                                <Send size={14} />
                            </button>
                        </form>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

const FileTreeNode: React.FC<{
    node: FileNode;
    activeFile: FileNode | null;
    onSelect: (f: FileNode) => void;
    depth?: number;
}> = ({ node, activeFile, onSelect, depth = 0 }) => {
    const [open, setOpen] = useState(true);
    const isFile = node.type === 'file';
    const isActive = activeFile?.name === node.name && isFile;

    return (
        <div>
            <div
                onClick={() => {
                    if (isFile) onSelect(node);
                    else setOpen(!open);
                }}
                style={{ paddingLeft: `${depth * 12 + 8}px` }}
                className={`flex items-center gap-2 py-1.5 pr-2 rounded-lg text-xs cursor-pointer select-none transition-colors ${
                    isActive
                        ? 'bg-brand/20 text-fg font-semibold border border-brand/30'
                        : 'text-muted hover:text-fg hover:bg-panel-2'
                }`}
            >
                {isFile ? (
                    <FileCode2 size={14} className="text-brand-3 shrink-0" />
                ) : (
                    <Folder size={14} className="text-warning shrink-0" />
                )}
                <span className="truncate">{node.name}</span>
            </div>

            {!isFile && open && node.children && (
                <div>
                    {node.children.map((c, idx) => (
                        <FileTreeNode
                            key={idx}
                            node={c}
                            activeFile={activeFile}
                            onSelect={onSelect}
                            depth={depth + 1}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default ProjectBuilder;
