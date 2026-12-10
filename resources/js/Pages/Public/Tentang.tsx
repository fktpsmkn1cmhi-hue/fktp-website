import { useState, KeyboardEvent } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import ProfilPopupModal from '@/Components/ProfilPopupModal';
import ScrollReveal from '@/Components/ScrollReveal';
import InteractiveCircuitDivisi from '@/Components/InteractiveCircuitDivisi';
import { PageProps } from '@/types';
import {
    ArrowRight,
    Award,
    BookOpen,
    Camera,
    CheckCircle2,
    ChevronRight,
    Cpu,
    GitBranch,
    GraduationCap,
    Home as HomeIcon,
    Share2,
    UserCheck,
    UserPlus,
    Users,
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
    status_key?: 'anggota' | 'pengurus' | 'demisioner';
    is_demisioner?: boolean;
    can_view_detail?: boolean;
    kelas?: string;
    jurusan?: string;
    tanggal_lahir?: string | null;
    tanggal_lahir_label?: string | null;
    angkatan: string;
    angkatan_fktp?: number;
    angkatan_sekolah?: number;
    tahun_angkatan?: number;
    tahun_kelulusan?: number | null;
    bio?: string;
    keahlian?: string;
    keahlian_list?: string[];
    has_email_kontak?: boolean;
    requires_login?: boolean;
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
    const { auth } = usePage<PageProps>().props;
    const isLoggedIn = Boolean(auth?.user);
    const normalizedOptions = angkatanOptions.length > 0 ? angkatanOptions : DEFAULT_ANGKATAN_OPTIONS;
    const [selectedAngkatan, setSelectedAngkatan] = useState<string>(normalizedOptions[0].label);
    const [selectedDivisi, setSelectedDivisi] = useState<'pendidikan' | 'humas' | 'media'>('pendidikan');
    const [quickProfile, setQuickProfile] = useState<MemberProfileItem | null>(null);
    const [hoveredOrgNode, setHoveredOrgNode] = useState<string | null>(null);

    const handleOpenQuickProfile = (member: MemberProfileItem) => {
        if (!isLoggedIn || member.requires_login) {
            if (member.id) {
                router.visit(route('profil.show', member.id));
            }
            return;
        }
        setQuickProfile(member);
    };

    const isAngkatanPertama = selectedAngkatan.includes('@51') || selectedAngkatan.startsWith('Angkatan 1 ');

    const selectedAngkatanObj = normalizedOptions.find((a) => a.label === selectedAngkatan);
    const matchesSelectedAngkatan = (m: MemberProfileItem) => {
        if (m.angkatan === selectedAngkatan) return true;
        if (
            selectedAngkatanObj?.angkatan_fktp &&
            m.angkatan_fktp &&
            Number(m.angkatan_fktp) === Number(selectedAngkatanObj.angkatan_fktp)
        ) {
            return true;
        }
        if (
            selectedAngkatanObj?.angkatan_sekolah &&
            m.angkatan_sekolah &&
            Number(m.angkatan_sekolah) === Number(selectedAngkatanObj.angkatan_sekolah)
        ) {
            return true;
        }
        return false;
    };

    // Filter data DB sesuai angkatan terpilih (cocokkan label atau angkatan_sekolah agar semua pengurus & anggota muncul)
    const dbByAngkatan = anggotaDb.filter(matchesSelectedAngkatan);
    const pengurusByAngkatan = pengurusDb.filter(matchesSelectedAngkatan);

    const findByJabatan = (
        predicate: (jab: string) => boolean,
        defaultJabatan: string,
        defaultDivisi = 'Inti'
    ): MemberProfileItem => {
        const match = pengurusByAngkatan.find((p) => predicate(p.jabatan.toLowerCase()));
        return (
            match || {
                name: 'Belum diisi',
                jabatan: defaultJabatan,
                divisi: defaultDivisi,
                status_key: 'pengurus',
                kelas: '-',
                jurusan: '-',
                tanggal_lahir_label: null,
                angkatan: selectedAngkatan,
                keahlian: '',
                keahlian_list: [],
            }
        );
    };

    const pembina = findByJabatan((j) => j.includes('pembina'), 'Pembina Utama', 'Dewan Pembina');
    const ketua = findByJabatan((j) => j.includes('ketua') && !j.includes('wakil'), 'Ketua Umum', 'Inti');
    const wakilKetua = findByJabatan((j) => j.includes('wakil'), 'Wakil Ketua Umum', 'Inti');
    const sekretaris = findByJabatan((j) => j.includes('sekretaris'), 'Sekretaris Umum', 'Inti');
    const bendahara = findByJabatan((j) => j.includes('bendahara'), 'Bendahara Umum', 'Inti');
    const koang = isAngkatanPertama
        ? findByJabatan(
              (j) => j.includes('koang') || j.includes('koordinator angkatan'),
              'Koordinator Angkatan (Koang)',
              'Inti',
          )
        : null;
    const intiSejajar = koang ? [wakilKetua, sekretaris, bendahara, koang] : [wakilKetua, sekretaris, bendahara];

    const buildDivisionMembers = (divKey: string): MemberProfileItem[] => {
        const key = divKey.toLowerCase();
        return dbByAngkatan.filter((m) => {
            const d = (m.divisi || '').trim().toLowerCase();
            return d === key || d.includes(key);
        });
    };

    const findDivisionKoor = (divKey: string, defaultJabatan: string): MemberProfileItem => {
        const members = buildDivisionMembers(divKey);
        const koor = members.find((m) => m.jabatan.toLowerCase().includes('koor') || m.jabatan.toLowerCase().includes('ketua'));
        return (
            koor || {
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
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
                        <div className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] overflow-hidden shadow-xs">
                            <div className="aspect-[4/3] w-full bg-[var(--surface-alt)] overflow-hidden">
                                <img
                                    src="/images/tentang-fktp.jpg"
                                    alt="Diskusi dan pembelajaran anggota FKTP SMKN 1 Cimahi"
                                    loading="lazy"
                                    className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.02]"
                                />
                            </div>
                            <div className="px-4 py-3 border-t border-[var(--border)] text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                Kegiatan Diskusi &amp; Pembelajaran FKTP SMKN 1 Cimahi
                            </div>
                        </div>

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

                    {/* PETA SIRKUIT DIVISI INTERAKTIF */}
                    <div className="mb-14">
                        <InteractiveCircuitDivisi onSelectDivisi={(div) => setSelectedDivisi(div)} />
                    </div>

                    {/* BAGAN HIERARKI BERGARIS TIPIS (INTI) */}
                    <ScrollReveal key={selectedAngkatan} className="mb-16">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-8 text-center">
                            Dewan Pembina &amp; Pengurus Inti
                        </div>

                        <div className="max-w-4xl mx-auto flex flex-col items-center">
                            {/* Pembina */}
                            <button
                                type="button"
                                onClick={() => handleOpenQuickProfile(pembina)}
                                onMouseEnter={() => setHoveredOrgNode('pembina')}
                                onMouseLeave={() => setHoveredOrgNode(null)}
                                onFocus={() => setHoveredOrgNode('pembina')}
                                onBlur={() => setHoveredOrgNode(null)}
                                className="w-full max-w-sm bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] hover:border-[#39FF88] hover:-translate-y-0.5 rounded-[4px] p-5 text-left flex items-center gap-4 transition-all duration-300"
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

                            <div
                                className={`w-px h-8 transition-colors duration-300 ${
                                    hoveredOrgNode === 'pembina' || hoveredOrgNode === 'ketua'
                                        ? 'bg-[var(--accent)]'
                                        : 'bg-[var(--border)]'
                                }`}
                                aria-hidden="true"
                            />

                            {/* Ketua Umum */}
                            <button
                                type="button"
                                onClick={() => handleOpenQuickProfile(ketua)}
                                onMouseEnter={() => setHoveredOrgNode('ketua')}
                                onMouseLeave={() => setHoveredOrgNode(null)}
                                onFocus={() => setHoveredOrgNode('ketua')}
                                onBlur={() => setHoveredOrgNode(null)}
                                className="w-full max-w-sm bg-[var(--surface)] border border-[var(--btn-primary)] rounded-[4px] p-5 text-left flex items-center gap-4 hover:bg-[var(--surface-alt)] hover:-translate-y-0.5 transition-all duration-300"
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

                            <div
                                className={`w-px h-8 transition-colors duration-300 ${
                                    hoveredOrgNode && hoveredOrgNode !== 'pembina'
                                        ? 'bg-[var(--btn-primary)]'
                                        : 'bg-[var(--border)]'
                                }`}
                                aria-hidden="true"
                            />
                            <div
                                className={`hidden ${koang ? 'lg:block w-3/4' : 'md:block w-2/3'} h-px transition-colors duration-300 ${
                                    hoveredOrgNode && hoveredOrgNode !== 'pembina'
                                        ? 'bg-[var(--btn-primary)]'
                                        : 'bg-[var(--border)]'
                                }`}
                                aria-hidden="true"
                            />

                            {/* Wakil Ketua, Sekretaris, Bendahara (+ Koordinator Angkatan khusus Angkatan 1) */}
                            <div
                                className={`w-full grid grid-cols-1 ${
                                    koang ? 'md:grid-cols-2 lg:grid-cols-4' : 'md:grid-cols-3'
                                } gap-4 md:gap-5 mt-4 ${koang ? 'lg:mt-0' : 'md:mt-0'}`}
                            >
                                {intiSejajar.map((inti, idx) => {
                                    const nodeKey = `inti-${idx}`;
                                    const isHighlighted = hoveredOrgNode === nodeKey || hoveredOrgNode === 'ketua';
                                    return (
                                        <div key={inti.jabatan} className="flex flex-col items-center">
                                            <div
                                                className={`hidden ${koang ? 'lg:block' : 'md:block'} w-px h-6 transition-colors duration-300 ${
                                                    isHighlighted ? 'bg-[var(--btn-primary)]' : 'bg-[var(--border)]'
                                                }`}
                                                aria-hidden="true"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleOpenQuickProfile(inti)}
                                                onMouseEnter={() => setHoveredOrgNode(nodeKey)}
                                                onMouseLeave={() => setHoveredOrgNode(null)}
                                                onFocus={() => setHoveredOrgNode(nodeKey)}
                                                onBlur={() => setHoveredOrgNode(null)}
                                                className="w-full h-full bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 text-left flex items-center gap-3.5 hover:border-[var(--btn-primary)] hover:-translate-y-0.5 transition-all duration-300"
                                            >
                                                <AvatarBox name={inti.name} avatarUrl={inti.avatar_url} size="md" />
                                                <div className="min-w-0">
                                                    <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)] mb-0.5 leading-snug">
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
                                    );
                                })}
                            </div>
                        </div>
                    </ScrollReveal>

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
                                                    <span>{div.anggota.length} Personel</span>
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
                                                    onClick={() => handleOpenQuickProfile(div.koor)}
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
                                                                        onClick={() => handleOpenQuickProfile(ang)}
                                                                        className="w-full text-left p-2.5 rounded-[4px] border border-[var(--border)] hover:border-[var(--btn-primary)] bg-[var(--bg)] flex items-center gap-3 transition-colors"
                                                                    >
                                                                        <AvatarBox name={ang.name} avatarUrl={ang.avatar_url} size="sm" />
                                                                        <div className="min-w-0">
                                                                            <div className="text-sm font-semibold text-[var(--text)] truncate">
                                                                                {ang.name}
                                                                            </div>
                                                                            <div className="text-[11px] text-[var(--text-secondary)] truncate">
                                                                                {ang.kelas ? `${ang.kelas} • ` : ''}{ang.jabatan}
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
            <ProfilPopupModal
                member={
                    quickProfile
                        ? {
                              ...quickProfile,
                              keahlian_list:
                                  quickProfile.keahlian_list && quickProfile.keahlian_list.length > 0
                                      ? quickProfile.keahlian_list
                                      : (quickProfile.keahlian || '')
                                            .split(',')
                                            .map((s) => s.trim())
                                            .filter(Boolean),
                          }
                        : null
                }
                onClose={() => setQuickProfile(null)}
            />
        </PublicLayout>
    );
}
