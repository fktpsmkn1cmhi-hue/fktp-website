import { FormEvent, useEffect, useState } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import ProfilPopupModal, {
    ProfilPopupMember,
    getStatusVisual,
} from '@/Components/ProfilPopupModal';
import { PageProps } from '@/types';
import {
    ChevronRight,
    FileText,
    Home as HomeIcon,
    Mail,
    Search,
    Users,
    X,
} from '@/Components/Icons';

interface PaginatedMembers {
    data: ProfilPopupMember[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page: number;
    last_page: number;
    total: number;
}

interface AngkatanOption {
    id: number;
    angkatan_fktp: number;
    angkatan_sekolah: number;
    tahun: number;
    label: string;
}

interface JurusanOption {
    id: number;
    kode: string;
    nama: string;
    label: string;
}

interface Props {
    members: PaginatedMembers;
    filters: {
        search?: string;
        status?: string;
        angkatan?: string;
        jurusan?: string;
        divisi?: string;
        keahlian?: string;
        sort?: string;
    };
    angkatanOptions: AngkatanOption[];
    jurusanOptions: JurusanOption[];
    divisiOptions: string[];
    keahlianOptions: string[];
}

function getInitials(name: string): string {
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

export default function AnggotaKatalogIndex({
    members,
    filters = {},
    angkatanOptions = [],
    jurusanOptions = [],
    divisiOptions = [],
    keahlianOptions = [],
}: Props) {
    const { auth } = usePage<PageProps>().props;
    const isLoggedIn = Boolean(auth?.user);
    const [search, setSearch] = useState(filters.search || '');
    const [status, setStatus] = useState(filters.status || '');
    const [angkatan, setAngkatan] = useState(filters.angkatan || '');
    const [jurusan, setJurusan] = useState(filters.jurusan || '');
    const [divisi, setDivisi] = useState(filters.divisi || '');
    const [keahlian, setKeahlian] = useState(filters.keahlian || '');
    const [sort, setSort] = useState(filters.sort || 'terbaru');
    const [isLoading, setIsLoading] = useState(false);
    const [selectedMemberIndex, setSelectedMemberIndex] = useState<number | null>(null);
    const [expandedSkillCardId, setExpandedSkillCardId] = useState<number | null>(null);

    const selectedMember =
        selectedMemberIndex !== null ? members.data[selectedMemberIndex] ?? null : null;

    const handleOpenProfile = (member: ProfilPopupMember, memberIdx: number) => {
        if (!isLoggedIn || member.requires_login) {
            if (member.id) {
                router.visit(route('profil.show', member.id));
            } else {
                router.visit(route('login'));
            }
            return;
        }
        setSelectedMemberIndex(memberIdx);
    };

    useEffect(() => {
        const trimmed = search.trim();
        const currentFilter = (filters.search || '').trim();
        if (trimmed === currentFilter) return;

        const timer = window.setTimeout(() => {
            applyFilters({ search: trimmed });
        }, 300);

        return () => window.clearTimeout(timer);
    }, [search]);

    useEffect(() => {
        const removeStart = router.on('start', () => setIsLoading(true));
        const removeFinish = router.on('finish', () => setIsLoading(false));
        return () => {
            removeStart();
            removeFinish();
        };
    }, []);

    const applyFilters = (overrides: Record<string, string> = {}) => {
        const params: Record<string, string | undefined> = {
            search: (overrides.search ?? search).trim() || undefined,
            status: (overrides.status ?? status) || undefined,
            angkatan: (overrides.angkatan ?? angkatan) || undefined,
            jurusan: (overrides.jurusan ?? jurusan) || undefined,
            divisi: (overrides.divisi ?? divisi) || undefined,
            keahlian: (overrides.keahlian ?? keahlian) || undefined,
            sort: (overrides.sort ?? sort) || undefined,
        };

        router.get(route('anggota.katalog'), params, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters();
    };

    const handleReset = () => {
        setSearch('');
        setStatus('');
        setAngkatan('');
        setJurusan('');
        setDivisi('');
        setKeahlian('');
        setSort('terbaru');
        router.get(route('anggota.katalog'), {}, { preserveState: true, replace: true });
    };

    const hasActiveFilters = Boolean(search || status || angkatan || jurusan || divisi || keahlian);

    return (
        <PublicLayout>
            <Head title="Katalog Anggota & Talenta - FKTP SMKN 1 Cimahi" />

            {/* Header Section */}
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
                        <span className="text-[var(--text)]">Anggota</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                        <div className="lg:col-span-8 space-y-3">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)] block">
                                Katalog Talenta &amp; SDM FKTP
                            </span>
                            <h1 className="font-serif text-[36px] sm:text-[52px] font-semibold text-[var(--text)] leading-[1.06]">
                                Direktori Anggota, Pengurus &amp; Demisioner
                            </h1>
                        </div>
                        <div className="lg:col-span-4">
                            <p className="text-[15px] text-[var(--text-secondary)] leading-[1.7]">
                                Temukan talenta lintas jurusan SMKN 1 Cimahi untuk kolaborasi proyek, riset terapan, maupun peluang karier industri.
                            </p>
                        </div>
                    </div>

                    {/* Keterangan Warna Status */}
                    <div className="mt-8 pt-5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                                Keterangan Status:
                            </span>
                            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[4px] border border-[#F59E0B]/50 bg-[#FEF3C7] text-[#B45309] dark:border-[#FBBF24]/60 dark:bg-[#F59E0B]/20 dark:text-[#FDE68A] font-semibold">
                                <span className="w-2 h-2 rounded-full bg-[#D97706] dark:bg-[#FBBF24]" />
                                Anggota (Aktif Sekolah)
                            </span>
                            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[4px] border border-[#1D4ED8]/40 bg-[#1D4ED8]/15 text-[#1D4ED8] dark:border-[#38BDF8]/60 dark:bg-[#38BDF8]/20 dark:text-[#7DD3FC] font-semibold">
                                <span className="w-2 h-2 rounded-full bg-[#1D4ED8] dark:bg-[#38BDF8]" />
                                Pengurus
                            </span>
                            <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[4px] border border-[#B91C1C]/40 bg-[#B91C1C]/15 text-[#B91C1C] dark:border-[#EF4444]/50 dark:bg-[#EF4444]/20 dark:text-[#FCA5A5] font-semibold">
                                <span className="w-2 h-2 rounded-full bg-[#B91C1C] dark:bg-[#EF4444]" />
                                Demisioner (Lengser)
                            </span>
                        </div>
                        <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                            Total {members.total} Talenta
                        </div>
                    </div>
                </div>
            </section>

            {/* Filter & Search Bar */}
            <section className="bg-[var(--bg)] border-b border-[var(--border)] py-6">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 space-y-4">
                    <form onSubmit={handleSearchSubmit} className="flex flex-col md:flex-row gap-3">
                        <div className="relative flex-1">
                            <Search
                                size={16}
                                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]"
                            />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama lengkap, keahlian, jabatan, atau jurusan..."
                                className="w-full pl-10 pr-4 py-2.5 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)]"
                            />
                        </div>
                        <button
                            type="submit"
                            className="editorial-btn-primary px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] shrink-0"
                        >
                            Cari Talenta
                        </button>
                        {hasActiveFilters && (
                            <button
                                type="button"
                                onClick={handleReset}
                                className="editorial-btn-secondary px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-1.5 shrink-0"
                            >
                                <X size={14} />
                                <span>Reset</span>
                            </button>
                        )}
                    </form>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                        <select
                            aria-label="Filter Status"
                            value={status}
                            onChange={(e) => {
                                setStatus(e.target.value);
                                applyFilters({ status: e.target.value });
                            }}
                            className="px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)]"
                        >
                            <option value="">Semua Status</option>
                            <option value="anggota">Anggota</option>
                            <option value="pengurus">Pengurus</option>
                            <option value="demisioner">Demisioner</option>
                        </select>

                        <select
                            aria-label="Filter Angkatan"
                            value={angkatan}
                            onChange={(e) => {
                                setAngkatan(e.target.value);
                                applyFilters({ angkatan: e.target.value });
                            }}
                            className="px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)]"
                        >
                            <option value="">Semua Angkatan</option>
                            {angkatanOptions.map((a) => (
                                <option key={a.id} value={String(a.angkatan_sekolah)}>
                                    {a.label}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Filter Jurusan"
                            value={jurusan}
                            onChange={(e) => {
                                setJurusan(e.target.value);
                                applyFilters({ jurusan: e.target.value });
                            }}
                            className="px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)]"
                        >
                            <option value="">Semua Jurusan</option>
                            {jurusanOptions.map((j) => (
                                <option key={j.id} value={j.label}>
                                    {j.kode} — {j.nama}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Filter Divisi"
                            value={divisi}
                            onChange={(e) => {
                                setDivisi(e.target.value);
                                applyFilters({ divisi: e.target.value });
                            }}
                            className="px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)]"
                        >
                            <option value="">Semua Divisi</option>
                            {divisiOptions.map((d) => (
                                <option key={d} value={d}>
                                    Divisi {d}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Filter Keahlian"
                            value={keahlian}
                            onChange={(e) => {
                                setKeahlian(e.target.value);
                                applyFilters({ keahlian: e.target.value });
                            }}
                            className="px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)]"
                        >
                            <option value="">Semua Keahlian</option>
                            {keahlianOptions.map((k) => (
                                <option key={k} value={k}>
                                    {k}
                                </option>
                            ))}
                        </select>

                        <select
                            aria-label="Urutkan Talenta"
                            value={sort}
                            onChange={(e) => {
                                setSort(e.target.value);
                                applyFilters({ sort: e.target.value });
                            }}
                            className="px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs font-medium text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)]"
                        >
                            <option value="terbaru">Urut: Terbaru</option>
                            <option value="nama_asc">Urut: Nama A–Z</option>
                            <option value="nama_desc">Urut: Nama Z–A</option>
                            <option value="portofolio_desc">Urut: Portofolio Terbanyak</option>
                        </select>
                    </div>
                </div>
            </section>

            {/* Talent Catalog Grid */}
            <section className="py-12 lg:py-16 bg-[var(--bg)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    {isLoading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                            {Array.from({ length: 8 }).map((_, idx) => (
                                <div
                                    key={idx}
                                    className="bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden animate-pulse p-5 flex flex-col items-center space-y-4"
                                >
                                    <div className="w-36 aspect-[4/5] rounded-[4px] bg-[var(--surface-alt)]" />
                                    <div className="h-5 w-3/4 rounded bg-[var(--surface-alt)]" />
                                    <div className="h-4 w-1/2 rounded bg-[var(--surface-alt)]" />
                                    <div className="h-4 w-2/3 rounded bg-[var(--surface-alt)]" />
                                    <div className="h-9 w-full rounded bg-[var(--surface-alt)] mt-auto" />
                                </div>
                            ))}
                        </div>
                    ) : members.data.length === 0 ? (
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-12 text-center max-w-xl mx-auto space-y-4">
                            <div className="w-14 h-14 mx-auto rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)]">
                                <Users size={26} />
                            </div>
                            <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                Tidak Ada Talenta yang Cocok
                            </h2>
                            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                                Coba ubah kata kunci pencarian atau reset filter untuk melihat seluruh anggota, pengurus, dan demisioner FKTP SMKN 1 Cimahi.
                            </p>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    className="editorial-btn-primary px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em]"
                                >
                                    Tampilkan Semua Talenta
                                </button>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                                {members.data.map((member, memberIdx) => {
                                    const visual = getStatusVisual(member.status_key, member.jabatan);
                                    const skills = member.keahlian_list ?? [];
                                    const isExpanded = expandedSkillCardId === member.id;
                                    const visibleSkills = isExpanded ? skills : skills.slice(0, 3);
                                    const extraSkills = skills.slice(3);
                                    const remainingCount = Math.max(0, skills.length - 3);
                                    const metaLine = member.divisi
                                        ? `${member.divisi.toUpperCase()} • ${member.angkatan || '-'}`
                                        : member.angkatan || '-';

                                    return (
                                        <article
                                            key={member.id}
                                            className="group bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden flex flex-col h-full hover:border-[var(--btn-primary)] hover:-translate-y-1 hover:shadow-md transition-all duration-300 ease-out shadow-xs"
                                        >
                                            {/* Status Top Color Bar */}
                                            <div className={`h-1.5 w-full shrink-0 ${visual.topBar}`} />

                                            <div className="p-5 flex flex-col items-center text-center flex-1">
                                                {/* Portrait 4:5 */}
                                                <div className="w-36 aspect-[4/5] rounded-[6px] overflow-hidden border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center mb-4 shrink-0">
                                                    {member.avatar_url ? (
                                                        <img
                                                            src={member.avatar_url}
                                                            alt={member.name}
                                                            className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.03]"
                                                            loading="lazy"
                                                        />
                                                    ) : (
                                                        <span className="font-serif text-3xl font-semibold text-[var(--btn-primary)]">
                                                            {getInitials(member.name)}
                                                        </span>
                                                    )}
                                                </div>

                                                {/* Name */}
                                                <h2 className="font-serif text-xl font-semibold text-[var(--text)] leading-snug line-clamp-2">
                                                    {member.name}
                                                </h2>

                                                {/* Status / Jabatan Badge */}
                                                <div className="mt-2">
                                                    <span
                                                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] border text-[10px] font-semibold uppercase tracking-[0.06em] ${visual.badge}`}
                                                    >
                                                        <span className={`w-1.5 h-1.5 rounded-full ${visual.dot}`} />
                                                        <span>{visual.label}</span>
                                                    </span>
                                                </div>

                                                {/* Divisi & Angkatan */}
                                                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                                    {metaLine}
                                                </p>

                                                {/* Biodata singkat: klik keahlian untuk langsung memfilter; hover/tap membuka sisa keahlian */}
                                                <div className="mt-4 pt-3 border-t border-[var(--border)] w-full flex-1 flex flex-col justify-between gap-3">
                                                    {isLoggedIn ? (
                                                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                                                            {visibleSkills.length > 0 ? (
                                                                <>
                                                                    {visibleSkills.map((sk, i) => (
                                                                        <button
                                                                            key={i}
                                                                            type="button"
                                                                            onClick={() => {
                                                                                setKeahlian(sk);
                                                                                applyFilters({ keahlian: sk });
                                                                            }}
                                                                            title={`Filter keahlian: ${sk}`}
                                                                            className={`px-2 py-0.5 rounded-[4px] border text-[11px] font-medium transition-colors cursor-pointer ${
                                                                                keahlian.toLowerCase() === sk.toLowerCase()
                                                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                                                                    : 'bg-[var(--surface-alt)] border-[var(--border)] text-[var(--text)] hover:border-[var(--btn-primary)] hover:text-[var(--btn-primary)]'
                                                                            }`}
                                                                        >
                                                                            {sk}
                                                                        </button>
                                                                    ))}
                                                                    {!isExpanded && extraSkills.length > 0 && (
                                                                        <>
                                                                            {extraSkills.map((sk, i) => (
                                                                                <button
                                                                                    key={`extra-${i}`}
                                                                                    type="button"
                                                                                    onClick={() => {
                                                                                        setKeahlian(sk);
                                                                                        applyFilters({ keahlian: sk });
                                                                                    }}
                                                                                    title={`Filter keahlian: ${sk}`}
                                                                                    className="hidden group-hover:inline-flex px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-[11px] font-medium text-[var(--text)] hover:border-[var(--btn-primary)] hover:text-[var(--btn-primary)] transition-colors cursor-pointer"
                                                                                >
                                                                                    {sk}
                                                                                </button>
                                                                            ))}
                                                                            <button
                                                                                type="button"
                                                                                onClick={() =>
                                                                                    setExpandedSkillCardId(member.id ?? null)
                                                                                }
                                                                                className="group-hover:hidden px-2 py-0.5 rounded-[4px] bg-[var(--btn-primary)]/10 text-[var(--btn-primary)] text-[11px] font-semibold cursor-pointer"
                                                                                aria-label={`Tampilkan ${remainingCount} keahlian lainnya`}
                                                                            >
                                                                                +{remainingCount}
                                                                            </button>
                                                                        </>
                                                                    )}
                                                                </>
                                                            ) : (
                                                                <span className="text-xs text-[var(--text-secondary)] italic">
                                                                    Keahlian belum diisi
                                                                </span>
                                                            )}
                                                        </div>
                                                    ) : (
                                                        <p className="text-[11px] text-[var(--text-secondary)]">
                                                            Masuk untuk melihat detail profil &amp; keahlian
                                                        </p>
                                                    )}

                                                    <div className="space-y-3 pt-2">
                                                        <div className="inline-flex items-center justify-center gap-3 text-xs font-medium text-[var(--text-secondary)]">
                                                            <span className="inline-flex items-center gap-1.5">
                                                                <FileText size={13} className="text-[var(--btn-primary)]" />
                                                                <span>{member.portofolios_count ?? 0} Portofolio</span>
                                                            </span>
                                                            {member.has_email_kontak && (
                                                                <span
                                                                    title="Tersedia email kontak (masuk untuk menghubungi)"
                                                                    aria-label="Tersedia email kontak"
                                                                    className="inline-flex items-center justify-center w-6 h-6 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--btn-primary)]"
                                                                >
                                                                    <Mail size={12} />
                                                                </span>
                                                            )}
                                                        </div>

                                                        <button
                                                            type="button"
                                                            onClick={() => handleOpenProfile(member, memberIdx)}
                                                            className="w-full editorial-btn-primary py-2.5 px-4 text-xs font-semibold uppercase tracking-[0.08em] cursor-pointer"
                                                        >
                                                            Lihat Profil
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>

                            {/* Pagination */}
                            {members.last_page > 1 && (
                                <div className="mt-10 flex flex-wrap items-center justify-center gap-1.5">
                                    {members.links.map((link, idx) => (
                                        <Link
                                            key={idx}
                                            href={link.url || '#'}
                                            preserveScroll
                                            className={`px-3.5 py-2 rounded-[4px] text-xs font-semibold border transition-colors ${
                                                link.active
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                                    : !link.url
                                                    ? 'border-[var(--border)] text-[var(--text-secondary)] opacity-40 pointer-events-none'
                                                    : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:border-[var(--btn-primary)]'
                                            }`}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    ))}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </section>

            {/* Popup Profil dengan Navigasi Sebelumnya / Berikutnya */}
            <ProfilPopupModal
                member={selectedMember}
                onClose={() => setSelectedMemberIndex(null)}
                onPrev={
                    selectedMemberIndex !== null && members.data.length > 1
                        ? () =>
                              setSelectedMemberIndex(
                                  (selectedMemberIndex - 1 + members.data.length) % members.data.length,
                              )
                        : undefined
                }
                onNext={
                    selectedMemberIndex !== null && members.data.length > 1
                        ? () => setSelectedMemberIndex((selectedMemberIndex + 1) % members.data.length)
                        : undefined
                }
                currentIndex={selectedMemberIndex ?? undefined}
                totalCount={members.data.length}
            />
        </PublicLayout>
    );
}
