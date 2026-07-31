import React from 'react';
import { GlassCard } from '../ui/GlassCard';
import { TrendingUp, Users, Target, BookOpen } from 'lucide-react';

export const GrowthSummary: React.FC = () => {
    const metrics = [
        { label: 'Weekly Growth', value: '+14%', icon: <TrendingUp size={20} /> },
        { label: 'Quests Completed', value: '24', icon: <Target size={20} /> },
        { label: 'Study Hours', value: '18.5', icon: <BookOpen size={20} /> },
        { label: 'Peer Rank', value: 'Top 5%', icon: <Users size={20} /> },
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {metrics.map((metric, index) => (
                <GlassCard key={index} className="p-4 h-full">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-brand/12 flex items-center justify-center text-brand-3">
                            {metric.icon}
                        </div>
                        <div>
                            <p className="text-sm text-muted">{metric.label}</p>
                            <p className="text-xl font-bold text-fg tracking-tight">{metric.value}</p>
                        </div>
                    </div>
                </GlassCard>
            ))}
        </div>
    );
};
