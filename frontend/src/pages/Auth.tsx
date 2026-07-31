import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useAuthStore } from '../store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShaderBackground } from '../components/ui/neural-network-hero';
import { signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { ref, get, set } from 'firebase/database';
import { auth, googleProvider, rtdb } from '../config/firebase';

const loginSchema = z.object({
    email: z.string().min(1, { message: "Email is required" }),
    password: z.string().min(1, { message: "Password is required" }),
});

const registerSchema = z.object({
    username: z.string().min(3, { message: "Username must be at least 3 characters" }),
    email: z.string().email({ message: "Invalid email address" }),
    password: z.string().min(6, { message: "Password must be at least 6 characters" }),
});

type LoginFormValues = z.infer<typeof loginSchema>;
type RegisterFormValues = z.infer<typeof registerSchema>;
type AuthFormValues = LoginFormValues & Partial<RegisterFormValues>;

const syncFirebaseUserToRTDB = async (uid: string, email: string, username: string) => {
    const userRef = ref(rtdb, 'users/' + uid);
    const snapshot = await get(userRef);
    if (snapshot.exists()) {
        return snapshot.val();
    } else {
        const newUser = {
            id: uid,
            email,
            username,
            hasCompletedOnboarding: false,
            xp: 0,
            streak: 1,
            savedRoadmaps: []
        };
        await set(userRef, newUser);
        return newUser;
    }
};

export const Auth: React.FC = () => {
    const [isLogin, setIsLogin] = useState(true);
    const { login } = useAuthStore();
    const navigate = useNavigate();

    const [apiError, setApiError] = useState<string | null>(null);
    const [apiSuccess, setApiSuccess] = useState<string | null>(null);

    const { register, handleSubmit, formState: { errors, isSubmitting }, reset } = useForm<AuthFormValues>({
        resolver: zodResolver(isLogin ? loginSchema : registerSchema),
    });

    const handleGoogleSignIn = async () => {
        setApiError(null);
        try {
            const result = await signInWithPopup(auth, googleProvider);
            const user = result.user;
            const token = await user.getIdToken();
            const userData = await syncFirebaseUserToRTDB(
                user.uid,
                user.email || '',
                user.displayName || 'Google User'
            );
            login({
                id: userData.id || user.uid,
                name: userData.username || user.displayName || 'Google User',
                email: userData.email || user.email || '',
                hasCompletedOnboarding: userData.hasCompletedOnboarding || false
            }, token);

            if (userData.hasCompletedOnboarding) {
                navigate('/dashboard');
            } else {
                navigate('/onboarding');
            }
        } catch (err: any) {
            setApiError(err.message || 'Google Sign-In failed');
        }
    };

    const onSubmit = async (data: AuthFormValues) => {
        setApiError(null);
        setApiSuccess(null);
        try {
            if (isLogin) {
                const result = await signInWithEmailAndPassword(auth, data.email.trim(), data.password);
                const user = result.user;
                const token = await user.getIdToken();
                const userData = await syncFirebaseUserToRTDB(
                    user.uid,
                    user.email || '',
                    user.displayName || data.email.split('@')[0]
                );
                login({
                    id: userData.id || user.uid,
                    name: userData.username || data.email.split('@')[0],
                    email: userData.email || user.email || '',
                    hasCompletedOnboarding: userData.hasCompletedOnboarding || false
                }, token);

                if (userData.hasCompletedOnboarding) {
                    navigate('/dashboard');
                } else {
                    navigate('/onboarding');
                }
            } else {
                const result = await createUserWithEmailAndPassword(auth, data.email.trim(), data.password);
                const user = result.user;
                const token = await user.getIdToken();
                const userData = await syncFirebaseUserToRTDB(
                    user.uid,
                    data.email.trim(),
                    data.username || data.email.split('@')[0]
                );
                login({
                    id: userData.id || user.uid,
                    name: userData.username || data.username || 'User',
                    email: userData.email || user.email || '',
                    hasCompletedOnboarding: false
                }, token);
                navigate('/onboarding');
            }
        } catch (error: any) {
            setApiError(error.message || 'Authentication failed');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center p-4 relative bg-[#12131b] text-white overflow-hidden font-sans selection:bg-white/20">
            <ShaderBackground />

            <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
                className="w-full max-w-md z-10 relative"
            >
                <div className="absolute -inset-1 bg-gradient-to-r from-[#7C3AED] via-[#4F46E5] to-[#3B82F6] rounded-3xl blur opacity-20" />
                <div className="relative bg-[#12131b]/60 border border-white/[0.08] rounded-3xl backdrop-blur-2xl p-8 shadow-2xl">
                    <div className="text-center mb-8">
                        <h2 className="text-3xl font-bold pb-1 bg-clip-text text-transparent bg-gradient-to-r from-[#818CF8] via-[#6366F1] to-[#3B82F6]">
                            {isLogin ? 'Welcome User' : 'Create Account'}
                        </h2>
                        <p className="text-white/60 mt-2">
                            {isLogin ? 'Enter your credentials to access your dashboard' : 'Sign up to start your learning journey'}
                        </p>
                    </div>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                        {!isLogin && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.2 }}
                            >
                                <label className="block text-sm font-medium text-white/80 mb-1">Username</label>
                                <input
                                    type="text"
                                    {...register('username')}
                                    className="w-full bg-[#0B132B]/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#F472B6] focus:ring-1 focus:ring-[#F472B6] transition-all"
                                    placeholder="johndoe"
                                />
                                {errors.username && <p className="text-red-400 text-sm mt-1">{errors.username.message}</p>}
                            </motion.div>
                        )}

                        <div>
                            <label className="block text-sm font-medium text-white/80 mb-1">
                                {isLogin ? 'Email or Username' : 'Email Address'}
                            </label>
                            <input
                                type={isLogin ? 'text' : 'email'}
                                {...register('email')}
                                className="w-full bg-[#0B132B]/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#F472B6] focus:ring-1 focus:ring-[#F472B6] transition-all"
                                placeholder={isLogin ? 'you@example.com or username' : 'you@example.com'}
                            />
                            {errors.email && <p className="text-red-400 text-sm mt-1">{errors.email.message}</p>}
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-white/80 mb-1">Password</label>
                            <input
                                type="password"
                                {...register('password')}
                                className="w-full bg-[#0B132B]/50 border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-[#F472B6] focus:ring-1 focus:ring-[#F472B6] transition-all"
                                placeholder="••••••••"
                            />
                            {errors.password && <p className="text-red-400 text-sm mt-1">{errors.password.message}</p>}
                        </div>

                        {apiError && (
                            <div className="bg-red-500/10 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
                                {apiError}
                            </div>
                        )}

                        {apiSuccess && (
                            <div className="bg-green-500/10 border border-green-500/30 text-green-400 px-4 py-3 rounded-lg text-sm">
                                {apiSuccess}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="group relative w-full h-11 px-7 text-sm rounded-full font-semibold text-white overflow-hidden transition-all duration-200 hover:scale-[1.02] hover:-translate-y-px active:scale-100 disabled:opacity-70 disabled:hover:scale-100 disabled:hover:translate-y-0"
                        >
                            <span className="absolute inset-0 bg-gradient-to-r from-[#7C3AED] via-[#4F46E5] to-[#3B82F6]" />
                            <span className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent" />
                            <span className="relative flex items-center justify-center gap-2">
                                {isSubmitting && (
                                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                )}
                                {isLogin ? 'Sign In' : 'Sign Up'}
                            </span>
                        </button>
                    </form>

                    <div className="my-6 flex items-center gap-3">
                        <div className="h-px flex-1 bg-white/10" />
                        <span className="text-xs text-white/50 uppercase tracking-wider">Or</span>
                        <div className="h-px flex-1 bg-white/10" />
                    </div>

                    <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        className="w-full h-11 px-6 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-white text-sm font-semibold flex items-center justify-center gap-3 transition-all"
                    >
                        <svg className="w-4 h-4" viewBox="0 0 24 24">
                            <path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.3 8.9 5 12 5z"/>
                            <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/>
                            <path fill="#FBBC05" d="M5.3 14.8c-.2-.7-.4-1.5-.4-2.3s.2-1.5.4-2.3L1.6 7.4C.6 9.4 0 10.9 0 12.5s.6 3.1 1.6 5.1l3.7-2.8z"/>
                            <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.3-6.7-5.2L1.6 17c1.9 3.8 5.8 7 10.4 7z"/>
                        </svg>
                        Continue with Google
                    </button>

                    <div className="mt-6 text-center">
                        <button
                            type="button"
                            onClick={() => {
                                setIsLogin(!isLogin);
                                reset();
                                setApiError(null);
                                setApiSuccess(null);
                            }}
                            className="text-[#6366F1] hover:text-white transition-colors text-sm font-medium hover:underline underline-offset-4"
                        >
                            {isLogin ? "Don't have an account? Sign up" : "Already have an account? Log in"}
                        </button>
                    </div>
                </div>
            </motion.div>
        </div>
    );
};
