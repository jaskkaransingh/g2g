import React, { useState, useRef, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { PageTransition } from '../components/ui/PageTransition';
import { TechShapesBg } from '../components/ui/TechShapesBg';
import {
    CurriculumGlyph,
    RoadmapGlyph,
    SkillMatrixGlyph,
    LabStudioGlyph,
    AssessmentGlyph,
    AIMentorshipGlyph,
    CareerEngineGlyph
} from '../components/ui/StudioIcons';
import type { GlyphProps } from '../components/ui/StudioIcons';
import { useAuthStore } from '../store/useAuthStore';
import { AnimatePresence, motion } from 'framer-motion';
import {
    LogOut,
    Settings,
    User,
    ChevronDown,
    Trash2,
    Search,
    Menu,
    X,
    Sparkles,
    PanelLeftClose,
    PanelLeftOpen
} from 'lucide-react';
import { api } from '../services/api';
import logo from '../assets/logo.png';

interface NavTab {
    name: string;
    path: string;
    glyph: React.FC<GlyphProps>;
    badge?: string;
}

const NAV_TABS: NavTab[] = [
    { name: 'Dashboard', path: '/dashboard', glyph: CurriculumGlyph },
    { name: 'Roadmap', path: '/roadmap', glyph: RoadmapGlyph },
    { name: 'Skill Analysis', path: '/skills', glyph: SkillMatrixGlyph },
    { name: 'Project Lab', path: '/project-builder', glyph: LabStudioGlyph, badge: 'NEW' },
    { name: 'Assessments', path: '/test', glyph: AssessmentGlyph },
    { name: 'Mock Interviews', path: '/interview', glyph: AIMentorshipGlyph },
    { name: 'Job Matches', path: '/jobs', glyph: CareerEngineGlyph },
];

export const DashboardLayout: React.FC = () => {
    const { user, logout, hasCompletedOnboarding } = useAuthStore();
    const navigate = useNavigate();
    const location = useLocation();

    const [searchQuery, setSearchQuery] = useState('');
    const [mobileNavOpen, setMobileNavOpen] = useState(false);
    
    const isTestActive = location.pathname === '/test' && location.search.includes('active=true');
    const isInterview = location.pathname.startsWith('/interview');
    
    const [sidebarCollapsed, setSidebarCollapsed] = useState(isInterview || isTestActive);

    useEffect(() => {
        if (isInterview || isTestActive) {
            setSidebarCollapsed(true);
        } else {
            setSidebarCollapsed(false);
        }
    }, [location.pathname, location.search, isInterview, isTestActive]);

    // Profile Dropdown state
    const [dropOpen, setDropOpen] = useState(false);
    const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const dropRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
                setDropOpen(false);
                setShowDeleteConfirm(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    useEffect(() => {
        if (user && !hasCompletedOnboarding) {
            navigate('/onboarding');
        }
    }, [user, hasCompletedOnboarding, navigate]);

    const initials = user?.name
        ? user.name.split(' ').map((n: string) => n[0]).join('').toUpperCase().slice(0, 2)
        : 'L';

    const firstName = user?.name?.split(' ')[0] || 'Learner';

    const handleDeleteAccount = async () => {
        if (!showDeleteConfirm) { setShowDeleteConfirm(true); return; }
        setIsDeleting(true);
        try {
            await api.delete('/auth/delete');
            logout();
            navigate('/auth');
        } catch {
            setIsDeleting(false);
            setShowDeleteConfirm(false);
        }
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchQuery.trim()) return;
        navigate('/dashboard');
    };

    return (
        <div className="min-h-screen w-full relative bg-[#0C0D0E] text-[#F3F4F6] font-sans overflow-x-hidden flex flex-col">
            
            {/* DYNAMIC MOVING TECHNICAL STUDIO SHAPES BACKGROUND */}
            <TechShapesBg />

            {/* FLOATING EXPAND SIDEBAR BUTTON WHEN COLLAPSED */}
            {sidebarCollapsed && !isTestActive && (
                <button
                    onClick={() => setSidebarCollapsed(false)}
                    className="hidden lg:flex fixed top-5 left-5 z-50 items-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#141619]/95 backdrop-blur-xl border border-[#23272B] hover:border-[#E5A93C] text-[#F3F4F6] shadow-2xl hover:bg-[#1C1F23] transition-all group"
                    title="Show Navigation Sidebar"
                >
                    <PanelLeftOpen size={17} className="text-[#E5A93C]" />
                    <span className="text-xs font-bold text-[#9CA3AF] group-hover:text-[#F3F4F6]">Studio Nav</span>
                </button>
            )}

            {/* EYE-CATCHING LEFT ENGINEERING SIDEBAR */}
            {!isTestActive && (
                <aside className={`hidden lg:flex fixed inset-y-0 left-0 w-[272px] bg-[#141619]/95 backdrop-blur-xl border-r border-[#23272B] z-50 flex-col justify-between p-5 shadow-2xl select-none transition-transform duration-300 ${
                    sidebarCollapsed ? '-translate-x-full pointer-events-none' : 'translate-x-0'
                }`}>
                    
                    {/* Top Identity & Navigation Canvas */}
                    <div className="space-y-6">
                        
                        {/* Institutional Brand Identity with Live Pulse & Collapse Icon */}
                        <div className="flex items-center justify-between px-1 pt-1">
                            <div
                                onClick={() => navigate('/dashboard')}
                                className="flex items-center gap-3 cursor-pointer group"
                            >
                                <div className="w-8 h-8 rounded-lg bg-[#E5A93C] flex items-center justify-center transition-transform group-hover:scale-105 shadow-md shrink-0">
                                    <img src={logo} alt="Gap2Growth" className="w-4 h-4 object-contain brightness-0" />
                                </div>
                                <div className="flex flex-col">
                                    <span className="font-serif text-base font-bold tracking-tight text-[#F3F4F6] leading-tight">
                                        Gap2Growth
                                    </span>
                                    <span className="text-[10px] font-bold text-[#9CA3AF] tracking-wider uppercase">
                                        Career Intelligence
                                    </span>
                                </div>
                            </div>

                            <button
                                onClick={() => setSidebarCollapsed(true)}
                                className="p-1.5 rounded hover:bg-[#1C1F23] text-[#9CA3AF] hover:text-[#F3F4F6] transition-colors"
                                title="Collapse Sidebar"
                            >
                                <PanelLeftClose size={16} />
                            </button>
                        </div>

                        {/* Architectural Search Command Input */}
                        <form onSubmit={handleSearchSubmit} className="relative">
                            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
                            <input
                                type="text"
                                placeholder="Search studio..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-[#0C0D0E] border border-[#23272B] focus:border-[#E5A93C] rounded-lg pl-9 pr-3 py-2 text-xs text-[#F3F4F6] placeholder:text-[#6B7280] focus:outline-none transition-colors"
                            />
                        </form>

                        {/* Section Header */}
                        <div className="px-1">
                            <span className="text-[10px] font-bold uppercase tracking-widest text-[#6B7280]">
                                Studio Workspace
                            </span>
                        </div>

                        {/* Eye-Catching Navigation Rail with Custom Architectural Glyphs */}
                        <nav className="space-y-1.5">
                            {NAV_TABS.map((tab) => {
                                const Glyph = tab.glyph;
                                const isActive = location.pathname === tab.path;

                                return (
                                    <button
                                        key={tab.path}
                                        onClick={() => navigate(tab.path)}
                                        className={`w-full relative flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs transition-all duration-150 ${
                                            isActive
                                                ? 'bg-[#1C1F23] text-[#F3F4F6] font-bold shadow-sm border border-[#23272B]'
                                                : 'text-[#9CA3AF] hover:text-[#F3F4F6] hover:bg-[#1C1F23]/60 font-medium border border-transparent'
                                        }`}
                                    >
                                        {isActive && (
                                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r bg-[#E5A93C]" />
                                        )}

                                        <div className="flex items-center gap-3">
                                            <Glyph
                                                size={17}
                                                active={isActive}
                                                className={isActive ? 'text-[#E5A93C]' : 'text-[#6B7280]'}
                                            />
                                            <span>{tab.name}</span>
                                        </div>

                                        {tab.badge && (
                                            <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded tracking-wider uppercase ${
                                                isActive
                                                    ? 'bg-[#E5A93C] text-[#0C0D0E]'
                                                    : 'bg-[#23272B] text-[#9CA3AF]'
                                            }`}>
                                                {tab.badge}
                                            </span>
                                        )}
                                    </button>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Bottom Learner Status & Profile Footer */}
                    <div className="space-y-3 pt-4 border-t border-[#23272B]">
                        
                        {/* Streak & Level Indicator */}
                        <div className="flex items-center justify-between gap-2 px-1 text-xs">
                            <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[#0C0D0E] border border-[#23272B]">
                                <Sparkles size={12} className="text-[#E5A93C]" />
                                <span className="font-semibold text-[#F3F4F6]">Streak: 1d</span>
                            </div>
                            <span className="text-[11px] font-bold text-[#9CA3AF]">Level 1 • 100 XP</span>
                        </div>

                        {/* Profile Footer Menu */}
                        <div className="relative" ref={dropRef}>
                            <button
                                onClick={() => setDropOpen(!dropOpen)}
                                className="w-full flex items-center justify-between p-2 rounded-lg border border-[#23272B] hover:border-[#E5A93C] bg-[#0C0D0E] transition-all"
                            >
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded bg-[#E5A93C] flex items-center justify-center text-xs font-bold text-[#0C0D0E] shadow-sm">
                                        {initials}
                                    </div>
                                    <div className="flex flex-col text-left">
                                        <span className="text-xs font-bold text-[#F3F4F6] leading-tight">
                                            {firstName}
                                        </span>
                                        <span className="text-[10px] text-[#9CA3AF] font-medium">
                                            Verified Scholar
                                        </span>
                                    </div>
                                </div>
                                <ChevronDown size={14} className="text-[#9CA3AF]" />
                            </button>

                            {/* Dropdown Menu */}
                            <AnimatePresence>
                                {dropOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                                        transition={{ duration: 0.14 }}
                                        className="absolute left-0 bottom-full mb-2 w-full bg-[#141619] border border-[#23272B] rounded-lg shadow-2xl p-2 z-50"
                                    >
                                        <div className="px-3 py-2 border-b border-[#23272B] mb-1">
                                            <p className="text-xs font-bold text-[#F3F4F6] truncate">{user?.name || 'Learner'}</p>
                                            <p className="text-[11px] text-[#9CA3AF] truncate">{user?.email}</p>
                                        </div>

                                        <button
                                            onClick={() => { navigate('/profile'); setDropOpen(false); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium text-[#F3F4F6] hover:bg-[#1C1F23] transition-colors text-left"
                                        >
                                            <User size={15} className="text-[#9CA3AF]" />
                                            <span>Executive Transcript</span>
                                        </button>

                                        <button
                                            onClick={() => { navigate('/settings'); setDropOpen(false); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium text-[#F3F4F6] hover:bg-[#1C1F23] transition-colors text-left"
                                        >
                                            <Settings size={15} className="text-[#9CA3AF]" />
                                            <span>Studio Settings</span>
                                        </button>

                                        <div className="my-1 border-t border-[#23272B]" />

                                        <button
                                            onClick={() => { logout(); navigate('/auth'); }}
                                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded text-xs font-medium text-[#F87171] hover:bg-[#F87171]/10 transition-colors text-left"
                                        >
                                            <LogOut size={15} />
                                            <span>Sign Out</span>
                                        </button>

                                        <div className="mt-1 pt-1 border-t border-[#23272B]">
                                            {!showDeleteConfirm ? (
                                                <button
                                                    onClick={() => setShowDeleteConfirm(true)}
                                                    className="w-full flex items-center gap-2.5 px-3 py-1.5 rounded text-[11px] text-[#9CA3AF] hover:text-[#F87171] transition-colors text-left"
                                                >
                                                    <Trash2 size={13} />
                                                    <span>Delete Account</span>
                                                </button>
                                            ) : (
                                                <div className="p-2.5 rounded bg-[#F87171]/10 border border-[#F87171]/30 space-y-2">
                                                    <p className="text-[11px] text-[#F87171] font-semibold">
                                                        Permanent account erasure?
                                                    </p>
                                                    <div className="flex gap-1.5">
                                                        <button
                                                            onClick={handleDeleteAccount}
                                                            disabled={isDeleting}
                                                            className="flex-1 px-2 py-1 rounded bg-[#F87171] text-white text-[11px] font-bold hover:bg-[#F87171]/90 transition-colors"
                                                        >
                                                            {isDeleting ? 'Deleting...' : 'Confirm'}
                                                        </button>
                                                        <button
                                                            onClick={() => setShowDeleteConfirm(false)}
                                                            className="flex-1 px-2 py-1 rounded bg-[#0C0D0E] text-[#9CA3AF] text-[11px] hover:text-[#F3F4F6] transition-colors"
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                </aside>
            )}

            {/* MOBILE TOP HEADER BAR (< 1024px screens) */}
            {!isTestActive && (
                <header className="lg:hidden sticky top-0 z-40 bg-[#141619]/95 backdrop-blur-xl border-b border-[#23272B] px-4 py-3 flex items-center justify-between">
                <div
                    onClick={() => navigate('/dashboard')}
                    className="flex items-center gap-2.5 cursor-pointer"
                >
                    <div className="w-7 h-7 rounded bg-[#E5A93C] flex items-center justify-center">
                        <img src={logo} alt="Gap2Growth" className="w-3.5 h-3.5 object-contain brightness-0" />
                    </div>
                    <span className="font-serif text-base font-bold text-[#F3F4F6]">Gap2Growth</span>
                </div>

                <button
                    onClick={() => setMobileNavOpen(!mobileNavOpen)}
                    className="p-2 rounded border border-[#23272B] text-[#F3F4F6]"
                >
                    {mobileNavOpen ? <X size={18} /> : <Menu size={18} />}
                </button>
            </header>
            )}

            {/* MOBILE DROPDOWN NAVIGATION */}
            {mobileNavOpen && (
                <div className="lg:hidden fixed inset-x-0 top-14 bg-[#141619] border-b border-[#23272B] p-4 z-40 space-y-2 shadow-2xl">
                    {NAV_TABS.map((tab) => {
                        const Glyph = tab.glyph;
                        const isActive = location.pathname === tab.path;

                        return (
                            <button
                                key={tab.path}
                                onClick={() => { navigate(tab.path); setMobileNavOpen(false); }}
                                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold ${
                                    isActive ? 'bg-[#E5A93C] text-[#0C0D0E] font-bold' : 'text-[#9CA3AF]'
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <Glyph size={16} active={isActive} />
                                    <span>{tab.name}</span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}

            {/* MAIN CONTENT CANVAS */}
            <main className={`relative z-10 w-full flex-1 max-w-7xl mx-auto px-4 sm:px-8 py-8 transition-all duration-300 ${
                isTestActive ? 'max-w-none' : sidebarCollapsed ? 'lg:pl-8 max-w-none' : 'lg:pl-[304px]'
            }`}>
                <PageTransition>
                    <Outlet />
                </PageTransition>
            </main>
        </div>
    );
};

