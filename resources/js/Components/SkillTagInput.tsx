import { KeyboardEvent, useMemo, useRef, useState } from 'react';
import { X } from '@/Components/Icons';

const DEFAULT_SUGGESTIONS = [
    'Laravel',
    'React',
    'TypeScript',
    'Tailwind CSS',
    'Python',
    'UI/UX Design',
    'Figma',
    'IoT & Arduino',
    'Mikrotik & Jaringan',
    'Cybersecurity',
    'Cloud Computing',
    'Public Speaking',
    'Desain Grafis',
    'Video Editing',
    'Fotografi',
    'Copywriting',
    'Database MySQL',
    'Mobile Flutter',
    'Robotika',
    'Elektronika',
];

interface SkillTagInputProps {
    id?: string;
    value: string;
    onChange: (csv: string) => void;
    minTags?: number;
    maxTags?: number;
    suggestions?: string[];
    placeholder?: string;
    hasError?: boolean;
}

export default function SkillTagInput({
    id,
    value,
    onChange,
    minTags = 0,
    maxTags = 5,
    suggestions = DEFAULT_SUGGESTIONS,
    placeholder = 'Ketik keahlian lalu tekan Enter...',
    hasError = false,
}: SkillTagInputProps) {
    const [inputValue, setInputValue] = useState('');
    const [open, setOpen] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const tags = useMemo(
        () =>
            value
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean),
        [value],
    );

    const filteredSuggestions = useMemo(() => {
        const q = inputValue.trim().toLowerCase();
        const existingLower = new Set(tags.map((t) => t.toLowerCase()));
        return suggestions
            .filter((s) => !existingLower.has(s.toLowerCase()))
            .filter((s) => (q === '' ? true : s.toLowerCase().includes(q)))
            .slice(0, 6);
    }, [inputValue, tags, suggestions]);

    const addTag = (raw: string) => {
        const clean = raw.trim().replace(/,+$/, '').trim();
        if (!clean) return;
        if (tags.length >= maxTags) return;
        if (tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
            setInputValue('');
            return;
        }
        onChange([...tags, clean].join(', '));
        setInputValue('');
    };

    const removeTag = (index: number) => {
        const next = tags.filter((_, i) => i !== index);
        onChange(next.join(', '));
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addTag(inputValue);
        } else if (e.key === 'Backspace' && inputValue === '' && tags.length > 0) {
            removeTag(tags.length - 1);
        } else if (e.key === 'Escape') {
            setOpen(false);
        }
    };

    return (
        <div className="relative">
            <div
                onClick={() => inputRef.current?.focus()}
                className={`min-h-[46px] px-3 py-2 rounded-[4px] bg-[var(--bg)] border transition-colors flex flex-wrap items-center gap-1.5 cursor-text ${
                    hasError
                        ? 'border-red-500 focus-within:border-red-500'
                        : 'border-[var(--border)] focus-within:border-[var(--btn-primary)]'
                }`}
            >
                {tags.map((tag, idx) => (
                    <span
                        key={`${tag}-${idx}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] text-xs font-medium text-[var(--text)]"
                    >
                        <span>{tag}</span>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                removeTag(idx);
                            }}
                            aria-label={`Hapus keahlian ${tag}`}
                            className="text-[var(--text-secondary)] hover:text-red-500 transition-colors"
                        >
                            <X size={12} />
                        </button>
                    </span>
                ))}

                {tags.length < maxTags && (
                    <input
                        ref={inputRef}
                        id={id}
                        type="text"
                        value={inputValue}
                        onFocus={() => setOpen(true)}
                        onBlur={() => setTimeout(() => setOpen(false), 150)}
                        onChange={(e) => {
                            setInputValue(e.target.value);
                            setOpen(true);
                        }}
                        onKeyDown={handleKeyDown}
                        placeholder={tags.length === 0 ? placeholder : 'Tambah lagi...'}
                        className="flex-1 min-w-[140px] bg-transparent border-0 p-0.5 text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:ring-0 focus:outline-none"
                    />
                )}
            </div>

            {open && tags.length < maxTags && filteredSuggestions.length > 0 && (
                <div
                    role="listbox"
                    aria-label="Saran keahlian"
                    className="absolute left-0 right-0 mt-1 z-30 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] shadow-lg p-1.5 flex flex-wrap gap-1.5"
                >
                    <span className="w-full px-1.5 pt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                        Saran Keahlian (klik untuk tambah)
                    </span>
                    {filteredSuggestions.map((item) => (
                        <button
                            key={item}
                            type="button"
                            onMouseDown={(e) => {
                                e.preventDefault();
                                addTag(item);
                            }}
                            className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)] hover:text-[var(--btn-primary)] text-xs text-[var(--text)] transition-colors"
                        >
                            + {item}
                        </button>
                    ))}
                </div>
            )}

            <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span>
                    Tekan <kbd className="px-1 py-0.5 rounded border border-[var(--border)] bg-[var(--surface-alt)] text-[10px]">Enter</kbd> atau pilih saran.
                </span>
                <span
                    className={
                        tags.length < minTags || tags.length > maxTags
                            ? 'text-amber-600 dark:text-amber-400 font-semibold'
                            : 'text-[var(--accent)] font-semibold'
                    }
                >
                    {tags.length}/{maxTags} keahlian
                </span>
            </div>
        </div>
    );
}
