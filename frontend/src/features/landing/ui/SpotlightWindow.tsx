import React, { useRef } from 'react';
import {
    motion,
    useMotionTemplate,
    useMotionValue,
    useReducedMotion,
    useSpring,
} from 'framer-motion';

interface SpotlightCardProps {
    children: React.ReactNode;
    className?: string;
    tiltDegrees?: number;
    accentColor?: 'cyan' | 'emerald';
}

export const SpotlightCard: React.FC<SpotlightCardProps> = ({
    children,
    className = '',
    tiltDegrees = 4,
    accentColor = 'cyan',
}) => {
    const reduceMotion = useReducedMotion();
    const cardRef = useRef<HTMLDivElement | null>(null);

    const mouseX = useMotionValue(-400);
    const mouseY = useMotionValue(-400);

    const rawRotateX = useMotionValue(0);
    const rawRotateY = useMotionValue(0);

    const rotateX = useSpring(rawRotateX, { stiffness: 240, damping: 26, mass: 0.6 });
    const rotateY = useSpring(rawRotateY, { stiffness: 240, damping: 26, mass: 0.6 });

    const glowRgb = accentColor === 'emerald' ? '52, 211, 153' : '103, 232, 249';

    const borderBackground = useMotionTemplate`radial-gradient(380px circle at ${mouseX}px ${mouseY}px, rgba(${glowRgb}, 0.55), rgba(255, 255, 255, 0.08) 45%, transparent 75%)`;
    const surfaceSheen = useMotionTemplate`radial-gradient(520px circle at ${mouseX}px ${mouseY}px, rgba(${glowRgb}, 0.09), transparent 70%)`;

    const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
        const element = cardRef.current;
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const localX = event.clientX - rect.left;
        const localY = event.clientY - rect.top;
        mouseX.set(localX);
        mouseY.set(localY);

        if (!reduceMotion && tiltDegrees > 0) {
            const normX = (localX / rect.width - 0.5) * 2;
            const normY = (localY / rect.height - 0.5) * 2;
            rawRotateX.set(-normY * tiltDegrees);
            rawRotateY.set(normX * tiltDegrees);
        }
    };

    const handleMouseLeave = () => {
        mouseX.set(-400);
        mouseY.set(-400);
        rawRotateX.set(0);
        rawRotateY.set(0);
    };

    return (
        <motion.div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={
                reduceMotion || tiltDegrees === 0
                    ? undefined
                    : {
                          rotateX,
                          rotateY,
                          transformPerspective: 1200,
                          transformStyle: 'preserve-3d',
                      }
            }
            className={`group relative rounded-[1.75rem] p-[1px] transition-shadow duration-500 shadow-[0_32px_90px_rgba(0,0,0,0.55)] ${className}`}
        >
            <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[1.75rem] opacity-90 transition-opacity duration-300"
                style={{ background: borderBackground }}
            />
            <div className="relative h-full overflow-hidden rounded-[calc(1.75rem-1px)] border border-white/10 bg-[#080d18]/95 backdrop-blur-2xl">
                <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{ background: surfaceSheen }}
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white/25 to-transparent"
                />
                <div className="relative z-10 h-full">{children}</div>
            </div>
        </motion.div>
    );
};

interface SpotlightWindowProps {
    label: string;
    statusText?: string;
    accentColor?: 'cyan' | 'emerald';
    tiltDegrees?: number;
    headerAction?: React.ReactNode;
    children: React.ReactNode;
}

export const SpotlightWindow: React.FC<SpotlightWindowProps> = ({
    label,
    statusText = 'En línea',
    accentColor = 'cyan',
    tiltDegrees = 4,
    headerAction,
    children,
}) => {
    return (
        <SpotlightCard tiltDegrees={tiltDegrees} accentColor={accentColor}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-white/[0.02] px-5 py-3.5">
                <div className="flex items-center gap-3">
                    <div className="flex gap-1.5" aria-hidden="true">
                        <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                        <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                        <span className="h-2.5 w-2.5 rounded-full bg-white/10" />
                    </div>
                    <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                        {label}
                    </span>
                </div>
                <div className="flex items-center gap-3">
                    {headerAction}
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                        <span
                            className={`h-2 w-2 rounded-full ${
                                accentColor === 'emerald'
                                    ? 'bg-emerald-400 shadow-[0_0_12px_#34d399]'
                                    : 'bg-cyan-300 shadow-[0_0_12px_#67e8f9]'
                            }`}
                        />
                        <span className="sr-only sm:not-sr-only">{statusText}</span>
                    </span>
                </div>
            </div>
            {children}
        </SpotlightCard>
    );
};
