import { Link } from '@inertiajs/react';
import { Hash } from '@/Components/Icons';

export default function PopularTopicsWidget() {
    const topics = [
        { label: '#PrestasiSiswa', count: 18, kategori: 'prestasi-dan-juara' },
        { label: '#Inovasi2025', count: 12, kategori: 'prestasi-dan-juara' },
        { label: '#KumpulRutin', count: 9, kategori: 'kumpul-rutin-dan-latihan' },
        { label: '#PengabdianMasyarakat', count: 14, kategori: 'pengabdian-sosial' },
        { label: '#PendaftaranEkskul', count: 7, kategori: 'pengumuman-resmi' },
        { label: '#AgendaFKTP', count: 11, kategori: 'agenda-dan-liputan-acara' },
    ];

    return (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6 space-y-4">
            <div className="flex items-center gap-2 pb-3 border-b border-[var(--border)]">
                <Hash size={17} className="text-[var(--btn-primary)]" />
                <h3 className="font-serif text-xl font-semibold text-[var(--text)]">
                    Indeks Topik Populer
                </h3>
            </div>
            <p className="text-sm text-[var(--text-secondary)] leading-[1.6]">
                Jelajahi berita dan liputan berdasarkan topik yang paling sering dibahas:
            </p>
            <div className="flex flex-wrap gap-2">
                {topics.map((item, idx) => (
                    <Link
                        key={idx}
                        href={`/berita?kategori=${item.kategori}`}
                        className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)] hover:bg-[var(--surface-alt)] font-mono text-[11px] text-[var(--text)] transition-colors flex items-center gap-1.5"
                    >
                        <span>{item.label}</span>
                        <span className="text-[10px] text-[var(--text-secondary)]">
                            [{item.count}]
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
}
