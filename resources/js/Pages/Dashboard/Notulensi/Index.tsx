import { FormEvent, useEffect, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import {
    Calendar,
    CheckCircle2,
    Clock,
    Download,
    FileText,
    MessageSquare,
    Search,
    Trash2,
    Users,
    X,
} from '@/Components/Icons';

interface PesertaOption {
    id: number;
    name: string;
    role: string;
    jabatan: string;
    divisi: string;
}

interface TindakLanjutItem {
    id?: number;
    uraian: string;
    penanggung_jawab_id: number | string | null;
    penanggung_jawab_nama?: string;
    tenggat: string;
    status: string;
}

interface KomentarItem {
    id: number;
    isi: string;
    user_name: string;
    user_role: string;
    created_at: string;
}

interface RiwayatItem {
    id: number;
    aksi: string;
    ringkasan: string;
    user_name: string;
    created_at: string;
}

interface NotulensiItem {
    id: number;
    judul: string;
    tipe_rapat: string;
    tanggal_rapat: string;
    tanggal_label: string;
    jam_rapat: string;
    tempat: string;
    agenda: string;
    pembahasan: string;
    hasil_keputusan: string;
    status: 'draf' | 'terbit';
    peserta_ids: number[];
    peserta: { id: number; name: string; role: string }[];
    peserta_hadir?: string | null;
    lampiran_name?: string | null;
    lampiran_url?: string | null;
    pdf_url: string;
    notulis?: { id: number; name: string } | null;
    tindak_lanjut: TindakLanjutItem[];
    komentar: KomentarItem[];
    riwayat: RiwayatItem[];
    updated_at?: string;
}

interface Props {
    notulensiList: NotulensiItem[];
    pesertaOptions: PesertaOption[];
    jenisOptions: string[];
    stats: { total: number; terbit: number; draf: number; rutin_sabtu: number };
    canManage: boolean;
    showTrash: boolean;
    trashCount: number;
    filters: { q: string; jenis: string; tanggal_dari: string; tanggal_sampai: string };
}

export default function NotulensiIndex({
    notulensiList = [],
    pesertaOptions = [],
    jenisOptions = [],
    stats,
    canManage,
    showTrash,
    trashCount,
    filters,
}: Props) {
    const [search, setSearch] = useState(filters.q || '');
    const [jenis, setJenis] = useState(filters.jenis || '');
    const [tanggalDari, setTanggalDari] = useState(filters.tanggal_dari || '');
    const [tanggalSampai, setTanggalSampai] = useState(filters.tanggal_sampai || '');

    const [showFormModal, setShowFormModal] = useState(false);
    const [editingItem, setEditingItem] = useState<NotulensiItem | null>(null);
    const [detailItem, setDetailItem] = useState<NotulensiItem | null>(null);
    const [autosaveId, setAutosaveId] = useState<number | null>(null);
    const [autosaveNote, setAutosaveNote] = useState<string>('');
    const autosaveTimer = useRef<number | null>(null);

    const form = useForm<{
        judul: string;
        tipe_rapat: string;
        tanggal_rapat: string;
        jam_rapat: string;
        tempat: string;
        peserta_ids: number[];
        agenda: string;
        pembahasan: string;
        hasil_keputusan: string;
        status: 'draf' | 'terbit';
        tindak_lanjut: TindakLanjutItem[];
        lampiran: File | null;
        hapus_lampiran: boolean;
    }>({
        judul: '',
        tipe_rapat: jenisOptions[0] || 'Rapat Rutin Sabtu',
        tanggal_rapat: new Date().toISOString().slice(0, 10),
        jam_rapat: '09:00 WIB',
        tempat: 'Ruang FKTP SMKN 1 Cimahi',
        peserta_ids: [],
        agenda: '',
        pembahasan: '',
        hasil_keputusan: '',
        status: 'draf',
        tindak_lanjut: [],
        lampiran: null,
        hapus_lampiran: false,
    });

    const commentForm = useForm({ isi: '' });

    // Keep detailItem synced when props reload
    useEffect(() => {
        if (!detailItem) return;
        const updated = notulensiList.find((n) => n.id === detailItem.id);
        if (updated) setDetailItem(updated);
    }, [notulensiList]);

    // Auto-save draft while typing in modal
    useEffect(() => {
        if (!showFormModal || !canManage) return;
        if (form.data.judul.trim().length < 3) return;

        if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
        autosaveTimer.current = window.setTimeout(async () => {
            try {
                const token = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content || '';
                const res = await fetch(route('dashboard.notulensi.autosave'), {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': token,
                    },
                    body: JSON.stringify({
                        id: editingItem?.id ?? autosaveId,
                        judul: form.data.judul,
                        tipe_rapat: form.data.tipe_rapat,
                        tanggal_rapat: form.data.tanggal_rapat,
                        jam_rapat: form.data.jam_rapat,
                        tempat: form.data.tempat,
                        agenda: form.data.agenda,
                        pembahasan: form.data.pembahasan,
                        hasil_keputusan: form.data.hasil_keputusan,
                        peserta_ids: form.data.peserta_ids,
                    }),
                });
                if (res.ok) {
                    const json = await res.json();
                    if (json.id) setAutosaveId(json.id);
                    setAutosaveNote(`Draf tersimpan otomatis ${json.saved_at}`);
                }
            } catch {
                // ignore background autosave failure
            }
        }, 2500);

        return () => {
            if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
        };
    }, [
        showFormModal,
        form.data.judul,
        form.data.agenda,
        form.data.pembahasan,
        form.data.hasil_keputusan,
        form.data.tempat,
    ]);

    const applyFilter = (overrides: Record<string, string | boolean> = {}) => {
        router.get(
            route('dashboard.notulensi'),
            {
                q: (overrides.q as string) ?? search,
                jenis: (overrides.jenis as string) ?? jenis,
                tanggal_dari: (overrides.tanggal_dari as string) ?? tanggalDari,
                tanggal_sampai: (overrides.tanggal_sampai as string) ?? tanggalSampai,
                trash: overrides.trash !== undefined ? (overrides.trash ? 1 : undefined) : showTrash ? 1 : undefined,
            },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const openCreate = () => {
        setEditingItem(null);
        setAutosaveId(null);
        setAutosaveNote('');
        form.reset();
        form.setData({
            judul: '',
            tipe_rapat: jenisOptions[0] || 'Rapat Rutin Sabtu',
            tanggal_rapat: new Date().toISOString().slice(0, 10),
            jam_rapat: '09:00 WIB',
            tempat: 'Ruang FKTP SMKN 1 Cimahi',
            peserta_ids: [],
            agenda: '',
            pembahasan: '',
            hasil_keputusan: '',
            status: 'draf',
            tindak_lanjut: [{ uraian: '', penanggung_jawab_id: '', tenggat: '', status: 'belum' }],
            lampiran: null,
            hapus_lampiran: false,
        });
        setShowFormModal(true);
    };

    const openEdit = (item: NotulensiItem) => {
        setEditingItem(item);
        setAutosaveId(item.id);
        setAutosaveNote('');
        form.setData({
            judul: item.judul,
            tipe_rapat: item.tipe_rapat,
            tanggal_rapat: item.tanggal_rapat || new Date().toISOString().slice(0, 10),
            jam_rapat: item.jam_rapat || '',
            tempat: item.tempat || '',
            peserta_ids: item.peserta_ids || [],
            agenda: item.agenda || '',
            pembahasan: item.pembahasan || '',
            hasil_keputusan: item.hasil_keputusan || '',
            status: item.status || 'draf',
            tindak_lanjut:
                item.tindak_lanjut.length > 0
                    ? item.tindak_lanjut.map((t) => ({
                          uraian: t.uraian,
                          penanggung_jawab_id: t.penanggung_jawab_id ?? '',
                          tenggat: t.tenggat || '',
                          status: t.status || 'belum',
                      }))
                    : [{ uraian: '', penanggung_jawab_id: '', tenggat: '', status: 'belum' }],
            lampiran: null,
            hapus_lampiran: false,
        });
        setShowFormModal(true);
    };

    const copyFromPrevious = () => {
        const prev = notulensiList[0];
        if (!prev) return;
        form.setData((curr) => ({
            ...curr,
            tipe_rapat: prev.tipe_rapat,
            jam_rapat: prev.jam_rapat || curr.jam_rapat,
            tempat: prev.tempat || curr.tempat,
            peserta_ids: prev.peserta_ids || [],
            agenda: prev.agenda || '',
            pembahasan: prev.pembahasan || '',
            tindak_lanjut:
                prev.tindak_lanjut.length > 0
                    ? prev.tindak_lanjut.map((t) => ({
                          uraian: t.uraian,
                          penanggung_jawab_id: t.penanggung_jawab_id ?? '',
                          tenggat: t.tenggat || '',
                          status: 'belum',
                      }))
                    : curr.tindak_lanjut,
        }));
    };

    const togglePeserta = (id: number) => {
        form.setData((prev) => ({
            ...prev,
            peserta_ids: prev.peserta_ids.includes(id)
                ? prev.peserta_ids.filter((x) => x !== id)
                : [...prev.peserta_ids, id],
        }));
    };

    const submitNotulensi = (e: FormEvent, targetStatus?: 'draf' | 'terbit') => {
        e.preventDefault();
        if (form.processing) return;

        const finalStatus = targetStatus ?? form.data.status;
        form.transform((d) => ({
            ...d,
            status: finalStatus,
            tindak_lanjut: d.tindak_lanjut.filter((t) => t.uraian.trim() !== ''),
        }));

        const targetId = editingItem?.id ?? autosaveId;
        const url = targetId ? route('dashboard.notulensi.update', targetId) : route('dashboard.notulensi.store');

        form.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setShowFormModal(false);
                setEditingItem(null);
                setAutosaveId(null);
            },
        });
    };

    const submitComment = (e: FormEvent) => {
        e.preventDefault();
        if (!detailItem || commentForm.processing || !commentForm.data.isi.trim()) return;
        commentForm.post(route('dashboard.notulensi.komentar', detailItem.id), {
            preserveScroll: true,
            onSuccess: () => commentForm.reset(),
        });
    };

    return (
        <DashboardLayout
            title="Notulensi Rapat"
            description="Catatan rapat pengurus & pembina FKTP SMKN 1 Cimahi, tindak lanjut, komentar, dan ekspor PDF."
        >
            <Head title="Notulensi Rapat - FKTP SMKN 1 Cimahi" />

            <div className="space-y-6">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                        { label: 'Total Notulensi', val: stats.total },
                        { label: 'Terbit', val: stats.terbit },
                        { label: 'Rapat Rutin Sabtu', val: stats.rutin_sabtu },
                        ...(canManage ? [{ label: 'Draf Sekretaris', val: stats.draf }] : [{ label: 'Hak Akses', val: 'Baca & Komentar' }]),
                    ].map((s) => (
                        <div key={s.label} className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-4">
                            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                {s.label}
                            </div>
                            <div className="font-serif text-2xl font-semibold text-[var(--text)] mt-1">{s.val}</div>
                        </div>
                    ))}
                </div>

                {/* Filter & Actions Bar */}
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                            <div className="relative flex-1 min-w-[200px]">
                                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && applyFilter({ q: search })}
                                    placeholder="Cari judul, agenda, keputusan..."
                                    className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>
                            <select
                                value={jenis}
                                onChange={(e) => {
                                    setJenis(e.target.value);
                                    applyFilter({ jenis: e.target.value });
                                }}
                                className="px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)]"
                            >
                                <option value="">Semua Jenis Rapat</option>
                                {jenisOptions.map((j) => (
                                    <option key={j} value={j}>
                                        {j}
                                    </option>
                                ))}
                            </select>
                            <input
                                type="date"
                                value={tanggalDari}
                                onChange={(e) => {
                                    setTanggalDari(e.target.value);
                                    applyFilter({ tanggal_dari: e.target.value });
                                }}
                                aria-label="Tanggal dari"
                                className="px-2.5 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)]"
                            />
                            <input
                                type="date"
                                value={tanggalSampai}
                                onChange={(e) => {
                                    setTanggalSampai(e.target.value);
                                    applyFilter({ tanggal_sampai: e.target.value });
                                }}
                                aria-label="Tanggal sampai"
                                className="px-2.5 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)]"
                            />
                            <button
                                type="button"
                                onClick={() => applyFilter()}
                                className="editorial-btn-secondary px-3.5 py-2 text-xs font-semibold"
                            >
                                Cari
                            </button>
                        </div>

                        {canManage && (
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => applyFilter({ trash: !showTrash })}
                                    className="editorial-btn-secondary px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                                >
                                    <Trash2 size={14} />
                                    <span>{showTrash ? 'Kembali' : `Sampah (${trashCount})`}</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={openCreate}
                                    className="editorial-btn-primary px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em]"
                                >
                                    + Buat Notulensi
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* List */}
                {notulensiList.length === 0 ? (
                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-12 text-center space-y-2">
                        <FileText size={28} className="mx-auto text-[var(--text-secondary)] opacity-50" />
                        <p className="font-serif text-xl font-semibold text-[var(--text)]">Belum ada notulensi rapat</p>
                        <p className="text-xs text-[var(--text-secondary)]">
                            {canManage
                                ? 'Klik "+ Buat Notulensi" untuk mencatat rapat baru.'
                                : 'Notulensi yang sudah diterbitkan oleh Sekretaris akan muncul di sini.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {notulensiList.map((item) => (
                            <article
                                key={item.id}
                                className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 flex flex-col justify-between gap-4 hover:border-[var(--btn-primary)] transition-colors"
                            >
                                <div className="space-y-2.5">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--btn-primary)]">
                                            {item.tipe_rapat}
                                        </span>
                                        <span
                                            className={`px-2 py-0.5 rounded-[4px] text-[10px] font-semibold uppercase tracking-[0.06em] ${
                                                item.status === 'terbit'
                                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                            }`}
                                        >
                                            {item.status === 'terbit' ? 'Terbit' : 'Draf'}
                                        </span>
                                    </div>

                                    <h3 className="font-serif text-xl font-semibold text-[var(--text)] leading-snug">
                                        {item.judul}
                                    </h3>

                                    <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                                        <span className="inline-flex items-center gap-1">
                                            <Calendar size={13} /> {item.tanggal_label}
                                        </span>
                                        {item.jam_rapat && (
                                            <span className="inline-flex items-center gap-1">
                                                <Clock size={13} /> {item.jam_rapat}
                                            </span>
                                        )}
                                        <span className="inline-flex items-center gap-1">
                                            <Users size={13} /> {item.peserta.length} Peserta
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <MessageSquare size={13} /> {item.komentar.length}
                                        </span>
                                    </div>

                                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{item.agenda}</p>
                                </div>

                                <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {!showTrash ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => setDetailItem(item)}
                                                    className="editorial-btn-primary px-3 py-1.5 text-xs font-semibold"
                                                >
                                                    Buka Detail
                                                </button>
                                                <a
                                                    href={item.pdf_url}
                                                    className="editorial-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1"
                                                >
                                                    <Download size={13} /> PDF
                                                </a>
                                            </>
                                        ) : (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(route('dashboard.notulensi.restore', item.id))}
                                                    className="editorial-btn-primary px-3 py-1.5 text-xs font-semibold"
                                                >
                                                    Pulihkan
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        if (confirm('Hapus permanen notulensi ini?')) {
                                                            router.delete(route('dashboard.notulensi.force-delete', item.id));
                                                        }
                                                    }}
                                                    className="px-3 py-1.5 rounded-[4px] border border-red-500/40 text-red-600 text-xs font-semibold"
                                                >
                                                    Hapus Permanen
                                                </button>
                                            </>
                                        )}
                                    </div>

                                    {canManage && !showTrash && (
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => openEdit(item)}
                                                className="text-xs font-semibold text-[var(--btn-primary)] hover:underline"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (confirm(`Pindahkan notulensi "${item.judul}" ke tong sampah?`)) {
                                                        router.delete(route('dashboard.notulensi.destroy', item.id));
                                                    }
                                                }}
                                                className="text-xs font-semibold text-red-500 hover:underline"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>

            {/* MODAL FORM NOTULENSI (SEKRETARIS / ADMIN) */}
            {showFormModal && canManage && (
                <div className="fixed inset-0 z-[9990] bg-[#0A1128]/75 flex items-center justify-center p-4" onClick={() => setShowFormModal(false)}>
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="modal-enter w-full max-w-3xl max-h-[90vh] bg-[var(--surface)] border border-[var(--border)] rounded-[6px] flex flex-col overflow-hidden shadow-2xl"
                    >
                        <div className="px-6 py-4 border-b border-[var(--border)] bg-[var(--surface-alt)] flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    {editingItem ? 'Edit Notulensi Rapat' : 'Buat Notulensi Rapat'}
                                </h2>
                                {autosaveNote && (
                                    <p className="text-[11px] text-[var(--accent)] font-medium">{autosaveNote}</p>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                {!editingItem && notulensiList.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={copyFromPrevious}
                                        className="editorial-btn-secondary px-3 py-1.5 text-[11px] font-semibold"
                                    >
                                        Salin dari Notulensi Sebelumnya
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setShowFormModal(false)}
                                    className="w-8 h-8 rounded-[4px] border border-[var(--border)] flex items-center justify-center text-[var(--text)]"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        <form onSubmit={(e) => submitNotulensi(e)} className="flex-1 overflow-y-auto p-6 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Judul Rapat *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.judul}
                                        onChange={(e) => form.setData('judul', e.target.value)}
                                        placeholder="Contoh: Rapat Rutin Sabtu Evaluasi Modul"
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                    {form.errors.judul && <p className="text-xs text-red-500 mt-1">{form.errors.judul}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Jenis Rapat *</label>
                                    <select
                                        value={form.data.tipe_rapat}
                                        onChange={(e) => form.setData('tipe_rapat', e.target.value)}
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    >
                                        {jenisOptions.map((j) => (
                                            <option key={j} value={j}>{j}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Tempat *</label>
                                    <input
                                        type="text"
                                        required
                                        value={form.data.tempat}
                                        onChange={(e) => form.setData('tempat', e.target.value)}
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Tanggal *</label>
                                    <input
                                        type="date"
                                        required
                                        value={form.data.tanggal_rapat}
                                        onChange={(e) => form.setData('tanggal_rapat', e.target.value)}
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Jam</label>
                                    <input
                                        type="text"
                                        value={form.data.jam_rapat}
                                        onChange={(e) => form.setData('jam_rapat', e.target.value)}
                                        placeholder="09:00 - 11:00 WIB"
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                </div>
                            </div>

                            {/* Peserta Multi-Select + Pilih Semua */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[var(--text-secondary)]">
                                        Peserta Rapat ({form.data.peserta_ids.length}/{pesertaOptions.length})
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            form.setData(
                                                'peserta_ids',
                                                form.data.peserta_ids.length === pesertaOptions.length
                                                    ? []
                                                    : pesertaOptions.map((p) => p.id),
                                            )
                                        }
                                        className="text-xs font-semibold text-[var(--btn-primary)] hover:underline"
                                    >
                                        {form.data.peserta_ids.length === pesertaOptions.length ? 'Batal Pilih Semua' : 'Pilih Semua'}
                                    </button>
                                </div>
                                <div className="max-h-36 overflow-y-auto p-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                    {pesertaOptions.map((p) => (
                                        <label key={p.id} className="flex items-center gap-2 text-xs text-[var(--text)] cursor-pointer p-1 rounded hover:bg-[var(--surface-alt)]">
                                            <input
                                                type="checkbox"
                                                checked={form.data.peserta_ids.includes(p.id)}
                                                onChange={() => togglePeserta(p.id)}
                                                className="rounded border-[var(--border)]"
                                            />
                                            <span className="truncate">
                                                <strong>{p.name}</strong> <span className="text-[var(--text-secondary)]">({p.jabatan})</span>
                                            </span>
                                        </label>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Agenda *</label>
                                <textarea
                                    rows={3}
                                    required
                                    value={form.data.agenda}
                                    onChange={(e) => form.setData('agenda', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Pembahasan</label>
                                <textarea
                                    rows={4}
                                    value={form.data.pembahasan}
                                    onChange={(e) => form.setData('pembahasan', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Keputusan Rapat</label>
                                <textarea
                                    rows={3}
                                    value={form.data.hasil_keputusan}
                                    onChange={(e) => form.setData('hasil_keputusan', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>

                            {/* Tindak Lanjut */}
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs font-semibold text-[var(--text-secondary)]">Tindak Lanjut (Penanggung Jawab &amp; Tenggat)</label>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            form.setData('tindak_lanjut', [
                                                ...form.data.tindak_lanjut,
                                                { uraian: '', penanggung_jawab_id: '', tenggat: '', status: 'belum' },
                                            ])
                                        }
                                        className="text-xs font-semibold text-[var(--btn-primary)] hover:underline"
                                    >
                                        + Tambah Baris
                                    </button>
                                </div>
                                {form.data.tindak_lanjut.map((tl, idx) => (
                                    <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg)]">
                                        <input
                                            type="text"
                                            placeholder="Uraian tugas..."
                                            value={tl.uraian}
                                            onChange={(e) => {
                                                const next = [...form.data.tindak_lanjut];
                                                next[idx] = { ...next[idx], uraian: e.target.value };
                                                form.setData('tindak_lanjut', next);
                                            }}
                                            className="sm:col-span-5 px-2.5 py-1.5 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                                        />
                                        <select
                                            value={String(tl.penanggung_jawab_id ?? '')}
                                            onChange={(e) => {
                                                const next = [...form.data.tindak_lanjut];
                                                next[idx] = { ...next[idx], penanggung_jawab_id: e.target.value ? Number(e.target.value) : '' };
                                                form.setData('tindak_lanjut', next);
                                            }}
                                            className="sm:col-span-3 px-2 py-1.5 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                                        >
                                            <option value="">-- PJ --</option>
                                            {pesertaOptions.map((p) => (
                                                <option key={p.id} value={p.id}>{p.name}</option>
                                            ))}
                                        </select>
                                        <input
                                            type="date"
                                            value={tl.tenggat}
                                            onChange={(e) => {
                                                const next = [...form.data.tindak_lanjut];
                                                next[idx] = { ...next[idx], tenggat: e.target.value };
                                                form.setData('tindak_lanjut', next);
                                            }}
                                            className="sm:col-span-3 px-2 py-1.5 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs text-[var(--text)]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() =>
                                                form.setData(
                                                    'tindak_lanjut',
                                                    form.data.tindak_lanjut.filter((_, i) => i !== idx),
                                                )
                                            }
                                            className="sm:col-span-1 text-red-500 text-xs font-semibold"
                                        >
                                            Hapus
                                        </button>
                                    </div>
                                ))}
                            </div>

                            {/* Lampiran */}
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                    Lampiran (Foto / PDF, maks 5 MB)
                                </label>
                                <input
                                    type="file"
                                    accept=".pdf,image/jpeg,image/png,image/webp"
                                    onChange={(e) => form.setData('lampiran', e.target.files?.[0] ?? null)}
                                    className="w-full text-xs text-[var(--text-secondary)]"
                                />
                                {form.errors.lampiran && <p className="text-xs text-red-500 mt-1">{form.errors.lampiran}</p>}
                            </div>

                            <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-end gap-2">
                                <button
                                    type="button"
                                    disabled={form.processing}
                                    onClick={(e) => submitNotulensi(e, 'draf')}
                                    className="editorial-btn-secondary px-4 py-2.5 text-xs font-semibold"
                                >
                                    Simpan Draf
                                </button>
                                <button
                                    type="button"
                                    disabled={form.processing}
                                    onClick={(e) => submitNotulensi(e, 'terbit')}
                                    className="editorial-btn-primary px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.06em]"
                                >
                                    {form.processing ? 'Menyimpan...' : 'Terbitkan Notulensi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* DETAIL MODAL (TERMASUK KOMENTAR & RIWAYAT) */}
            {detailItem && (
                <div className="fixed inset-0 z-[9990] bg-[#0A1128]/75 flex items-center justify-center p-4" onClick={() => setDetailItem(null)}>
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="modal-enter w-full max-w-3xl max-h-[90vh] bg-[var(--surface)] border border-[var(--border)] rounded-[6px] flex flex-col overflow-hidden shadow-2xl"
                    >
                        <div className="px-6 py-4 border-b border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-between gap-3">
                            <div className="min-w-0">
                                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    {detailItem.tipe_rapat} • {detailItem.tanggal_label} {detailItem.jam_rapat ? `• ${detailItem.jam_rapat}` : ''}
                                </span>
                                <h2 className="font-serif text-2xl font-semibold text-[var(--text)] truncate">{detailItem.judul}</h2>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                                <a href={detailItem.pdf_url} className="editorial-btn-primary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1">
                                    <Download size={13} /> PDF
                                </a>
                                <button
                                    type="button"
                                    onClick={() => setDetailItem(null)}
                                    className="w-8 h-8 rounded-[4px] border border-[var(--border)] flex items-center justify-center text-[var(--text)]"
                                >
                                    <X size={16} />
                                </button>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-[var(--bg)] p-3.5 rounded-[4px] border border-[var(--border)]">
                                <div><span className="text-[var(--text-secondary)]">Tempat:</span> <strong className="text-[var(--text)]">{detailItem.tempat}</strong></div>
                                <div><span className="text-[var(--text-secondary)]">Notulis:</span> <strong className="text-[var(--text)]">{detailItem.notulis?.name || '-'}</strong></div>
                                <div className="sm:col-span-2">
                                    <span className="text-[var(--text-secondary)]">Peserta:</span>{' '}
                                    <strong className="text-[var(--text)]">
                                        {detailItem.peserta.length > 0 ? detailItem.peserta.map((p) => p.name).join(', ') : detailItem.peserta_hadir || '-'}
                                    </strong>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-1">Agenda</h4>
                                <p className="whitespace-pre-line text-[var(--text)]">{detailItem.agenda}</p>
                            </div>

                            {detailItem.pembahasan && (
                                <div>
                                    <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-1">Pembahasan</h4>
                                    <p className="whitespace-pre-line text-[var(--text)]">{detailItem.pembahasan}</p>
                                </div>
                            )}

                            <div>
                                <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-1">Keputusan</h4>
                                <p className="whitespace-pre-line text-[var(--text)]">{detailItem.hasil_keputusan || '-'}</p>
                            </div>

                            {detailItem.tindak_lanjut.length > 0 && (
                                <div>
                                    <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">Tindak Lanjut</h4>
                                    <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[var(--bg)]">
                                        {detailItem.tindak_lanjut.map((tl, idx) => (
                                            <div key={idx} className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                                                <span className="font-medium text-[var(--text)]">{tl.uraian}</span>
                                                <span className="text-[var(--text-secondary)]">
                                                    PJ: <strong>{tl.penanggung_jawab_nama || '-'}</strong> {tl.tenggat ? `• Tenggat: ${tl.tenggat}` : ''}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {detailItem.lampiran_url && (
                                <div>
                                    <a
                                        href={detailItem.lampiran_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="editorial-btn-secondary px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
                                    >
                                        <FileText size={14} /> Lampiran: {detailItem.lampiran_name || 'Unduh Berkas'}
                                    </a>
                                </div>
                            )}

                            {/* Komentar Singkat */}
                            <div className="pt-4 border-t border-[var(--border)] space-y-3">
                                <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    Komentar Pengurus &amp; Pembina ({detailItem.komentar.length})
                                </h4>
                                <form onSubmit={submitComment} className="flex gap-2">
                                    <input
                                        type="text"
                                        value={commentForm.data.isi}
                                        onChange={(e) => commentForm.setData('isi', e.target.value)}
                                        placeholder="Tulis komentar atau catatan singkat..."
                                        className="flex-1 px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)]"
                                    />
                                    <button
                                        type="submit"
                                        disabled={commentForm.processing || !commentForm.data.isi.trim()}
                                        className="editorial-btn-primary px-4 py-2 text-xs font-semibold disabled:opacity-50"
                                    >
                                        Kirim
                                    </button>
                                </form>
                                <div className="space-y-2">
                                    {detailItem.komentar.map((k) => (
                                        <div key={k.id} className="p-3 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs space-y-1">
                                            <div className="flex items-center justify-between">
                                                <strong className="text-[var(--text)]">{k.user_name}</strong>
                                                <span className="text-[10px] text-[var(--text-secondary)]">{k.created_at}</span>
                                            </div>
                                            <p className="text-[var(--text-secondary)]">{k.isi}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Riwayat Perubahan */}
                            {detailItem.riwayat.length > 0 && (
                                <div className="pt-4 border-t border-[var(--border)] space-y-2">
                                    <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                        Riwayat Perubahan
                                    </h4>
                                    <ul className="space-y-1 text-xs text-[var(--text-secondary)]">
                                        {detailItem.riwayat.map((r) => (
                                            <li key={r.id} className="flex items-center gap-2">
                                                <CheckCircle2 size={12} className="text-[var(--accent)] shrink-0" />
                                                <span>
                                                    <strong className="text-[var(--text)]">{r.user_name}</strong> — {r.ringkasan} ({r.created_at})
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
