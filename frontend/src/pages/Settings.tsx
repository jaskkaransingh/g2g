import React, { useState } from 'react';
import { AlertTriangle, Trash2, Sparkles, Bell, User, Sliders, Volume2, Trophy } from 'lucide-react';
import { useAuthStore } from '../store/useAuthStore';
import { useNavigate } from 'react-router-dom';
import { ref, remove } from 'firebase/database';
import { rtdb, auth } from '../config/firebase';
import { deleteUser } from 'firebase/auth';

export const Settings: React.FC = () => {
    const { user, logout } = useAuthStore();
    const navigate = useNavigate();

    const [isDeleting, setIsDeleting] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Local Student Preferences
    const [dailyStreakAlerts, setDailyStreakAlerts] = useState(true);
    const [soundEffects, setSoundEffects] = useState(true);

    const handleDeleteAccount = async () => {
        if (!confirmDelete) {
            setConfirmDelete(true);
            return;
        }

        setIsDeleting(true);
        setError(null);

        try {
            // Remove user data from Firebase RTDB
            if (user?.id) {
                await remove(ref(rtdb, `users/${user.id}`));
            }
            // Delete Firebase auth account
            if (auth.currentUser) {
                await deleteUser(auth.currentUser);
            }
            logout();
            navigate('/auth');
        } catch (err: any) {
            console.error('Failed to delete account:', err);
            setError(err.message || 'Failed to delete account. Please try again.');
            setIsDeleting(false);
            setConfirmDelete(false);
        }
    };

    return (
        <div className="space-y-8 w-full max-w-4xl">
            {/* ACADEMY SETTINGS HEADER */}
            <div className="academy-card-featured p-6 lg:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand/20 border border-brand/40 text-brand-3 text-xs font-bold mb-2">
                        <Sparkles size={14} /> ACADEMY LEARNER PREFERENCES
                    </div>
                    <h1 className="text-2xl lg:text-3xl font-extrabold text-fg tracking-tight">
                        Student Study Settings
                    </h1>
                    <p className="text-muted text-sm mt-1">
                        Customize your learning reminders, streak alerts, and account preferences
                    </p>
                </div>

                <div className="xp-badge">
                    <Trophy size={14} />
                    <span>Active Learner ID: {user?.email || 'Student'}</span>
                </div>
            </div>

            {/* Profile Information Card */}
            <div className="academy-card p-6 md:p-8 space-y-6">
                <div className="flex items-center gap-2.5 pb-4 border-b border-line">
                    <User size={18} className="text-brand-3" />
                    <h2 className="text-base font-bold text-fg">Student Identity Profile</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
                            Learner Name
                        </label>
                        <div className="text-fg font-semibold bg-panel-2 border border-line px-4 py-3 rounded-xl">
                            {user?.name || 'Active Student'}
                        </div>
                    </div>
                    <div>
                        <label className="text-xs font-bold text-muted uppercase tracking-wider block mb-2">
                            Academic Email Address
                        </label>
                        <div className="text-fg font-semibold bg-panel-2 border border-line px-4 py-3 rounded-xl">
                            {user?.email || 'student@academy.edu'}
                        </div>
                    </div>
                </div>
            </div>

            {/* Study Notifications & Preferences Card */}
            <div className="academy-card p-6 md:p-8 space-y-6">
                <div className="flex items-center gap-2.5 pb-4 border-b border-line">
                    <Sliders size={18} className="text-brand-3" />
                    <h2 className="text-base font-bold text-fg">Study Reminders &amp; Environment</h2>
                </div>

                <div className="space-y-4">
                    <div className="flex items-center justify-between p-4 rounded-xl bg-panel-2 border border-line">
                        <div className="flex items-center gap-3">
                            <Bell size={18} className="text-brand-3" />
                            <div>
                                <h3 className="text-sm font-bold text-fg">Daily Streak Protection Alerts</h3>
                                <p className="text-xs text-muted">Receive a nudge before your daily learning streak expires</p>
                            </div>
                        </div>
                        <input
                            type="checkbox"
                            checked={dailyStreakAlerts}
                            onChange={() => setDailyStreakAlerts(!dailyStreakAlerts)}
                            className="h-5 w-5 rounded border-line-2 bg-panel text-brand focus:ring-brand cursor-pointer"
                        />
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-xl bg-panel-2 border border-line">
                        <div className="flex items-center gap-3">
                            <Volume2 size={18} className="text-brand-3" />
                            <div>
                                <h3 className="text-sm font-bold text-fg">Gamified Audio Rewards</h3>
                                <p className="text-xs text-muted">Play achievement sound effects when completing quests and modules</p>
                            </div>
                        </div>
                        <input
                            type="checkbox"
                            checked={soundEffects}
                            onChange={() => setSoundEffects(!soundEffects)}
                            className="h-5 w-5 rounded border-line-2 bg-panel text-brand focus:ring-brand cursor-pointer"
                        />
                    </div>
                </div>
            </div>

            {/* Danger Zone */}
            <div className="academy-card p-6 md:p-8 !border-danger/30">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                    <div>
                        <h2 className="text-base font-bold text-danger flex items-center gap-2 mb-2">
                            <AlertTriangle size={18} />
                            Academic Account Archival &amp; Removal
                        </h2>
                        <p className="text-muted text-xs max-w-lg leading-relaxed">
                            Once you delete your student account, there is no going back. Please be certain.
                            This will permanently erase your transcript, earned Academy Badges, XP progression, and curriculum progress.
                        </p>
                    </div>

                    <div className="shrink-0 flex flex-col items-end gap-3">
                        {!confirmDelete ? (
                            <button
                                onClick={handleDeleteAccount}
                                className="btn btn-danger text-xs font-bold py-2.5 px-4"
                            >
                                <Trash2 size={16} />
                                Delete Student Account
                            </button>
                        ) : (
                            <div className="flex flex-col items-end gap-3">
                                <span className="text-xs text-danger font-bold">Confirm permanent archival?</span>
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setConfirmDelete(false)}
                                        disabled={isDeleting}
                                        className="btn btn-secondary text-xs"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleDeleteAccount}
                                        disabled={isDeleting}
                                        className="btn btn-danger text-xs font-bold"
                                    >
                                        {isDeleting ? 'Erasing transcript...' : 'Yes, Permanently Delete'}
                                    </button>
                                </div>
                            </div>
                        )}

                        {error && (
                            <p className="text-danger text-xs mt-1">
                                {error}
                            </p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
