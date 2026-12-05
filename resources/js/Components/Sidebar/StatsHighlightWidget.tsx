import { Activity } from '@/Components/Icons';

export default function StatsHighlightWidget() {
    return (
        <div className="bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] rounded-[4px] p-6 space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#1F2B52]">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                    Statistik Capaian 2026
                </span>
                <Activity size={16} className="text-[#39FF88]" />
            </div>

            <div className="space-y-4">
                <div className="flex items-baseline justify-between border-b border-[#1F2B52] pb-3">
                    <span className="text-sm text-[#98A4C4]">Total Juara &amp; Medali</span>
                    <span className="font-serif text-2xl font-semibold text-white">
                        42 Trofi
                    </span>
                </div>
                <div className="flex items-baseline justify-between border-b border-[#1F2B52] pb-3">
                    <span className="text-sm text-[#98A4C4]">Karya Inovasi Siswa</span>
                    <span className="font-serif text-2xl font-semibold text-white">
                        86 Proyek
                    </span>
                </div>
                <div className="flex items-baseline justify-between">
                    <span className="text-sm text-[#98A4C4]">Anggota Aktif Terdaftar</span>
                    <span className="font-serif text-2xl font-semibold text-[#39FF88]">
                        120+ Siswa
                    </span>
                </div>
            </div>

            <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[#98A4C4] leading-relaxed pt-2 border-t border-[#1F2B52]">
                Data resmi terverifikasi Dewan Pembina &amp; Sekretariat FKTP SMKN 1 Cimahi.
            </p>
        </div>
    );
}
