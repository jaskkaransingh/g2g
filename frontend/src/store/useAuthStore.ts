import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CareerProfile {
    personalInfo?: { name?: string; email?: string; phone?: string; location?: string };
    summary?: string;
    experience?: {
        role: string;
        company: string;
        duration: string;
        highlights: string[];
    }[];
    education?: {
        degree: string;
        institution: string;
        year: string;
    }[];
    projects?: {
        title: string;
        techStack: string;
        description: string;
    }[];
    // Legacy nested structure (kept for backward compat)
    skills?: {
        languages?: string[];
        frameworks?: string[];
        tools?: string[];
        softSkills?: string[];
    };
    // New flat fields from dynamic analyzer
    skillsFound?: string[];
    missingSkills?: string[];
    recommendedRoles?: string[];
    metrics?: {
        atsScore?: number;
        keywordMatch?: number;
        formattingScore?: number;
        impactScore?: number;
        skillHealth?: number;
        marketRelevance?: number;
        experienceLevel?: string;
    };
    atsFeedback?: string[];
    gaps?: string[];
    recommendations?: { title: string; reason: string }[];
}

interface User {
    id: string;
    name: string;
    email: string;
    hasCompletedOnboarding?: boolean;
    resumeProcessed?: boolean;
    careerProfile?: CareerProfile;
}

interface AuthState {
    user: User | null;
    token: string | null;
    isAuthenticated: boolean;
    hasCompletedOnboarding: boolean;
    login: (user: User, token: string) => void;
    logout: () => void;
    completeOnboarding: () => void;
    setResumeProcessed: (value: boolean) => void;
    setCareerProfile: (profile: CareerProfile) => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            token: null,
            isAuthenticated: false,
            hasCompletedOnboarding: false,
            login: (user, token) => {
                set({
                    user,
                    token,
                    isAuthenticated: true,
                    hasCompletedOnboarding: !!user.hasCompletedOnboarding
                });
                localStorage.setItem('g2g_token', token);
            },
            logout: () => {
                set({ user: null, token: null, isAuthenticated: false });
                localStorage.removeItem('g2g_token');
            },
            completeOnboarding: () => {
                set({ hasCompletedOnboarding: true });
            },
            setResumeProcessed: (value: boolean) => {
                set(state => ({
                    user: state.user ? { ...state.user, resumeProcessed: value } : null
                }));
            },
            setCareerProfile: (profile: CareerProfile) => {
                set(state => ({
                    user: state.user ? { ...state.user, careerProfile: profile } : null
                }));
            },
        }),
        {
            name: 'auth-storage',
        }
    )
);
