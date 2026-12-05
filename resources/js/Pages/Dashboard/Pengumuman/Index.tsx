import { Head, Link } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

interface PengumumanItem {
    id: number;
    judul: string;
    ringkasan: string;
    konten: string;
    target_audiens: string;
    published_at: string | null;
    penulis?: { name: string };
    kategori?: { nama: string };
}

interface Props {
    pengumumanList: {
        data: PengumumanItem[];
        links: { url: string | null; label: string; active: boolean }[];
    };
    targetAudiensLabels: Record<string, string>;
    userRole: string;
}

export default function PengumumanInternalIndex({
    pengumumanList,
    targetAudiensLabels,
    userRole,
}: Props) {
    const items = pengumumanList?.data ?? [];

    return (
        <DashboardLayout
            title="Pengumuman Internal"
            description="Informasi dan pengumuman resmi internal FKTP SMKN 1 Cimahi sesuai peran Anda."
        >
            <Head title="Pengumuman Internal - FKTP SMKN 1 Cimahi" />

            <div className="space-y-4">
                {userRole === 'mentor' && (
                    <div className="bg-[var(--surface)] border border-[var(--btn-primary)] rounded-[4px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] block">
                                Informasi Khusus Mentor
                            </span>
                            <p className="text-sm text-[var(--text)] font-medium">
                                Anda dapat membuat pengumuman internal, namun pengumuman dari Mentor <strong>khusus hanya untuk Pengurus FKTP saja</strong> (tidak tampil di publik maupun anggota).
                            </p>
                        </div>
                        <Link
                            href={route('dashboard.berita')}
                            className="editorial-btn-primary px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] shrink-0 text-center"
                        >
                            + Buat Pengumuman Pengurus
                        </Link>
                    </div>
                )}

                {items.length === 0 ? (
                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-10 text-center space-y-2">
                        <p className="font-serif text-xl font-semibold text-[var(--text)]">
                            Belum ada pengumuman internal untuk peran {userRole}
                        </p>
                        <p className="text-sm text-[var(--text-secondary)]">
                            Pengumuman khusus untuk peran Anda akan muncul di halaman ini begitu diterbitkan oleh Admin atau Pengurus.
                        </p>
                    </div>
                ) : (
                    items.map((item) => (
                        <article
                            key={item.id}
                            className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6 space-y-3"
                        >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
                                <span className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--btn-primary)]">
                                    {targetAudiensLabels[item.target_audiens] ?? item.target_audiens}
                                </span>
                                <span className="text-xs text-[var(--text-secondary)]">
                                    {item.published_at
                                        ? new Date(item.published_at).toLocaleDateString('id-ID', {
                                              day: 'numeric',
                                              month: 'long',
                                              year: 'numeric',
                                          })
                                        : '-'}{' '}
                                    {item.penulis?.name ? `• oleh ${item.penulis.name}` : ''}
                                </span>
                            </div>

                            <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                {item.judul}
                            </h2>
                            <p className="text-sm font-medium text-[var(--text-secondary)]">
                                {item.ringkasan}
                            </p>
                            <div className="pt-2 text-sm text-[var(--text)] leading-relaxed whitespace-pre-line">
                                {item.konten.replace(/<[^>]+>/g, '')}
                            </div>
                        </article>
                    ))
                )}

                {pengumumanList?.links && pengumumanList.links.length > 3 && (
                    <div className="flex justify-center gap-1.5 pt-2">
                        {pengumumanList.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || '#'}
                                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold border ${
                                    link.active
                                        ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                        : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>
        </DashboardLayout>
    );
}
