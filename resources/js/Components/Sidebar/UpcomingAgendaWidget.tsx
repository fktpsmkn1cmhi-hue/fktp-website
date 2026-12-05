import { Link } from '@inertiajs/react';
import { Kegiatan } from '@/types';
import { ArrowRight, Calendar, Clock, GitCommitHorizontal, MapPin } from '@/Components/Icons';

interface UpcomingAgendaWidgetProps {
    events?: Kegiatan[];
}

export default function UpcomingAgendaWidget({ events }: UpcomingAgendaWidgetProps) {
    function formatStamp(dateStr: string) {
        try {
            const date = new Date(dateStr);
            const day = date.getDate().toString().padStart(2, '0');
            const months = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];
            const month = months[date.getMonth()];
            const year = date.getFullYear();
            return `${day} ${month} ${year}`;
        } catch {
            return dateStr;
        }
    }

    return (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border)]">
                <div className="flex items-center gap-2">
                    <GitCommitHorizontal size={18} className="text-[var(--accent)]" />
                    <h3 className="font-serif text-xl font-semibold text-[var(--text)]">
                        Agenda Mendatang
                    </h3>
                </div>
                <Link
                    href="/kegiatan"
                    className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)] hover:underline"
                >
                    Semua Log
                </Link>
            </div>

            {/* Commit-Log Timeline */}
            <div className="relative pl-5 border-l border-[var(--border)] space-y-5">
                {events && events.length > 0 ? (
                    events.map((event, idx) => {
                        const stamp = formatStamp(event.tanggal_mulai);
                        const waktuMulai = event.waktu_mulai ? event.waktu_mulai.substring(0, 5) : '--:--';
                        const waktuSelesai = event.waktu_selesai ? event.waktu_selesai.substring(0, 5) : '--:--';

                        return (
                            <Link
                                key={event.id}
                                href="/kegiatan"
                                className="block relative group"
                            >
                                <span
                                    aria-hidden="true"
                                    className={`absolute -left-[25px] top-1 w-2.5 h-2.5 rounded-[2px] border transition-colors ${
                                        idx === 0
                                            ? 'bg-[var(--accent)] border-[var(--accent)]'
                                            : 'bg-[var(--surface)] border-[var(--btn-primary)] group-hover:bg-[var(--btn-primary)]'
                                    }`}
                                />

                                <div className="space-y-1.5 pb-4 border-b border-[var(--border)]/60 last:border-none last:pb-0">
                                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-[0.08em]">
                                        <span className="text-[var(--accent)]">
                                            {stamp}
                                        </span>
                                        <span className="text-[var(--text-secondary)]">
                                            {event.tipe_lokasi}
                                        </span>
                                    </div>

                                    <h4 className="text-[15px] font-semibold text-[var(--text)] group-hover:text-[var(--btn-primary)] transition-colors leading-snug">
                                        {event.nama_kegiatan}
                                    </h4>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-[var(--text-secondary)]">
                                        <span className="inline-flex items-center gap-1">
                                            <Clock size={12} className="text-[var(--btn-primary)]" />
                                            {waktuMulai}–{waktuSelesai} WIB
                                        </span>
                                        <span className="inline-flex items-center gap-1 truncate max-w-[180px]">
                                            <MapPin size={12} className="text-[var(--btn-primary)]" />
                                            <span className="truncate">{event.lokasi}</span>
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        );
                    })
                ) : (
                    <div className="py-3 text-sm text-[var(--text-secondary)]">
                        Belum ada agenda terdekat yang dijadwalkan.
                    </div>
                )}
            </div>

            <Link
                href="/kegiatan"
                className="editorial-btn-secondary w-full py-2.5 px-4 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.08em]"
            >
                <span className="flex items-center gap-2">
                    <Calendar size={14} />
                    <span>Buka Pusat Kegiatan</span>
                </span>
                <ArrowRight size={14} />
            </Link>
        </div>
    );
}
