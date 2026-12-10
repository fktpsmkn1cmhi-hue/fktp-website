import { useEffect, useRef, useState } from 'react';

interface ProtectedPortfolioCanvasProps {
    src: string;
    alt: string;
    viewerLabel: string;
    compact?: boolean;
    className?: string;
    maxHeightClass?: string;
}

const COLS = 4;
const ROWS = 3;

export function useSilentBlackout(): boolean {
    const [blackout, setBlackout] = useState<boolean>(() => {
        if (typeof document === 'undefined') return false;
        return document.hidden || !document.hasFocus();
    });

    useEffect(() => {
        let keyHoldTimer: number | null = null;

        const isDevToolsOpen = () => {
            const wDiff = Math.abs(window.outerWidth - window.innerWidth);
            const hDiff = Math.abs(window.outerHeight - window.innerHeight);
            return wDiff > 200 || hDiff > 200;
        };

        const engage = () => {
            setBlackout(true);
        };

        const tryRelease = () => {
            if (!document.hidden && document.hasFocus() && !isDevToolsOpen()) {
                setBlackout(false);
            }
        };

        const onVisibility = () => {
            if (document.hidden) {
                engage();
            } else {
                tryRelease();
            }
        };

        const onMouseLeave = () => {
            engage();
        };

        const onMouseEnter = () => {
            tryRelease();
        };

        const onKeyDown = (e: KeyboardEvent) => {
            const key = e.key.toLowerCase();
            const isCtrl = e.ctrlKey || e.metaKey;
            const isCaptureShortcut =
                key === 'f12' ||
                key === 'printscreen' ||
                key === 'snapshot' ||
                (isCtrl && (key === 's' || key === 'p' || key === 'u')) ||
                (isCtrl && e.shiftKey && (key === 'i' || key === 'j' || key === 'c' || key === 's')) ||
                (e.metaKey && e.shiftKey);

            if (isCaptureShortcut) {
                e.preventDefault();
                e.stopPropagation();
                engage();
                if (keyHoldTimer) window.clearTimeout(keyHoldTimer);
                keyHoldTimer = window.setTimeout(() => {
                    tryRelease();
                }, 3000);
            }
        };

        const onKeyUp = (e: KeyboardEvent) => {
            const key = e.key.toLowerCase();
            if (key === 'printscreen' || key === 'snapshot') {
                engage();
                if (keyHoldTimer) window.clearTimeout(keyHoldTimer);
                keyHoldTimer = window.setTimeout(() => {
                    tryRelease();
                }, 3000);
            }
        };

        // Polling cepat menangkap split-screen / OS overlay (Snipping Tool, Game Bar, OBS focus)
        const focusPoller = window.setInterval(() => {
            if (document.hidden || !document.hasFocus() || isDevToolsOpen()) {
                setBlackout(true);
            }
        }, 250);

        window.addEventListener('blur', engage);
        window.addEventListener('focus', tryRelease);
        document.addEventListener('visibilitychange', onVisibility);
        document.documentElement.addEventListener('mouseleave', onMouseLeave);
        document.documentElement.addEventListener('mouseenter', onMouseEnter);
        window.addEventListener('keydown', onKeyDown, true);
        window.addEventListener('keyup', onKeyUp, true);

        return () => {
            if (keyHoldTimer) window.clearTimeout(keyHoldTimer);
            window.clearInterval(focusPoller);
            window.removeEventListener('blur', engage);
            window.removeEventListener('focus', tryRelease);
            document.removeEventListener('visibilitychange', onVisibility);
            document.documentElement.removeEventListener('mouseleave', onMouseLeave);
            document.documentElement.removeEventListener('mouseenter', onMouseEnter);
            window.removeEventListener('keydown', onKeyDown, true);
            window.removeEventListener('keyup', onKeyUp, true);
        };
    }, []);

    return blackout;
}

/**
 * Overlay layar hitam pekat tanpa teks saat pengguna keluar dari web / split screen tidak fokus.
 */
export function PortfolioBlackoutShield({ active = true }: { active?: boolean }) {
    const blackout = useSilentBlackout();

    if (!active || !blackout) {
        return null;
    }

    return (
        <div
            aria-hidden="true"
            className="fixed inset-0 z-[99999] bg-black pointer-events-auto select-none"
        />
    );
}

export default function ProtectedPortfolioCanvas({
    src,
    alt,
    viewerLabel,
    compact = false,
    className = '',
    maxHeightClass = '',
}: ProtectedPortfolioCanvasProps) {
    const tileRefs = useRef<(HTMLCanvasElement | null)[]>([]);
    const [loading, setLoading] = useState(true);
    const [failed, setFailed] = useState(false);
    const [aspectRatio, setAspectRatio] = useState<number>(16 / 10);
    const [timestamp, setTimestamp] = useState<string>(() => new Date().toLocaleString('id-ID'));
    const blackout = useSilentBlackout();

    useEffect(() => {
        const timer = window.setInterval(() => {
            setTimestamp(new Date().toLocaleString('id-ID'));
        }, 15000);
        return () => window.clearInterval(timer);
    }, []);

    // Fetch short-lived token image as blob & paint across tiled <canvas> pieces (no <img> tag!)
    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setFailed(false);

        const loadAndDraw = async () => {
            try {
                const res = await fetch(src, { credentials: 'same-origin', cache: 'no-store' });
                if (!res.ok) throw new Error('Token kedaluwarsa atau akses ditolak');
                const blob = await res.blob();
                const objUrl = URL.createObjectURL(blob);

                const img = new Image();
                img.onload = () => {
                    URL.revokeObjectURL(objUrl);
                    if (cancelled) return;

                    const natW = img.naturalWidth || 800;
                    const natH = img.naturalHeight || 500;
                    setAspectRatio(natW / natH);

                    const tileW = natW / COLS;
                    const tileH = natH / ROWS;

                    for (let r = 0; r < ROWS; r++) {
                        for (let c = 0; c < COLS; c++) {
                            const idx = r * COLS + c;
                            const canvas = tileRefs.current[idx];
                            if (!canvas) continue;
                            canvas.width = Math.max(1, Math.ceil(tileW));
                            canvas.height = Math.max(1, Math.ceil(tileH));
                            const ctx = canvas.getContext('2d');
                            if (!ctx) continue;
                            ctx.clearRect(0, 0, canvas.width, canvas.height);
                            ctx.drawImage(
                                img,
                                c * tileW,
                                r * tileH,
                                tileW,
                                tileH,
                                0,
                                0,
                                canvas.width,
                                canvas.height,
                            );
                        }
                    }

                    setLoading(false);
                };
                img.onerror = () => {
                    URL.revokeObjectURL(objUrl);
                    if (!cancelled) {
                        setFailed(true);
                        setLoading(false);
                    }
                };
                img.src = objUrl;
            } catch {
                if (!cancelled) {
                    setFailed(true);
                    setLoading(false);
                }
            }
        };

        loadAndDraw();
        return () => {
            cancelled = true;
        };
    }, [src]);

    const dynamicStamp = `${viewerLabel} • ${timestamp}`;

    return (
        <div
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            onCopy={(e) => e.preventDefault()}
            aria-label={alt}
            className={`protected-portfolio-area relative overflow-hidden select-none bg-black ${maxHeightClass} ${className}`}
            style={{
                aspectRatio: compact ? undefined : String(aspectRatio),
                WebkitUserSelect: 'none',
                userSelect: 'none',
                WebkitTouchCallout: 'none',
            }}
        >
            {/* Tiled <canvas> grid (replaces <img>) */}
            <div
                className={`w-full h-full grid ${blackout ? 'opacity-0 invisible' : ''}`}
                style={{
                    gridTemplateColumns: `repeat(${COLS}, 1fr)`,
                    gridTemplateRows: `repeat(${ROWS}, 1fr)`,
                }}
            >
                {Array.from({ length: COLS * ROWS }).map((_, idx) => (
                    <canvas
                        key={idx}
                        ref={(el) => {
                            tileRefs.current[idx] = el;
                        }}
                        className="w-full h-full block pointer-events-none"
                    />
                ))}
            </div>

            {/* Dynamic Moving Visitor Trace Watermark Overlay */}
            {!failed && !loading && !blackout && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden flex flex-col justify-around opacity-20"
                >
                    <div className="dynamic-watermark-drift grid grid-cols-2 gap-y-8 gap-x-6 px-4">
                        {Array.from({ length: compact ? 4 : 8 }).map((_, i) => (
                            <span
                                key={i}
                                className="text-[10px] sm:text-xs font-mono font-semibold text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] whitespace-nowrap truncate"
                            >
                                {dynamicStamp}
                            </span>
                        ))}
                    </div>
                </div>
            )}

            {/* Loading State */}
            {loading && !blackout && (
                <div className="absolute inset-0 flex items-center justify-center bg-[var(--surface-alt)] text-xs text-[var(--text-secondary)] animate-pulse">
                    Memuat...
                </div>
            )}

            {/* Failure / Expired State */}
            {failed && !loading && !blackout && (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-black p-4 text-center text-xs text-[var(--text-secondary)]">
                    <span>Muat ulang halaman untuk menampilkan karya.</span>
                </div>
            )}

            {/* Silent Blackout Mask (Solid Black, No Text) */}
            {blackout && <div aria-hidden="true" className="absolute inset-0 z-50 bg-black" />}
        </div>
    );
}
