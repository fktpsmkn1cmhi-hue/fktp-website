import { useState, useEffect, KeyboardEvent } from 'react';
import { Head, Link } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import {
    ArrowRight,
    Award,
    BookOpen,
    Camera,
    CheckCircle2,
    ChevronRight,
    Cpu,
    FileText,
    GitBranch,
    GraduationCap,
    Home as HomeIcon,
    Share2,
    UserCheck,
    UserPlus,
    Users,
    X,
} from '@/Components/Icons';

interface AngkatanOption {
    id: number;
    angkatan_fktp: number;
    angkatan_sekolah: number;
    tahun: number;
    label: string;
}

interface MemberProfileItem {
    id?: number;
    name: string;
    role?: string;
    avatar_url?: string | null;
    jabatan: string;
    divisi: string;
    kelas?: string;
    jurusan?: string;
    tanggal_lahir?: string | null;
    tanggal_lahir_label?: string;
    angkatan: string;
    angkatan_fktp?: number;
    angkatan_sekolah?: number;
    tahun_angkatan?: number;
    tahun_kelulusan?: number | null;
    bio?: string;
    keahlian: string;
    keahlian_list?: string[];
    portofolios_count?: number;
}

interface TentangProps {
    pengurusDb?: MemberProfileItem[];
    anggotaDb?: MemberProfileItem[];
    angkatanOptions?: AngkatanOption[];
}

interface DivisiDetail {
    nama: string;
    singkat: string;
    slug: 'pendidikan' | 'humas' | 'media';
    deskripsi: string;
    koor: MemberProfileItem;
    anggota: MemberProfileItem[];
    programKerja: string[];
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
        return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
}

function AvatarBox({
    name,
    avatarUrl,
    size = 'md',
    onDark = false,
}: {
    name: string;
    avatarUrl?: string | null;
    size?: 'sm' | 'md' | 'lg' | 'portrait';
    onDark?: boolean;
}) {
    const dim =
        size === 'portrait'
            ? 'w-36 h-44 text-4xl'
            : size === 'lg'
                ? 'w-24 h-24 text-2xl'
                : size === 'sm'
                    ? 'w-12 h-12 text-sm'
                    : 'w-16 h-16 text-base';

    if (avatarUrl) {
        return (
            <img
                src={avatarUrl}
                alt={name}
                className={`${dim} rounded-[4px] object-cover border ${
                    onDark ? 'border-[#1F2B52]' : 'border-[var(--border)]'
                } shrink-0`}
            />
        );
    }

    return (
        <div
            aria-hidden="true"
            className={`${dim} rounded-[4px] border flex items-center justify-center font-semibold tracking-wider shrink-0 ${
                onDark
                    ? 'bg-[#1E3A8A] border-[#39FF88]/40 text-[#39FF88]'
                    : 'bg-[var(--surface-alt)] border-[var(--border)] text-[var(--btn-primary)]'
            }`}
        >
            {getInitials(name)}
        </div>
    );
}

const DEFAULT_ANGKATAN_OPTIONS: AngkatanOption[] = [
    { id: 1, angkatan_fktp: 1, angkatan_sekolah: 51, tahun: 2026, label: 'Angkatan 1 (@51)' },
];

export default function Tentang({
    pengurusDb = [],
    anggotaDb = [],
    angkatanOptions = DEFAULT_ANGKATAN_OPTIONS,
}: TentangProps) {
    const normalizedOptions = angkatanOptions.length > 0 ? angkatanOptions : DEFAULT_ANGKATAN_OPTIONS;
    const [selectedAngkatan, setSelectedAngkatan] = useState<string>(normalizedOptions[0].label);
    const [selectedDivisi, setSelectedDivisi] = useState<'pendidikan' | 'humas' | 'media'>('pendidikan');
    const [quickProfile, setQuickProfile] = useState<MemberProfileItem | null>(null);

    useEffect(() => {
        if (!quickProfile) return;
        const onKey = (e: KeyboardEvent | globalThis.KeyboardEvent) => {
            if (e.key === 'Escape') setQuickProfile(null);
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKey);
        };
    }, [quickProfile]);

    // Filter data DB sesuai angkatan terpilih
    const dbByAngkatan = anggotaDb.filter((m) => m.angkatan === selectedAngkatan);
    const pengurusByAngkatan = pengurusDb.filter((m) => m.angkatan === selectedAngkatan);

    const findByJabatan = (keyword: string, defaultJabatan: string, defaultDivisi = 'Inti'): MemberProfileItem => {
        const match = pengurusByAngkatan.find((p) =>
            p.jabatan.toLowerCase().includes(keyword.toLowerCase())
        );
        return (
            match || {
                name: 'Belum diisi',
                jabatan: defaultJabatan,
                divisi: defaultDivisi,
                kelas: '-',
                jurusan: '-',
                tanggal_lahir_label: '-',
                angkatan: selectedAngkatan,
                keahlian: '',
                keahlian_list: [],
            }
        );
    };

    const pembina = findByJabatan('pembina', 'Pembina Utama', 'Dewan Pembina');
    const ketua = findByJabatan('ketua', 'Ketua Umum', 'Inti');
    const wakilKetua = findByJabatan('wakil', 'Wakil Ketua Umum', 'Inti');
    const sekretaris = findByJabatan('sekretaris', 'Sekretaris Umum', 'Inti');
    const bendahara = findByJabatan('bendahara', 'Bendahara Umum', 'Inti');

    const buildDivisionMembers = (divKey: string): MemberProfileItem[] => {
        return dbByAngkatan.filter((m) => m.divisi.toLowerCase() === divKey.toLowerCase());
    };

    const findDivisionKoor = (divKey: string, defaultJabatan: string): MemberProfileItem => {
        const members = buildDivisionMembers(divKey);
        const koor = members.find((m) => m.jabatan.toLowerCase().includes('koor') || m.jabatan.toLowerCase().includes('ketua'));
        return (
            koor ||
            members[0] || {
                name: 'Belum diisi',
                jabatan: defaultJabatan,
                divisi: divKey,
                kelas: '-',
                jurusan: '-',
                tanggal_lahir_label: '-',
                angkatan: selectedAngkatan,
                keahlian: '',
                keahlian_list: [],
            }
        );
    };

    const divisiList: DivisiDetail[] = [
        {
            nama: 'Divisi Pendidikan & Riset Teknologi',
            singkat: 'Pendidikan',
            slug: 'pendidikan',
            deskripsi:
                'Pusat pengembangan kapasitas keilmuan, kurikulum riset teknologi, bimbingan belajar teman sebaya, serta pemusatan latihan kompetisi kejuaraan siswa.',
            koor: findDivisionKoor('Pendidikan', 'Koordinator Divisi Pendidikan'),
            anggota: buildDivisionMembers('pendidikan'),
            programKerja: [
                'FKTP Study Club & Bootcamp Mingguan',
                'Klinik Konsultasi Akademik & Uji Kompetensi',
                'Persiapan Tim Olimpiade & Lomba Keterampilan Siswa (LKS)',
                'Penyusunan Modul Praktik & Dokumentasi Digital',
            ],
        },
        {
            nama: 'Divisi Hubungan Masyarakat (Humas)',
            singkat: 'Humas',
            slug: 'humas',
            deskripsi:
                'Jembatan komunikasi resmi organisasi yang menjalin kemitraan sinergis dengan pihak sekolah, alumni, ekstrakurikuler lain, koordinasi acara lapangan, dan komunitas industri luar.',
            koor: findDivisionKoor('Humas', 'Koordinator Divisi Humas'),
            anggota: buildDivisionMembers('humas'),
            programKerja: [
                'Studi Banding & Kunjungan Industri Komputasi',
                'Forum Dialog Kolaboratif Antar Ekstrakurikuler',
                'Penyambutan dan Sosialisasi User Baru',
                'Manajemen Kumpul Rutin & Layanan Informasi Publik',
            ],
        },
        {
            nama: 'Divisi Media & Komunikasi Kreatif',
            singkat: 'Media',
            slug: 'media',
            deskripsi:
                'Wajah visual organisasi yang memproduksi dokumentasi fotografi, video sinematik, desain publikasi grafis, pengelolaan pameran teknologi, serta website resmi FKTP.',
            koor: findDivisionKoor('Media', 'Koordinator Divisi Media'),
            anggota: buildDivisionMembers('media'),
            programKerja: [
                'Liputan Warta & Berita Resmi Terkini FKTP',
                'Dokumentasi Sinematik Seluruh Event & Tech Expo',
                'Katalog Karya Inovasi Digital & Desain Merchandise',
                'Pengelolaan Website Resmi & Saluran Informasi Publik',
            ],
        },
    ];

    const renderDivisiIcon = (slug: DivisiDetail['slug']) => {
        if (slug === 'pendidikan') return <BookOpen size={18} />;
        if (slug === 'humas') return <Share2 size={18} />;
        return <Camera size={18} />;
    };

    const handleDivisiKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            const next = divisiList[(currentIndex + 1) % divisiList.length];
            setSelectedDivisi(next.slug);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            const prev = divisiList[(currentIndex - 1 + divisiList.length) % divisiList.length];
            setSelectedDivisi(prev.slug);
        }
    };

    const keunggulanItems = [
        {
            num: '01',
            title: 'Relasi Luas',
            desc: 'Bertemu dan berkolaborasi dengan siswa lintas kelas, jurusan rekayasa, dan jaringan alumni industri.',
            icon: Users,
        },
        {
            num: '02',
            title: 'Asah Soft Skill',
            desc: 'Melatih kepemimpinan teknis, manajemen proyek, dan komunikasi tim di lingkungan nyata.',
            icon: Cpu,
        },
        {
            num: '03',
            title: 'Sertifikat Aktif',
            desc: 'Rekam jejak kontribusi dan sertifikat keaktifan resmi yang terverifikasi oleh pembina.',
            icon: Award,
        },
        {
            num: '04',
            title: 'Pengalaman Berharga',
            desc: 'Terlibat langsung dalam proyek riset terapan, showcase teknologi, dan kompetisi bergengsi.',
            icon: UserCheck,
        },
    ];

    return (
        <PublicLayout>
            <Head title="Tentang FKTP SMKN 1 Cimahi" />

            {/* HEADER */}
            <section className="bg-[var(--surface)] border-b border-[var(--border)] py-12 lg:py-16">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <nav
                        aria-label="Breadcrumb"
                        className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-8"
                    >
                        <Link href={route('home')} className="hover:text-[var(--btn-primary)] transition-colors inline-flex items-center gap-1.5">
                            <HomeIcon size={13} />
                            <span>Beranda</span>
                        </Link>
                        <ChevronRight size={13} />
                        <span className="text-[var(--text)]">Tentang Kami</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
                        <div className="lg:col-span-8">
                            <h1 className="font-serif text-[40px] sm:text-[56px] font-semibold text-[var(--text)] leading-[1.06]">
                                Mengenal Lebih Dekat FKTP SMKN 1 Cimahi
                            </h1>
                        </div>
                        <div className="lg:col-span-4">
                            <p className="text-[16px] text-[var(--text-secondary)] leading-[1.7]">
                                Forum Kancah Teknologi Pembangunan (FKTP) SMKN 1 Cimahi adalah wadah eksplorasi teknologi terapan dan inovasi digital bagi para siswa.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* APA ITU FKTP */}
            <section className="py-16 lg:py-20 bg-[var(--bg)] border-b border-[var(--border)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        <div className="lg:col-span-7 space-y-6">
                            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                Profil Organisasi
                            </div>
                            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                                Apa itu FKTP?
                            </h2>
                            <p className="text-[17px] text-[var(--text-secondary)] leading-[1.7]">
                                FKTP (Forum Kancah Teknologi Pembangunan) lahir dari semangat kebersamaan dan tekad untuk mendorong minat siswa dalam rekayasa teknologi, inovasi digital, serta kontribusi nyata bagi pembangunan daerah dan lingkungan pendidikan serta industri.
                            </p>
                            <p className="text-[17px] text-[var(--text-secondary)] leading-[1.7]">
                                Melalui berbagai program kerja, workshop teknologi, dan kegiatan kolaboratif, FKTP hadir sebagai wadah bagi para pelajar di SMKN 1 Cimahi.
                            </p>
                        </div>

                        <div className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-8">
                            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-4">
                                Ekstrakurikuler SMKN 1 Cimahi
                            </div>
                            <svg
                                viewBox="0 0 280 180"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-full h-auto"
                                aria-hidden="true"
                            >
                                <rect x="16" y="16" width="248" height="148" rx="2" stroke="var(--border)" strokeWidth="1" />
                                <circle cx="140" cy="90" r="46" stroke="var(--btn-primary)" strokeWidth="1" strokeDasharray="4 4" />
                                <circle cx="140" cy="90" r="24" stroke="var(--text-secondary)" strokeWidth="1" />
                                <path d="M16 90H94M186 90H264M140 16V44M140 136V164" stroke="var(--border)" strokeWidth="1" />
                                <circle cx="140" cy="90" r="4" fill="var(--accent)" />
                                <circle cx="140" cy="44" r="3" fill="var(--btn-primary)" />
                                <circle cx="140" cy="136" r="3" fill="var(--btn-primary)" />
                                <circle cx="94" cy="90" r="3" fill="var(--btn-primary)" />
                                <circle cx="186" cy="90" r="3" fill="var(--btn-primary)" />
                            </svg>
                        </div>
                    </div>
                </div>
            </section>

            {/* VISI & MISI */}
            <section className="py-16 lg:py-20 bg-[var(--surface)] border-b border-[var(--border)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <div className="mb-12 pb-6 border-b border-[var(--border)] flex flex-col md:flex-row md:items-end justify-between gap-4">
                        <div>
                            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">
                                Arah Gerak Organisasi
                            </div>
                            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                                Visi &amp; Misi Kami
                            </h2>
                        </div>
                        <p className="text-[15px] text-[var(--text-secondary)] max-w-md">
                            Arah gerak dan tujuan utama Forum Kancah Teknologi Pembangunan SMKN 1 Cimahi.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <div className="lg:col-span-5 bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] rounded-[4px] p-8 flex flex-col justify-between gap-6">
                            <div className="space-y-4">
                                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                                    Visi Organisasi
                                </span>
                                <h3 className="font-serif text-3xl font-semibold text-white">Visi</h3>
                                <p className="text-[16px] text-[#DCE3F5] leading-[1.7]">
                                    Menjadikan Forum Teknologi SMK Negeri 1 Cimahi sebagai wadah kolaborasi lintas jurusan yang melahirkan generasi berkarakter, kompeten, inovatif, serta siap berkontribusi di dunia industri, pendidikan, dan masyarakat melalui sinergi siswa dan alumni.
                                </p>
                            </div>
                            <div className="pt-4 border-t border-[#1F2B52] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#98A4C4]">
                                FKTP SMKN 1 Cimahi
                            </div>
                        </div>

                        <div className="lg:col-span-7 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] p-8 space-y-6">
                            <div>
                                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    Misi Operasional
                                </span>
                                <h3 className="font-serif text-3xl font-semibold text-[var(--text)] mt-2">
                                    Misi
                                </h3>
                            </div>
                            <ul className="divide-y divide-[var(--border)]">
                                {[
                                    'Menyelenggarakan pembelajaran teknologi yang terstruktur melalui modul dan kurikulum yang disusun bersama Ikatan Alumni.',
                                    'Membangun budaya belajar, berbagi ilmu, dan mentoring yang berkelanjutan antar anggota dan alumni.',
                                    'Mendorong kolaborasi lintas jurusan dalam setiap program dan proyek forum.',
                                    'Mengembangkan portofolio, kreativitas, dan inovasi anggota melalui proyek nyata.',
                                    'Menjadi jembatan penghubung antara siswa, alumni, perguruan tinggi, dan dunia industri.',
                                    'Menumbuhkan jiwa kepemimpinan, profesionalisme, dan tanggung jawab dalam berorganisasi.',
                                ].map((misi, idx) => (
                                    <li key={idx} className="py-3.5 flex items-start gap-4">
                                        <CheckCircle2 size={18} className="text-[var(--accent)] mt-1 shrink-0" />
                                        <span className="text-[15px] sm:text-[16px] text-[var(--text)] leading-[1.7]">
                                            {misi}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* STRUKTUR ORGANISASI + FOTO + DROPDOWN ANGKATAN + PANEL PROFIL SINGKAT */}
            <section className="py-16 lg:py-24 bg-[var(--bg)] border-b border-[var(--border)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 pb-6 border-b border-[var(--border)]">
                        <div>
                            <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">
                                <GitBranch size={14} />
                                <span>Tata Kelola Organisasi</span>
                            </div>
                            <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                                Struktur Organisasi
                            </h2>
                            <p className="text-[15px] text-[var(--text-secondary)] mt-2">
                                Kepengurusan FKTP SMKN 1 Cimahi {selectedAngkatan}. Klik foto atau nama untuk membuka profil singkat.
                            </p>
                        </div>

                        {/* Dropdown Angkatan (Default Angkatan 1 (@51), otomatis dari DB) */}
                        <div className="flex items-center gap-3 bg-[var(--surface)] px-4 py-2.5 rounded-[4px] border border-[var(--border)] self-start md:self-auto">
                            <label htmlFor="select-angkatan" className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                Angkatan:
                            </label>
                            <select
                                id="select-angkatan"
                                value={selectedAngkatan}
                                onChange={(e) => setSelectedAngkatan(e.target.value)}
                                className="bg-transparent text-xs font-semibold tracking-[0.04em] text-[var(--text)] focus:outline-none cursor-pointer pr-2 border-none py-0"
                            >
                                {normalizedOptions.map((ang) => (
                                    <option key={ang.id} value={ang.label}>
                                        {ang.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* BAGAN HIERARKI BERGARIS TIPIS (INTI) */}
                    <div className="mb-16">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-8 text-center">
                            Dewan Pembina &amp; Pengurus Inti
                        </div>

                        <div className="max-w-4xl mx-auto flex flex-col items-center">
                            {/* Pembina */}
                            <button
                                type="button"
                                onClick={() => setQuickProfile(pembina)}
                                className="w-full max-w-sm bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] hover:border-[#39FF88] rounded-[4px] p-5 text-left flex items-center gap-4 transition-colors"
                            >
                                <AvatarBox name={pembina.name} avatarUrl={pembina.avatar_url} size="md" onDark />
                                <div className="min-w-0">
                                    <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#39FF88] mb-1">
                                        <GraduationCap size={13} />
                                        <span>Pembina Utama</span>
                                    </div>
                                    <h3 className="font-serif text-xl font-semibold text-white truncate">
                                        {pembina.name}
                                    </h3>
                                    <p className="text-xs text-[#98A4C4] truncate">
                                        Dewan Penasihat FKTP
                                    </p>
                                </div>
                            </button>

                            <div className="w-px h-8 bg-[var(--border)]" aria-hidden="true" />

                            {/* Ketua Umum */}
                            <button
                                type="button"
                                onClick={() => setQuickProfile(ketua)}
                                className="w-full max-w-sm bg-[var(--surface)] border border-[var(--btn-primary)] rounded-[4px] p-5 text-left flex items-center gap-4 hover:bg-[var(--surface-alt)] transition-colors"
                            >
                                <AvatarBox name={ketua.name} avatarUrl={ketua.avatar_url} size="md" />
                                <div className="min-w-0">
                                    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-1">
                                        Ketua Umum • {selectedAngkatan}
                                    </div>
                                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)] truncate">
                                        {ketua.name}
                                    </h3>
                                    <p className="text-xs text-[var(--text-secondary)] truncate">
                                        {ketua.kelas}
                                    </p>
                                </div>
                            </button>

                            <div className="w-px h-8 bg-[var(--border)]" aria-hidden="true" />
                            <div className="hidden md:block w-2/3 h-px bg-[var(--border)]" aria-hidden="true" />

                            {/* Wakil Ketua, Sekretaris, Bendahara */}
                            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6 mt-4 md:mt-0">
                                {[wakilKetua, sekretaris, bendahara].map((inti) => (
                                    <div key={inti.jabatan} className="flex flex-col items-center">
                                        <div className="hidden md:block w-px h-6 bg-[var(--border)]" aria-hidden="true" />
                                        <button
                                            type="button"
                                            onClick={() => setQuickProfile(inti)}
                                            className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 text-left flex items-center gap-3.5 hover:border-[var(--btn-primary)] transition-colors"
                                        >
                                            <AvatarBox name={inti.name} avatarUrl={inti.avatar_url} size="md" />
                                            <div className="min-w-0">
                                                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)] mb-0.5">
                                                    {inti.jabatan}
                                                </div>
                                                <h4 className="font-serif text-xl font-semibold text-[var(--text)] truncate">
                                                    {inti.name}
                                                </h4>
                                                <p className="text-xs text-[var(--text-secondary)]">
                                                    {inti.kelas}
                                                </p>
                                            </div>
                                        </button>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* DIVISI: BARIS HORIZONTAL MELEBAR SAAT DIPILIH */}
                    <div className="pt-8 border-t border-[var(--border)]">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                            <div>
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    Divisi Penggerak Operasional
                                </div>
                                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--text)] mt-1">
                                    Pendidikan, Humas, &amp; Media
                                </h3>
                            </div>
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                Pilih divisi untuk melihat anggota &amp; profil
                            </span>
                        </div>

                        <div
                            role="tablist"
                            aria-label="Divisi FKTP"
                            className="flex flex-col md:flex-row gap-4 items-stretch"
                        >
                            {divisiList.map((div, index) => {
                                const isSelected = selectedDivisi === div.slug;
                                return (
                                    <div
                                        key={div.slug}
                                        className={`rounded-[4px] border transition-all duration-300 ease-out overflow-hidden flex flex-col ${
                                            isSelected
                                                ? 'md:flex-[2.6] bg-[var(--surface)] border-[var(--btn-primary)]'
                                                : 'md:flex-1 bg-[var(--surface-alt)] border-[var(--border)] hover:border-[var(--btn-primary)]'
                                        }`}
                                    >
                                        <button
                                            type="button"
                                            role="tab"
                                            aria-selected={isSelected}
                                            aria-expanded={isSelected}
                                            onClick={() => setSelectedDivisi(div.slug)}
                                            onKeyDown={(e) => handleDivisiKeyDown(e, index)}
                                            className={`w-full text-left p-6 flex items-start justify-between gap-4 transition-colors ${
                                                isSelected ? 'border-b border-[var(--border)] bg-[var(--surface)]' : 'h-full flex-col justify-between'
                                            }`}
                                        >
                                            <div className="space-y-3 w-full">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                                        Divisi {div.singkat}
                                                    </span>
                                                    <span className="w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)] flex items-center justify-center">
                                                        {renderDivisiIcon(div.slug)}
                                                    </span>
                                                </div>

                                                <h4 className="font-serif text-2xl sm:text-[26px] font-semibold text-[var(--text)] leading-tight">
                                                    {div.singkat}
                                                </h4>

                                                <p className="text-xs text-[var(--text-secondary)]">
                                                    Koor: <span className="text-[var(--text)] font-semibold">{div.koor.name}</span>
                                                </p>
                                            </div>

                                            {!isSelected && (
                                                <div className="pt-4 mt-4 border-t border-[var(--border)] w-full flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)]">
                                                    <span>{div.anggota.length + 1} Personel</span>
                                                    <ArrowRight size={14} />
                                                </div>
                                            )}
                                        </button>

                                        {isSelected && (
                                            <div role="tabpanel" className="p-6 space-y-6 bg-[var(--surface)]">
                                                <p className="text-[15px] text-[var(--text-secondary)] leading-[1.7]">
                                                    {div.deskripsi}
                                                </p>

                                                {/* Koordinator clickable */}
                                                <button
                                                    type="button"
                                                    onClick={() => setQuickProfile(div.koor)}
                                                    className="w-full text-left p-4 rounded-[4px] border border-[var(--border)] hover:border-[var(--btn-primary)] bg-[var(--bg)] flex items-center justify-between gap-3 transition-colors"
                                                >
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <AvatarBox name={div.koor.name} avatarUrl={div.koor.avatar_url} size="md" />
                                                        <div className="min-w-0">
                                                            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                                                Koordinator Divisi
                                                            </div>
                                                            <div className="font-serif text-xl font-semibold text-[var(--text)] truncate">
                                                                {div.koor.name}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <span className="text-xs font-medium text-[var(--text-secondary)] shrink-0">
                                                        {div.koor.kelas}
                                                    </span>
                                                </button>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                                    <div>
                                                        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-3">
                                                            Daftar Anggota ({div.anggota.length})
                                                        </div>
                                                        <ul className="space-y-2">
                                                            {div.anggota.map((ang, idx) => (
                                                                <li key={idx}>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setQuickProfile(ang)}
                                                                        className="w-full text-left p-2.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--btn-primary)] bg-[var(--bg)] flex items-center gap-3 transition-colors"
                                                                    >
                                                                        <AvatarBox name={ang.name} avatarUrl={ang.avatar_url} size="sm" />
                                                                        <div className="min-w-0">
                                                                            <div className="text-sm font-semibold text-[var(--text)] truncate">
                                                                                {ang.name}
                                                                            </div>
                                                                            <div className="text-[11px] text-[var(--text-secondary)] truncate">
                                                                                {ang.kelas} • {ang.jabatan}
                                                                            </div>
                                                                        </div>
                                                                    </button>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>

                                                    <div>
                                                        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-3">
                                                            Program Kerja Utama
                                                        </div>
                                                        <ul className="space-y-2">
                                                            {div.programKerja.map((prog, pIdx) => (
                                                                <li
                                                                    key={pIdx}
                                                                    className="flex items-start gap-2 text-sm text-[var(--text-secondary)] leading-relaxed"
                                                                >
                                                                    <CheckCircle2 size={15} className="text-[var(--accent)] mt-1" />
                                                                    <span>{prog}</span>
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </section>

            {/* KEUNGGULAN BERGABUNG */}
            <section className="py-16 lg:py-20 bg-[var(--surface)] border-b border-[var(--border)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <div className="mb-12">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">
                            Nilai Tambah Anggota
                        </div>
                        <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                            Keunggulan Bergabung
                        </h2>
                        <p className="text-[16px] text-[var(--text-secondary)] mt-2">
                            Benefit yang akan kamu dapatkan sebagai anggota aktif FKTP SMKN 1 Cimahi.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 border-t border-l border-[var(--border)]">
                        {keunggulanItems.map((item) => {
                            const Icon = item.icon;
                            return (
                                <div
                                    key={item.num}
                                    className="p-8 border-r border-b border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--bg)] transition-colors space-y-4"
                                >
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                            Keunggulan {item.num}
                                        </span>
                                        <Icon size={18} className="text-[var(--btn-primary)]" />
                                    </div>
                                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                        {item.title}
                                    </h3>
                                    <p className="text-[15px] text-[var(--text-secondary)] leading-[1.7]">
                                        {item.desc}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* CTA */}
            <section className="py-16 lg:py-20 bg-[#1E3A8A] dark:bg-[#0E1733] text-white">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                        <div className="space-y-4 max-w-2xl">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                                Rekrutmen Anggota Terbuka
                            </span>
                            <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-white">
                                Siap Menjadi Bagian dari Kami?
                            </h2>
                            <p className="text-[17px] text-[#DCE3F5] leading-[1.7]">
                                Jangan lewatkan kesempatan untuk berkembang dan memberikan dampak positif. Daftarkan dirimu sekarang juga!
                            </p>
                        </div>

                        <Link
                            href={route('pendaftaran.index')}
                            className="px-7 py-4 rounded-[4px] bg-[#39FF88] text-[#070D1F] hover:bg-white text-xs uppercase tracking-[0.08em] font-semibold inline-flex items-center gap-2.5 self-start lg:self-auto transition-colors"
                        >
                            <UserPlus size={16} />
                            <span>Daftar Sekarang</span>
                        </Link>
                    </div>
                </div>
            </section>

            {/* PANEL PROFIL SINGKAT (Wikipedia Infobox Style: Foto di Tengah Atas Sendirian) */}
            {quickProfile && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Profil singkat ${quickProfile.name}`}
                    className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#0A1128]/70"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setQuickProfile(null);
                    }}
                >
                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] w-full max-w-md max-h-[88vh] flex flex-col overflow-hidden shadow-xl">
                        {/* Top Title Bar */}
                        <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-between gap-3 shrink-0">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)] truncate mx-auto pl-6">
                                {quickProfile.name || '-'}
                            </h3>
                            <button
                                type="button"
                                onClick={() => setQuickProfile(null)}
                                aria-label="Tutup profil singkat"
                                className="w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] flex items-center justify-center shrink-0"
                            >
                                <X size={16} />
                            </button>
                        </div>

                        {/* Scrollable Body */}
                        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto">
                            {/* Foto di Tengah Atas Sendirian */}
                            <div className="flex flex-col items-center text-center gap-3 pb-4 border-b border-[var(--border)]">
                                <AvatarBox name={quickProfile.name} avatarUrl={quickProfile.avatar_url} size="portrait" />
                                <div className="space-y-1">
                                    <div className="text-sm font-semibold text-[var(--text)]">
                                        {quickProfile.name || '-'}
                                    </div>
                                    <div className="px-3 py-1 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] text-xs font-semibold text-[var(--btn-primary)] inline-block">
                                        {quickProfile.jabatan || '-'}
                                    </div>
                                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                        {quickProfile.divisi || '-'} • {quickProfile.angkatan || '-'}
                                    </div>
                                </div>
                            </div>

                            <div>
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2.5 text-center">
                                    Bio Singkat
                                </div>
                                <dl className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[var(--bg)] text-sm">
                                    <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                        <dt className="col-span-5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                            Nama Lengkap
                                        </dt>
                                        <dd className="col-span-7 text-[var(--text)] font-medium">
                                            {quickProfile.name || '-'}
                                        </dd>
                                    </div>
                                    <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                        <dt className="col-span-5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                            Kelas
                                        </dt>
                                        <dd className="col-span-7 text-[var(--text)]">
                                            {quickProfile.kelas || '-'}
                                        </dd>
                                    </div>
                                    <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                        <dt className="col-span-5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                            Jurusan
                                        </dt>
                                        <dd className="col-span-7 text-[var(--text)]">
                                            {quickProfile.jurusan || '-'}
                                        </dd>
                                    </div>
                                    <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                        <dt className="col-span-5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                            Jabatan
                                        </dt>
                                        <dd className="col-span-7 text-[var(--text)]">
                                            {quickProfile.jabatan || '-'}
                                        </dd>
                                    </div>
                                    <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                        <dt className="col-span-5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                            Tanggal Lahir
                                        </dt>
                                        <dd className="col-span-7 text-[var(--text)]">
                                            {quickProfile.tanggal_lahir_label || '-'}
                                        </dd>
                                    </div>
                                    <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                        <dt className="col-span-5 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                            Tahun Kelulusan
                                        </dt>
                                        <dd className="col-span-7 text-[var(--text)]">
                                            {quickProfile.tahun_kelulusan ? String(quickProfile.tahun_kelulusan) : '-'}
                                        </dd>
                                    </div>
                                </dl>
                            </div>

                            <div>
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                    Keahlian Utama
                                </div>
                                {(() => {
                                    const skills = (quickProfile.keahlian_list && quickProfile.keahlian_list.length > 0
                                        ? quickProfile.keahlian_list
                                        : (quickProfile.keahlian || '')
                                              .split(',')
                                              .map((s) => s.trim())
                                              .filter(Boolean)
                                    );
                                    if (skills.length === 0) {
                                        return <p className="text-sm text-[var(--text-secondary)]">-</p>;
                                    }
                                    return (
                                        <div className="flex flex-wrap gap-2">
                                            {skills.map((skill, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-xs font-medium text-[var(--text)]"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>
                                    );
                                })()}
                            </div>

                            <div className="pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row gap-3">
                                {quickProfile.id ? (
                                    <>
                                        <Link
                                            href={route('profil.show', quickProfile.id)}
                                            className="editorial-btn-primary flex-1 py-2.5 px-4 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2"
                                        >
                                            <span>Lihat Lebih Lanjut</span>
                                            <ArrowRight size={14} />
                                        </Link>
                                        <Link
                                            href={route('profil.portofolio', quickProfile.id)}
                                            className="editorial-btn-secondary flex-1 py-2.5 px-4 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2"
                                        >
                                            <FileText size={14} />
                                            <span>Lihat Portofolio</span>
                                        </Link>
                                    </>
                                ) : (
                                    <p className="text-xs text-[var(--text-secondary)]">
                                        Profil lengkap dan portofolio tersedia setelah akun terdaftar di sistem.
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </PublicLayout>
    );
}
