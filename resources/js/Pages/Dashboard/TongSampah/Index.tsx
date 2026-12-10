import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

interface TrashItem {
    id: number;
    modul: string;
    modul_label: string;
    judul: string;
    deskripsi: string | null;
    dihapus_pada: string;
    sisa_hari?: number;
}

interface Props {
    items: TrashItem[];
    stats: {
        total: number;
        laporan: number;
        materi: number;
        dokumentasi: number;
        berita: number;
        anggota: number;
        pengurus?: number;
        kredensial: number;
        mentor: number;
        kumpul_rutin: number;
        notulensi: number;
        pemasukan?: number;
        pengeluaran?: number;
        libur_kas?: number;
    };
    activeTab?: string;
    canManage: boolean;
}

export default function TongSampahIndex({ items = [], stats }: Props) {
    const [selectedTab, setSelectedTab] = useState<string>('semua');
    const [searchQuery, setSearchQuery] = useState('');
    const [processingId, setProcessingId] = useState<string | null>(null);

    const tabs = [
        { key: 'semua', label: 'Semua', count: stats.total },
        { key: 'pemasukan', label: 'Pemasukan Kas', count: stats.pemasukan || 0 },
        { key: 'pengeluaran', label: 'Pengeluaran Kas', count: stats.pengeluaran || 0 },
        { key: 'libur-kas', label: 'Libur Kas', count: stats.libur_kas || 0 },
        { key: 'laporan', label: 'Laporan', count: stats.laporan },
        { key: 'materi', label: 'Materi', count: stats.materi },
        { key: 'dokumentasi', label: 'Dokumentasi', count: stats.dokumentasi },
        { key: 'berita', label: 'Berita', count: stats.berita },
        { key: 'notulensi', label: 'Notulensi', count: stats.notulensi },
        { key: 'anggota', label: 'Anggota', count: stats.anggota },
        { key: 'pengurus', label: 'Pengurus', count: stats.pengurus || 0 },
        { key: 'mentor', label: 'Mentor', count: stats.mentor },
        { key: 'kredensial', label: 'Kredensial', count: stats.kredensial },
        { key: 'kumpul-rutin', label: 'Kumpul Rutin', count: stats.kumpul_rutin },
    ];

    const filteredItems = items.filter((item) => {
        const matchesTab = selectedTab === 'semua' || item.modul === selectedTab;
        const q = searchQuery.trim().toLowerCase();
        const matchesSearch =
            !q ||
            item.judul.toLowerCase().includes(q) ||
            (item.deskripsi && item.deskripsi.toLowerCase().includes(q)) ||
            item.modul_label.toLowerCase().includes(q);
        return matchesTab && matchesSearch;
    });

    const handleRestore = (item: TrashItem) => {
        if (!confirm(`Pulihkan "${item.judul}" kembali ke data aktif?`)) return;
        setProcessingId(`restore-${item.modul}-${item.id}`);
        router.post(
            route('dashboard.tong-sampah.restore', { modul: item.modul, id: item.id }),
            {},
            {
                preserveScroll: true,
                onFinish: () => setProcessingId(null),
            },
        );
    };

    const handleForceDelete = (item: TrashItem) => {
        if (
            !confirm(
                `PERINGATAN: Yakin ingin MENGHAPUS PERMANEN "${item.judul}"?\n\nData yang dihapus permanen tidak dapat dikembalikan lagi.`,
            )
        ) {
            return;
        }
        setProcessingId(`force-${item.modul}-${item.id}`);
        router.delete(route('dashboard.tong-sampah.force-delete', { modul: item.modul, id: item.id }), {
            preserveScroll: true,
            onFinish: () => setProcessingId(null),
        });
    };

    const handleEmptyAll = () => {
        if (
            !confirm(
                'PERINGATAN: Kosongkan seluruh isi Baru Dihapus milik akun Anda?\n\nSemua item yang Anda hapus akan dihapus permanen dan tidak dapat dipulihkan.',
            )
        ) {
            return;
        }
        router.post(route('dashboard.tong-sampah.empty'), {}, { preserveScroll: true });
    };

    return (
        <DashboardLayout title="Baru Dihapus" description="Item yang Anda hapus disimpan pribadi selama 30 hari sebelum dihapus permanen secara otomatis.">
            <Head title="Baru Dihapus - FKTP SMKN 1 Cimahi" />

            <div className="space-y-6">
                {/* Header */}
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                            Baru Dihapus Pribadi (Otomatis Terhapus Permanen Setelah 30 Hari)
                        </div>
                        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--text)] mt-1">
                            Baru Dihapus ({stats.total})
                        </h1>
                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                            Hanya menampilkan item yang dihapus oleh akun Anda sendiri. Akun lain tidak dapat melihat, memulihkan, atau menghapus item di sini.
                        </p>
                    </div>

                    {stats.total > 0 && (
                        <button
                            type="button"
                            onClick={handleEmptyAll}
                            className="px-4 py-2.5 rounded-[4px] bg-red-600 hover:bg-red-700 text-white text-xs font-semibold uppercase tracking-[0.06em] shrink-0 cursor-pointer"
                        >
                            Kosongkan Baru Dihapus Saya
                        </button>
                    )}
                </div>

                {/* Filter Jenis Item & Pencarian */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setSelectedTab(tab.key)}
                                className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold whitespace-nowrap border cursor-pointer flex items-center gap-1.5 ${
                                    selectedTab === tab.key
                                        ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                        : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--btn-primary)]'
                                }`}
                            >
                                <span>{tab.label}</span>
                                {tab.count > 0 && (
                                    <span className="px-1.5 py-0.2 rounded bg-black/10 text-[10px] font-bold">{tab.count}</span>
                                )}
                            </button>
                        ))}
                    </div>

                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Cari judul atau jenis item..."
                        className="min-w-[230px] px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                    />
                </div>

                {/* Daftar Item */}
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] overflow-hidden">
                    {filteredItems.length === 0 ? (
                        <div className="py-16 px-4 text-center space-y-2">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Baru Dihapus Kosong</h3>
                            <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
                                {searchQuery || selectedTab !== 'semua'
                                    ? 'Tidak ada item yang cocok dengan pencarian atau filter jenis item.'
                                    : 'Belum ada item yang Anda hapus. Item yang Anda hapus akan muncul di sini selama 30 hari.'}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-[var(--surface-alt)] border-b border-[var(--border)] text-[var(--text-secondary)] uppercase">
                                    <tr>
                                        <th className="px-4 py-3">Jenis</th>
                                        <th className="px-4 py-3">Item</th>
                                        <th className="px-4 py-3">Keterangan</th>
                                        <th className="px-4 py-3">Dihapus Pada</th>
                                        <th className="px-4 py-3 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border)]">
                                    {filteredItems.map((item) => (
                                        <tr key={`${item.modul}-${item.id}`} className="hover:bg-[var(--surface-alt)]/50">
                                            <td className="px-4 py-3 whitespace-nowrap">
                                                <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[11px] font-semibold text-[var(--text)]">
                                                    {item.modul_label}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-[var(--text)]">{item.judul}</div>
                                                {typeof item.sisa_hari === 'number' && (
                                                    <div className="text-[10px] text-[var(--text-secondary)]">
                                                        Otomatis terhapus permanen dalam {item.sisa_hari} hari
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-[var(--text-secondary)] max-w-xs truncate">
                                                {item.deskripsi || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-[var(--text-secondary)] whitespace-nowrap">
                                                {item.dihapus_pada || '-'}
                                            </td>
                                            <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                                                <button
                                                    type="button"
                                                    disabled={processingId === `restore-${item.modul}-${item.id}`}
                                                    onClick={() => handleRestore(item)}
                                                    className="px-2.5 py-1 rounded-[4px] border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-semibold cursor-pointer disabled:opacity-40"
                                                >
                                                    Pulihkan
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={processingId === `force-${item.modul}-${item.id}`}
                                                    onClick={() => handleForceDelete(item)}
                                                    className="px-2.5 py-1 rounded-[4px] border border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400 font-semibold cursor-pointer disabled:opacity-40"
                                                >
                                                    Hapus Permanen
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
