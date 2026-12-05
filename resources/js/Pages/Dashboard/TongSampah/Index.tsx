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
    };
    activeTab?: string;
    canManage: boolean;
}

export default function TongSampahIndex({ items = [], stats, canManage = false }: Props) {
    const [selectedTab, setSelectedTab] = useState<string>('semua');
    const [searchQuery, setSearchQuery] = useState('');
    const [processingId, setProcessingId] = useState<string | null>(null);

    const tabs = [
        { key: 'semua', label: 'Semua Baru Dihapus', count: stats.total },
        { key: 'laporan', label: 'Laporan', count: stats.laporan },
        { key: 'materi', label: 'Materi', count: stats.materi },
        { key: 'dokumentasi', label: 'Dokumentasi', count: stats.dokumentasi },
        { key: 'berita', label: 'Berita', count: stats.berita },
        { key: 'anggota', label: 'Anggota', count: stats.anggota },
        { key: 'pengurus', label: 'Pengurus', count: stats.pengurus || 0 },
        { key: 'mentor', label: 'Mentor', count: stats.mentor },
        { key: 'kumpul-rutin', label: 'Kumpul Rutin', count: stats.kumpul_rutin },
    ];

    const filteredItems = items.filter((item) => {
        const matchesTab = selectedTab === 'semua' || item.modul === selectedTab;
        const matchesSearch =
            item.judul.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (item.deskripsi && item.deskripsi.toLowerCase().includes(searchQuery.toLowerCase())) ||
            item.modul_label.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesTab && matchesSearch;
    });

    const handleRestore = (item: TrashItem) => {
        if (!confirm(`Pulihkan "${item.judul}" kembali ke data aktif?`)) return;
        setProcessingId(`restore-${item.modul}-${item.id}`);
        router.post(
            route('dashboard.tong-sampah.restore', { modul: item.modul, id: item.id }),
            {},
            {
                onFinish: () => setProcessingId(null),
            }
        );
    };

    const handleForceDelete = (item: TrashItem) => {
        if (
            !confirm(
                `PERINGATAN: Apakah Anda yakin ingin MENGHAPUS PERMANEN "${item.judul}"?\n\nData yang dihapus permanen tidak dapat dikembalikan lagi!`
            )
        ) {
            return;
        }
        setProcessingId(`force-${item.modul}-${item.id}`);
        router.delete(
            route('dashboard.tong-sampah.force-delete', { modul: item.modul, id: item.id }),
            {
                onFinish: () => setProcessingId(null),
            }
        );
    };

    const handleEmptyAll = () => {
        if (
            !confirm(
                'PERINGATAN KRUSIAL:\nApakah Anda yakin ingin MENGOSONGKAN SELURUH ISI TONG SAMPAH?\n\nSemua data di tong sampah akan dihapus secara permanen dan tidak bisa dipulihkan!'
            )
        ) {
            return;
        }
        router.post(route('dashboard.tong-sampah.empty'));
    };

    const getModulColor = (modul: string) => {
        switch (modul) {
            case 'laporan':
                return 'bg-blue-50 text-blue-700 border-blue-200';
            case 'materi':
                return 'bg-indigo-50 text-indigo-700 border-indigo-200';
            case 'dokumentasi':
                return 'bg-amber-50 text-amber-700 border-amber-200';
            case 'berita':
                return 'bg-rose-50 text-rose-700 border-rose-200';
            case 'anggota':
                return 'bg-emerald-50 text-emerald-700 border-emerald-200';
            case 'pengurus':
                return 'bg-amber-50 text-amber-700 border-amber-200';
            case 'kredensial':
                return 'bg-cyan-50 text-cyan-700 border-cyan-200';
            case 'mentor':
                return 'bg-purple-50 text-purple-700 border-purple-200';
            case 'kumpul-rutin':
                return 'bg-sky-50 text-sky-700 border-sky-200';
            case 'notulensi':
                return 'bg-teal-50 text-teal-700 border-teal-200';
            default:
                return 'bg-slate-50 text-slate-700 border-slate-200';
        }
    };

    return (
        <DashboardLayout title="Baru Dihapus">
            <Head title="Baru Dihapus - Dashboard FKTP" />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold mb-2">
                            <span className="material-symbols-outlined text-[15px]">delete</span>
                            <span>Recycle Bin & Pemulihan Data</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                            Baru Dihapus
                        </h1>
                        <p className="text-sm sm:text-base text-slate-500 mt-1">
                            Data yang dihapus dari modul dashboard disimpan di sini. Anda dapat memulihkannya (restore) atau menghapusnya secara permanen.
                        </p>
                    </div>

                    {canManage && stats.total > 0 && (
                        <button
                            type="button"
                            onClick={handleEmptyAll}
                            className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm shadow-md shadow-red-500/20 transition-all active:scale-95 shrink-0"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth="2"
                                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                            </svg>
                            <span>Kosongkan Tong Sampah</span>
                        </button>
                    )}
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">auto_delete</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Sampah</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.total} Item</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">description</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Laporan & Materi</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.laporan + stats.materi} Item</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">group_remove</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Akun & Member</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.anggota + stats.kredensial + stats.mentor} Item</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">event_busy</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Kegiatan & Berita</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.kumpul_rutin + stats.notulensi + stats.berita} Item</div>
                        </div>
                    </div>
                </div>

                {/* Filter Tabs & Search Row */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                        {tabs.map((tab) => (
                            <button
                                key={tab.key}
                                type="button"
                                onClick={() => setSelectedTab(tab.key)}
                                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                                    selectedTab === tab.key
                                        ? 'bg-[#0054d6] text-white shadow-md shadow-blue-500/20'
                                        : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                                }`}
                            >
                                <span>{tab.label}</span>
                                {tab.count > 0 && (
                                    <span
                                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                            selectedTab === tab.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                                        }`}
                                    >
                                        {tab.count}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                    <div className="relative min-w-[240px]">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari item di tong sampah..."
                            className="w-full bg-white border border-slate-200 rounded-2xl py-2 pl-9 pr-4 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0054d6] shadow-xs"
                        />
                        <span className="material-symbols-outlined text-[18px] text-slate-400 absolute left-3 top-2.5">
                            search
                        </span>
                    </div>
                </div>

                {/* Table List of Deleted Items */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 overflow-hidden">
                    {filteredItems.length === 0 ? (
                        <div className="py-16 text-center">
                            <div className="w-16 h-16 mx-auto rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                                <span className="material-symbols-outlined text-3xl">delete_outline</span>
                            </div>
                            <h3 className="text-base font-bold text-slate-700">Tong Sampah Bersih</h3>
                            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                                {searchQuery
                                    ? 'Tidak ada item sampah yang cocok dengan pencarian Anda.'
                                    : 'Tidak ada item yang berada di tong sampah saat ini. Semua data aktif dan aman.'}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider">
                                        <th className="pb-4 pl-2">Modul</th>
                                        <th className="pb-4">Nama / Judul Item</th>
                                        <th className="pb-4">Keterangan</th>
                                        <th className="pb-4">Waktu Dihapus</th>
                                        <th className="pb-4 pr-2 text-right">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50 text-sm">
                                    {filteredItems.map((item) => (
                                        <tr key={`${item.modul}-${item.id}`} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="py-4 pl-2 whitespace-nowrap">
                                                <span
                                                    className={`px-3 py-1 rounded-full text-xs font-semibold border ${getModulColor(
                                                        item.modul
                                                    )}`}
                                                >
                                                    {item.modul_label}
                                                </span>
                                            </td>
                                            <td className="py-4 max-w-xs">
                                                <div className="font-bold text-slate-800 line-clamp-1">{item.judul}</div>
                                                <div className="text-xs text-slate-400 mt-0.5">ID #{item.id}</div>
                                            </td>
                                            <td className="py-4 text-xs text-slate-500 max-w-sm">
                                                <span className="line-clamp-2">{item.deskripsi || '-'}</span>
                                            </td>
                                            <td className="py-4 text-xs text-slate-500 whitespace-nowrap">
                                                {item.dihapus_pada || '-'}
                                            </td>
                                            <td className="py-4 pr-2 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRestore(item)}
                                                        disabled={processingId === `restore-${item.modul}-${item.id}`}
                                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold transition-colors disabled:opacity-50"
                                                        title="Pulihkan data ini"
                                                    >
                                                        <span className="material-symbols-outlined text-[14px]">restore_from_trash</span>
                                                        <span>Pulihkan</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        onClick={() => handleForceDelete(item)}
                                                        disabled={processingId === `force-${item.modul}-${item.id}`}
                                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-semibold transition-colors disabled:opacity-50"
                                                        title="Hapus permanen dari database"
                                                    >
                                                        <span className="material-symbols-outlined text-[14px]">delete_forever</span>
                                                        <span>Hapus</span>
                                                    </button>
                                                </div>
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

