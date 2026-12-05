import { ReactNode, useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { PageProps } from '@/types';
import Navbar from '@/Components/Navbar';
import Footer from '@/Components/Footer';
import FloatingActions from '@/Components/FloatingActions';
import OnboardingModal from '@/Components/OnboardingModal';
import { AlertCircle, CheckCircle2, X } from '@/Components/Icons';

interface PublicLayoutProps {
    children: ReactNode;
}

export default function PublicLayout({ children }: PublicLayoutProps) {
    const { props } = usePage<PageProps>();
    const [progress, setProgress] = useState(0);
    const [flashMsg, setFlashMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

    useEffect(() => {
        if (props.flash?.success) {
            setFlashMsg({ type: 'success', text: props.flash.success });
        } else if (props.flash?.error) {
            setFlashMsg({ type: 'error', text: props.flash.error });
        }
    }, [props.flash]);

    useEffect(() => {
        const onToast = (e: Event) => {
            const detail = (e as CustomEvent<{ type: 'success' | 'error'; text: string }>).detail;
            if (detail?.text) {
                setFlashMsg({ type: detail.type || 'success', text: detail.text });
            }
        };
        window.addEventListener('fktp:toast', onToast);
        return () => window.removeEventListener('fktp:toast', onToast);
    }, []);

    useEffect(() => {
        if (!flashMsg) return;
        const timer = window.setTimeout(() => setFlashMsg(null), 5500);
        return () => window.clearTimeout(timer);
    }, [flashMsg]);

    useEffect(() => {
        const handleScroll = () => {
            const winScroll = document.documentElement.scrollTop;
            const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            if (height > 0) {
                setProgress((winScroll / height) * 100);
            }
        };

        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <div className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--text)] font-sans antialiased">
            {/* Top Reading Progress Hairline */}
            <div
                className="fixed top-0 left-0 h-[2px] bg-[var(--btn-primary)] z-50 transition-all duration-150"
                style={{ width: `${progress}%` }}
                aria-hidden="true"
            />

            {/* Sticky Top Header */}
            <Navbar />

            {/* Flash Notification Toast */}
            {flashMsg && (
                <div className="toast-enter fixed top-20 right-4 sm:right-6 z-[9990] w-[calc(100%-2rem)] max-w-md">
                    <div
                        role="status"
                        aria-live="polite"
                        className={`p-4 rounded-[4px] border bg-[var(--surface)] flex items-start gap-3 shadow-lg ${
                            flashMsg.type === 'success'
                                ? 'border-[var(--accent)] text-[var(--text)]'
                                : 'border-red-600 text-[var(--text)]'
                        }`}
                    >
                        {flashMsg.type === 'success' ? (
                            <CheckCircle2 size={18} className="text-[var(--accent)] mt-0.5" />
                        ) : (
                            <AlertCircle size={18} className="text-red-600 mt-0.5" />
                        )}
                        <div className="flex-1 text-sm leading-relaxed">
                            {flashMsg.text}
                        </div>
                        <button
                            type="button"
                            onClick={() => setFlashMsg(null)}
                            aria-label="Tutup notifikasi"
                            className="text-[var(--text-secondary)] hover:text-[var(--text)]"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* Full-Width Main Content */}
            <div className="flex-1 flex flex-col min-w-0">
                <main className="w-full flex-1 min-w-0">
                    {children}
                </main>

                <Footer />
            </div>

            <FloatingActions />
            <OnboardingModal />
        </div>
    );
}
