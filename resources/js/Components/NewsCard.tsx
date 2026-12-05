import { Link } from '@inertiajs/react';
import { Berita } from '@/types';
import { Award, Calendar, ChevronRight, Eye, Medal, Trophy } from '@/Components/Icons';

interface NewsCardProps {
    berita: Berita;
}

export default function NewsCard({ berita }: NewsCardProps) {
    function formatDate(dateStr: string) {
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString('id-ID', {
                day: '2-digit',
                month: 'short',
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
        <article className="editorial-card group flex flex-col overflow-hidden">
            <div className="relative h-52 w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-alt)]">
                <img
                    src={berita.gambar_utama}
                    alt={berita.judul}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300 ease-out"
                />

                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-[4px] bg-[#0A1128] text-white border border-[#1F2B52] font-mono text-[10px] uppercase tracking-[0.12em]">
                    {berita.kategori?.nama ?? 'WARTA'}
                </span>

                {berita.tipe_prestasi && (
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-[4px] bg-[#047857] text-white font-mono text-[10px] uppercase tracking-[0.12em] flex items-center gap-1.5">
                        <PrestasiIcon size={12} />
                        <span>{berita.tipe_prestasi}</span>
                    </span>
                )}

                <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded-[4px] bg-[#0A1128]/90 text-white font-mono text-[10px] tracking-[0.1em] flex items-center gap-1">
                    <Eye size={12} />
                    <span>{berita.jumlah_pembaca.toLocaleString('id-ID')}</span>
                </span>
            </div>

            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                        <Calendar size={13} className="text-[var(--btn-primary)]" />
                        <time>{formatDate(berita.published_at || berita.created_at)}</time>
                        <span>•</span>
                        <span>{berita.estimasi_baca}</span>
                    </div>

                    <Link href={`/berita/${berita.slug}`} className="block">
                        <h3 className="font-serif text-[24px] font-semibold text-[var(--text)] group-hover:text-[var(--btn-primary)] transition-colors leading-[1.2] line-clamp-2">
                            {berita.judul}
                        </h3>
                    </Link>

                    <p className="text-[15px] text-[var(--text-secondary)] line-clamp-2 leading-[1.7]">
                        {berita.ringkasan}
                    </p>

                    {berita.hashtags && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {berita.hashtags
                                .split(/[,\s]+/)
                                .filter(Boolean)
                                .slice(0, 3)
                                .map((tag, tIdx) => (
                                    <span
                                        key={tIdx}
                                        className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] font-mono text-[10px] tracking-[0.08em]"
                                    >
                                        #{tag.replace(/^#/, '')}
                                    </span>
                                ))}
                        </div>
                    )}
                </div>

                <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                        {berita.kategori?.nama ?? 'PUBLIKASI'}
                    </span>
                    <Link
                        href={`/berita/${berita.slug}`}
                        className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--btn-primary)] flex items-center gap-1"
                    >
                        <span>Baca</span>
                        <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
                    </Link>
                </div>
            </div>
        </article>
    );
}
