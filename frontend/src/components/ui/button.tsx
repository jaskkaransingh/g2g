import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "../../utils/cn"

const buttonVariants = cva(
    "inline-flex items-center justify-center whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4F46E5]/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0E14] disabled:pointer-events-none disabled:opacity-50",
    {
        variants: {
            variant: {
                default: "bg-[#4F46E5] text-white hover:bg-[#6366F1]",
                destructive:
                    "bg-[#F87171]/15 text-[#F87171] border border-[#F87171]/25 hover:bg-[#F87171]/25",
                outline:
                    "border border-[#232936] bg-transparent hover:border-[#2E3645] hover:bg-white/5 text-[#E6E9EF]",
                secondary:
                    "bg-[#171C27] text-[#E6E9EF] border border-[#232936] hover:border-[#2E3645] hover:bg-[#1d2431]",
                ghost: "text-[#9AA4B2] hover:bg-white/5 hover:text-[#E6E9EF]",
                link: "text-[#818CF8] underline-offset-4 hover:underline",
            },
            size: {
                default: "h-10 px-4 py-2",
                sm: "h-9 rounded-lg px-3",
                lg: "h-11 rounded-lg px-8",
                icon: "h-10 w-10",
            },
        },
        defaultVariants: {
            variant: "default",
            size: "default",
        },
    }
)

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
    asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, ...props }, ref) => {
        const Comp = asChild ? Slot : "button"
        return (
            <Comp
                className={cn(buttonVariants({ variant, size, className }))}
                ref={ref}
                {...props}
            />
        )
    }
)
Button.displayName = "Button"

export { Button, buttonVariants }
