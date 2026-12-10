import { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, FileText, Mail, X } from '@/Components/Icons';

export interface ProfilPopupMember {
    id?: number | null;
    name: string;
    avatar_url?: string | null;
    jabatan: string;
    divisi?: string | null;
    status_key?: 'anggota' | 'pengurus' | 'demisioner';
    is_demisioner?: boolean;
    kelas?: string | null;
    jurusan?: string | null;
    angkatan?: string | null;
    tanggal_lahir_label?: string | null;
    tahun_kelulusan?: number | string | null;
    can_view_detail?: boolean;
    has_email_kontak?: boolean;
    requires_login?: boolean;
    keahlian_list?: string[];
    portofolios_count?: number;
}

interface ProfilPopupModalProps {
    member: ProfilPopupMember | null;
    onClose: () => void;
    onPrev?: () => void;
    onNext?: () => void;
    currentIndex?: number;
    totalCount?: number;
}

export function getStatusVisual(statusKey?: 'anggota' | 'pengurus' | 'demisioner', jabatan?: string) {
    if (statusKey === 'demisioner') {
        return {
            topBar: 'bg-[#B91C1C] dark:bg-[#EF4444]',
            badge: 'bg-[#B91C1C]/15 text-[#B91C1C] border-[#B91C1C]/40 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5] dark:border-[#EF4444]/50',
            dot: 'bg-[#B91C1C] dark:bg-[#EF4444]',
            label: jabatan && jabatan.toLowerCase() !== 'demisioner' ? `Demisioner • ${jabatan}` : 'Demisioner',
        };
    }

    if (statusKey === 'pengurus') {
        return {
            topBar: 'bg-[#1D4ED8] dark:bg-[#38BDF8]',
            badge: 'bg-[#1D4ED8]/15 text-[#1D4ED8] border-[#1D4ED8]/40 dark:bg-[#38BDF8]/20 dark:text-[#7DD3FC] dark:border-[#38BDF8]/60',
            dot: 'bg-[#1D4ED8] dark:bg-[#38BDF8]',
            label: jabatan || 'Pengurus',
        };
    }

    return {
        topBar: 'bg-[#D97706] dark:bg-[#FBBF24]',
        badge: 'bg-[#FEF3C7] text-[#B45309] border-[#F59E0B]/50 dark:bg-[#F59E0B]/20 dark:text-[#FDE68A] dark:border-[#FBBF24]/60',
        dot: 'bg-[#D97706] dark:bg-[#FBBF24]',
        label: jabatan || 'Anggota',
    };
}

function getInitials(name: string): string {
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

export default function ProfilPopupModal({
    member,
    onClose,
    onPrev,
    onNext,
    currentIndex,
    totalCount,
}: ProfilPopupModalProps) {
    const [contactEmail, setContactEmail] = useState<string | null>(null);
    const [contactLoading, setContactLoading] = useState(false);
    const [contactError, setContactError] = useState<string | null>(null);

    useEffect(() => {
        setContactEmail(null);
        setContactError(null);
        setContactLoading(false);
    }, [member?.id]);

    const handleContactClick = async () => {
        if (!member?.id) return;
        if (contactEmail) {
            window.location.href = `mailto:${contactEmail}`;
            return;
        }
        setContactLoading(true);
        setContactError(null);
        try {
            const res = await fetch(route('profil.kontak-email', member.id), {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });
            if (!res.ok) {
                const payload = await res.json().catch(() => ({}));
                setContactError(payload.message || 'Email kontak tidak tersedia.');
                return;
            }
            const data = await res.json();
            if (data.email) {
                setContactEmail(data.email);
                window.location.href = `mailto:${data.email}`;
            }
        } catch {
            setContactError('Gagal mengambil email kontak.');
        } finally {
            setContactLoading(false);
        }
    };

    useEffect(() => {
        if (!member) return;

        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            } else if (e.key === 'ArrowLeft' && onPrev) {
                e.preventDefault();
                onPrev();
            } else if (e.key === 'ArrowRight' && onNext) {
                e.preventDefault();
                onNext();
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = prevOverflow;
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [member, onClose, onPrev, onNext]);

    if (!member) return null;

    const visual = getStatusVisual(member.status_key, member.jabatan);
    const metaLine = member.divisi
        ? `${member.divisi.toUpperCase()} • ${member.angkatan || '-'}`
        : member.angkatan || '-';
    const skills = member.keahlian_list ?? [];

    return (
        <div
            className="fixed inset-0 z-[9999] bg-[#0A1128]/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label={`Profil singkat ${member.name}`}
        >
            <div
                key={member.id ?? member.name}
                className="modal-enter relative w-full max-w-3xl max-h-[90vh] bg-[var(--surface)] border border-[var(--border)] rounded-[6px] shadow-2xl flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Top Status Bar */}
                <div className={`h-1.5 w-full shrink-0 ${visual.topBar}`} />

                {/* Close Button */}
                <button
                    type="button"
                    onClick={onClose}
                    aria-label="Tutup profil"
                    className="absolute top-4 right-4 z-10 w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[var(--surface)]/95 text-[var(--text-secondary)] hover:text-[var(--text)] flex items-center justify-center transition-colors cursor-pointer"
                >
                    <X size={16} />
                </button>

                {/* Scrollable Body (Only inner content scrolls) */}
                <div className="flex-1 overflow-y-auto p-6 sm:p-8 [scrollbar-width:thin] [scrollbar-color:var(--border)_transparent]">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 md:gap-8 items-start">
                        {/* Left Column: Portrait, Name (only once), Badge, Divisi & Angkatan */}
                        <div className="md:col-span-5 flex flex-col items-center text-center space-y-3.5 md:border-r md:border-[var(--border)] md:pr-6">
                            <div className="w-40 sm:w-44 aspect-[4/5] rounded-[6px] overflow-hidden border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center shadow-sm">
                                {member.avatar_url ? (
                                    <img
                                        src={member.avatar_url}
                                        alt={member.name}
                                        className="w-full h-full object-cover object-top"
                                    />
                                ) : (
                                    <span className="font-serif text-3xl font-semibold text-[var(--btn-primary)]">
                                        {getInitials(member.name)}
                                    </span>
                                )}
                            </div>

                            <div className="space-y-2 w-full">
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)] leading-tight">
                                    {member.name}
                                </h3>
                                <div>
                                    <span
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border text-[11px] font-semibold uppercase tracking-[0.06em] ${visual.badge}`}
                                    >
                                        <span className={`w-1.5 h-1.5 rounded-full ${visual.dot}`} />
                                        <span>{visual.label}</span>
                                    </span>
                                </div>
                                <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                    {metaLine}
                                </p>
                            </div>
                        </div>

                        {/* Right Column: Bio Singkat & Keahlian Utama */}
                        <div className="md:col-span-7 space-y-5">
                            <div className="space-y-2.5">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                    Bio Singkat
                                </div>
                                <dl className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[var(--bg)]">
                                    {[
                                        { label: 'Nama Lengkap', value: member.name || '-' },
                                        { label: 'Kelas', value: member.kelas || '-' },
                                        { label: 'Jurusan', value: member.jurusan || '-' },
                                        { label: 'Jabatan', value: member.jabatan || '-' },
                                        ...(member.tanggal_lahir_label
                                            ? [{ label: 'Tanggal Lahir', value: member.tanggal_lahir_label }]
                                            : []),
                                        {
                                            label: 'Tahun Kelulusan',
                                            value: member.tahun_kelulusan ? String(member.tahun_kelulusan) : '-',
                                        },
                                    ].map((row) => (
                                        <div
                                            key={row.label}
                                            className="px-3.5 py-2.5 grid grid-cols-12 gap-2 items-center text-sm"
                                        >
                                            <dt className="col-span-5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                {row.label}
                                            </dt>
                                            <dd className="col-span-7 text-[var(--text)] font-medium break-words">
                                                {row.value}
                                            </dd>
                                        </div>
                                    ))}
                                    {member.has_email_kontak && member.id && (
                                        <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2 items-center text-sm">
                                            <dt className="col-span-5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                Email Kontak
                                            </dt>
                                            <dd className="col-span-7 flex flex-wrap items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={handleContactClick}
                                                    disabled={contactLoading}
                                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[var(--btn-primary)] bg-[var(--btn-primary)]/10 text-[var(--btn-primary)] hover:bg-[var(--btn-primary)] hover:text-[var(--btn-primary-text)] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                                >
                                                    <Mail size={13} />
                                                    <span>{contactLoading ? 'Memuat...' : 'Hubungi'}</span>
                                                </button>
                                                {contactEmail && (
                                                    <a
                                                        href={`mailto:${contactEmail}`}
                                                        className="text-xs text-[var(--text-secondary)] hover:underline break-all"
                                                    >
                                                        {contactEmail}
                                                    </a>
                                                )}
                                                {contactError && (
                                                    <span className="text-xs text-red-500">{contactError}</span>
                                                )}
                                            </dd>
                                        </div>
                                    )}
                                </dl>
                            </div>

                            <div className="space-y-2.5">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                    Keahlian Utama
                                </div>
                                {skills.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {skills.map((skill, idx) => (
                                            <span
                                                key={idx}
                                                className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-xs font-medium text-[var(--text)]"
                                            >
                                                {skill}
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

                {/* Pinned Footer Actions (Always visible) */}
                <div className="shrink-0 px-6 sm:px-8 py-4 border-t border-[var(--border)] bg-[var(--surface-alt)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        {(onPrev || onNext) && (
                            <>
                                <button
                                    type="button"
                                    onClick={onPrev}
                                    disabled={!onPrev}
                                    aria-label="Profil sebelumnya"
                                    className="h-9 px-3 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--btn-primary)] text-[var(--text)] disabled:opacity-40 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors"
                                >
                                    <ArrowLeft size={14} />
                                    <span className="hidden sm:inline">Sebelumnya</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={onNext}
                                    disabled={!onNext}
                                    aria-label="Profil berikutnya"
                                    className="h-9 px-3 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--btn-primary)] text-[var(--text)] disabled:opacity-40 inline-flex items-center gap-1.5 text-xs font-semibold transition-colors"
                                >
                                    <span className="hidden sm:inline">Berikutnya</span>
                                    <ArrowRight size={14} />
                                </button>
                                {typeof currentIndex === 'number' && typeof totalCount === 'number' && totalCount > 1 && (
                                    <span className="text-[11px] font-mono text-[var(--text-secondary)] pl-1">
                                        {currentIndex + 1}/{totalCount}
                                    </span>
                                )}
                            </>
                        )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
                        {member.id ? (
                            <>
                                <Link
                                    href={route('profil.show', member.id)}
                                    className="editorial-btn-primary px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2"
                                >
                                    <span>Lihat Lebih Lanjut</span>
                                    <ArrowRight size={14} />
                                </Link>
                                <Link
                                    href={route('profil.portofolio', member.id)}
                                    className="editorial-btn-secondary px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2"
                                >
                                    <FileText size={14} />
                                    <span>
                                        Lihat Portofolio
                                        {typeof member.portofolios_count === 'number'
                                            ? ` (${member.portofolios_count})`
                                            : ''}
                                    </span>
                                </Link>
                            </>
                        ) : (
                            <span className="text-xs text-[var(--text-secondary)]">
                                Profil lengkap belum ditautkan ke akun anggota.
                            </span>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
