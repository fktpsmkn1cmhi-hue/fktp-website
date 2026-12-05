import { Link } from '@inertiajs/react';
import { ArrowRight, MessageSquare, UserPlus } from '@/Components/Icons';

export default function JoinCommunityCtaWidget() {
    return (
        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6 space-y-4">
            <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--btn-primary)] flex items-center justify-center">
                <UserPlus size={18} />
            </div>

            <div className="space-y-2">
                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                    REKRUTMEN TERBUKA
                </div>
                <h4 className="font-serif text-2xl font-semibold text-[var(--text)] leading-tight">
                    Ingin Ikut Riset &amp; Karya?
                </h4>
                <p className="text-sm text-[var(--text-secondary)] leading-[1.6]">
                    FKTP membuka pendaftaran calon anggota baru untuk semester ini. Terbuka bagi seluruh siswa yang ingin berkarya dan berkembang bersama.
                </p>
            </div>

            <div className="pt-2 flex flex-col gap-2">
                <Link
                    href="/pendaftaran"
                    className="editorial-btn-primary w-full py-2.5 px-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em]"
                >
                    <span>Daftar Calon Anggota</span>
                    <ArrowRight size={14} />
                </Link>
                <a
                    href="https://api.whatsapp.com/send?phone=6283876509110&text=Halo%20Pengurus%20FKTP,%20saya%20tertarik%20bergabung"
                    target="_blank"
                    rel="noreferrer"
                    className="editorial-btn-secondary w-full py-2.5 px-4 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em]"
                >
                    <span>Tanya Pengurus FKTP</span>
                    <MessageSquare size={14} />
                </a>
            </div>
        </div>
    );
}
