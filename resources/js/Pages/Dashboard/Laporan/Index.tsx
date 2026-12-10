import { FormEvent, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { CheckCircle2, Download, FileText, Trash2, X } from '@/Components/Icons';

interface TemplateVersion {
    id: number;
    versi: number;
    catatan_versi: string;
    file_name: string;
    file_size: number;
    is_active: boolean;
    uploaded_by: string;
    created_at: string;
    download_url: string;
}

interface TemplateItem {
    id: number;
    nama: string;
    kategori: string;
    deskripsi: string;
    versi_aktif: number;
    file_name: string;
    file_size: number;
    updated_at: string;
    download_url: string | null;
    versions: TemplateVersion[];
}

interface LaporanItem {
    id: number;
    nama_kegiatan: string;
    kategori: string;
    periode: string;
    kegiatan_id: number | null;
    kegiatan?: { id: number; nama_kegiatan: string } | null;
    template_laporan_id: number | null;
    template_nama?: string | null;
    mentor?: { id: number; name: string } | null;
    ringkasan_pelaksanaan: string;
    kendala?: string | null;
    rekomendasi?: string | null;
    total_hadir: number;
    file_name?: string | null;
    has_file: boolean;
    download_url?: string | null;
    created_at?: string;
}

interface Props {
    laporanList: LaporanItem[];
    templateList: TemplateItem[];
    kategoriOptions: string[];
    kegiatanList: { id: number; nama_kegiatan: string }[];
    canManage: boolean;
    canManageLaporan?: boolean;
    showTrash: boolean;
    trashCount: number;
}

export default function LaporanIndex({
    laporanList = [],
    templateList = [],
    kategoriOptions = [],
    kegiatanList = [],
    canManage,
    canManageLaporan = false,
    showTrash,
    trashCount,
}: Props) {
    const canCrudLaporan = canManageLaporan || canManage;
    const [tab, setTab] = useState<'laporan' | 'template'>('laporan');
    const [filterKategori, setFilterKategori] = useState('');
    const [showTemplateModal, setShowTemplateModal] = useState(false);
    const [versionTarget, setVersionTarget] = useState<TemplateItem | null>(null);
    const [historyTarget, setHistoryTarget] = useState<TemplateItem | null>(null);
    const [showLaporanModal, setShowLaporanModal] = useState(false);
    const [editingLaporan, setEditingLaporan] = useState<LaporanItem | null>(null);

    const templateForm = useForm<{
        nama: string;
        kategori: string;
        deskripsi: string;
        catatan_versi: string;
        berkas: File | null;
    }>({
        nama: '',
        kategori: kategoriOptions[0] || 'Laporan Kegiatan',
        deskripsi: '',
        catatan_versi: 'Versi awal',
        berkas: null,
    });

    const versionForm = useForm<{ catatan_versi: string; berkas: File | null }>({
        catatan_versi: '',
        berkas: null,
    });

    const laporanForm = useForm<{
        nama_kegiatan: string;
        kategori: string;
        periode: string;
        kegiatan_id: string;
        template_laporan_id: string;
        ringkasan_pelaksanaan: string;
        kendala: string;
        rekomendasi: string;
        total_hadir: string;
        berkas: File | null;
    }>({
        nama_kegiatan: '',
        kategori: kategoriOptions[0] || 'Laporan Kegiatan',
        periode: '',
        kegiatan_id: '',
        template_laporan_id: '',
        ringkasan_pelaksanaan: '',
        kendala: '',
        rekomendasi: '',
        total_hadir: '0',
        berkas: null,
    });

    const filteredTemplates = filterKategori
        ? templateList.filter((t) => t.kategori === filterKategori)
        : templateList;

    const filteredLaporan = filterKategori
        ? laporanList.filter((l) => l.kategori === filterKategori)
        : laporanList;

    const submitTemplate = (e: FormEvent) => {
        e.preventDefault();
        templateForm.post(route('dashboard.laporan.template.store'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setShowTemplateModal(false);
                templateForm.reset();
            },
        });
    };

    const submitVersion = (e: FormEvent) => {
        e.preventDefault();
        if (!versionTarget) return;
        versionForm.post(route('dashboard.laporan.template.versi.store', versionTarget.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setVersionTarget(null);
                versionForm.reset();
            },
        });
    };

    const openCreateLaporan = () => {
        setEditingLaporan(null);
        laporanForm.reset();
        setShowLaporanModal(true);
    };

    const openEditLaporan = (lap: LaporanItem) => {
        setEditingLaporan(lap);
        laporanForm.setData({
            nama_kegiatan: lap.nama_kegiatan || '',
            kategori: lap.kategori || 'Laporan Kegiatan',
            periode: lap.periode || '',
            kegiatan_id: lap.kegiatan_id ? String(lap.kegiatan_id) : '',
            template_laporan_id: lap.template_laporan_id ? String(lap.template_laporan_id) : '',
            ringkasan_pelaksanaan: lap.ringkasan_pelaksanaan || '',
            kendala: lap.kendala || '',
            rekomendasi: lap.rekomendasi || '',
            total_hadir: String(lap.total_hadir ?? 0),
            berkas: null,
        });
        setShowLaporanModal(true);
    };

    const submitLaporan = (e: FormEvent) => {
        e.preventDefault();
        const url = editingLaporan
            ? route('dashboard.laporan.update', editingLaporan.id)
            : route('dashboard.laporan.store');
        laporanForm.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setShowLaporanModal(false);
                setEditingLaporan(null);
                laporanForm.reset();
            },
        });
    };

    return (
        <DashboardLayout
            title="Laporan, Proposal & Template"
            description="Unggah dan arsipkan hasil laporan atau proposal, serta kelola template resmi FKTP. Pengelolaan (CRUD) khusus Sekretaris; Pembina, Ketua, Wakil, dan Bendahara hanya dapat melihat dan mengunduh."
        >
            <Head title="Laporan & Proposal - FKTP SMKN 1 Cimahi" />

            <div className="space-y-6">
                {/* Tabs & Action Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setTab('laporan')}
                            className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.06em] border transition-colors cursor-pointer ${
                                tab === 'laporan'
                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]'
                            }`}
                        >
                            Hasil Laporan &amp; Proposal ({laporanList.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setTab('template')}
                            className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.06em] border transition-colors cursor-pointer ${
                                tab === 'template'
                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)]'
                            }`}
                        >
                            Template Impor / Ekspor ({templateList.length})
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={filterKategori}
                            onChange={(e) => setFilterKategori(e.target.value)}
                            className="px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                        >
                            <option value="">Semua Kategori</option>
                            {kategoriOptions.map((k) => (
                                <option key={k} value={k}>{k}</option>
                            ))}
                        </select>

                        {canManage && tab === 'template' && (
                            <button
                                type="button"
                                onClick={() => setShowTemplateModal(true)}
                                className="editorial-btn-primary px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em]"
                            >
                                + Upload Template
                            </button>
                        )}
                        {canCrudLaporan && tab === 'laporan' && (
                            <>
                                <button
                                    type="button"
                                    onClick={() =>
                                        router.get(route('dashboard.laporan'), { trash: showTrash ? undefined : 1 }, { preserveState: true })
                                    }
                                    className="editorial-btn-secondary px-3 py-2 text-xs font-semibold inline-flex items-center gap-1"
                                >
                                    <Trash2 size={14} /> {showTrash ? 'Kembali' : `Sampah (${trashCount})`}
                                </button>
                                <button
                                    type="button"
                                    onClick={openCreateLaporan}
                                    className="editorial-btn-primary px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] cursor-pointer"
                                >
                                    + Unggah Laporan / Proposal
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* TAB 1: PERPUSTAKAAN TEMPLATE */}
                {tab === 'template' && (
                    filteredTemplates.length === 0 ? (
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-12 text-center space-y-2">
                            <FileText size={28} className="mx-auto text-[var(--text-secondary)] opacity-50" />
                            <p className="font-serif text-xl font-semibold text-[var(--text)]">Belum ada template laporan</p>
                            <p className="text-xs text-[var(--text-secondary)]">
                                Sekretaris dapat mengunggah template format DOCX, XLSX, atau PDF (maks 10 MB).
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredTemplates.map((tpl) => (
                                <div
                                    key={tpl.id}
                                    className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 flex flex-col justify-between gap-4"
                                >
                                    <div className="space-y-2">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="px-2 py-0.5 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] text-[10px] font-semibold uppercase text-[var(--btn-primary)]">
                                                {tpl.kategori}
                                            </span>
                                            <span className="px-2 py-0.5 rounded-[4px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-semibold">
                                                Template Aktif • v{tpl.versi_aktif}
                                            </span>
                                        </div>
                                        <h3 className="font-serif text-xl font-semibold text-[var(--text)]">{tpl.nama}</h3>
                                        {tpl.deskripsi && <p className="text-xs text-[var(--text-secondary)]">{tpl.deskripsi}</p>}
                                        <p className="text-[11px] text-[var(--text-secondary)] truncate">
                                            File: <strong>{tpl.file_name}</strong> • Diperbarui {tpl.updated_at}
                                        </p>
                                    </div>

                                    <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                                        {tpl.download_url && (
                                            <a
                                                href={tpl.download_url}
                                                className="editorial-btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                                            >
                                                <Download size={13} /> Unduh Aktif
                                            </a>
                                        )}
                                        {canManage && (
                                            <div className="flex items-center gap-2 text-xs">
                                                <button
                                                    type="button"
                                                    onClick={() => setVersionTarget(tpl)}
                                                    className="font-semibold text-[var(--btn-primary)] hover:underline"
                                                >
                                                    + Versi
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setHistoryTarget(tpl)}
                                                    className="font-semibold text-[var(--text-secondary)] hover:text-[var(--text)]"
                                                >
                                                    Riwayat ({tpl.versions.length})
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )
                )}

                {/* TAB 2: LAPORAN TERISI */}
                {tab === 'laporan' && (
                    <div className="space-y-4">
                        <div className="flex justify-end">
                            <a
                                href={route('dashboard.laporan.export-pdf')}
                                className="editorial-btn-secondary px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                            >
                                <Download size={14} /> Ekspor Rekap PDF
                            </a>
                        </div>

                        {filteredLaporan.length === 0 ? (
                            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-12 text-center text-sm text-[var(--text-secondary)]">
                                Belum ada laporan terisi.
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {filteredLaporan.map((lap) => (
                                    <div key={lap.id} className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 flex flex-col justify-between gap-3">
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold uppercase">
                                                <span className="text-[var(--accent)]">{lap.kategori}</span>
                                                <span className="text-[var(--text-secondary)]">{lap.periode || lap.created_at}</span>
                                            </div>
                                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">{lap.nama_kegiatan}</h3>
                                            <p className="text-xs text-[var(--text-secondary)] line-clamp-3">{lap.ringkasan_pelaksanaan}</p>
                                            {lap.kegiatan && (
                                                <p className="text-[11px] text-[var(--btn-primary)]">
                                                    Tertaut ke kegiatan: {lap.kegiatan.nama_kegiatan}
                                                </p>
                                            )}
                                        </div>

                                        <div className="pt-3 border-t border-[var(--border)] flex items-center justify-between gap-2">
                                            {lap.download_url ? (
                                                <a
                                                    href={lap.download_url}
                                                    className="editorial-btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5"
                                                >
                                                    <Download size={13} /> Unduh Berkas
                                                </a>
                                            ) : (
                                                <span className="text-xs text-[var(--text-secondary)]">Tanpa berkas</span>
                                            )}

                                            {canCrudLaporan && !showTrash && (
                                                <div className="flex items-center gap-3">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditLaporan(lap)}
                                                        className="text-xs font-semibold text-[var(--btn-primary)] hover:underline cursor-pointer"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (confirm(`Pindahkan "${lap.nama_kegiatan}" ke Baru Dihapus?`)) {
                                                                router.delete(route('dashboard.laporan.destroy', lap.id));
                                                            }
                                                        }}
                                                        className="text-xs font-semibold text-red-500 hover:underline cursor-pointer"
                                                    >
                                                        Hapus
                                                    </button>
                                                </div>
                                            )}
                                            {canCrudLaporan && showTrash && (
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(route('dashboard.laporan.restore', lap.id))}
                                                    className="editorial-btn-primary px-3 py-1.5 text-xs font-semibold"
                                                >
                                                    Pulihkan
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* MODAL UPLOAD TEMPLATE BARU */}
            {showTemplateModal && (
                <div className="fixed inset-0 z-[9990] bg-[#0A1128]/75 flex items-center justify-center p-4" onClick={() => setShowTemplateModal(false)}>
                    <div onClick={(e) => e.stopPropagation()} className="modal-enter w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">Upload Template Laporan</h3>
                            <button type="button" onClick={() => setShowTemplateModal(false)}><X size={18} /></button>
                        </div>
                        <form onSubmit={submitTemplate} className="space-y-3">
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Nama Template *</label>
                                <input
                                    type="text"
                                    required
                                    value={templateForm.data.nama}
                                    onChange={(e) => templateForm.setData('nama', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Kategori *</label>
                                <select
                                    value={templateForm.data.kategori}
                                    onChange={(e) => templateForm.setData('kategori', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                >
                                    {kategoriOptions.map((k) => <option key={k} value={k}>{k}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Berkas (DOCX, XLSX, PDF — maks 10 MB) *</label>
                                <input
                                    type="file"
                                    required
                                    accept=".docx,.xlsx,.pdf"
                                    onChange={(e) => templateForm.setData('berkas', e.target.files?.[0] ?? null)}
                                    className="w-full text-xs text-[var(--text-secondary)]"
                                />
                                {templateForm.errors.berkas && <p className="text-xs text-red-500 mt-1">{templateForm.errors.berkas}</p>}
                            </div>
                            <button type="submit" disabled={templateForm.processing} className="editorial-btn-primary w-full py-2.5 text-xs font-semibold uppercase">
                                {templateForm.processing ? 'Mengunggah...' : 'Simpan Template'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL UPLOAD VERSI BARU */}
            {versionTarget && (
                <div className="fixed inset-0 z-[9990] bg-[#0A1128]/75 flex items-center justify-center p-4" onClick={() => setVersionTarget(null)}>
                    <div onClick={(e) => e.stopPropagation()} className="modal-enter w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Versi Baru: {versionTarget.nama}</h3>
                            <button type="button" onClick={() => setVersionTarget(null)}><X size={18} /></button>
                        </div>
                        <form onSubmit={submitVersion} className="space-y-3">
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Catatan Pembaruan</label>
                                <input
                                    type="text"
                                    value={versionForm.data.catatan_versi}
                                    onChange={(e) => versionForm.setData('catatan_versi', e.target.value)}
                                    placeholder="Contoh: Tambah tanda tangan pembina"
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">File Baru (DOCX, XLSX, PDF — maks 10 MB) *</label>
                                <input
                                    type="file"
                                    required
                                    accept=".docx,.xlsx,.pdf"
                                    onChange={(e) => versionForm.setData('berkas', e.target.files?.[0] ?? null)}
                                    className="w-full text-xs text-[var(--text-secondary)]"
                                />
                                {versionForm.errors.berkas && <p className="text-xs text-red-500 mt-1">{versionForm.errors.berkas}</p>}
                            </div>
                            <button type="submit" disabled={versionForm.processing} className="editorial-btn-primary w-full py-2.5 text-xs font-semibold uppercase">
                                {versionForm.processing ? 'Mengunggah...' : 'Aktifkan Versi Baru'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* MODAL RIWAYAT VERSI + KEMBALIKAN */}
            {historyTarget && (
                <div className="fixed inset-0 z-[9990] bg-[#0A1128]/75 flex items-center justify-center p-4" onClick={() => setHistoryTarget(null)}>
                    <div onClick={(e) => e.stopPropagation()} className="modal-enter w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Riwayat Versi: {historyTarget.nama}</h3>
                            <button type="button" onClick={() => setHistoryTarget(null)}><X size={18} /></button>
                        </div>
                        <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px]">
                            {historyTarget.versions.map((v) => (
                                <div key={v.id} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div>
                                        <div className="font-semibold text-[var(--text)] flex items-center gap-1.5">
                                            <span>v{v.versi} — {v.file_name}</span>
                                            {v.is_active && (
                                                <span className="inline-flex items-center gap-1 text-[10px] text-emerald-600 dark:text-emerald-300">
                                                    <CheckCircle2 size={12} /> Aktif
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-[var(--text-secondary)]">{v.catatan_versi} • {v.uploaded_by} • {v.created_at}</div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <a href={v.download_url} className="text-[var(--btn-primary)] font-semibold hover:underline">Unduh</a>
                                        {!v.is_active && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    router.post(
                                                        route('dashboard.laporan.template.versi.activate', [historyTarget.id, v.id]),
                                                        {},
                                                        { onSuccess: () => setHistoryTarget(null) },
                                                    );
                                                }}
                                                className="editorial-btn-secondary px-2.5 py-1 text-[11px] font-semibold"
                                            >
                                                Kembalikan
                                            </button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL UNGGAH LAPORAN TERISI */}
            {showLaporanModal && (
                <div className="fixed inset-0 z-[9990] bg-[#0A1128]/75 flex items-center justify-center p-4" onClick={() => setShowLaporanModal(false)}>
                    <div onClick={(e) => e.stopPropagation()} className="modal-enter w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-6 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                {editingLaporan ? 'Edit Laporan / Proposal' : 'Unggah Hasil Laporan / Proposal'}
                            </h3>
                            <button type="button" onClick={() => setShowLaporanModal(false)}><X size={18} /></button>
                        </div>
                        <form onSubmit={submitLaporan} className="space-y-3">
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Judul Laporan / Proposal *</label>
                                <input
                                    type="text"
                                    required
                                    value={laporanForm.data.nama_kegiatan}
                                    onChange={(e) => laporanForm.setData('nama_kegiatan', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Kategori</label>
                                    <select
                                        value={laporanForm.data.kategori}
                                        onChange={(e) => laporanForm.setData('kategori', e.target.value)}
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    >
                                        {kategoriOptions.map((k) => <option key={k} value={k}>{k}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Waktu / Bulan</label>
                                    <input
                                        type="text"
                                        placeholder="Contoh: Desember 2026"
                                        value={laporanForm.data.periode}
                                        onChange={(e) => laporanForm.setData('periode', e.target.value)}
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Tautkan ke Kegiatan (Opsional)</label>
                                <select
                                    value={laporanForm.data.kegiatan_id}
                                    onChange={(e) => laporanForm.setData('kegiatan_id', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                >
                                    <option value="">-- Tidak ditautkan --</option>
                                    {kegiatanList.map((k) => <option key={k.id} value={k.id}>{k.nama_kegiatan}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Ringkasan Pelaksanaan *</label>
                                <textarea
                                    rows={3}
                                    required
                                    value={laporanForm.data.ringkasan_pelaksanaan}
                                    onChange={(e) => laporanForm.setData('ringkasan_pelaksanaan', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Berkas Laporan (DOCX, XLSX, PDF — maks 10 MB)</label>
                                <input
                                    type="file"
                                    accept=".docx,.xlsx,.pdf"
                                    onChange={(e) => laporanForm.setData('berkas', e.target.files?.[0] ?? null)}
                                    className="w-full text-xs text-[var(--text-secondary)]"
                                />
                                {laporanForm.errors.berkas && <p className="text-xs text-red-500 mt-1">{laporanForm.errors.berkas}</p>}
                            </div>
                            <button type="submit" disabled={laporanForm.processing} className="editorial-btn-primary w-full py-2.5 text-xs font-semibold uppercase">
                                {laporanForm.processing ? 'Mengunggah...' : 'Simpan Laporan'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
