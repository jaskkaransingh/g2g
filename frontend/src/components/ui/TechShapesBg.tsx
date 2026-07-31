import React, { useEffect, useRef } from 'react';

interface TechEntity {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    type: 'isometric-cube' | 'orbital-ring' | 'node-cross' | 'data-bracket' | 'circuit-hex';
    angle: number;
    rotationSpeed: number;
    opacity: number;
    accentColor: 'amber' | 'emerald' | 'titanium';
}

export const TechShapesBg: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const mouse = { x: -1000, y: -1000, active: false };

        const entityCount = Math.min(Math.floor((width * height) / 42000), 30);
        const entities: TechEntity[] = [];
        const types: TechEntity['type'][] = [
            'isometric-cube',
            'orbital-ring',
            'node-cross',
            'data-bracket',
            'circuit-hex'
        ];
        const accents: TechEntity['accentColor'][] = ['amber', 'emerald', 'titanium', 'amber'];

        for (let i = 0; i < entityCount; i++) {
            entities.push({
                x: Math.random() * width,
                y: Math.random() * height,
                vx: (Math.random() - 0.5) * 0.42,
                vy: (Math.random() - 0.5) * 0.42,
                size: Math.random() * 16 + 12,
                type: types[i % types.length],
                angle: Math.random() * Math.PI * 2,
                rotationSpeed: (Math.random() - 0.5) * 0.007,
                opacity: Math.random() * 0.28 + 0.15,
                accentColor: accents[i % accents.length]
            });
        }

        const handleResize = () => {
            if (!canvas) return;
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };

        const handleMouseMove = (e: MouseEvent) => {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
            mouse.active = true;
        };

        const handleMouseLeave = () => {
            mouse.active = false;
        };

        window.addEventListener('resize', handleResize);
        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseleave', handleMouseLeave);

        const getColorRGBA = (accent: TechEntity['accentColor'], alpha: number) => {
            if (accent === 'amber') return `rgba(229, 169, 60, ${alpha})`;
            if (accent === 'emerald') return `rgba(16, 185, 129, ${alpha})`;
            return `rgba(156, 163, 175, ${alpha})`;
        };

        const drawEntityShape = (e: TechEntity) => {
            ctx.save();
            ctx.translate(e.x, e.y);
            ctx.rotate(e.angle);

            ctx.strokeStyle = getColorRGBA(e.accentColor, e.opacity);
            ctx.lineWidth = 1.3;

            if (e.type === 'isometric-cube') {
                const s = e.size * 0.7;
                ctx.beginPath();
                ctx.moveTo(0, -s);
                ctx.lineTo(s * 0.866, -s * 0.5);
                ctx.lineTo(0, 0);
                ctx.lineTo(-s * 0.866, -s * 0.5);
                ctx.closePath();
                ctx.stroke();

                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(0, s);
                ctx.moveTo(s * 0.866, -s * 0.5);
                ctx.lineTo(s * 0.866, s * 0.5);
                ctx.lineTo(0, s);
                ctx.lineTo(-s * 0.866, s * 0.5);
                ctx.lineTo(-s * 0.866, -s * 0.5);
                ctx.stroke();
            } else if (e.type === 'orbital-ring') {
                const r = e.size;
                ctx.beginPath();
                ctx.ellipse(0, 0, r, r * 0.45, 0, 0, Math.PI * 2);
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
                ctx.strokeStyle = getColorRGBA('amber', e.opacity * 1.3);
                ctx.stroke();
            } else if (e.type === 'node-cross') {
                const s = e.size * 0.8;
                ctx.beginPath();
                ctx.moveTo(-s, 0);
                ctx.lineTo(s, 0);
                ctx.moveTo(0, -s);
                ctx.lineTo(0, s);
                ctx.stroke();

                ctx.strokeRect(-s * 0.35, -s * 0.35, s * 0.7, s * 0.7);
            } else if (e.type === 'data-bracket') {
                const s = e.size * 0.75;
                ctx.beginPath();
                ctx.moveTo(-s, -s);
                ctx.lineTo(-s * 0.5, -s);
                ctx.moveTo(-s, -s);
                ctx.lineTo(-s, s);
                ctx.moveTo(-s, s);
                ctx.lineTo(-s * 0.5, s);

                ctx.moveTo(s, -s);
                ctx.lineTo(s * 0.5, -s);
                ctx.moveTo(s, -s);
                ctx.lineTo(s, s);
                ctx.moveTo(s, s);
                ctx.lineTo(s * 0.5, s);
                ctx.stroke();
            } else if (e.type === 'circuit-hex') {
                const r = e.size * 0.8;
                ctx.beginPath();
                for (let i = 0; i < 6; i++) {
                    const ang = (i * Math.PI) / 3;
                    const hx = Math.cos(ang) * r;
                    const hy = Math.sin(ang) * r;
                    if (i === 0) ctx.moveTo(hx, hy);
                    else ctx.lineTo(hx, hy);
                }
                ctx.closePath();
                ctx.stroke();
            }

            ctx.restore();
        };

        const render = () => {
            ctx.clearRect(0, 0, width, height);

            // 1. Ultra-precise Machined Dark Engineering Grid
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.032)';
            ctx.lineWidth = 1;

            const gridSize = 32;
            for (let x = 0; x < width; x += gridSize) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, height);
                ctx.stroke();
            }
            for (let y = 0; y < height; y += gridSize) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(width, y);
                ctx.stroke();
            }

            // 2. Dynamic Entities & Distributed Network Traces
            for (let i = 0; i < entities.length; i++) {
                const e = entities[i];

                e.x += e.vx;
                e.y += e.vy;
                e.angle += e.rotationSpeed;

                if (e.x < -40) e.x = width + 40;
                if (e.x > width + 40) e.x = -40;
                if (e.y < -40) e.y = height + 40;
                if (e.y > height + 40) e.y = -40;

                for (let j = i + 1; j < entities.length; j++) {
                    const other = entities[j];
                    const dx = e.x - other.x;
                    const dy = e.y - other.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist < 165) {
                        const alpha = (1 - dist / 165) * 0.16;
                        ctx.strokeStyle = `rgba(229, 169, 60, ${alpha})`;
                        ctx.lineWidth = 1;
                        ctx.beginPath();
                        ctx.moveTo(e.x, e.y);
                        ctx.lineTo(other.x, other.y);
                        ctx.stroke();
                    }
                }

                if (mouse.active) {
                    const mdx = e.x - mouse.x;
                    const mdy = e.y - mouse.y;
                    const mDist = Math.hypot(mdx, mdy);
                    if (mDist < 190) {
                        const mAlpha = (1 - mDist / 190) * 0.32;
                        ctx.strokeStyle = `rgba(229, 169, 60, ${mAlpha})`;
                        ctx.lineWidth = 1.2;
                        ctx.beginPath();
                        ctx.moveTo(e.x, e.y);
                        ctx.lineTo(mouse.x, mouse.y);
                        ctx.stroke();
                    }
                }

                drawEntityShape(e);
            }

            // 3. Cursor Coordinate Reticle
            if (mouse.active) {
                ctx.strokeStyle = 'rgba(229, 169, 60, 0.28)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(mouse.x - 14, mouse.y);
                ctx.lineTo(mouse.x + 14, mouse.y);
                ctx.moveTo(mouse.x, mouse.y - 14);
                ctx.lineTo(mouse.x, mouse.y + 14);
                ctx.stroke();
            }

            animationFrameId = requestAnimationFrame(render);
        };

        render();

        return () => {
            cancelAnimationFrame(animationFrameId);
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseleave', handleMouseLeave);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="fixed inset-0 pointer-events-none z-0"
            style={{ width: '100%', height: '100%' }}
        />
    );
};
