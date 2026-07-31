import React from 'react';
import { cn } from '../../utils/cn';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
    children: React.ReactNode;
    hoverEffect?: boolean;
}

/**
 * Flat surface card for the refined-dark design system.
 * (Name kept for backwards-compat across pages — no longer glassmorphic.)
 */
export const GlassCard: React.FC<GlassCardProps> = ({
    children,
    className,
    hoverEffect = true,
    ...props
}) => {
    return (
        <div
            className={cn(
                'panel p-8 relative',
                hoverEffect && 'panel-hover',
                className
            )}
            {...props}
        >
            <div className="relative h-full flex flex-col">
                {children}
            </div>
        </div>
    );
};
