import { useEffect, useRef, useState } from 'react';

interface CountUpNumberProps {
    target: number;
    suffix?: string;
    durationMs?: number;
    className?: string;
}

export default function CountUpNumber({
    target,
    suffix = '',
    durationMs = 700,
    className = '',
}: CountUpNumberProps) {
    const ref = useRef<HTMLSpanElement>(null);
    const [display, setDisplay] = useState(target);
    const hasAnimated = useRef(false);

    useEffect(() => {
        if (typeof window === 'undefined') {
            setDisplay(target);
            return;
        }

        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (reduced || !('IntersectionObserver' in window) || target <= 0) {
            setDisplay(target);
            return;
        }

        const el = ref.current;
        if (!el) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting && !hasAnimated.current) {
                    hasAnimated.current = true;
                    const start = performance.now();

                    const step = (now: number) => {
                        const elapsed = now - start;
                        const progress = Math.min(elapsed / durationMs, 1);
                        const eased = 1 - Math.pow(1 - progress, 3);
                        setDisplay(Math.round(eased * target));
                        if (progress < 1) {
                            requestAnimationFrame(step);
                        } else {
                            setDisplay(target);
                        }
                    };

                    setDisplay(0);
                    requestAnimationFrame(step);
                    observer.unobserve(el);
                }
            },
            { threshold: 0.25 },
        );

        observer.observe(el);
        return () => observer.disconnect();
    }, [target, durationMs]);

    return (
        <span ref={ref} className={className}>
            {display}
            {suffix ? ` ${suffix}` : ''}
        </span>
    );
}
