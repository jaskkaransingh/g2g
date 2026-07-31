import React from 'react';
import { GlassCard } from '../ui/GlassCard';

export interface SkillCardProps {
    title: string;
    description: string;
    progress: number;
    icon: React.ReactNode;
    colorHex?: string;
    delay?: number;
}

export const SkillCard: React.FC<SkillCardProps> = ({
    title,
    description,
    progress,
    icon,
}) => {
    return (
        <GlassCard className="flex flex-col gap-4 h-full">
            <div className="flex items-start justify-between">
                <div className="w-11 h-11 rounded-lg flex items-center justify-center bg-brand/12 text-brand-3">
                    {icon}
                </div>
                <span className="text-2xl font-bold text-fg tracking-tight">
                    {progress}%
                </span>
            </div>

            <div>
                <h3 className="section-title mb-1">{title}</h3>
                <p className="text-sm text-muted line-clamp-2">
                    {description}
                </p>
            </div>

            <div className="mt-auto pt-4">
                <div className="h-1.5 w-full bg-panel-2 rounded-full overflow-hidden">
                    <div
                        className="h-full rounded-full bg-brand"
                        style={{ width: `${progress}%` }}
                    />
                </div>
            </div>
        </GlassCard>
    );
};
