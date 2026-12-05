import { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Berita, Kegiatan } from '@/types';
import PublicLayout from '@/Layouts/PublicLayout';
import NewsCard from '@/Components/NewsCard';
import {
    ArrowLeft,
    ArrowRight,
    Award,
    Calendar,
    Camera,
    ChevronRight,
    Clock,
    Eye,
    Hash,
    Home,
    Link2,
    Medal,
    MessageSquare,
    Newspaper,
    Quote,
    Send,
    ShieldCheck,
    Trophy,
} from '@/Components/Icons';

interface BeritaShowProps {
    berita: Berita;
    relatedNews: Berita[];
    upcomingEvents: Kegiatan[];
}

export default function BeritaShow({
    berita,
    relatedNews,
}: BeritaShowProps) {
    const [copied, setCopied] = useState(false);

    const { data, setData, post, processing, reset } = useForm({
        nama: '',
        kelas_atau_status: '',
        pesan: '',
    });

    const handleCopyLink = () => {
        if (typeof window !== 'undefined') {
            navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    const handleShareWhatsApp = () => {
        if (typeof window !== 'undefined') {
            const url = encodeURIComponent(window.location.href);
            const text = encodeURIComponent(`Simak berita FKTP: ${berita.judul} `);
            window.open(`https://api.whatsapp.com/send?text=${text}${url}`, '_blank');
        }
    };

    const handleCommentSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        post(`/berita/${berita.slug}/komentar`, {
            preserveScroll: true,
            onSuccess: () => {
                reset();
            },
        });
    };

    function formatDate(dateStr: string) {
        try {
            return new Date(dateStr).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            });
        } catch {
            return dateStr;
        }
    }

    const PrestasiIcon =
        berita.tipe_prestasi === 'piala'
            ? Trophy
            : berita.tipe_prestasi === 'medali'
            ? Medal
            : Award;

    return (
        <PublicLayout>
            <Head title={`${berita.judul} - FKTP`} />

            <div className="flex flex-col w-full">
                {/* Breadcrumb & Back Strip */}
                <section className="w-full bg-[var(--surface)] border-b border-[var(--border)] py-6">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <nav
                            aria-label="Breadcrumb"
                            className="flex items-center flex-wrap gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]"
                        >
                            <Link href="/" className="hover:text-[var(--btn-primary)] transition-colors inline-flex items-center gap-1.5">
                                <Home size={13} />
                                <span>Beranda</span>
                            </Link>
                            <ChevronRight size={13} />
                            <Link href="/berita" className="hover:text-[var(--btn-primary)] transition-colors">
                                Berita
                            </Link>
                            <ChevronRight size={13} />
                            <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)]">
                                {berita.kategori?.nama ?? 'BERITA'}
                            </span>
                            <ChevronRight size={13} />
                            <span className="text-[var(--text)] truncate max-w-[200px] md:max-w-xs">
                                {berita.judul}
                            </span>
                        </nav>

                        <Link
                            href="/berita"
                            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--btn-primary)] hover:underline group"
                        >
                            <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
                            <span>Kembali ke Daftar Berita</span>
                        </Link>
                    </div>
                </section>

                {/* Article Headline & Meta */}
                <header className="w-full bg-[var(--surface)] pt-12 pb-10 border-b border-[var(--border)]">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                        <div className="max-w-4xl space-y-6">
                            <div className="flex flex-wrap items-center gap-3">
                                <span className="px-3 py-1 rounded-[4px] bg-[#0A1128] text-white font-mono text-[10px] uppercase tracking-[0.12em]">
                                    {berita.kategori?.nama ?? 'INFORMASI RESMI'}
                                </span>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                                    <ShieldCheck size={13} />
                                    <span>Rilis Resmi Terverifikasi</span>
                                </span>
                            </div>

                            <h1 className="font-serif text-[38px] sm:text-[52px] lg:text-[60px] font-semibold text-[var(--text)] leading-[1.06]">
                                {berita.judul}
                            </h1>

                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pt-6 border-t border-[var(--border)]">
                                <div className="flex items-center gap-4">
                                    <div className="w-11 h-11 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--btn-primary)] flex items-center justify-center">
                                        <Newspaper size={20} />
                                    </div>
                                    <div>
                                        <p className="text-[15px] font-semibold text-[var(--text)]">
                                            {berita.penulis?.name ?? 'Divisi Humas & Publikasi FKTP'}
                                        </p>
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-secondary)] mt-0.5">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Calendar size={13} className="text-[var(--btn-primary)]" />
                                                {formatDate(berita.published_at || berita.created_at)}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5">
                                                <Clock size={13} className="text-[var(--btn-primary)]" />
                                                {berita.estimasi_baca}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5">
                                                <Eye size={13} className="text-[var(--btn-primary)]" />
                                                {berita.jumlah_pembaca.toLocaleString('id-ID')} Pembaca
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleShareWhatsApp}
                                        className="editorial-btn-secondary px-4 py-2 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em]"
                                    >
                                        <MessageSquare size={14} className="text-[var(--accent)]" />
                                        <span>WhatsApp</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleCopyLink}
                                        className="editorial-btn-secondary px-4 py-2 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em]"
                                    >
                                        <Link2 size={14} />
                                        <span>{copied ? 'Tersalin' : 'Salin Tautan'}</span>
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </header>

                {/* Feature Image */}
                <section className="w-full py-10 bg-[var(--bg)]">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                        <div className="overflow-hidden rounded-[4px] border border-[var(--border)] bg-[var(--surface)]">
                            <img
                                src={berita.gambar_utama}
                                alt={berita.judul}
                                className="w-full h-[320px] sm:h-[460px] lg:h-[540px] object-cover"
                            />
                            {berita.caption_gambar && (
                                <div className="p-4 sm:px-6 border-t border-[var(--border)] bg-[var(--surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div className="inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                                        <Camera size={14} />
                                        <span>Dokumentasi Resmi FKTP</span>
                                    </div>
                                    <p className="text-sm text-[var(--text-secondary)]">
                                        {berita.caption_gambar}
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>
                </section>

                {/* Main Article Body + Sticky Sidebar */}
                <section className="w-full pb-16 bg-[var(--bg)]">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                            <article className="lg:col-span-8 flex flex-col gap-8">
                                {/* Lead Paragraph */}
                                <p className="text-[18px] text-[var(--text)] font-medium leading-[1.7] bg-[var(--surface)] p-6 sm:p-8 rounded-[4px] border border-[var(--border)] border-l-4 border-l-[var(--btn-primary)]">
                                    {berita.ringkasan}
                                </p>

                                {/* Prestasi Highlight Card (No Emojis) */}
                                {berita.tipe_prestasi && (
                                    <div className="p-6 rounded-[4px] bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] flex items-start gap-4">
                                        <div className="w-11 h-11 rounded-[4px] bg-[#39FF88] text-[#070D1F] flex items-center justify-center shrink-0">
                                            <PrestasiIcon size={20} />
                                        </div>
                                        <div className="space-y-1">
                                            <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#39FF88]">
                                                Penghargaan Kejuaraan ({berita.tipe_prestasi.toUpperCase()})
                                            </div>
                                            <div className="font-serif text-2xl font-semibold text-white">
                                                {berita.rincian_prestasi ||
                                                    `Capaian Prestasi ${
                                                        berita.tipe_prestasi === 'piala'
                                                            ? 'Piala / Tropi'
                                                            : berita.tipe_prestasi === 'medali'
                                                            ? 'Medali Kejuaraan'
                                                            : 'Sertifikat Penghargaan'
                                                    }`}
                                            </div>
                                            <p className="text-sm text-[#98A4C4]">
                                                Torehan prestasi resmi anggota FKTP yang diverifikasi dan dicatat dalam arsip capaian organisasi.
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {/* Editorial Body */}
                                <div
                                    className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6 sm:p-10 space-y-4 text-[17px] text-[var(--text)] leading-[1.75] [&>h2]:font-serif [&>h2]:text-3xl [&>h2]:font-semibold [&>h2]:text-[var(--text)] [&>h2]:mt-8 [&>h2]:mb-3 [&>p]:mb-4 [&>p]:text-[var(--text-secondary)]"
                                    dangerouslySetInnerHTML={{ __html: berita.konten }}
                                />

                                {/* Hashtags */}
                                {berita.hashtags && (
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)] inline-flex items-center gap-1.5 mr-2">
                                            <Hash size={14} />
                                            Topik:
                                        </span>
                                        {berita.hashtags
                                            .split(/[,\s]+/)
                                            .filter(Boolean)
                                            .map((tag, tIdx) => {
                                                const cleanTag = tag.replace(/^#/, '');
                                                return (
                                                    <Link
                                                        key={tIdx}
                                                        href={`/berita?tag=${cleanTag}`}
                                                        className="px-3 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] hover:border-[var(--btn-primary)] font-mono text-[11px] text-[var(--btn-primary)] transition-colors"
                                                    >
                                                        #{cleanTag}
                                                    </Link>
                                                );
                                            })}
                                    </div>
                                )}

                                {/* Quote Card */}
                                <blockquote className="relative p-8 rounded-[4px] bg-[#1E3A8A] dark:bg-[#0E1733] text-white border border-[#1F2B52] space-y-5">
                                    <Quote size={28} className="text-[#39FF88] opacity-80" />
                                    <p className="font-serif text-2xl sm:text-3xl italic leading-snug text-white">
                                        "Kemenangan dan karya besar ini adalah buah dari ketekunan seluruh anggota. Melalui FKTP, kita membuktikan bahwa gagasan siswa SMA pun bernilai nyata bagi kemajuan bersama."
                                    </p>
                                    <div className="pt-4 border-t border-white/15 flex items-center justify-between">
                                        <div>
                                            <p className="text-sm font-semibold text-white">Tim Inovasi &amp; Riset</p>
                                            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#98A4C4]">
                                                Anggota Aktif FKTP 2024/2025
                                            </p>
                                        </div>
                                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                                            FKTP Editorial
                                        </span>
                                    </div>
                                </blockquote>

                                {/* Author Card */}
                                <div className="p-6 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] flex flex-col sm:flex-row items-center gap-6">
                                    <div className="w-16 h-16 rounded-[4px] overflow-hidden shrink-0 border border-[var(--border)]">
                                        <img
                                            src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop"
                                            alt="Nabila Salsabila"
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                    <div className="space-y-1.5 text-center sm:text-left flex-1">
                                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                            <h4 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                                Nabila Salsabila
                                            </h4>
                                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)] inline-block">
                                                Redaktur Berita
                                            </span>
                                        </div>
                                        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--btn-primary)]">
                                            Divisi Komunikasi &amp; Media Kreatif FKTP
                                        </p>
                                        <p className="text-sm text-[var(--text-secondary)] leading-[1.6]">
                                            Peliput giat ilmiah dan koordinator warta siswa FKTP. Gemar menulis narasi pemuda, fotografi dokumenter, dan teknologi sains terapan.
                                        </p>
                                    </div>
                                </div>

                                {/* Comments Section */}
                                <section className="mt-4 space-y-6">
                                    <div className="flex items-center justify-between pb-4 border-b border-[var(--border)]">
                                        <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--text)] flex items-center gap-2.5">
                                            <MessageSquare size={20} className="text-[var(--btn-primary)]" />
                                            <span>Suara Siswa &amp; Ucapan Selamat</span>
                                        </h3>
                                        <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)] px-3 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface)]">
                                            {berita.komentar?.length ?? 0} Ucapan
                                        </span>
                                    </div>

                                    <div className="p-6 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] space-y-4">
                                        <p className="font-serif text-xl font-semibold text-[var(--text)]">
                                            Tuliskan Pesan &amp; Dukungan Anda
                                        </p>
                                        <form onSubmit={handleCommentSubmit} className="space-y-4">
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)] mb-1.5">
                                                        Nama Lengkap / Panggilan
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={data.nama}
                                                        onChange={(e) => setData('nama', e.target.value)}
                                                        placeholder="Contoh: Dimas Aditya"
                                                        required
                                                        className="w-full px-4 py-2.5 rounded-[4px] bg-[var(--bg)] text-[var(--text)] text-sm border border-[var(--border)] focus:outline-none focus:border-[var(--btn-primary)]"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)] mb-1.5">
                                                        Asal Kelas / Status
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={data.kelas_atau_status}
                                                        onChange={(e) => setData('kelas_atau_status', e.target.value)}
                                                        placeholder="Contoh: Siswa Kelas X-2 / Guru"
                                                        className="w-full px-4 py-2.5 rounded-[4px] bg-[var(--bg)] text-[var(--text)] text-sm border border-[var(--border)] focus:outline-none focus:border-[var(--btn-primary)]"
                                                    />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)] mb-1.5">
                                                    Ucapan Apresiasi
                                                </label>
                                                <textarea
                                                    rows={3}
                                                    value={data.pesan}
                                                    onChange={(e) => setData('pesan', e.target.value)}
                                                    placeholder="Tuliskan ucapan selamat atau semangat untuk teman-teman..."
                                                    required
                                                    className="w-full p-4 rounded-[4px] bg-[var(--bg)] text-[var(--text)] text-sm border border-[var(--border)] focus:outline-none focus:border-[var(--btn-primary)] resize-none"
                                                />
                                            </div>
                                            <div className="flex justify-end">
                                                <button
                                                    type="submit"
                                                    disabled={processing}
                                                    className="editorial-btn-primary inline-flex items-center gap-2 px-6 py-2.5 font-mono text-[11px] uppercase tracking-[0.12em] disabled:opacity-50"
                                                >
                                                    <Send size={14} />
                                                    <span>{processing ? 'Mengirim...' : 'Kirim Ucapan'}</span>
                                                </button>
                                            </div>
                                        </form>
                                    </div>

                                    <div className="space-y-3">
                                        {berita.komentar && berita.komentar.length > 0 ? (
                                            berita.komentar.map((komen) => (
                                                <div
                                                    key={komen.id}
                                                    className="p-5 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] flex items-start gap-4"
                                                >
                                                    <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--btn-primary)] flex items-center justify-center font-mono font-semibold text-xs shrink-0">
                                                        {komen.nama.substring(0, 2).toUpperCase()}
                                                    </div>
                                                    <div className="flex-1 space-y-1">
                                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                                            <span className="text-[15px] font-semibold text-[var(--text)]">
                                                                {komen.nama}
                                                            </span>
                                                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                                                {formatDate(komen.created_at)}
                                                            </span>
                                                        </div>
                                                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                                                            {komen.kelas_atau_status}
                                                        </p>
                                                        <p className="text-[15px] text-[var(--text-secondary)] pt-1 leading-[1.65]">
                                                            {komen.pesan}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-[var(--text-secondary)] text-sm py-4 text-center border border-dashed border-[var(--border)] rounded-[4px]">
                                                Belum ada ucapan apresiasi. Jadilah yang pertama mengirimkan ucapan!
                                            </p>
                                        )}
                                    </div>
                                </section>
                            </article>

                            {/* Sticky Sidebar Right */}
                            <aside className="lg:col-span-4 space-y-6">
                                <div className="lg:sticky lg:top-8 space-y-6">
                                    <div className="p-6 rounded-[4px] bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] space-y-4">
                                        <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#39FF88]">
                                            REKRUTMEN RISET
                                        </div>
                                        <h4 className="font-serif text-2xl font-semibold text-white">
                                            Ingin Ikut Riset Seperti Ini?
                                        </h4>
                                        <p className="text-sm text-[#98A4C4] leading-[1.7]">
                                            FKTP membuka pendaftaran inkubasi karya ilmiah dan teknologi untuk semester baru. Terbuka bagi seluruh calon anggota dari semua peminatan.
                                        </p>
                                        <div className="pt-2 flex flex-col gap-2">
                                            <Link
                                                href="/pendaftaran"
                                                className="w-full text-center bg-[#39FF88] text-[#070D1F] hover:bg-white font-mono text-[11px] uppercase tracking-[0.12em] font-semibold py-2.5 px-4 rounded-[4px] transition-colors"
                                            >
                                                Daftar Calon Anggota
                                            </Link>
                                            <a
                                                href="https://api.whatsapp.com/send?phone=6283876509110&text=Halo%20Pengurus%20FKTP,%20saya%20tertarik%20dengan%20kegiatan%20riset"
                                                target="_blank"
                                                rel="noreferrer"
                                                className="w-full text-center bg-transparent hover:bg-white/10 text-white border border-[#1F2B52] font-mono text-[11px] uppercase tracking-[0.12em] py-2.5 px-4 rounded-[4px] transition-colors flex items-center justify-center gap-2"
                                            >
                                                <MessageSquare size={14} />
                                                <span>Tanya Pengurus FKTP</span>
                                            </a>
                                        </div>
                                    </div>

                                    <div className="p-6 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] space-y-4">
                                        <h4 className="font-serif text-xl font-semibold text-[var(--text)] pb-3 border-b border-[var(--border)]">
                                            Ringkasan Informasi
                                        </h4>
                                        <dl className="space-y-3 text-sm">
                                            <div className="flex justify-between border-b border-[var(--border)] pb-2.5">
                                                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                                                    Topik
                                                </dt>
                                                <dd className="text-[var(--text)] font-semibold text-right">
                                                    {berita.kategori?.nama ?? 'Kabar FKTP'}
                                                </dd>
                                            </div>
                                            <div className="flex justify-between border-b border-[var(--border)] pb-2.5">
                                                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                                                    Terbit
                                                </dt>
                                                <dd className="text-[var(--text)] font-semibold">
                                                    {formatDate(berita.published_at || berita.created_at)}
                                                </dd>
                                            </div>
                                            <div className="flex justify-between border-b border-[var(--border)] pb-2.5">
                                                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                                                    Pembaca
                                                </dt>
                                                <dd className="text-[var(--accent)] font-mono font-semibold">
                                                    {berita.jumlah_pembaca.toLocaleString('id-ID')} Kali
                                                </dd>
                                            </div>
                                            <div className="flex justify-between pt-1">
                                                <dt className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                                                    Publikasi
                                                </dt>
                                                <dd className="text-[var(--text)] font-semibold text-right">
                                                    Humas FKTP
                                                </dd>
                                            </div>
                                        </dl>
                                    </div>
                                </div>
                            </aside>
                        </div>
                    </div>
                </section>

                {/* Related News Section (Asymmetric 12-col layout — avoiding uniform 3-card grid) */}
                {relatedNews && relatedNews.length > 0 && (
                    <section className="w-full bg-[var(--surface)] border-t border-[var(--border)] py-16">
                        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-6 border-b border-[var(--border)]">
                                <div>
                                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
                                        KABAR KOMUNITAS LAINNYA
                                    </span>
                                    <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)] mt-1">
                                        Berita Terkait Pilihan Redaksi
                                    </h2>
                                </div>
                                <Link
                                    href="/berita"
                                    className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--btn-primary)] hover:underline"
                                >
                                    <span>Lihat Semua Berita</span>
                                    <ArrowRight size={14} />
                                </Link>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                                {relatedNews.map((item, idx) => (
                                    <div
                                        key={item.id}
                                        className={
                                            idx === 0
                                                ? 'lg:col-span-6'
                                                : 'lg:col-span-3'
                                        }
                                    >
                                        <NewsCard berita={item} />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                )}
            </div>
        </PublicLayout>
    );
}
