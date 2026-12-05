import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Calendar, Clock } from '@/Components/Icons';

const DAYS_ID = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTHS_ID = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
];

function getNextSaturdayTarget(now: Date): Date {
    const target = new Date(now);
    const day = now.getDay(); // 0 = Sun ... 6 = Sat
    let daysUntil = (6 - day + 7) % 7;
    target.setHours(8, 0, 0, 0);
    if (daysUntil === 0 && now.getTime() >= target.getTime()) {
        daysUntil = 7;
    }
    target.setDate(now.getDate() + daysUntil);
    return target;
}

export default function SaturdayCalendarWidget() {
    const [now, setNow] = useState<Date>(() => new Date());
    const [viewYear, setViewYear] = useState<number>(() => new Date().getFullYear());
    const [viewMonth, setViewMonth] = useState<number>(() => new Date().getMonth());

    useEffect(() => {
        const timer = window.setInterval(() => setNow(new Date()), 1000);
        return () => window.clearInterval(timer);
    }, []);

    const countdown = useMemo(() => {
        const target = getNextSaturdayTarget(now);
        const diff = Math.max(0, target.getTime() - now.getTime());
        const totalSeconds = Math.floor(diff / 1000);
        const days = Math.floor(totalSeconds / 86400);
        const hours = Math.floor((totalSeconds % 86400) / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;
        return {
            days,
            hours,
            minutes,
            seconds,
            dateLabel: target.toLocaleDateString('id-ID', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            }),
        };
    }, [now]);

    const calendarCells = useMemo(() => {
        const firstDay = new Date(viewYear, viewMonth, 1).getDay();
        const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
        const cells: (number | null)[] = [];
        for (let i = 0; i < firstDay; i++) cells.push(null);
        for (let d = 1; d <= daysInMonth; d++) cells.push(d);
        return cells;
    }, [viewYear, viewMonth]);

    const todayDate = now.getDate();
    const isCurrentMonth = now.getFullYear() === viewYear && now.getMonth() === viewMonth;

    const shiftMonth = (delta: number) => {
        const next = new Date(viewYear, viewMonth + delta, 1);
        setViewYear(next.getFullYear());
        setViewMonth(next.getMonth());
    };

    return (
        <div className="mb-10 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-12">
                {/* Left: Countdown to Next Saturday */}
                <div className="md:col-span-5 p-6 bg-[#0A1128] dark:bg-[#0E1733] text-white flex flex-col justify-between gap-5 border-b md:border-b-0 md:border-r border-[#1F2B52]">
                    <div className="space-y-2">
                        <div className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                            <Clock size={13} />
                            <span>Hitung Mundur Kumpul Rutin</span>
                        </div>
                        <h2 className="font-serif text-2xl font-semibold text-white leading-snug">
                            Sabtu Berikutnya
                        </h2>
                        <p className="text-xs text-[#98A4C4]">
                            {countdown.dateLabel} • 08:00 WIB
                        </p>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                        {[
                            { val: countdown.days, label: 'Hari' },
                            { val: countdown.hours, label: 'Jam' },
                            { val: countdown.minutes, label: 'Menit' },
                            { val: countdown.seconds, label: 'Detik' },
                        ].map((item) => (
                            <div
                                key={item.label}
                                className="rounded-[4px] border border-[#1F2B52] bg-[#070D1F]/70 py-2.5 px-1.5 text-center"
                            >
                                <div className="font-serif text-2xl font-semibold text-[#39FF88] leading-none">
                                    {String(item.val).padStart(2, '0')}
                                </div>
                                <div className="text-[9px] font-semibold uppercase tracking-[0.08em] text-[#98A4C4] mt-1">
                                    {item.label}
                                </div>
                            </div>
                        ))}
                    </div>

                    <p className="text-[11px] text-[#98A4C4] leading-relaxed">
                        Kumpul rutin berlangsung setiap <strong className="text-white">Sabtu (tetap)</strong> dan 1 hari fleksibel sesuai kesepakatan.
                    </p>
                </div>

                {/* Right: Interactive Month Calendar with Saturday Permanently Marked */}
                <div className="md:col-span-7 p-6">
                    <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-2">
                            <Calendar size={15} className="text-[var(--btn-primary)]" />
                            <span className="font-serif text-lg font-semibold text-[var(--text)]">
                                {MONTHS_ID[viewMonth]} {viewYear}
                            </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => shiftMonth(-1)}
                                aria-label="Bulan sebelumnya"
                                className="w-7 h-7 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)] text-[var(--text)] flex items-center justify-center transition-colors"
                            >
                                <ArrowLeft size={13} />
                            </button>
                            <button
                                type="button"
                                onClick={() => shiftMonth(1)}
                                aria-label="Bulan berikutnya"
                                className="w-7 h-7 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)] text-[var(--text)] flex items-center justify-center transition-colors"
                            >
                                <ArrowRight size={13} />
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center mb-1.5">
                        {DAYS_ID.map((d, i) => (
                            <div
                                key={d}
                                className={`text-[10px] font-semibold uppercase tracking-[0.06em] py-1 ${
                                    i === 6 ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                                }`}
                            >
                                {d}
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center">
                        {calendarCells.map((day, idx) => {
                            if (day === null) {
                                return <div key={`empty-${idx}`} className="h-8" />;
                            }
                            const isSaturday = idx % 7 === 6;
                            const isToday = isCurrentMonth && day === todayDate;
                            return (
                                <div
                                    key={`${viewYear}-${viewMonth}-${day}`}
                                    title={isSaturday ? 'Jadwal Tetap Kumpul Rutin FKTP (Sabtu)' : undefined}
                                    className={`h-8 rounded-[4px] flex items-center justify-center text-xs font-medium transition-colors ${
                                        isSaturday
                                            ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] font-bold'
                                            : isToday
                                              ? 'border border-[var(--accent)] text-[var(--accent)] font-bold bg-[var(--surface-alt)]'
                                              : 'text-[var(--text)] hover:bg-[var(--surface-alt)]'
                                    }`}
                                >
                                    {day}
                                </div>
                            );
                        })}
                    </div>

                    <div className="mt-4 pt-3 border-t border-[var(--border)] flex flex-wrap items-center gap-4 text-[11px] text-[var(--text-secondary)]">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-[2px] bg-[var(--btn-primary)]" />
                            <span>Sabtu — Jadwal Tetap Kumpul Rutin</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="w-3 h-3 rounded-[2px] border border-[var(--accent)] bg-[var(--surface-alt)]" />
                            <span>Hari Ini</span>
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}
