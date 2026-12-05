import { useEffect, useState } from 'react';
import { Moon, Sun } from '@/Components/Icons';

interface ThemeToggleProps {
    variant?: 'pill' | 'icon' | 'sidebar' | 'rail';
    className?: string;
}

export default function ThemeToggle({ variant = 'icon', className = '' }: ThemeToggleProps) {
    const [isDark, setIsDark] = useState<boolean>(false);
    const [mounted, setMounted] = useState<boolean>(false);

    useEffect(() => {
        setMounted(true);
        const checkTheme = () => {
            const hasDarkClass = document.documentElement.classList.contains('dark');
            setIsDark(hasDarkClass);
        };

        checkTheme();

        const handleThemeChange = (e: Event) => {
            const customEvent = e as CustomEvent<string>;
            if (customEvent.detail) {
                setIsDark(customEvent.detail === 'dark');
            } else {
                checkTheme();
            }
        };

        window.addEventListener('fktp-theme-change', handleThemeChange);
        window.addEventListener('storage', checkTheme);

        return () => {
            window.removeEventListener('fktp-theme-change', handleThemeChange);
            window.removeEventListener('storage', checkTheme);
        };
    }, []);

    const toggleTheme = () => {
        const nextState = !isDark;
        setIsDark(nextState);

        if (nextState) {
            document.documentElement.classList.add('dark');
            localStorage.setItem('fktp_theme', 'dark');
            window.dispatchEvent(new CustomEvent('fktp-theme-change', { detail: 'dark' }));
        } else {
            document.documentElement.classList.remove('dark');
            localStorage.setItem('fktp_theme', 'light');
            window.dispatchEvent(new CustomEvent('fktp-theme-change', { detail: 'light' }));
        }
    };

    if (!mounted) {
        return <div className={`w-9 h-9 rounded-[4px] opacity-0 ${className}`} aria-hidden="true" />;
    }

    if (variant === 'sidebar') {
        return (
            <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={isDark}
                className={`w-full py-2.5 px-4 rounded-[4px] flex items-center justify-between border transition-colors duration-200 ${
                    isDark
                        ? 'bg-[#070D1F] hover:bg-[#131F42] text-[#EDF1FA] border-[#1F2B52]'
                        : 'bg-[var(--bg)] hover:bg-[var(--surface-alt)] text-[var(--text)] border-[var(--border)]'
                } ${className}`}
                title={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
                aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
            >
                <span className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.08em]">
                    {isDark ? <Sun size={16} className="text-[#39FF88]" /> : <Moon size={16} className="text-[var(--btn-primary)]" />}
                    <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                </span>
                <span
                    className={`w-8 h-4 rounded-[2px] p-0.5 flex items-center border transition-colors ${
                        isDark
                            ? 'bg-[#39FF88] border-[#39FF88] justify-end'
                            : 'bg-[var(--surface)] border-[var(--border)] justify-start'
                    }`}
                >
                    <span className={`w-2.5 h-2.5 rounded-[2px] ${isDark ? 'bg-[#070D1F]' : 'bg-[var(--btn-primary)]'}`} />
                </span>
            </button>
        );
    }

    if (variant === 'rail' || variant === 'pill') {
        return (
            <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={isDark}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)] text-[var(--text)] transition-colors duration-200 ${className}`}
                title={isDark ? 'Aktifkan Tema Terang' : 'Aktifkan Tema Gelap'}
                aria-label={isDark ? 'Aktifkan Tema Terang' : 'Aktifkan Tema Gelap'}
            >
                <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em]">
                    {isDark ? <Sun size={15} className="text-[#39FF88]" /> : <Moon size={15} className="text-[#1E3A8A]" />}
                    <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
                </span>
                <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                    {isDark ? 'DARK' : 'LIGHT'}
                </span>
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={isDark}
            className={`w-9 h-9 rounded-[4px] flex items-center justify-center border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--btn-primary)] text-[var(--text)] transition-colors duration-200 ${className}`}
            title={isDark ? 'Ganti ke Mode Terang (Light Mode)' : 'Ganti ke Mode Gelap (Dark Mode)'}
            aria-label={isDark ? 'Ganti ke Mode Terang' : 'Ganti ke Mode Gelap'}
        >
            {isDark ? <Sun size={17} className="text-[#39FF88]" /> : <Moon size={17} className="text-[#1E3A8A]" />}
        </button>
    );
}
