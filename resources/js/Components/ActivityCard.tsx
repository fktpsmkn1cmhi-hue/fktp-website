import { Kegiatan } from '@/types';
import { Calendar, Clock, MapPin } from '@/Components/Icons';

interface ActivityCardProps {
    kegiatan: Kegiatan;
}

export default function ActivityCard({ kegiatan }: ActivityCardProps) {
    function formatDate(dateStr: string) {
        try {
            const date = new Date(dateStr);
            return date.toLocaleDateString('id-ID', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            });
        } catch {
            return dateStr;
        }
    }

    const statusBadge =
        kegiatan.status === 'selesai'
            ? 'bg-[var(--surface-alt)] text-[var(--text-secondary)] border-[var(--border)]'
            : kegiatan.status === 'berjalan'
            ? 'bg-[#047857] text-white border-[#047857]'
            : 'bg-[#1E3A8A] text-white border-[#1E3A8A] dark:bg-[#39FF88] dark:text-[#070D1F] dark:border-[#39FF88]';

    const statusLabel =
        kegiatan.status === 'selesai'
            ? 'SELESAI'
            : kegiatan.status === 'berjalan'
            ? 'BERLANGSUNG'
            : 'TERJADWAL';

    return (
        <article className="editorial-card flex flex-col overflow-hidden">
            {kegiatan.gambar_banner && (
                <div className="relative h-48 w-full overflow-hidden border-b border-[var(--border)] bg-[var(--surface-alt)]">
                    <img
                        src={kegiatan.gambar_banner}
                        alt={kegiatan.nama_kegiatan}
                        className="w-full h-full object-cover"
                    />
                    <span
                        className={`absolute top-3 right-3 px-2.5 py-1 rounded-[4px] border font-mono text-[10px] uppercase tracking-[0.12em] ${statusBadge}`}
                    >
                        {statusLabel}
                    </span>
                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-[4px] bg-[#0A1128] text-white border border-[#1F2B52] font-mono text-[10px] uppercase tracking-[0.12em]">
                        {kegiatan.kategori?.nama ?? 'KEGIATAN'}
                    </span>
                </div>
            )}

            <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                            <Calendar size={14} className="text-[var(--btn-primary)]" />
                            <span>{formatDate(kegiatan.tanggal_mulai)}</span>
                        </div>
                        {!kegiatan.gambar_banner && (
                            <span
                                className={`px-2 py-0.5 rounded-[4px] border font-mono text-[10px] uppercase tracking-[0.12em] ${statusBadge}`}
                            >
                                {statusLabel}
                            </span>
                        )}
                    </div>

                    <h3 className="font-serif text-[24px] font-semibold text-[var(--text)] leading-[1.2]">
                        {kegiatan.nama_kegiatan}
                    </h3>

                    <p className="text-[15px] text-[var(--text-secondary)] line-clamp-3 leading-[1.7]">
                        {kegiatan.deskripsi}
                    </p>
                </div>

                <div className="pt-4 border-t border-[var(--border)] space-y-2">
                    <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                        <Clock size={14} className="text-[var(--btn-primary)]" />
                        <span>
                            {kegiatan.waktu_mulai?.substring(0, 5) || '--:--'} -{' '}
                            {kegiatan.waktu_selesai?.substring(0, 5) || '--:--'} WIB
                        </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--text-secondary)]">
                        <span className="flex items-center gap-2 truncate">
                            <MapPin size={14} className="text-[var(--btn-primary)]" />
                            <span className="truncate">{kegiatan.lokasi}</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text)] shrink-0">
                            {kegiatan.tipe_lokasi}
                        </span>
                    </div>
                </div>
            </div>
        </article>
    );
}
