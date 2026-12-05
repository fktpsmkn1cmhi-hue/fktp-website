import { useEffect, useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import {
    ChevronRight,
    GraduationCap,
    Home as HomeIcon,
    X,
} from '@/Components/Icons';

interface MentorItem {
    id: number;
    name: string;
    avatar_url?: string | null;
    jabatan: string;
    bio: string;
    keahlian_list: string[];
}

function getInitials(name: string): string {
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

export default function MentorPublikIndex({ mentors = [] }: { mentors?: MentorItem[] }) {
    const [selectedMentor, setSelectedMentor] = useState<MentorItem | null>(null);

    useEffect(() => {
        if (!selectedMentor) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setSelectedMentor(null);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = prev;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [selectedMentor]);

    return (
        <PublicLayout>
            <Head title="Mentor & Pembina - FKTP SMKN 1 Cimahi" />

            {/* Header */}
            <section className="bg-[var(--surface)] border-b border-[var(--border)] py-12 lg:py-16">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <nav
                        aria-label="Breadcrumb"
                        className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-6"
                    >
                        <Link
                            href={route('home')}
                            className="hover:text-[var(--btn-primary)] transition-colors inline-flex items-center gap-1.5"
                        >
                            <HomeIcon size={13} />
                            <span>Beranda</span>
                        </Link>
                        <ChevronRight size={13} />
                        <span className="text-[var(--text)]">Mentor</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                        <div className="lg:col-span-8 space-y-3">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)] block">
                                Dewan Pembina &amp; Mentor Industri
                            </span>
                            <h1 className="font-serif text-[36px] sm:text-[52px] font-semibold text-[var(--text)] leading-[1.06]">
                                Mentor &amp; Pembina FKTP
                            </h1>
                        </div>
                        <div className="lg:col-span-4">
                            <p className="text-[15px] text-[var(--text-secondary)] leading-[1.7]">
                                Jajaran pembina, guru, dan alumni praktisi yang membimbing kurikulum, riset, serta pengembangan talenta FKTP SMKN 1 Cimahi.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Mentor Grid */}
            <section className="py-12 lg:py-16 bg-[var(--bg)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    {mentors.length === 0 ? (
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-12 text-center max-w-xl mx-auto space-y-3">
                            <div className="w-14 h-14 mx-auto rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)]">
                                <GraduationCap size={26} />
                            </div>
                            <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                Belum Ada Data Mentor
                            </h2>
                            <p className="text-sm text-[var(--text-secondary)]">
                                Profil singkat mentor dan pembina FKTP akan ditampilkan di halaman ini setelah didaftarkan oleh Admin.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {mentors.map((mentor) => {
                                const visibleSkills = mentor.keahlian_list.slice(0, 3);
                                const extraCount = Math.max(0, mentor.keahlian_list.length - 3);

                                return (
                                    <article
                                        key={mentor.id}
                                        className="bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden flex flex-col h-full hover:border-[var(--btn-primary)] transition-colors shadow-xs"
                                    >
                                        <div className="h-1.5 w-full bg-[#1D4ED8] dark:bg-[#38BDF8]" />

                                        <div className="p-5 flex flex-col items-center text-center flex-1">
                                            <div className="w-36 aspect-[4/5] rounded-[6px] overflow-hidden border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center mb-4 shrink-0">
                                                {mentor.avatar_url ? (
                                                    <img
                                                        src={mentor.avatar_url}
                                                        alt={mentor.name}
                                                        className="w-full h-full object-cover object-top"
                                                        loading="lazy"
                                                    />
                                                ) : (
                                                    <span className="font-serif text-3xl font-semibold text-[var(--btn-primary)]">
                                                        {getInitials(mentor.name)}
                                                    </span>
                                                )}
                                            </div>

                                            <h2 className="font-serif text-xl font-semibold text-[var(--text)] leading-snug line-clamp-2">
                                                {mentor.name}
                                            </h2>

                                            <div className="mt-2">
                                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] border border-[#1D4ED8]/40 bg-[#1D4ED8]/15 text-[#1D4ED8] dark:border-[#38BDF8]/60 dark:bg-[#38BDF8]/20 dark:text-[#7DD3FC] text-[10px] font-semibold uppercase tracking-[0.06em]">
                                                    <GraduationCap size={12} />
                                                    <span>{mentor.jabatan}</span>
                                                </span>
                                            </div>

                                            <div className="mt-4 pt-3 border-t border-[var(--border)] w-full flex-1 flex flex-col justify-between gap-4">
                                                <div className="flex flex-wrap items-center justify-center gap-1.5">
                                                    {visibleSkills.length > 0 ? (
                                                        <>
                                                            {visibleSkills.map((sk, idx) => (
                                                                <span
                                                                    key={idx}
                                                                    className="px-2 py-0.5 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] text-[11px] font-medium text-[var(--text)]"
                                                                >
                                                                    {sk}
                                                                </span>
                                                            ))}
                                                            {extraCount > 0 && (
                                                                <span className="px-2 py-0.5 rounded-[4px] bg-[var(--btn-primary)]/10 text-[var(--btn-primary)] text-[11px] font-semibold">
                                                                    +{extraCount}
                                                                </span>
                                                            )}
                                                        </>
                                                    ) : (
                                                        <span className="text-xs text-[var(--text-secondary)] italic">
                                                            Mentor &amp; Pembina FKTP
                                                        </span>
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedMentor(mentor)}
                                                    className="w-full editorial-btn-primary py-2.5 px-4 text-xs font-semibold uppercase tracking-[0.08em] cursor-pointer"
                                                >
                                                    Lihat Profil Singkat
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* Popup Profil Singkat Mentor (Profil singkat saja) */}
            {selectedMentor && (
                <div
                    className="fixed inset-0 z-[9999] bg-[#0A1128]/75 backdrop-blur-xs flex items-center justify-center p-4"
                    onClick={() => setSelectedMentor(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Profil singkat ${selectedMentor.name}`}
                >
                    <div
                        className="relative w-full max-w-2xl max-h-[90vh] bg-[var(--surface)] border border-[var(--border)] rounded-[6px] shadow-2xl flex flex-col overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="h-1.5 w-full bg-[#1D4ED8] dark:bg-[#38BDF8] shrink-0" />

                        <button
                            type="button"
                            onClick={() => setSelectedMentor(null)}
                            aria-label="Tutup profil mentor"
                            className="absolute top-4 right-4 z-10 w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] flex items-center justify-center cursor-pointer"
                        >
                            <X size={16} />
                        </button>

                        <div className="flex-1 overflow-y-auto p-6 sm:p-8 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent]">
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                                <div className="md:col-span-5 flex flex-col items-center text-center space-y-3 md:border-r md:border-[var(--border)] md:pr-6">
                                    <div className="w-40 aspect-[4/5] rounded-[6px] overflow-hidden border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center">
                                        {selectedMentor.avatar_url ? (
                                            <img
                                                src={selectedMentor.avatar_url}
                                                alt={selectedMentor.name}
                                                className="w-full h-full object-cover object-top"
                                            />
                                        ) : (
                                            <span className="font-serif text-3xl font-semibold text-[var(--btn-primary)]">
                                                {getInitials(selectedMentor.name)}
                                            </span>
                                        )}
                                    </div>
                                    <div className="space-y-1.5">
                                        <h3 className="font-serif text-2xl font-semibold text-[var(--text)] leading-tight">
                                            {selectedMentor.name}
                                        </h3>
                                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] border border-[#1D4ED8]/40 bg-[#1D4ED8]/15 text-[#1D4ED8] dark:border-[#38BDF8]/60 dark:bg-[#38BDF8]/20 dark:text-[#7DD3FC] text-[10px] font-semibold uppercase tracking-[0.06em]">
                                            <GraduationCap size={12} />
                                            <span>{selectedMentor.jabatan}</span>
                                        </span>
                                    </div>
                                </div>

                                <div className="md:col-span-7 space-y-5">
                                    <div className="space-y-1.5">
                                        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                            Profil Singkat
                                        </div>
                                        <p className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-line">
                                            {selectedMentor.bio || 'Mentor & Pembina aktif FKTP SMKN 1 Cimahi.'}
                                        </p>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                            Bidang Keahlian
                                        </div>
                                        {selectedMentor.keahlian_list.length > 0 ? (
                                            <div className="flex flex-wrap gap-2">
                                                {selectedMentor.keahlian_list.map((sk, idx) => (
                                                    <span
                                                        key={idx}
                                                        className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-xs font-medium text-[var(--text)]"
                                                    >
                                                        {sk}
                                                    </span>
                                                ))}
                                            </div>
                                        ) : (
                                            <p className="text-sm text-[var(--text-secondary)]">-</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </PublicLayout>
    );
}
