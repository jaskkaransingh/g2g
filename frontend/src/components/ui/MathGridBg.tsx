import React, { useEffect, useRef } from 'react';

export const MathGridBg: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const mouse = {
            x: -1000,
            y: -1000,
            targetX: -1000,
            targetY: -1000,
        };

        const handleResize = () => {
            if (!canvas) return;
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };

        const handleMouseMove = (e: MouseEvent) => {
            mouse.targetX = e.clientX;
            mouse.targetY = e.clientY;
        };

        const handleMouseLeave = () => {
            mouse.targetX = -1000;
            mouse.targetY = -1000;
        };

        window.addEventListener('resize', handleResize);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseleave', handleMouseLeave);

        const minorStep = 30; // 30px Cartesian graph squares
        const majorStep = 150; // 150px Major engineering grid lines

        const render = () => {
            mouse.x += (mouse.targetX - mouse.x) * 0.18;
            mouse.y += (mouse.targetY - mouse.y) * 0.18;

            ctx.clearRect(0, 0, width, height);

            // 1. Draw Minor Graph Lines (Subtle mathematical grid)
            ctx.lineWidth = 1;
            ctx.strokeStyle = 'rgba(226, 232, 240, 0.55)'; // Crisp luxury #E2E8F0
            ctx.beginPath();
            for (let x = 0; x <= width; x += minorStep) {
                if (x % majorStep !== 0) {
                    ctx.moveTo(x, 0);
                    ctx.lineTo(x, height);
                }
            }
            for (let y = 0; y <= height; y += minorStep) {
                if (y % majorStep !== 0) {
                    ctx.moveTo(0, y);
                    ctx.lineTo(width, y);
                }
            }
            ctx.stroke();

            // 2. Draw Major Coordinate Lines
            ctx.strokeStyle = 'rgba(203, 213, 225, 0.7)'; // Stronger #CBD5E1
            ctx.beginPath();
            for (let x = 0; x <= width; x += majorStep) {
                ctx.moveTo(x, 0);
                ctx.lineTo(x, height);
            }
            for (let y = 0; y <= height; y += majorStep) {
                ctx.moveTo(0, y);
                ctx.lineTo(width, y);
            }
            ctx.stroke();

            // 3. Draw Precision Intersection Crosshairs (+) at Minor/Major Nodes near mouse
            const radiusEffect = 180;
            const crossSize = 4.5;

            for (let x = 0; x <= width; x += minorStep) {
                for (let y = 0; y <= height; y += minorStep) {
                    const dx = x - mouse.x;
                    const dy = y - mouse.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < radiusEffect) {
                        const factor = Math.pow(1 - dist / radiusEffect, 2);
                        const isMajor = x % majorStep === 0 && y % majorStep === 0;

                        // Near mouse cursor: illuminate intersection crosshair (+)
                        const alpha = 0.2 + factor * 0.8;
                        const size = crossSize + factor * 3;

                        ctx.strokeStyle = isMajor
                            ? `rgba(37, 99, 235, ${alpha})` // Royal Sapphire Cobalt (#2563EB)
                            : `rgba(15, 23, 42, ${alpha * 0.6})`; // Deep Jet Slate (#0F172A)
                        ctx.lineWidth = isMajor ? 1.5 : 1;

                        ctx.beginPath();
                        ctx.moveTo(x - size, y);
                        ctx.lineTo(x + size, y);
                        ctx.moveTo(x, y - size);
                        ctx.lineTo(x, y + size);
                        ctx.stroke();
                    } else if (x % majorStep === 0 && y % majorStep === 0) {
                        // Resting major coordinate crosshair (+)
                        ctx.strokeStyle = 'rgba(148, 163, 184, 0.6)';
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(x - crossSize, y);
                        ctx.lineTo(x + crossSize, y);
                        ctx.moveTo(x, y - crossSize);
                        ctx.lineTo(x, y + crossSize);
                        ctx.stroke();
                    }
                }
            }

            animationFrameId = requestAnimationFrame(render);
        };

        render();

        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseleave', handleMouseLeave);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-0"
            style={{ background: '#FFFFFF' }}
        />
    );
};
