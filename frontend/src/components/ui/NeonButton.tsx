import React from 'react';
import { cn } from '../../utils/cn';
import { Loader2 } from 'lucide-react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'link';
    size?: 'sm' | 'md' | 'lg';
    isLoading?: boolean;
    leftIcon?: React.ReactNode;
    rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant = 'primary', size = 'md', isLoading, leftIcon, rightIcon, children, disabled, ...props }, ref) => {

        const baseStyles = [
            "inline-flex items-center justify-center",
            "font-['Inter',system-ui,sans-serif] font-semibold tracking-[-0.01em] text-sm",
            "rounded-lg border",
            "transition-colors duration-150 ease-out",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0E14]",
            "disabled:opacity-50 disabled:pointer-events-none",
            "select-none",
        ].join(' ');

        const variants = {
            // Solid indigo — primary call to action
            primary: [
                "bg-[#4F46E5] text-white border-transparent",
                "hover:bg-[#6366F1]",
                "focus-visible:ring-[#4F46E5]/50",
            ].join(' '),

            // Flat elevated surface
            secondary: [
                "bg-[#171C27] text-[#E6E9EF] border-[#232936]",
                "hover:border-[#2E3645] hover:bg-[#1d2431]",
                "focus-visible:ring-[#4F46E5]/40",
            ].join(' '),

            outline: [
                "bg-transparent text-[#E6E9EF] border-[#232936]",
                "hover:bg-white/5 hover:border-[#2E3645]",
                "focus-visible:ring-[#4F46E5]/40",
            ].join(' '),

            ghost: [
                "bg-transparent border-transparent text-[#9AA4B2]",
                "hover:bg-white/5 hover:text-[#E6E9EF]",
                "focus-visible:ring-white/20",
            ].join(' '),

            link: [
                "bg-transparent border-transparent p-0 h-auto",
                "text-[#818CF8] hover:text-[#A5B4FC]",
                "underline-offset-4 hover:underline",
                "focus-visible:ring-white/20",
            ].join(' '),
        };

        const sizes = {
            sm: "h-8 px-3.5 text-xs gap-1.5",
            md: "h-9 px-4 text-sm gap-2",
            lg: "h-11 px-6 text-sm gap-2",
        };

        return (
            <button
                ref={ref}
                disabled={isLoading || disabled}
                className={cn(baseStyles, variants[variant], sizes[size], className)}
                {...props}
            >
                {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {!isLoading && leftIcon && <span className="shrink-0">{leftIcon}</span>}
                {children}
                {!isLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
            </button>
        );
    }
);

Button.displayName = 'Button';

export const NeonButton = Button;
