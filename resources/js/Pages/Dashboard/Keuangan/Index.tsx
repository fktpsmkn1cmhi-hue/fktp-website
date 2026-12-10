import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { CheckCircle2, Download, Search, X } from '@/Components/Icons';

interface MingguItem {
    id: number;
    nama: string;
    tanggal_pendek: string;
    tanggal_mulai: string;
    nominal_standar: number;
    is_libur: boolean;
    libur_alasan?: string | null;
}

interface KekuranganDetail {
    id: number;
    jumlah: number;
    asal_label: string;
}

interface ChecklistRow {
    user_id: number;
    name: string;
    kelas: string;
    jurusan: string;
    divisi: string;
    angkatan: string;
    angkatan_sekolah: number;
    nominal_standar_minggu: number;
    kekurangan_terbawa: number;
    kekurangan_detail: KekuranganDetail[];
    nominal_tagihan: number;
    nominal_bayar: number;
    kekurangan_dibawa: number;
    sisa: number;
    status: 'lunas' | 'lunas_kurang' | 'sebagian' | 'belum' | 'libur';
    status_label: string;
    libur_alasan?: string | null;
    terbayar_sampai?: string | null;
    tanggal_bayar?: string | null;
    catatan: string;
    mode_kurang?: 'sebagian' | 'lunas_kurang';
}

interface PemasukanItem {
    id: number;
    sumber: string;
    nominal: number;
    tanggal: string;
    tanggal_label: string;
    catatan: string;
    is_otomatis: boolean;
    has_bukti: boolean;
    bukti_url?: string | null;
    pencatat: string;
}

interface PengeluaranItem {
    id: number;
    kategori: string;
    nominal: number;
    tanggal: string;
    tanggal_label: string;
    catatan: string;
    has_bukti: boolean;
    bukti_url?: string | null;
    pencatat: string;
}

interface LiburItem {
    id: number;
    tanggal: string;
    tanggal_label: string;
    alasan: string;
    dibuat_oleh: string;
    sedang_berlangsung: boolean;
}

interface RekapRow {
    user_id: number;
    name: string;
    kelas: string;
    angkatan: string;
    cells: Record<number, { status: string; status_label: string; nominal_bayar: number; kekurangan_dibawa: number; sisa: number }>;
    total_bayar: number;
    kekurangan_terbawa: number;
    total_tunggakan: number;
    lama_menunggak: number;
}

interface LiburConflictData {
    payload: {
        mode: 'rentang' | 'terpisah';
        tanggal_mulai?: string | null;
        tanggal_selesai?: string | null;
        tanggal_list?: string[];
        alasan: string;
    };
    items: { user_name: string; minggu_label: string; nominal_bayar: number }[];
}

interface Props {
    mode: 'bendahara' | 'ringkasan' | 'anggota';
    canManage: boolean;
    pengaturan: { nominal_standar: number; hari_rutin: string };
    selectedMinggu?: MingguItem;
    mingguList?: MingguItem[];
    holidayDates?: string[];
    paidDatesByUser?: Record<number, string[]>;
    liburList?: LiburItem[];
    summary?: {
        total_pemasukan: number;
        total_pengeluaran: number;
        saldo_kas: number;
        total_wajib: number;
        sudah_bayar: number;
        sebagian: number;
        belum_bayar: number;
        persentase_bayar: number;
        terkumpul_minggu: number;
        belum_terkumpul_minggu: number;
        total_kekurangan_terbawa: number;
    };
    checklist?: ChecklistRow[];
    pemasukanList?: PemasukanItem[];
    sumberOptions?: string[];
    pengeluaranList?: PengeluaranItem[];
    kategoriPengeluaranOptions?: string[];
    rekapMinggu?: { id: number; nama: string; short: string; is_libur: boolean }[];
    rekapMatrix?: RekapRow[];
    riwayat?: { id: number; aksi: string; ringkasan: string; can_undo: boolean; user_name: string; created_at: string }[];
    liburConflict?: LiburConflictData | null;
    myKas?: {
        total_dibayar: number;
        total_tunggakan: number;
        riwayat: {
            minggu_id: number;
            minggu_nama: string;
            tanggal_mulai: string;
            nominal_tagihan: number;
            kekurangan_terbawa: number;
            nominal_bayar: number;
            sisa: number;
            status: string;
            status_label: string;
            libur_alasan?: string | null;
            tanggal_bayar?: string | null;
            sudah_lewat: boolean;
        }[];
    };
}

const MAX_NOMINAL = 100_000_000;
const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

function formatRp(n: number): string {
    return 'Rp ' + Math.max(0, Math.round(n)).toLocaleString('id-ID');
}

function formatInputRp(digits: string): string {
    const clean = digits.replace(/\D/g, '');
    if (!clean) return '';
    return 'Rp ' + parseInt(clean, 10).toLocaleString('id-ID');
}

function parseDigitsStrict(raw: string): number {
    const trimmed = raw.replace(/\D/g, '');
    if (!trimmed) return 0;
    return parseInt(trimmed, 10) || 0;
}

function formatShortDate(date: Date): string {
    return `${date.getDate()} ${BULAN_PENDEK[date.getMonth()]}`;
}

function toIsoDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function nextSaturday(from: Date): Date {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate());
    const diff = (6 - d.getDay() + 7) % 7;
    d.setDate(d.getDate() + diff);
    return d;
}

function statusBadge(status: string): string {
    if (status === 'lunas') return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    if (status === 'lunas_kurang') return 'bg-lime-500/20 text-lime-800 dark:text-lime-200 border-lime-500/40';
    if (status === 'sebagian') return 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30';
    if (status === 'libur') return 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30';
    return 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30';
}

export default function KeuanganIndex({
    mode,
    canManage,
    pengaturan,
    selectedMinggu,
    mingguList = [],
    holidayDates = [],
    paidDatesByUser = {},
    liburList = [],
    summary,
    checklist = [],
    pemasukanList = [],
    sumberOptions = ['Pembina/Alumni', 'Sekolah', 'Lainnya'],
    pengeluaranList = [],
    kategoriPengeluaranOptions = ['Operasional', 'Konsumsi', 'Perlengkapan', 'Kegiatan', 'Lainnya'],
    rekapMinggu = [],
    rekapMatrix = [],
    riwayat = [],
    liburConflict = null,
    myKas,
}: Props) {
    // 1. MODE ANGGOTA BIASA: HANYA LIHAT KAS PRIBADI
    if (mode === 'anggota' && myKas) {
        return (
            <DashboardLayout title="Kas Saya" description="Status pembayaran kas pribadi Anda di FKTP SMKN 1 Cimahi.">
                <Head title="Kas Saya - FKTP SMKN 1 Cimahi" />
                <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5">
                            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">Kas Standar</div>
                            <div className="font-serif text-2xl font-semibold text-[var(--text)] mt-1">
                                {formatRp(pengaturan.nominal_standar)} / Minggu
                            </div>
                        </div>
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5">
                            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">Total Sudah Dibayar</div>
                            <div className="font-serif text-2xl font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
                                {formatRp(myKas.total_dibayar)}
                            </div>
                        </div>
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5">
                            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">Total Tunggakan</div>
                            <div className="font-serif text-2xl font-semibold text-red-600 dark:text-red-400 mt-1">
                                {formatRp(myKas.total_tunggakan)}
                            </div>
                        </div>
                    </div>

                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead className="bg-[var(--surface-alt)] border-b border-[var(--border)] text-[11px] uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                <tr>
                                    <th className="text-left px-4 py-3">Minggu</th>
                                    <th className="text-right px-4 py-3">Tagihan</th>
                                    <th className="text-right px-4 py-3">Dibayar</th>
                                    <th className="text-center px-4 py-3">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[var(--border)]">
                                {myKas.riwayat.map((r) => (
                                    <tr key={r.minggu_id}>
                                        <td className="px-4 py-3 font-medium text-[var(--text)]">
                                            <div>{r.minggu_nama}</div>
                                            {r.libur_alasan && (
                                                <div className="text-[11px] text-[var(--text-secondary)]">{r.libur_alasan}</div>
                                            )}
                                        </td>
                                        <td className="px-4 py-3 text-right text-[var(--text-secondary)]">
                                            {r.status === 'libur' ? '-' : formatRp(r.nominal_tagihan)}
                                        </td>
                                        <td className="px-4 py-3 text-right font-semibold text-[var(--text)]">
                                            {r.status === 'libur' ? '-' : formatRp(r.nominal_bayar)}
                                        </td>
                                        <td className="px-4 py-3 text-center">
                                            <span className={`inline-block px-2.5 py-0.5 rounded-[4px] border text-[11px] font-semibold ${statusBadge(r.status)}`}>
                                                {r.status_label}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    // 2. MODE BENDAHARA / ADMIN / PENGURUS / PEMBINA
    const [activeTab, setActiveTab] = useState<'kas' | 'ringkasan' | 'pemasukan' | 'pengeluaran' | 'laporan'>(canManage ? 'kas' : 'ringkasan');

    // Local fast checklist state + Undo stack
    const [rows, setRows] = useState<ChecklistRow[]>(checklist);
    const [undoStack, setUndoStack] = useState<ChecklistRow[][]>([]);
    const [dirtyIds, setDirtyIds] = useState<Set<number>>(new Set());
    const [savingBulk, setSavingBulk] = useState(false);

    const [searchNama, setSearchNama] = useState('');
    const [selectedAngkatan, setSelectedAngkatan] = useState<string>('semua');
    const [statusFilter, setStatusFilter] = useState<'semua' | 'lunas' | 'lunas_kurang' | 'belum' | 'sebagian'>('semua');

    // Row inline free nominal input state
    const [editingRowId, setEditingRowId] = useState<number | null>(null);
    const [rowInputRaw, setRowInputRaw] = useState<string>('');
    const [rowInputError, setRowInputError] = useState<string>('');

    // Popup "Bayar Beberapa Minggu"
    const [advanceMember, setAdvanceMember] = useState<ChecklistRow | null>(null);
    const [advMingguRaw, setAdvMingguRaw] = useState<string>('4');
    const [advNominalRaw, setAdvNominalRaw] = useState<string>(String(pengaturan.nominal_standar));
    const [advTotalRaw, setAdvTotalRaw] = useState<string>(String(4 * pengaturan.nominal_standar));
    const [advTotalManual, setAdvTotalManual] = useState<boolean>(false);
    const [advModeSisa, setAdvModeSisa] = useState<'sebagian' | 'lunas_kurang'>('sebagian');
    const [advSubmitting, setAdvSubmitting] = useState<boolean>(false);

    // Popup "Atur Libur"
    const [showLiburModal, setShowLiburModal] = useState<boolean>(false);
    const [liburMode, setLiburMode] = useState<'rentang' | 'terpisah'>('rentang');
    const [liburMulai, setLiburMulai] = useState<string>('');
    const [liburSelesai, setLiburSelesai] = useState<string>('');
    const [liburDatesList, setLiburDatesList] = useState<string[]>(['']);
    const [liburAlasan, setLiburAlasan] = useState<string>('');
    const [liburSearch, setLiburSearch] = useState<string>('');
    const [editingLibur, setEditingLibur] = useState<LiburItem | null>(null);
    const [liburSubmitting, setLiburSubmitting] = useState<boolean>(false);
    const [conflictModal, setConflictModal] = useState<LiburConflictData | null>(liburConflict);

    // Other modals
    const [showSettingModal, setShowSettingModal] = useState(false);
    const [showWaModal, setShowWaModal] = useState(false);
    const [waText, setWaText] = useState('');
    const [waMatches, setWaMatches] = useState<{ raw: string; matchedUserId: number | null }[]>([]);
    const [showCsvModal, setShowCsvModal] = useState(false);
    const [csvPreview, setCsvPreview] = useState<{ rawName: string; nominal: number; matchedUserId: number | null }[]>([]);
    const [editingPemasukan, setEditingPemasukan] = useState<PemasukanItem | null>(null);
    const [editingPengeluaran, setEditingPengeluaran] = useState<PengeluaranItem | null>(null);
    const [waCopyFeedback, setWaCopyFeedback] = useState('');

    useEffect(() => {
        setRows(checklist);
        setDirtyIds(new Set());
        setUndoStack([]);
        setEditingRowId(null);
    }, [checklist, selectedMinggu?.id]);

    useEffect(() => {
        if (liburConflict) {
            setConflictModal(liburConflict);
        }
    }, [liburConflict]);

    const angkatanTabs = useMemo(() => {
        const set = Array.from(new Set(rows.map((r) => r.angkatan).filter(Boolean))).sort();
        return ['semua', ...set];
    }, [rows]);

    const filteredRows = useMemo(() => {
        const q = searchNama.trim().toLowerCase();
        return rows.filter((r) => {
            if (selectedAngkatan !== 'semua' && r.angkatan !== selectedAngkatan) return false;
            if (statusFilter !== 'semua' && r.status !== statusFilter) return false;
            if (q && !r.name.toLowerCase().includes(q) && !r.kelas.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [rows, selectedAngkatan, statusFilter, searchNama]);

    // Hitungan langsung HANYA untuk minggu yang sedang dibuka
    const liveStats = useMemo(() => {
        if (selectedMinggu?.is_libur) {
            return { lunas: 0, total: 0, terkumpul: 0, belum: 0, kekuranganTerbawa: 0 };
        }
        const lunas = rows.filter((r) => r.status === 'lunas' || r.status === 'lunas_kurang').length;
        const terkumpul = rows.reduce((acc, r) => acc + r.nominal_bayar, 0);
        const belum = rows.reduce(
            (acc, r) => acc + (r.status === 'lunas' || r.status === 'lunas_kurang' ? 0 : Math.max(0, r.nominal_tagihan - r.nominal_bayar)),
            0,
        );
        const kekuranganTerbawa = rows.reduce((acc, r) => acc + (r.kekurangan_terbawa || 0), 0);
        return { lunas, total: rows.length, terkumpul, belum, kekuranganTerbawa };
    }, [rows, selectedMinggu?.is_libur]);

    const pushUndo = (current: ChecklistRow[]) => {
        setUndoStack((prev) => [...prev.slice(-15), current]);
    };

    const applyRowNominal = (userId: number, newNominal: number, modeKurang: 'sebagian' | 'lunas_kurang' = 'sebagian') => {
        const clean = Math.max(0, Math.min(MAX_NOMINAL, Math.round(newNominal)));
        pushUndo(rows);
        setRows((prev) =>
            prev.map((r) => {
                if (r.user_id !== userId || r.status === 'libur') return r;
                let nextStatus: ChecklistRow['status'] = 'belum';
                let nextLabel = 'BELUM';
                let nextKurangDibawa = 0;
                let nextSisa = Math.max(0, r.nominal_tagihan - clean);

                if (clean >= r.nominal_tagihan && r.nominal_tagihan > 0) {
                    nextStatus = 'lunas';
                    nextLabel = 'LUNAS';
                    nextSisa = 0;
                } else if (clean > 0) {
                    if (modeKurang === 'lunas_kurang') {
                        nextStatus = 'lunas_kurang';
                        nextKurangDibawa = Math.max(0, r.nominal_tagihan - clean);
                        nextLabel = `LUNAS, KURANG ${formatRp(nextKurangDibawa)}`;
                        nextSisa = 0;
                    } else {
                        nextStatus = 'sebagian';
                        nextLabel = 'SEBAGIAN';
                    }
                }

                return {
                    ...r,
                    nominal_bayar: clean,
                    kekurangan_dibawa: nextKurangDibawa,
                    sisa: nextSisa,
                    status: nextStatus,
                    status_label: nextLabel,
                    mode_kurang: modeKurang,
                };
            }),
        );
        setDirtyIds((prev) => new Set(prev).add(userId));
    };

    const toggleLunas = (row: ChecklistRow) => {
        if (row.status === 'libur') return;
        const isPaid = row.status === 'lunas' || row.status === 'lunas_kurang';
        applyRowNominal(row.user_id, isPaid ? 0 : row.nominal_tagihan, 'sebagian');
    };

    const markVisibleLunas = () => {
        if (selectedMinggu?.is_libur) return;
        pushUndo(rows);
        const visibleIds = new Set(filteredRows.map((r) => r.user_id));
        setRows((prev) =>
            prev.map((r) =>
                visibleIds.has(r.user_id)
                    ? {
                          ...r,
                          nominal_bayar: r.nominal_tagihan,
                          kekurangan_dibawa: 0,
                          sisa: 0,
                          status: 'lunas',
                          status_label: 'LUNAS',
                          mode_kurang: 'sebagian',
                      }
                    : r,
            ),
        );
        setDirtyIds((prev) => {
            const next = new Set(prev);
            visibleIds.forEach((id) => next.add(id));
            return next;
        });
    };

    const handleUndoLocal = () => {
        if (undoStack.length === 0) return;
        const prev = undoStack[undoStack.length - 1];
        setUndoStack((s) => s.slice(0, -1));
        setRows(prev);
    };

    const saveBulk = () => {
        if (!selectedMinggu || selectedMinggu.is_libur || savingBulk || dirtyIds.size === 0) return;
        setSavingBulk(true);
        const items = rows
            .filter((r) => dirtyIds.has(r.user_id))
            .map((r) => ({
                user_id: r.user_id,
                nominal_bayar: r.nominal_bayar,
                mode_kurang: r.mode_kurang || (r.status === 'lunas_kurang' ? 'lunas_kurang' : 'sebagian'),
                catatan: r.catatan,
            }));

        router.post(
            route('dashboard.keuangan.kas.bulk'),
            { periode_kas_id: selectedMinggu.id, items },
            {
                preserveScroll: true,
                onSuccess: () => setDirtyIds(new Set()),
                onFinish: () => setSavingBulk(false),
            },
        );
    };

    // --- Popup "Bayar Beberapa Minggu" logic & live preview ---
    const openAdvanceModal = (row: ChecklistRow) => {
        const defNom = pengaturan.nominal_standar || 5000;
        setAdvanceMember(row);
        setAdvMingguRaw('4');
        setAdvNominalRaw(String(defNom));
        setAdvTotalRaw(String(4 * defNom));
        setAdvTotalManual(false);
        setAdvModeSisa('sebagian');
    };

    const advMingguNum = parseDigitsStrict(advMingguRaw);
    const advNominalNum = parseDigitsStrict(advNominalRaw);
    const advTotalNum = parseDigitsStrict(advTotalRaw);

    const advErrors = useMemo(() => {
        const errs: { minggu?: string; nominal?: string; total?: string } = {};
        if (!advMingguRaw.trim() || advMingguNum <= 0) {
            errs.minggu = 'Jumlah minggu harus lebih dari 0.';
        } else if (advMingguNum > 52) {
            errs.minggu = 'Jumlah minggu maksimal 52.';
        }
        if (!advNominalRaw.trim() || advNominalNum <= 0) {
            errs.nominal = 'Jumlah uang harus lebih dari 0.';
        } else if (advNominalNum > MAX_NOMINAL) {
            errs.nominal = 'Jumlah uang maksimal Rp 100.000.000.';
        }
        if (!advTotalRaw.trim() || advTotalNum <= 0) {
            errs.total = 'Jumlah uang harus lebih dari 0.';
        } else if (advTotalNum > MAX_NOMINAL) {
            errs.total = 'Jumlah uang maksimal Rp 100.000.000.';
        }
        return errs;
    }, [advMingguRaw, advMingguNum, advNominalRaw, advNominalNum, advTotalRaw, advTotalNum]);

    const advIsValid = Object.keys(advErrors).length === 0;

    const advPreview = useMemo(() => {
        if (!advanceMember || !advIsValid) return null;
        const holidaySet = new Set(holidayDates);
        const paidSet = new Set(paidDatesByUser[advanceMember.user_id] || []);
        const startDate = selectedMinggu ? new Date(`${selectedMinggu.tanggal_mulai}T00:00:00`) : nextSaturday(new Date());
        const cursor = nextSaturday(startDate);
        const labels: string[] = [];
        let remaining = advTotalNum;
        let safety = 0;
        let remainderAmount = 0;

        while (remaining > 0 && safety < 120 && labels.length < 52) {
            safety++;
            const iso = toIsoDate(cursor);
            const label = `Sabtu ${formatShortDate(cursor)}`;
            cursor.setDate(cursor.getDate() + 7);

            if (holidaySet.has(iso) || paidSet.has(iso)) {
                continue;
            }

            if (remaining >= advNominalNum) {
                labels.push(label);
                remaining -= advNominalNum;
            } else {
                labels.push(`${label} (${formatRp(remaining)})`);
                remainderAmount = remaining;
                remaining = 0;
            }
        }

        return {
            count: labels.length,
            labels,
            hasRemainder: remainderAmount > 0,
            remainderAmount,
            kurangAkhir: remainderAmount > 0 ? Math.max(0, advNominalNum - remainderAmount) : 0,
        };
    }, [advanceMember, advIsValid, holidayDates, paidDatesByUser, selectedMinggu, advTotalNum, advNominalNum]);

    const submitAdvance = (e: FormEvent) => {
        e.preventDefault();
        if (!advanceMember || !advIsValid || advSubmitting) return;
        setAdvSubmitting(true);
        router.post(
            route('dashboard.keuangan.kas.advance'),
            {
                user_id: advanceMember.user_id,
                jumlah_minggu: advMingguNum,
                nominal_per_minggu: advNominalNum,
                total_dibayar: advTotalNum,
                mode_sisa: advModeSisa,
            },
            {
                preserveScroll: true,
                onSuccess: () => setAdvanceMember(null),
                onFinish: () => setAdvSubmitting(false),
            },
        );
    };

    // --- Libur Kas preview & submit ---
    const liburPreviewSaturdays = useMemo(() => {
        const result: string[] = [];
        if (liburMode === 'rentang' && liburMulai && liburSelesai) {
            const s = new Date(`${liburMulai}T00:00:00`);
            const e = new Date(`${liburSelesai}T00:00:00`);
            if (e >= s && (e.getTime() - s.getTime()) / 86400000 <= 90) {
                const cur = new Date(s);
                while (cur <= e) {
                    if (cur.getDay() === 6) {
                        result.push(formatShortDate(cur));
                    }
                    cur.setDate(cur.getDate() + 1);
                }
            }
        } else if (liburMode === 'terpisah') {
            const seen = new Set<string>();
            liburDatesList.forEach((raw) => {
                if (!raw) return;
                const sat = nextSaturday(new Date(`${raw}T00:00:00`));
                const iso = toIsoDate(sat);
                if (!seen.has(iso)) {
                    seen.add(iso);
                    result.push(formatShortDate(sat));
                }
            });
        }
        return result;
    }, [liburMode, liburMulai, liburSelesai, liburDatesList]);

    const submitLibur = (e: FormEvent) => {
        e.preventDefault();
        if (liburSubmitting) return;
        setLiburSubmitting(true);

        if (editingLibur) {
            router.post(
                route('dashboard.keuangan.libur.update', editingLibur.id),
                { tanggal: liburMulai, alasan: liburAlasan },
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setEditingLibur(null);
                        setShowLiburModal(false);
                        setLiburAlasan('');
                    },
                    onFinish: () => setLiburSubmitting(false),
                },
            );
            return;
        }

        router.post(
            route('dashboard.keuangan.libur.store'),
            {
                mode: liburMode,
                tanggal_mulai: liburMode === 'rentang' ? liburMulai : null,
                tanggal_selesai: liburMode === 'rentang' ? liburSelesai : null,
                tanggal_list: liburMode === 'terpisah' ? liburDatesList.filter(Boolean) : [],
                alasan: liburAlasan,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setShowLiburModal(false);
                    setLiburAlasan('');
                    setLiburMulai('');
                    setLiburSelesai('');
                    setLiburDatesList(['']);
                },
                onFinish: () => setLiburSubmitting(false),
            },
        );
    };

    const confirmMoveConflictAndSaveLibur = () => {
        if (!conflictModal || liburSubmitting) return;
        setLiburSubmitting(true);
        router.post(
            route('dashboard.keuangan.libur.store'),
            { ...conflictModal.payload, aksi_konflik: 'pindahkan' },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setConflictModal(null);
                    setShowLiburModal(false);
                },
                onFinish: () => setLiburSubmitting(false),
            },
        );
    };

    // WhatsApp Paste Matcher
    const parseWaNames = (text: string) => {
        setWaText(text);
        const lines = text
            .split(/\r?\n/)
            .map((l) => l.replace(/^[\d.\-\s•*✅☑️]+/, '').trim())
            .filter((l) => l.length >= 2);

        const matched = lines.map((raw) => {
            const lower = raw.toLowerCase();
            const exact = rows.find((r) => r.name.toLowerCase() === lower);
            const partial = exact || rows.find((r) => r.name.toLowerCase().includes(lower) || lower.includes(r.name.toLowerCase()));
            return { raw, matchedUserId: partial ? partial.user_id : null };
        });
        setWaMatches(matched);
    };

    const applyWaMatches = () => {
        pushUndo(rows);
        const matchedIds = new Set(waMatches.map((m) => m.matchedUserId).filter((id): id is number => id !== null));
        setRows((prev) =>
            prev.map((r) =>
                matchedIds.has(r.user_id) && r.status !== 'libur'
                    ? { ...r, nominal_bayar: r.nominal_tagihan, kekurangan_dibawa: 0, sisa: 0, status: 'lunas', status_label: 'LUNAS' }
                    : r,
            ),
        );
        setDirtyIds((prev) => {
            const next = new Set(prev);
            matchedIds.forEach((id) => next.add(id));
            return next;
        });
        setShowWaModal(false);
        setWaText('');
        setWaMatches([]);
    };

    // CSV Upload Preview
    const handleCsvFile = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
            const text = String(reader.result || '');
            const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
            const parsed = lines
                .slice(1)
                .map((line) => {
                    const cols = line.split(/[;,]/).map((c) => c.replace(/^"|"$/g, '').trim());
                    const rawName = cols[0] || '';
                    const nominal = parseInt((cols[1] || '').replace(/\D/g, ''), 10) || (selectedMinggu?.nominal_standar ?? pengaturan.nominal_standar);
                    const lower = rawName.toLowerCase();
                    const found = rows.find((r) => r.name.toLowerCase() === lower || r.name.toLowerCase().includes(lower));
                    return { rawName, nominal, matchedUserId: found ? found.user_id : null };
                })
                .filter((x) => x.rawName !== '');
            setCsvPreview(parsed);
        };
        reader.readAsText(file);
    };

    const applyCsvPreview = () => {
        pushUndo(rows);
        const map = new Map<number, number>();
        csvPreview.forEach((item) => {
            if (item.matchedUserId) map.set(item.matchedUserId, item.nominal);
        });
        setRows((prev) =>
            prev.map((r) => {
                if (!map.has(r.user_id) || r.status === 'libur') return r;
                const nom = map.get(r.user_id) ?? 0;
                const status = nom >= r.nominal_tagihan && r.nominal_tagihan > 0 ? 'lunas' : nom > 0 ? 'sebagian' : 'belum';
                return {
                    ...r,
                    nominal_bayar: nom,
                    sisa: Math.max(0, r.nominal_tagihan - nom),
                    status,
                    status_label: status === 'lunas' ? 'LUNAS' : status === 'sebagian' ? 'SEBAGIAN' : 'BELUM',
                };
            }),
        );
        setDirtyIds((prev) => {
            const next = new Set(prev);
            map.forEach((_, id) => next.add(id));
            return next;
        });
        setShowCsvModal(false);
        setCsvPreview([]);
    };

    // Pemasukan & Setting forms
    const pemasukanForm = useForm<{ sumber: string; nominal: string; tanggal: string; catatan: string; bukti: File | null }>({
        sumber: sumberOptions[0] || 'Pembina/Alumni',
        nominal: '',
        tanggal: new Date().toISOString().slice(0, 10),
        catatan: '',
        bukti: null,
    });

    const pengeluaranForm = useForm<{ kategori: string; nominal: string; tanggal: string; catatan: string; bukti: File | null }>({
        kategori: kategoriPengeluaranOptions[0] || 'Operasional',
        nominal: '',
        tanggal: new Date().toISOString().slice(0, 10),
        catatan: '',
        bukti: null,
    });

    const submitPengeluaran = (e: FormEvent) => {
        e.preventDefault();
        const numeric = parseDigitsStrict(pengeluaranForm.data.nominal);
        if (numeric <= 0) return;
        pengeluaranForm.transform((d) => ({ ...d, nominal: String(numeric) }));
        const url = editingPengeluaran
            ? route('dashboard.keuangan.pengeluaran.update', editingPengeluaran.id)
            : route('dashboard.keuangan.pengeluaran.store');
        pengeluaranForm.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setEditingPengeluaran(null);
                pengeluaranForm.reset();
                pengeluaranForm.setData('tanggal', new Date().toISOString().slice(0, 10));
            },
        });
    };

    const settingForm = useForm({
        nominal_standar: String(pengaturan.nominal_standar),
    });

    const submitPemasukan = (e: FormEvent) => {
        e.preventDefault();
        const numeric = parseDigitsStrict(pemasukanForm.data.nominal);
        if (numeric <= 0) return;
        pemasukanForm.transform((d) => ({ ...d, nominal: String(numeric) }));
        const url = editingPemasukan
            ? route('dashboard.keuangan.pemasukan.update', editingPemasukan.id)
            : route('dashboard.keuangan.pemasukan.store');
        pemasukanForm.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setEditingPemasukan(null);
                pemasukanForm.reset();
                pemasukanForm.setData('tanggal', new Date().toISOString().slice(0, 10));
            },
        });
    };

    // Belum Bayar grouped by Angkatan + Salin untuk WhatsApp
    const belumBayarByAngkatan = useMemo(() => {
        const unpaid = rekapMatrix.filter((r) => r.total_tunggakan > 0);
        const groups: Record<string, RekapRow[]> = {};
        unpaid.forEach((u) => {
            const key = u.angkatan || 'Lainnya';
            if (!groups[key]) groups[key] = [];
            groups[key].push(u);
        });
        return groups;
    }, [rekapMatrix]);

    const copyWhatsappUnpaid = async () => {
        const lines: string[] = [
            '*REKAP BELUM BAYAR KAS FKTP SMKN 1 CIMAHI*',
            `${selectedMinggu?.nama || 'Minggu ini'} (${selectedMinggu?.tanggal_pendek || '-'})`,
            '',
        ];
        const entries = Object.entries(belumBayarByAngkatan);
        if (entries.length === 0) {
            lines.push('Alhamdulillah, seluruh anggota sudah lunas.');
        } else {
            entries.forEach(([ang, list]) => {
                lines.push(`*${ang}*`);
                list.forEach((item, idx) => {
                    const kurangNote =
                        item.kekurangan_terbawa > 0
                            ? ` (termasuk kurang ${formatRp(item.kekurangan_terbawa)})`
                            : '';
                    lines.push(`${idx + 1}. ${item.name} (${item.kelas}): ${formatRp(item.total_tunggakan)}${kurangNote}`);
                });
                lines.push('');
            });
        }
        try {
            await navigator.clipboard.writeText(lines.join('\n'));
            setWaCopyFeedback('Tersalin ke clipboard!');
            window.setTimeout(() => setWaCopyFeedback(''), 2500);
        } catch {
            setWaCopyFeedback('Gagal menyalin otomatis.');
        }
    };

    const filteredLiburList = useMemo(() => {
        const q = liburSearch.trim().toLowerCase();
        if (!q) return liburList;
        return liburList.filter(
            (l) => l.alasan.toLowerCase().includes(q) || l.tanggal_label.toLowerCase().includes(q) || l.dibuat_oleh.toLowerCase().includes(q),
        );
    }, [liburList, liburSearch]);

    return (
        <DashboardLayout title="Keuangan & Kas" description="Pencatatan kas mingguan cepat, libur kas, pemasukan, dan laporan keuangan FKTP SMKN 1 Cimahi.">
            <Head title="Keuangan & Kas - FKTP SMKN 1 Cimahi" />

            <div className="space-y-6">
                {/* Tab Switcher + Pemilih Minggu */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-2">
                        {canManage && (
                            <button
                                type="button"
                                onClick={() => setActiveTab('kas')}
                                className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.06em] border cursor-pointer ${
                                    activeTab === 'kas'
                                        ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                        : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
                                }`}
                            >
                                Ceklis Kas
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => setActiveTab('ringkasan')}
                            className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.06em] border cursor-pointer ${
                                activeTab === 'ringkasan'
                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                    : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
                            }`}
                        >
                            Ringkasan
                        </button>
                        {canManage && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('pemasukan')}
                                    className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.06em] border cursor-pointer ${
                                        activeTab === 'pemasukan'
                                            ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                            : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
                                    }`}
                                >
                                    Pemasukan
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('pengeluaran')}
                                    className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.06em] border cursor-pointer ${
                                        activeTab === 'pengeluaran'
                                            ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                            : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
                                    }`}
                                >
                                    Pengeluaran
                                </button>
                            </>
                        )}
                        <button
                            type="button"
                            onClick={() => setActiveTab('laporan')}
                            className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.06em] border cursor-pointer ${
                                activeTab === 'laporan'
                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                    : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)]'
                            }`}
                        >
                            Laporan Kas
                        </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            aria-label="Pilih Minggu Kas"
                            value={selectedMinggu?.id ?? ''}
                            onChange={(e) => {
                                router.get(route('dashboard.keuangan'), { minggu_id: e.target.value }, { preserveState: true, preserveScroll: true });
                            }}
                            className="px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-xs font-semibold text-[var(--text)]"
                        >
                            {mingguList.map((m) => (
                                <option key={m.id} value={m.id}>
                                    {m.nama} ({m.tanggal_pendek}){m.is_libur ? ' [LIBUR]' : ''}
                                </option>
                            ))}
                        </select>
                        {canManage && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingLibur(null);
                                        setShowLiburModal(true);
                                    }}
                                    className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:border-[var(--btn-primary)] cursor-pointer"
                                >
                                    Atur Libur
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowSettingModal(true)}
                                    className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:border-[var(--btn-primary)] cursor-pointer"
                                >
                                    Pengaturan Kas
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* RINGKASAN */}
                {activeTab === 'ringkasan' && summary && (
                    <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5">
                                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">Total Pemasukan</div>
                                <div className="font-serif text-2xl font-semibold text-emerald-600 dark:text-emerald-400 mt-1">{formatRp(summary.total_pemasukan)}</div>
                            </div>
                            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5">
                                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">Total Pengeluaran</div>
                                <div className="font-serif text-2xl font-semibold text-rose-600 dark:text-rose-400 mt-1">{formatRp(summary.total_pengeluaran || 0)}</div>
                            </div>
                            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5">
                                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">Saldo Kas</div>
                                <div className={`font-serif text-2xl font-semibold mt-1 ${summary.saldo_kas < 0 ? 'text-red-600 dark:text-red-400' : 'text-[var(--text)]'}`}>
                                    {summary.saldo_kas < 0 ? `-${formatRp(Math.abs(summary.saldo_kas))}` : formatRp(summary.saldo_kas)}
                                </div>
                            </div>
                            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5">
                                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                    Belum Bayar ({selectedMinggu?.nama})
                                </div>
                                <div className="font-serif text-2xl font-semibold text-red-600 dark:text-red-400 mt-1">
                                    {selectedMinggu?.is_libur ? 'LIBUR' : `${summary.belum_bayar} Anggota`}
                                </div>
                            </div>
                            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5">
                                <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">Persentase Sudah Bayar</div>
                                <div className="font-serif text-2xl font-semibold text-[var(--btn-primary)] mt-1">
                                    {selectedMinggu?.is_libur ? 'LIBUR' : `${summary.persentase_bayar}%`}
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Daftar Libur Kas */}
                            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                    <h3 className="font-serif text-lg font-semibold text-[var(--text)]">Jadwal Libur Kas</h3>
                                    <input
                                        type="text"
                                        value={liburSearch}
                                        onChange={(e) => setLiburSearch(e.target.value)}
                                        placeholder="Cari alasan/tanggal..."
                                        className="px-2.5 py-1 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)]"
                                    />
                                </div>
                                {filteredLiburList.length === 0 ? (
                                    <p className="text-xs text-[var(--text-secondary)]">Belum ada jadwal libur kas.</p>
                                ) : (
                                    <ul className="divide-y divide-[var(--border)] text-xs">
                                        {filteredLiburList.map((l) => (
                                            <li key={l.id} className="py-2.5 flex items-center justify-between gap-2">
                                                <div>
                                                    <div className="font-semibold text-[var(--text)] flex items-center gap-2">
                                                        <span>{l.tanggal_label}</span>
                                                        {l.sedang_berlangsung && (
                                                            <span className="px-1.5 py-0.5 rounded bg-slate-500/20 text-slate-600 dark:text-slate-300 text-[10px]">
                                                                Sedang berlangsung
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-[var(--text-secondary)]">
                                                        {l.alasan} • Dibuat oleh {l.dibuat_oleh}
                                                    </div>
                                                </div>
                                                {canManage && (
                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingLibur(l);
                                                                setLiburMulai(l.tanggal);
                                                                setLiburAlasan(l.alasan);
                                                                setShowLiburModal(true);
                                                            }}
                                                            className="text-[var(--btn-primary)] hover:underline cursor-pointer"
                                                        >
                                                            Ubah
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (confirm(`Batalkan libur ${l.tanggal_label}? Minggu ini akan aktif kembali sebagai tagihan.`)) {
                                                                    router.delete(route('dashboard.keuangan.libur.destroy', l.id), { preserveScroll: true });
                                                                }
                                                            }}
                                                            className="text-red-500 hover:underline cursor-pointer"
                                                        >
                                                            Batalkan
                                                        </button>
                                                    </div>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>

                            {/* Riwayat Perubahan + Undo */}
                            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 space-y-3">
                                <h3 className="font-serif text-lg font-semibold text-[var(--text)]">Riwayat Perubahan Terbaru</h3>
                                {riwayat.length === 0 ? (
                                    <p className="text-xs text-[var(--text-secondary)]">Belum ada riwayat perubahan.</p>
                                ) : (
                                    <ul className="divide-y divide-[var(--border)] text-xs">
                                        {riwayat.slice(0, 10).map((r) => (
                                            <li key={r.id} className="py-2 flex items-center justify-between gap-2">
                                                <div>
                                                    <div className="text-[var(--text)]">{r.ringkasan}</div>
                                                    <div className="text-[11px] text-[var(--text-secondary)]">
                                                        {r.user_name} • {r.created_at}
                                                    </div>
                                                </div>
                                                {r.can_undo && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (confirm('Batalkan perubahan pembayaran ini beserta kekurangan yang terbentuk darinya?')) {
                                                                router.post(route('dashboard.keuangan.kas.undo', r.id), {}, { preserveScroll: true });
                                                            }
                                                        }}
                                                        className="px-2 py-1 rounded-[4px] border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-[11px] font-semibold shrink-0 cursor-pointer"
                                                    >
                                                        Batalkan (Undo)
                                                    </button>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </div>
                        </div>
                    </div>
                )}

                {/* CEKLIS KAS ANGGOTA */}
                {activeTab === 'kas' && canManage && (
                    <div className="space-y-4">
                        {/* Sticky Live Counter + Save Bar */}
                        <div className="sticky top-0 z-20 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-4 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
                            <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                        {selectedMinggu?.nama} ({selectedMinggu?.tanggal_pendek})
                                    </span>
                                    {selectedMinggu?.is_libur && (
                                        <span className="px-2 py-0.5 rounded-[4px] border text-[10px] font-bold bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30">
                                            LIBUR
                                        </span>
                                    )}
                                </div>

                                {selectedMinggu?.is_libur ? (
                                    <p className="text-sm font-medium text-[var(--text-secondary)]">
                                        Libur Kas: <strong>{selectedMinggu.libur_alasan}</strong> — Tidak ada tagihan di minggu ini.
                                    </p>
                                ) : (
                                    <>
                                        <div className="text-sm sm:text-base font-semibold text-[var(--text)]">
                                            <span className="text-emerald-600 dark:text-emerald-400">{liveStats.lunas}</span> dari{' '}
                                            <span>{liveStats.total}</span> sudah bayar • Terkumpul{' '}
                                            <span className="text-emerald-600 dark:text-emerald-400">{formatRp(liveStats.terkumpul)}</span> • Belum{' '}
                                            <span className="text-red-600 dark:text-red-400">{formatRp(liveStats.belum)}</span>
                                        </div>
                                        <div className="text-xs text-[var(--text-secondary)]">
                                            Kekurangan terbawa: <strong className="text-[var(--text)]">{formatRp(liveStats.kekuranganTerbawa)}</strong>
                                        </div>
                                    </>
                                )}
                            </div>

                            {!selectedMinggu?.is_libur && (
                                <div className="flex flex-wrap items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleUndoLocal}
                                        disabled={undoStack.length === 0}
                                        className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--text)] disabled:opacity-40 cursor-pointer"
                                    >
                                        Batalkan ({undoStack.length})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={markVisibleLunas}
                                        className="px-3 py-2 rounded-[4px] border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-semibold cursor-pointer"
                                    >
                                        Tandai Semua Lunas
                                    </button>
                                    <button
                                        type="button"
                                        onClick={saveBulk}
                                        disabled={savingBulk || dirtyIds.size === 0}
                                        className="editorial-btn-primary px-5 py-2 text-xs font-semibold uppercase tracking-[0.06em] disabled:opacity-40 cursor-pointer"
                                    >
                                        {savingBulk ? 'Menyimpan...' : `Simpan (${dirtyIds.size})`}
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Angkatan Tabs + Search + Filter + Quick Bulk Actions */}
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap gap-1.5">
                                    {angkatanTabs.map((ang) => (
                                        <button
                                            key={ang}
                                            type="button"
                                            onClick={() => setSelectedAngkatan(ang)}
                                            className={`px-3 py-1.5 rounded-[4px] text-xs font-semibold border cursor-pointer ${
                                                selectedAngkatan === ang
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                                    : 'bg-[var(--bg)] text-[var(--text)] border-[var(--border)]'
                                            }`}
                                        >
                                            {ang === 'semua' ? 'Semua Angkatan' : ang}
                                        </button>
                                    ))}
                                </div>

                                {!selectedMinggu?.is_libur && (
                                    <div className="flex flex-wrap gap-2">
                                        <button
                                            type="button"
                                            onClick={() => setShowWaModal(true)}
                                            className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--text)] hover:border-[var(--btn-primary)] cursor-pointer"
                                        >
                                            Tempel Daftar WA
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setShowCsvModal(true)}
                                            className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--text)] hover:border-[var(--btn-primary)] cursor-pointer"
                                        >
                                            Impor CSV/Excel
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col sm:flex-row gap-2">
                                <div className="relative flex-1">
                                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                                    <input
                                        type="text"
                                        value={searchNama}
                                        onChange={(e) => setSearchNama(e.target.value)}
                                        placeholder="Cari nama atau kelas anggota aktif..."
                                        className="w-full pl-9 pr-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)]"
                                    />
                                </div>
                                <div className="flex flex-wrap gap-1">
                                    {(
                                        [
                                            ['semua', 'Semua'],
                                            ['lunas', 'Lunas'],
                                            ['lunas_kurang', 'Lunas Kurang'],
                                            ['belum', 'Belum'],
                                            ['sebagian', 'Sebagian'],
                                        ] as const
                                    ).map(([key, label]) => (
                                        <button
                                            key={key}
                                            type="button"
                                            onClick={() => setStatusFilter(key)}
                                            className={`px-3 py-2 rounded-[4px] text-xs font-semibold border cursor-pointer ${
                                                statusFilter === key
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                                    : 'bg-[var(--bg)] text-[var(--text)] border-[var(--border)]'
                                            }`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Checklist Rows */}
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] divide-y divide-[var(--border)]">
                            {filteredRows.length === 0 ? (
                                <div className="p-10 text-center text-sm text-[var(--text-secondary)]">
                                    Tidak ada anggota aktif yang cocok dengan filter.
                                </div>
                            ) : (
                                filteredRows.map((row) => {
                                    const isHolidayRow = row.status === 'libur';
                                    const isPaidChecked = row.status === 'lunas' || row.status === 'lunas_kurang';
                                    const isPartialNominal = !isHolidayRow && row.nominal_bayar > 0 && row.nominal_bayar < row.nominal_tagihan;

                                    return (
                                        <div
                                            key={row.user_id}
                                            className={`p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                                dirtyIds.has(row.user_id) ? 'bg-[var(--btn-primary)]/5' : ''
                                            }`}
                                        >
                                            <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                                                <button
                                                    type="button"
                                                    disabled={isHolidayRow}
                                                    onClick={() => toggleLunas(row)}
                                                    aria-label={`Tandai ${row.name} lunas`}
                                                    className={`w-8 h-8 rounded-[4px] border-2 flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                                                        isPaidChecked
                                                            ? 'bg-emerald-600 border-emerald-600 text-white'
                                                            : row.status === 'sebagian'
                                                            ? 'bg-amber-500/20 border-amber-500 text-amber-600'
                                                            : 'bg-[var(--bg)] border-[var(--border)] hover:border-[var(--btn-primary)]'
                                                    }`}
                                                >
                                                    {isPaidChecked && <CheckCircle2 size={18} />}
                                                </button>

                                                <div className="min-w-0 space-y-0.5">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-semibold text-sm text-[var(--text)] truncate">{row.name}</span>
                                                        <span className={`px-2 py-0.5 rounded-[4px] border text-[10px] font-bold uppercase ${statusBadge(row.status)}`}>
                                                            {row.status_label}
                                                        </span>
                                                    </div>
                                                    <div className="text-[11px] text-[var(--text-secondary)]">
                                                        {row.kelas} • {row.angkatan}
                                                        {row.terbayar_sampai ? ` • ${row.terbayar_sampai}` : ''}
                                                    </div>

                                                    {!isHolidayRow && row.kekurangan_terbawa > 0 && (
                                                        <div className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">
                                                            Tagihan {formatRp(row.nominal_tagihan)} ({formatRp(row.nominal_standar_minggu)} + kekurangan{' '}
                                                            {formatRp(row.kekurangan_terbawa)})
                                                            {row.kekurangan_detail.length > 0 && (
                                                                <span className="ml-1 text-[var(--text-secondary)]">
                                                                    — Termasuk kekurangan {formatRp(row.kekurangan_detail[0].jumlah)} dari minggu{' '}
                                                                    {row.kekurangan_detail[0].asal_label}
                                                                </span>
                                                            )}
                                                        </div>
                                                    )}

                                                    {isPartialNominal && (
                                                        <div className="pt-1 flex flex-wrap items-center gap-3 text-[11px]">
                                                            <label className="inline-flex items-center gap-1.5 cursor-pointer text-[var(--text)]">
                                                                <input
                                                                    type="radio"
                                                                    name={`mode-kurang-${row.user_id}`}
                                                                    checked={row.status === 'sebagian'}
                                                                    onChange={() => applyRowNominal(row.user_id, row.nominal_bayar, 'sebagian')}
                                                                />
                                                                <span>Sebagian (tunggakan tetap di minggu ini)</span>
                                                            </label>
                                                            <label className="inline-flex items-center gap-1.5 cursor-pointer text-lime-700 dark:text-lime-300 font-semibold">
                                                                <input
                                                                    type="radio"
                                                                    name={`mode-kurang-${row.user_id}`}
                                                                    checked={row.status === 'lunas_kurang'}
                                                                    onChange={() => applyRowNominal(row.user_id, row.nominal_bayar, 'lunas_kurang')}
                                                                />
                                                                <span>Anggap lunas, kekurangan dibawa</span>
                                                            </label>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>

                                            {!isHolidayRow && (
                                                <div className="flex flex-wrap items-center gap-2 sm:shrink-0 pl-11 sm:pl-0">
                                                    {editingRowId === row.user_id ? (
                                                        <div className="flex flex-col items-end">
                                                            <div className="flex items-center gap-1">
                                                                <input
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    autoFocus
                                                                    value={formatInputRp(rowInputRaw)}
                                                                    onChange={(e) => {
                                                                        const d = e.target.value.replace(/\D/g, '');
                                                                        setRowInputRaw(d);
                                                                        const v = parseDigitsStrict(d);
                                                                        if (!d || v <= 0) setRowInputError('Jumlah uang harus lebih dari 0.');
                                                                        else if (v > MAX_NOMINAL) setRowInputError('Maksimal Rp 100.000.000.');
                                                                        else setRowInputError('');
                                                                    }}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === 'Enter') {
                                                                            const v = parseDigitsStrict(rowInputRaw);
                                                                            if (v > 0 && v <= MAX_NOMINAL) {
                                                                                applyRowNominal(row.user_id, v, 'sebagian');
                                                                                setEditingRowId(null);
                                                                            } else {
                                                                                setRowInputError('Jumlah uang harus lebih dari 0.');
                                                                            }
                                                                        } else if (e.key === 'Escape') {
                                                                            setEditingRowId(null);
                                                                            setRowInputError('');
                                                                        }
                                                                    }}
                                                                    className="w-32 px-2 py-1 rounded-[4px] bg-[var(--bg)] border border-[var(--btn-primary)] text-xs text-right text-[var(--text)]"
                                                                />
                                                                <button
                                                                    type="button"
                                                                    disabled={Boolean(rowInputError) || parseDigitsStrict(rowInputRaw) <= 0}
                                                                    onClick={() => {
                                                                        const v = parseDigitsStrict(rowInputRaw);
                                                                        if (v > 0 && v <= MAX_NOMINAL) {
                                                                            applyRowNominal(row.user_id, v, 'sebagian');
                                                                            setEditingRowId(null);
                                                                        }
                                                                    }}
                                                                    className="px-2 py-1 rounded-[4px] bg-[var(--btn-primary)] text-[var(--btn-primary-text)] text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                                                                >
                                                                    OK
                                                                </button>
                                                            </div>
                                                            {rowInputError && <span className="text-[10px] text-red-500 mt-0.5">{rowInputError}</span>}
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingRowId(row.user_id);
                                                                setRowInputRaw(String(row.nominal_bayar || row.nominal_tagihan));
                                                                setRowInputError('');
                                                            }}
                                                            title="Klik untuk ubah nominal bebas"
                                                            className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-xs font-mono font-semibold text-[var(--text)] hover:border-[var(--btn-primary)] cursor-pointer"
                                                        >
                                                            {formatRp(row.nominal_bayar > 0 ? row.nominal_bayar : row.nominal_tagihan)}
                                                        </button>
                                                    )}

                                                    <button
                                                        type="button"
                                                        onClick={() => openAdvanceModal(row)}
                                                        className="px-2.5 py-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[11px] font-semibold text-[var(--btn-primary)] hover:border-[var(--btn-primary)] cursor-pointer"
                                                    >
                                                        Bayar Beberapa Minggu
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {/* CATAT PEMASUKAN */}
                {activeTab === 'pemasukan' && canManage && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <form onSubmit={submitPemasukan} className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 space-y-4">
                            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                                <h3 className="font-serif text-xl font-semibold text-[var(--text)]">
                                    {editingPemasukan ? 'Edit Pemasukan' : 'Catat Pemasukan'}
                                </h3>
                                {editingPemasukan && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingPemasukan(null);
                                            pemasukanForm.reset();
                                        }}
                                        className="text-xs text-red-500 cursor-pointer"
                                    >
                                        Batal
                                    </button>
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Sumber Pemasukan</label>
                                <select
                                    value={pemasukanForm.data.sumber}
                                    onChange={(e) => pemasukanForm.setData('sumber', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                >
                                    {sumberOptions.map((s) => (
                                        <option key={s} value={s}>
                                            {s}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Nominal (Rp)</label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    required
                                    value={formatInputRp(pemasukanForm.data.nominal)}
                                    onChange={(e) => pemasukanForm.setData('nominal', e.target.value.replace(/\D/g, ''))}
                                    placeholder="Rp 50.000"
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm font-mono text-[var(--text)]"
                                />
                                {parseDigitsStrict(pemasukanForm.data.nominal) <= 0 && pemasukanForm.data.nominal !== '' && (
                                    <p className="text-xs text-red-500 mt-1">Jumlah uang harus lebih dari 0.</p>
                                )}
                                {pemasukanForm.errors.nominal && <p className="text-xs text-red-500 mt-1">{pemasukanForm.errors.nominal}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Tanggal</label>
                                <input
                                    type="date"
                                    required
                                    value={pemasukanForm.data.tanggal}
                                    onChange={(e) => pemasukanForm.setData('tanggal', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Catatan (Opsional)</label>
                                <input
                                    type="text"
                                    value={pemasukanForm.data.catatan}
                                    onChange={(e) => pemasukanForm.setData('catatan', e.target.value)}
                                    placeholder="Keterangan singkat..."
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Bukti Foto (Opsional)</label>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => pemasukanForm.setData('bukti', e.target.files?.[0] ?? null)}
                                    className="w-full text-xs text-[var(--text-secondary)]"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={pemasukanForm.processing || parseDigitsStrict(pemasukanForm.data.nominal) <= 0}
                                className="w-full editorial-btn-primary py-2.5 text-xs font-semibold uppercase tracking-[0.06em] disabled:opacity-40 cursor-pointer"
                            >
                                {pemasukanForm.processing ? 'Menyimpan...' : editingPemasukan ? 'Perbarui Pemasukan' : 'Simpan Pemasukan'}
                            </button>
                        </form>

                        <div className="lg:col-span-7 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead className="bg-[var(--surface-alt)] border-b border-[var(--border)] text-[var(--text-secondary)] uppercase">
                                    <tr>
                                        <th className="text-left px-4 py-3">Tanggal</th>
                                        <th className="text-left px-4 py-3">Sumber</th>
                                        <th className="text-right px-4 py-3">Nominal</th>
                                        <th className="text-right px-4 py-3">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border)]">
                                    {pemasukanList.map((p) => (
                                        <tr key={p.id}>
                                            <td className="px-4 py-3 whitespace-nowrap text-[var(--text-secondary)]">{p.tanggal_label}</td>
                                            <td className="px-4 py-3">
                                                <div className="font-semibold text-[var(--text)]">{p.sumber}</div>
                                                {p.catatan && <div className="text-[11px] text-[var(--text-secondary)]">{p.catatan}</div>}
                                            </td>
                                            <td className="px-4 py-3 text-right font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                                                {formatRp(p.nominal)}
                                            </td>
                                            <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                                                {p.bukti_url && (
                                                    <a href={p.bukti_url} target="_blank" rel="noreferrer" className="text-[var(--btn-primary)] hover:underline">
                                                        Bukti
                                                    </a>
                                                )}
                                                {!p.is_otomatis && (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setEditingPemasukan(p);
                                                                pemasukanForm.setData({
                                                                    sumber: p.sumber,
                                                                    nominal: String(p.nominal),
                                                                    tanggal: p.tanggal,
                                                                    catatan: p.catatan,
                                                                    bukti: null,
                                                                });
                                                            }}
                                                            className="text-[var(--btn-primary)] hover:underline cursor-pointer"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (confirm(`Hapus pemasukan ${p.sumber} sebesar ${formatRp(p.nominal)}?`)) {
                                                                    router.delete(route('dashboard.keuangan.pemasukan.destroy', p.id), { preserveScroll: true });
                                                                }
                                                            }}
                                                            className="text-red-500 hover:underline cursor-pointer"
                                                        >
                                                            Hapus
                                                        </button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* CATAT PENGELUARAN */}
                {activeTab === 'pengeluaran' && canManage && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <form onSubmit={submitPengeluaran} className="lg:col-span-5 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 space-y-4">
                            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                                <h3 className="font-serif text-xl font-semibold text-[var(--text)]">
                                    {editingPengeluaran ? 'Edit Pengeluaran' : 'Catat Pengeluaran'}
                                </h3>
                                {editingPengeluaran && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditingPengeluaran(null);
                                            pengeluaranForm.reset();
                                        }}
                                        className="text-xs text-red-500 cursor-pointer"
                                    >
                                        Batal
                                    </button>
                                )}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Kategori Pengeluaran</label>
                                <select
                                    value={pengeluaranForm.data.kategori}
                                    onChange={(e) => pengeluaranForm.setData('kategori', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                >
                                    {kategoriPengeluaranOptions.map((k) => (
                                        <option key={k} value={k}>
                                            {k}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Nominal (Rp)</label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    required
                                    value={formatInputRp(pengeluaranForm.data.nominal)}
                                    onChange={(e) => pengeluaranForm.setData('nominal', e.target.value.replace(/\D/g, ''))}
                                    placeholder="Rp 25.000"
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm font-mono text-[var(--text)]"
                                />
                                {parseDigitsStrict(pengeluaranForm.data.nominal) <= 0 && pengeluaranForm.data.nominal !== '' && (
                                    <p className="text-xs text-red-500 mt-1">Jumlah uang harus lebih dari 0.</p>
                                )}
                                {pengeluaranForm.errors.nominal && <p className="text-xs text-red-500 mt-1">{pengeluaranForm.errors.nominal}</p>}
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Tanggal</label>
                                <input
                                    type="date"
                                    required
                                    value={pengeluaranForm.data.tanggal}
                                    onChange={(e) => pengeluaranForm.setData('tanggal', e.target.value)}
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Keperluan / Catatan</label>
                                <input
                                    type="text"
                                    value={pengeluaranForm.data.catatan}
                                    onChange={(e) => pengeluaranForm.setData('catatan', e.target.value)}
                                    placeholder="Contoh: Beli spidol, konsumsi rapat..."
                                    className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Bukti Struk / Foto (Opsional)</label>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => pengeluaranForm.setData('bukti', e.target.files?.[0] ?? null)}
                                    className="w-full text-xs text-[var(--text-secondary)]"
                                />
                            </div>
                            <button
                                type="submit"
                                disabled={pengeluaranForm.processing || parseDigitsStrict(pengeluaranForm.data.nominal) <= 0}
                                className="w-full editorial-btn-primary py-2.5 text-xs font-semibold uppercase tracking-[0.06em] disabled:opacity-40 cursor-pointer"
                            >
                                {pengeluaranForm.processing ? 'Menyimpan...' : editingPengeluaran ? 'Perbarui Pengeluaran' : 'Simpan Pengeluaran'}
                            </button>
                        </form>

                        <div className="lg:col-span-7 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] overflow-x-auto">
                            {pengeluaranList.length === 0 ? (
                                <div className="p-10 text-center text-xs text-[var(--text-secondary)]">
                                    Belum ada pengeluaran kas yang dicatat.
                                </div>
                            ) : (
                                <table className="w-full text-xs">
                                    <thead className="bg-[var(--surface-alt)] border-b border-[var(--border)] text-[var(--text-secondary)] uppercase">
                                        <tr>
                                            <th className="text-left px-4 py-3">Tanggal</th>
                                            <th className="text-left px-4 py-3">Kategori &amp; Keperluan</th>
                                            <th className="text-right px-4 py-3">Nominal</th>
                                            <th className="text-right px-4 py-3">Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[var(--border)]">
                                        {pengeluaranList.map((p) => (
                                            <tr key={p.id}>
                                                <td className="px-4 py-3 whitespace-nowrap text-[var(--text-secondary)]">{p.tanggal_label}</td>
                                                <td className="px-4 py-3">
                                                    <div className="font-semibold text-[var(--text)]">{p.kategori}</div>
                                                    {p.catatan && <div className="text-[11px] text-[var(--text-secondary)]">{p.catatan}</div>}
                                                </td>
                                                <td className="px-4 py-3 text-right font-mono font-semibold text-rose-600 dark:text-rose-400">
                                                    -{formatRp(p.nominal)}
                                                </td>
                                                <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                                                    {p.bukti_url && (
                                                        <a href={p.bukti_url} target="_blank" rel="noreferrer" className="text-[var(--btn-primary)] hover:underline">
                                                            Bukti
                                                        </a>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingPengeluaran(p);
                                                            pengeluaranForm.setData({
                                                                kategori: p.kategori,
                                                                nominal: String(p.nominal),
                                                                tanggal: p.tanggal,
                                                                catatan: p.catatan,
                                                                bukti: null,
                                                            });
                                                        }}
                                                        className="text-[var(--btn-primary)] hover:underline cursor-pointer"
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            if (confirm(`Hapus pengeluaran ${p.kategori} sebesar ${formatRp(p.nominal)}?`)) {
                                                                router.delete(route('dashboard.keuangan.pengeluaran.destroy', p.id), { preserveScroll: true });
                                                            }
                                                        }}
                                                        className="text-red-500 hover:underline cursor-pointer"
                                                    >
                                                        Hapus
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                )}

                {/* LAPORAN KAS */}
                {activeTab === 'laporan' && (
                    <div className="space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap gap-2">
                                <button
                                    type="button"
                                    onClick={copyWhatsappUnpaid}
                                    className="editorial-btn-primary px-4 py-2 text-xs font-semibold uppercase tracking-[0.06em] cursor-pointer"
                                >
                                    Salin untuk WhatsApp
                                </button>
                                {waCopyFeedback && <span className="text-xs text-emerald-600 dark:text-emerald-400 self-center">{waCopyFeedback}</span>}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <a
                                    href={route('dashboard.keuangan.kas.export-pdf', { minggu_id: selectedMinggu?.id })}
                                    className="px-3.5 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] inline-flex items-center gap-1.5"
                                >
                                    <Download size={14} />
                                    <span>Ekspor PDF</span>
                                </a>
                                <a
                                    href={route('dashboard.keuangan.kas.export-excel', { minggu_id: selectedMinggu?.id })}
                                    className="px-3.5 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] inline-flex items-center gap-1.5"
                                >
                                    <Download size={14} />
                                    <span>Ekspor Excel (CSV)</span>
                                </a>
                            </div>
                        </div>

                        {/* Belum Bayar per Angkatan */}
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-5 space-y-4">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Laporan Belum Bayar per Angkatan</h3>
                            {Object.keys(belumBayarByAngkatan).length === 0 ? (
                                <p className="text-sm text-emerald-600 dark:text-emerald-400">Seluruh anggota aktif sudah lunas.</p>
                            ) : (
                                Object.entries(belumBayarByAngkatan).map(([ang, list]) => (
                                    <div key={ang} className="space-y-2">
                                        <div className="text-xs font-bold uppercase tracking-[0.06em] text-[var(--accent)]">{ang}</div>
                                        <div className="overflow-x-auto border border-[var(--border)] rounded-[4px]">
                                            <table className="w-full text-xs">
                                                <thead className="bg-[var(--surface-alt)] border-b border-[var(--border)] text-[var(--text-secondary)]">
                                                    <tr>
                                                        <th className="text-left px-3 py-2">Nama</th>
                                                        <th className="text-left px-3 py-2">Kelas</th>
                                                        <th className="text-right px-3 py-2">Kekurangan Terbawa</th>
                                                        <th className="text-right px-3 py-2">Total Harus Dibayar</th>
                                                        <th className="text-right px-3 py-2">Lama Menunggak</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-[var(--border)]">
                                                    {list.map((u) => (
                                                        <tr key={u.user_id}>
                                                            <td className="px-3 py-2 font-semibold text-[var(--text)]">{u.name}</td>
                                                            <td className="px-3 py-2 text-[var(--text-secondary)]">{u.kelas}</td>
                                                            <td className="px-3 py-2 text-right font-mono text-amber-700 dark:text-amber-300">
                                                                {formatRp(u.kekurangan_terbawa)}
                                                            </td>
                                                            <td className="px-3 py-2 text-right font-mono font-semibold text-red-600 dark:text-red-400">
                                                                {formatRp(u.total_tunggakan)}
                                                            </td>
                                                            <td className="px-3 py-2 text-right text-[var(--text-secondary)]">{u.lama_menunggak} minggu</td>
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>

                        {/* Matriks Rekap Minggu x Nama */}
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] overflow-x-auto">
                            <table className="w-full text-xs">
                                <thead className="bg-[var(--surface-alt)] border-b border-[var(--border)] text-[var(--text-secondary)]">
                                    <tr>
                                        <th className="text-left px-3 py-3">Nama Anggota</th>
                                        {rekapMinggu.map((rm) => (
                                            <th key={rm.id} className="text-center px-2 py-3 whitespace-nowrap">
                                                <div>{rm.short}</div>
                                                {rm.is_libur && <span className="text-[9px] text-slate-500 font-bold">LIBUR</span>}
                                            </th>
                                        ))}
                                        <th className="text-right px-3 py-3">Terkumpul</th>
                                        <th className="text-right px-3 py-3">Harus Dibayar</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--border)]">
                                    {rekapMatrix.map((row) => (
                                        <tr key={row.user_id}>
                                            <td className="px-3 py-2.5 font-medium text-[var(--text)] whitespace-nowrap">{row.name}</td>
                                            {rekapMinggu.map((rm) => {
                                                const cell = row.cells[rm.id];
                                                const st = cell?.status || 'belum';
                                                return (
                                                    <td key={rm.id} className="px-2 py-2.5 text-center">
                                                        <span
                                                            title={cell?.status_label}
                                                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold border ${statusBadge(st)}`}
                                                        >
                                                            {st === 'lunas' ? '✓' : st === 'lunas_kurang' ? '✓-' : st === 'sebagian' ? '~' : st === 'libur' ? 'LIBUR' : st === 'belum_gabung' ? '—' : '✕'}
                                                        </span>
                                                    </td>
                                                );
                                            })}
                                            <td className="px-3 py-2.5 text-right font-mono text-emerald-600 dark:text-emerald-400">
                                                {formatRp(row.total_bayar)}
                                            </td>
                                            <td className="px-3 py-2.5 text-right font-mono text-red-600 dark:text-red-400">
                                                {formatRp(row.total_tunggakan)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>

            {/* MODAL: BAYAR BEBERAPA MINGGU (3 TEXT BOX BEBAS + PRATINJAU LANGSUNG) */}
            {advanceMember && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setAdvanceMember(null)}>
                    <form
                        onSubmit={submitAdvance}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-5 space-y-4 max-h-[90vh] overflow-y-auto"
                    >
                        <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                            <div>
                                <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Bayar Beberapa Minggu</h3>
                                <p className="text-xs text-[var(--text-secondary)]">Anggota: {advanceMember.name}</p>
                            </div>
                            <button type="button" onClick={() => setAdvanceMember(null)} className="text-[var(--text-secondary)] cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>

                        {/* Text Box 1: Jumlah Minggu */}
                        <div className="space-y-1.5">
                            <label className="block text-xs font-semibold text-[var(--text-secondary)]">Jumlah Minggu</label>
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const next = Math.max(1, advMingguNum - 1);
                                        setAdvMingguRaw(String(next));
                                        setAdvTotalManual(false);
                                        setAdvTotalRaw(String(next * advNominalNum));
                                    }}
                                    className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm font-bold cursor-pointer"
                                >
                                    −
                                </button>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={advMingguRaw}
                                    onChange={(e) => {
                                        const digits = e.target.value.replace(/\D/g, '');
                                        setAdvMingguRaw(digits);
                                        const n = parseDigitsStrict(digits);
                                        if (!advTotalManual && n > 0 && advNominalNum > 0) {
                                            setAdvTotalRaw(String(n * advNominalNum));
                                        }
                                    }}
                                    placeholder="Contoh: 4"
                                    className="flex-1 px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm font-mono text-center text-[var(--text)]"
                                />
                                <button
                                    type="button"
                                    onClick={() => {
                                        const next = Math.min(52, advMingguNum + 1);
                                        setAdvMingguRaw(String(next));
                                        setAdvTotalManual(false);
                                        setAdvTotalRaw(String(next * advNominalNum));
                                    }}
                                    className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm font-bold cursor-pointer"
                                >
                                    +
                                </button>
                            </div>
                            <div className="flex gap-1.5">
                                {[2, 4, 8].map((n) => (
                                    <button
                                        key={n}
                                        type="button"
                                        onClick={() => {
                                            setAdvMingguRaw(String(n));
                                            setAdvTotalManual(false);
                                            setAdvTotalRaw(String(n * advNominalNum));
                                        }}
                                        className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[11px] font-semibold text-[var(--text)] hover:border-[var(--btn-primary)] cursor-pointer"
                                    >
                                        {n} Minggu
                                    </button>
                                ))}
                            </div>
                            {advErrors.minggu && <p className="text-xs text-red-500">{advErrors.minggu}</p>}
                        </div>

                        {/* Text Box 2: Nominal per Minggu */}
                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-[var(--text-secondary)]">Nominal per Minggu</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                value={formatInputRp(advNominalRaw)}
                                onChange={(e) => {
                                    const digits = e.target.value.replace(/\D/g, '');
                                    setAdvNominalRaw(digits);
                                    const v = parseDigitsStrict(digits);
                                    if (!advTotalManual && advMingguNum > 0 && v > 0) {
                                        setAdvTotalRaw(String(advMingguNum * v));
                                    }
                                }}
                                placeholder="Rp 5.000"
                                className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm font-mono text-[var(--text)]"
                            />
                            {advErrors.nominal && <p className="text-xs text-red-500">{advErrors.nominal}</p>}
                        </div>

                        {/* Text Box 3: Total Dibayar (otomatis atau ketik bebas) */}
                        <div className="space-y-1">
                            <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                                Total Dibayar (otomatis atau ketik langsung)
                            </label>
                            <input
                                type="text"
                                inputMode="numeric"
                                value={formatInputRp(advTotalRaw)}
                                onChange={(e) => {
                                    const digits = e.target.value.replace(/\D/g, '');
                                    setAdvTotalManual(true);
                                    setAdvTotalRaw(digits);
                                }}
                                placeholder="Rp 20.000"
                                className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm font-mono font-semibold text-[var(--text)]"
                            />
                            {advErrors.total && <p className="text-xs text-red-500">{advErrors.total}</p>}
                        </div>

                        {/* Pilihan sisa jika total tidak pas */}
                        {advPreview?.hasRemainder && (
                            <div className="p-3 rounded-[4px] border border-amber-500/40 bg-amber-500/10 space-y-2 text-xs">
                                <div className="font-semibold text-amber-800 dark:text-amber-200">
                                    Minggu terakhir masih kurang {formatRp(advPreview.kurangAkhir)}. Pilih perlakuan:
                                </div>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="radio"
                                        name="adv-mode-sisa"
                                        checked={advModeSisa === 'sebagian'}
                                        onChange={() => setAdvModeSisa('sebagian')}
                                    />
                                    <span>Sebagian (tunggakan tetap di minggu itu)</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer font-semibold text-lime-700 dark:text-lime-300">
                                    <input
                                        type="radio"
                                        name="adv-mode-sisa"
                                        checked={advModeSisa === 'lunas_kurang'}
                                        onChange={() => setAdvModeSisa('lunas_kurang')}
                                    />
                                    <span>Anggap lunas, kekurangan dibawa ke minggu selanjutnya</span>
                                </label>
                            </div>
                        )}

                        {/* Pratinjau Langsung */}
                        {advPreview && (
                            <div className="p-3 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs space-y-1">
                                <div className="font-semibold text-[var(--text)]">
                                    {advPreview.count} minggu x {formatRp(advNominalNum)} = {formatRp(advTotalNum)}
                                </div>
                                <div className="text-[var(--text-secondary)]">{advPreview.labels.join(', ')}</div>
                            </div>
                        )}

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setAdvanceMember(null)}
                                className="px-4 py-2 rounded-[4px] border border-[var(--border)] text-xs font-semibold cursor-pointer"
                            >
                                Batalkan
                            </button>
                            <button
                                type="submit"
                                disabled={!advIsValid || advSubmitting}
                                className="editorial-btn-primary px-5 py-2 text-xs font-semibold uppercase disabled:opacity-40 cursor-pointer"
                            >
                                {advSubmitting ? 'Menyimpan...' : 'Simpan'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* MODAL: ATUR LIBUR KAS */}
            {showLiburModal && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setShowLiburModal(false)}>
                    <form
                        onSubmit={submitLibur}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-5 space-y-4"
                    >
                        <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">
                                {editingLibur ? 'Ubah Libur Kas' : 'Atur Libur Kas'}
                            </h3>
                            <button type="button" onClick={() => setShowLiburModal(false)} className="text-[var(--text-secondary)] cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>

                        {!editingLibur && (
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setLiburMode('rentang')}
                                    className={`flex-1 py-2 rounded-[4px] text-xs font-semibold border cursor-pointer ${
                                        liburMode === 'rentang'
                                            ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                            : 'bg-[var(--bg)] border-[var(--border)] text-[var(--text)]'
                                    }`}
                                >
                                    Rentang Tanggal
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setLiburMode('terpisah')}
                                    className={`flex-1 py-2 rounded-[4px] text-xs font-semibold border cursor-pointer ${
                                        liburMode === 'terpisah'
                                            ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                            : 'bg-[var(--bg)] border-[var(--border)] text-[var(--text)]'
                                    }`}
                                >
                                    Beberapa Tanggal Terpisah
                                </button>
                            </div>
                        )}

                        {editingLibur || liburMode === 'rentang' ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                        {editingLibur ? 'Tanggal Sabtu Libur' : 'Dari Tanggal'}
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={liburMulai}
                                        onChange={(e) => setLiburMulai(e.target.value)}
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                </div>
                                {!editingLibur && (
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Sampai Tanggal (maks 90 hari)</label>
                                        <input
                                            type="date"
                                            required
                                            value={liburSelesai}
                                            onChange={(e) => setLiburSelesai(e.target.value)}
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-2">
                                <label className="block text-xs font-semibold text-[var(--text-secondary)]">Pilih Tanggal Libur</label>
                                {liburDatesList.map((dt, idx) => (
                                    <div key={idx} className="flex gap-2">
                                        <input
                                            type="date"
                                            required
                                            value={dt}
                                            onChange={(e) => {
                                                const copy = [...liburDatesList];
                                                copy[idx] = e.target.value;
                                                setLiburDatesList(copy);
                                            }}
                                            className="flex-1 px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                        {liburDatesList.length > 1 && (
                                            <button
                                                type="button"
                                                onClick={() => setLiburDatesList(liburDatesList.filter((_, i) => i !== idx))}
                                                className="px-2.5 text-red-500 text-xs cursor-pointer"
                                            >
                                                Hapus
                                            </button>
                                        )}
                                    </div>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => setLiburDatesList([...liburDatesList, ''])}
                                    className="text-xs font-semibold text-[var(--btn-primary)] hover:underline cursor-pointer"
                                >
                                    + Tambah Tanggal
                                </button>
                            </div>
                        )}

                        <div>
                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Alasan Libur (maks 100 karakter)</label>
                            <input
                                type="text"
                                required
                                maxLength={100}
                                value={liburAlasan}
                                onChange={(e) => setLiburAlasan(e.target.value)}
                                placeholder="Contoh: Libur Semester, Libur Nasional, Ujian"
                                className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                            />
                        </div>

                        {!editingLibur && liburPreviewSaturdays.length > 0 && (
                            <div className="p-3 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)]">
                                <strong>{liburPreviewSaturdays.length} minggu akan diliburkan:</strong> {liburPreviewSaturdays.join(', ')}
                            </div>
                        )}

                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setShowLiburModal(false)}
                                className="px-4 py-2 rounded-[4px] border border-[var(--border)] text-xs font-semibold cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                disabled={liburSubmitting || !liburAlasan.trim()}
                                className="editorial-btn-primary px-5 py-2 text-xs font-semibold uppercase disabled:opacity-40 cursor-pointer"
                            >
                                {liburSubmitting ? 'Menyimpan...' : 'Simpan Libur'}
                            </button>
                        </div>

                        {!editingLibur && liburList.length > 0 && (
                            <div className="pt-3 border-t border-[var(--border)] space-y-2">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                    Jadwal Libur Aktif ({liburList.length})
                                </div>
                                <ul className="max-h-40 overflow-y-auto divide-y divide-[var(--border)] text-xs">
                                    {liburList.map((l) => (
                                        <li key={l.id} className="py-1.5 flex items-center justify-between gap-2">
                                            <div>
                                                <span className="font-semibold text-[var(--text)]">{l.tanggal_label}</span>
                                                <span className="text-[var(--text-secondary)]"> — {l.alasan}</span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (confirm(`Batalkan libur ${l.tanggal_label}?`)) {
                                                        router.delete(route('dashboard.keuangan.libur.destroy', l.id), { preserveScroll: true });
                                                    }
                                                }}
                                                className="text-red-500 hover:underline shrink-0 cursor-pointer"
                                            >
                                                Batalkan
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </form>
                </div>
            )}

            {/* MODAL: KONFLIK LIBUR KAS (SUDAH ADA PEMBAYARAN) */}
            {conflictModal && (
                <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
                    <div className="w-full max-w-lg bg-[var(--surface)] border border-amber-500 rounded-[6px] p-5 space-y-4">
                        <h3 className="font-serif text-xl font-semibold text-amber-600 dark:text-amber-300">
                            Minggu yang Akan Diliburkan Sudah Ada Pembayaran
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)]">
                            Terdapat {conflictModal.items.length} pembayaran yang sudah tercatat pada minggu tersebut. Uang yang sudah tercatat tidak akan dihapus.
                        </p>
                        <ul className="max-h-44 overflow-y-auto divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] text-xs">
                            {conflictModal.items.map((it, idx) => (
                                <li key={idx} className="px-3 py-2 flex items-center justify-between">
                                    <span>
                                        <strong>{it.user_name}</strong> ({it.minggu_label})
                                    </span>
                                    <span className="font-mono font-semibold text-emerald-600">{formatRp(it.nominal_bayar)}</span>
                                </li>
                            ))}
                        </ul>
                        <div className="flex flex-col sm:flex-row justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setConflictModal(null)}
                                className="px-4 py-2 rounded-[4px] border border-[var(--border)] text-xs font-semibold cursor-pointer"
                            >
                                Batalkan Libur
                            </button>
                            <button
                                type="button"
                                disabled={liburSubmitting}
                                onClick={confirmMoveConflictAndSaveLibur}
                                className="editorial-btn-primary px-4 py-2 text-xs font-semibold cursor-pointer"
                            >
                                Pindahkan Pembayaran ke Minggu Selanjutnya
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: PENGATURAN KAS */}
            {showSettingModal && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setShowSettingModal(false)}>
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            const v = parseDigitsStrict(settingForm.data.nominal_standar);
                            if (v <= 0) return;
                            settingForm.transform(() => ({ nominal_standar: String(v) }));
                            settingForm.post(route('dashboard.keuangan.pengaturan'), {
                                preserveScroll: true,
                                onSuccess: () => setShowSettingModal(false),
                            });
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-5 space-y-4"
                    >
                        <div className="flex items-center justify-between border-b border-[var(--border)] pb-2">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Pengaturan Kas Mingguan</h3>
                            <button type="button" onClick={() => setShowSettingModal(false)} className="text-[var(--text-secondary)] cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">Nominal Standar per Minggu</label>
                            <input
                                type="text"
                                inputMode="numeric"
                                value={formatInputRp(settingForm.data.nominal_standar)}
                                onChange={(e) => settingForm.setData('nominal_standar', e.target.value.replace(/\D/g, ''))}
                                className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm font-mono text-[var(--text)]"
                            />
                            {parseDigitsStrict(settingForm.data.nominal_standar) <= 0 && (
                                <p className="text-xs text-red-500 mt-1">Jumlah uang harus lebih dari 0.</p>
                            )}
                        </div>
                        <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between">
                            <button
                                type="button"
                                onClick={() => {
                                    setShowSettingModal(false);
                                    setEditingLibur(null);
                                    setShowLiburModal(true);
                                }}
                                className="text-xs font-semibold text-[var(--btn-primary)] hover:underline cursor-pointer"
                            >
                                Atur Libur Kas →
                            </button>
                            <button
                                type="submit"
                                disabled={settingForm.processing || parseDigitsStrict(settingForm.data.nominal_standar) <= 0}
                                className="editorial-btn-primary px-5 py-2 text-xs font-semibold uppercase disabled:opacity-40 cursor-pointer"
                            >
                                Simpan
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* MODAL: TEMPEL DAFTAR WHATSAPP */}
            {showWaModal && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setShowWaModal(false)}>
                    <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Tempel Daftar Nama dari WhatsApp</h3>
                            <button type="button" onClick={() => setShowWaModal(false)} className="text-[var(--text-secondary)] cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>
                        <textarea
                            rows={5}
                            value={waText}
                            onChange={(e) => parseWaNames(e.target.value)}
                            placeholder="Tempel daftar nama satu per baris..."
                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)]"
                        />
                        {waMatches.length > 0 && (
                            <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
                                {waMatches.map((m, idx) => (
                                    <div key={idx} className="flex items-center justify-between gap-2">
                                        <span className="truncate">{m.raw}</span>
                                        <select
                                            value={m.matchedUserId ?? ''}
                                            onChange={(e) => {
                                                const copy = [...waMatches];
                                                copy[idx].matchedUserId = e.target.value ? Number(e.target.value) : null;
                                                setWaMatches(copy);
                                            }}
                                            className="px-2 py-1 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs"
                                        >
                                            <option value="">— Pilih Manual —</option>
                                            {rows.map((r) => (
                                                <option key={r.user_id} value={r.user_id}>
                                                    {r.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setShowWaModal(false)} className="px-4 py-2 rounded-[4px] border border-[var(--border)] text-xs cursor-pointer">
                                Batal
                            </button>
                            <button type="button" onClick={applyWaMatches} className="editorial-btn-primary px-4 py-2 text-xs font-semibold cursor-pointer">
                                Terapkan ke Ceklis
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* MODAL: IMPOR CSV/EXCEL */}
            {showCsvModal && (
                <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" onClick={() => setShowCsvModal(false)}>
                    <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Impor Kas dari CSV / Excel</h3>
                            <button type="button" onClick={() => setShowCsvModal(false)} className="text-[var(--text-secondary)] cursor-pointer">
                                <X size={18} />
                            </button>
                        </div>
                        <a href={route('dashboard.keuangan.kas.template-csv')} className="text-xs font-semibold text-[var(--btn-primary)] hover:underline inline-block">
                            Unduh Template CSV (Nama, Nominal, Tanggal)
                        </a>
                        <input type="file" accept=".csv,.txt" onChange={handleCsvFile} className="w-full text-xs" />
                        {csvPreview.length > 0 && (
                            <div className="max-h-48 overflow-y-auto divide-y divide-[var(--border)] text-xs">
                                {csvPreview.map((item, idx) => (
                                    <div key={idx} className="py-1.5 flex items-center justify-between gap-2">
                                        <span>
                                            {item.rawName} ({formatRp(item.nominal)})
                                        </span>
                                        <span className={item.matchedUserId ? 'text-emerald-600' : 'text-red-500'}>
                                            {item.matchedUserId ? 'Cocok' : 'Tidak cocok'}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                        <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setShowCsvModal(false)} className="px-4 py-2 rounded-[4px] border border-[var(--border)] text-xs cursor-pointer">
                                Batal
                            </button>
                            <button type="button" onClick={applyCsvPreview} className="editorial-btn-primary px-4 py-2 text-xs font-semibold cursor-pointer">
                                Terapkan ke Ceklis
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
