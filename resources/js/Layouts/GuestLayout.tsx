import { Link } from '@inertiajs/react';
import { PropsWithChildren } from 'react';
import ThemeToggle from '@/Components/ThemeToggle';

export default function Guest({ children }: PropsWithChildren) {
    return (
        <div className="flex min-h-screen flex-col items-center bg-[var(--bg)] text-[var(--text)] px-4 py-8 sm:justify-center">
            <div className="w-full max-w-md flex items-center justify-between mb-6">
                <Link href="/" className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-[4px] bg-[#0A1128] border border-[#1F2B52] text-[#39FF88] font-mono text-xs font-bold flex items-center justify-center">
                        FK
                    </div>
                    <span className="font-serif text-xl font-semibold text-[var(--text)]">
                        FKTP Bandung
                    </span>
                </Link>
                <ThemeToggle variant="icon" />
            </div>

            <div className="w-full max-w-md overflow-hidden bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6 sm:p-8">
                {children}
            </div>
        </div>
    );
}
