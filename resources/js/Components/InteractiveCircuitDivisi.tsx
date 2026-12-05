import { PointerEvent, useState } from 'react';
import { Link } from '@inertiajs/react';
import { ArrowRight, Cpu } from '@/Components/Icons';

export type CircuitNodeKey = 'mentor' | 'inti' | 'pendidikan' | 'humas' | 'media';

const CIRCUIT_NODES: Record<
    CircuitNodeKey,
    {
        label: string;
        short: string;
        cx: number;
        cy: number;
        role: string;
        desc: string;
        href: string;
        linkLabel: string;
    }
> = {
    mentor: {
        label: 'Mentor',
        short: 'MTR',
        cx: 160,
        cy: 90,
        role: 'Dewan Pembina & Mentor Alumni',
        desc: 'Membimbing arah kurikulum, standar profesionalisme, serta mentoring proyek teknologi lintas jurusan di FKTP SMKN 1 Cimahi.',
        href: '/mentor',
        linkLabel: 'Lihat Mentor',
    },
    inti: {
        label: 'Inti',
        short: 'INTI',
        cx: 64,
        cy: 45,
        role: 'Pengurus Inti & Koordinator Angkatan',
        desc: 'Menentukan arah strategis, tata kelola organisasi, dan koordinasi seluruh program kerja antar divisi FKTP.',
        href: '/anggota?divisi=Inti',
        linkLabel: 'Lihat SDM',
    },
    pendidikan: {
        label: 'Pendidikan',
        short: 'PDD',
        cx: 256,
        cy: 45,
        role: 'Kurikulum, Riset & Mentoring',
        desc: 'Menyusun modul belajar teknologi bersama alumni, kumpul rutin Sabtu, dan pembinaan proyek inovasi lintas jurusan.',
        href: '/anggota?divisi=Pendidikan',
        linkLabel: 'Lihat SDM',
    },
    humas: {
        label: 'Humas',
        short: 'HMS',
        cx: 64,
        cy: 135,
        role: 'Relasi Sekolah, Alumni & Industri',
        desc: 'Menghubungkan anggota dengan alumni, perguruan tinggi, mitra industri, serta menangani komunikasi eksternal forum.',
        href: '/anggota?divisi=Humas',
        linkLabel: 'Lihat SDM',
    },
    media: {
        label: 'Media',
        short: 'MDA',
        cx: 256,
        cy: 135,
        role: 'Dokumentasi, Publikasi & Desain',
        desc: 'Mengelola liputan kegiatan, identitas visual, publikasi berita resmi, dan arsip dokumentasi karya siswa FKTP.',
        href: '/anggota?divisi=Media',
        linkLabel: 'Lihat SDM',
    },
};

interface InteractiveCircuitDivisiProps {
    onSelectDivisi?: (divisi: 'pendidikan' | 'humas' | 'media') => void;
}

export default function InteractiveCircuitDivisi({ onSelectDivisi }: InteractiveCircuitDivisiProps) {
    const [activeNode, setActiveNode] = useState<CircuitNodeKey>('mentor');
    const [pointerPos, setPointerPos] = useState<{ x: number; y: number; active: boolean }>({
        x: 50,
        y: 50,
        active: false,
    });

    const handlePointer = (e: PointerEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        setPointerPos({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
            active: true,
        });
    };

    const selectNode = (key: CircuitNodeKey) => {
        setActiveNode(key);
        if ((key === 'pendidikan' || key === 'humas' || key === 'media') && onSelectDivisi) {
            onSelectDivisi(key);
        }
    };

    const selectedNodeInfo = CIRCUIT_NODES[activeNode];

    return (
        <div
            onPointerMove={handlePointer}
            onPointerLeave={() => setPointerPos((p) => ({ ...p, active: false }))}
            className="relative rounded-[4px] border border-[var(--border)] bg-[var(--bg)] p-5 sm:p-6 overflow-hidden transition-colors hover:border-[var(--btn-primary)]"
        >
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                style={{
                    opacity: pointerPos.active ? 1 : 0,
                    background: `radial-gradient(240px circle at ${pointerPos.x}% ${pointerPos.y}%, color-mix(in srgb, var(--btn-primary) 16%, transparent), transparent 72%)`,
                }}
            />

            <div className="relative flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                    SMKN 1 Cimahi • Peta Sirkuit Organisasi
                </span>
                <Cpu size={14} className="text-[var(--accent)]" />
            </div>

            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-6">
                    <svg
                        viewBox="0 0 320 180"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-full h-auto select-none"
                        role="img"
                        aria-label="Diagram sirkuit interaktif FKTP: Mentor di tengah, terhubung ke Inti, Pendidikan, Humas, dan Media"
                    >
                        <path
                            d="M0 45H320M0 90H320M0 135H320M80 0V180M160 0V180M240 0V180"
                            stroke="currentColor"
                            className="text-[var(--border)]"
                            strokeWidth="0.75"
                            strokeDasharray="3 3"
                        />
                        {/* Top trace: Inti <-> Mentor <-> Pendidikan */}
                        <path
                            d="M20 45H100L124 69H196L220 45H300"
                            stroke="currentColor"
                            className={
                                activeNode === 'inti' || activeNode === 'pendidikan' || activeNode === 'mentor'
                                    ? 'text-[var(--btn-primary)] transition-colors duration-300'
                                    : 'text-[var(--border)] transition-colors duration-300'
                            }
                            strokeWidth="1.25"
                        />
                        {/* Bottom trace: Humas <-> Mentor <-> Media */}
                        <path
                            d="M20 135H100L124 111H196L220 135H300"
                            stroke="currentColor"
                            className={
                                activeNode === 'humas' || activeNode === 'media' || activeNode === 'mentor'
                                    ? 'text-[var(--btn-primary)] transition-colors duration-300'
                                    : 'text-[var(--border)] transition-colors duration-300'
                            }
                            strokeWidth="1.25"
                        />
                        {/* Vertical spine through Mentor */}
                        <path
                            d="M160 18V68M160 112V162"
                            stroke="currentColor"
                            className={
                                activeNode === 'mentor'
                                    ? 'text-[var(--accent)] transition-colors duration-300'
                                    : 'text-[var(--text-secondary)]/50 transition-colors duration-300'
                            }
                            strokeWidth="1.15"
                        />

                        {/* Flowing Light Pulses */}
                        <path
                            d="M20 45H100L124 69H196L220 45H300"
                            stroke="var(--accent)"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            className="circuit-flow-line"
                        />
                        <path
                            d="M20 135H100L124 111H196L220 135H300"
                            stroke="var(--btn-primary)"
                            strokeWidth="1.75"
                            strokeLinecap="round"
                            className="circuit-flow-line-slow"
                        />

                        {/* Central Node: MENTOR */}
                        <g
                            role="button"
                            tabIndex={0}
                            aria-label="Pilih node Mentor"
                            onClick={() => selectNode('mentor')}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    selectNode('mentor');
                                }
                            }}
                            className="cursor-pointer focus:outline-none"
                        >
                            <rect
                                x="120"
                                y="68"
                                width="80"
                                height="44"
                                rx="3"
                                fill={activeNode === 'mentor' ? 'var(--btn-primary)' : 'var(--surface)'}
                                stroke={activeNode === 'mentor' ? 'var(--accent)' : 'var(--btn-primary)'}
                                strokeWidth={activeNode === 'mentor' ? '1.75' : '1.25'}
                                className="transition-all duration-300"
                            />
                            <text
                                x="160"
                                y="88"
                                textAnchor="middle"
                                fill={activeNode === 'mentor' ? 'var(--btn-primary-text)' : 'var(--text)'}
                                className="font-sans font-semibold"
                                fontSize="9.5"
                                letterSpacing="1.4"
                            >
                                MENTOR
                            </text>
                            <text
                                x="160"
                                y="101"
                                textAnchor="middle"
                                fill={activeNode === 'mentor' ? 'var(--btn-primary-text)' : 'var(--text-secondary)'}
                                className="font-sans font-medium"
                                fontSize="7"
                                letterSpacing="0.9"
                            >
                                FKTP
                            </text>
                        </g>

                        {/* Satellite Nodes: Inti, Pendidikan, Humas, Media */}
                        {(['inti', 'pendidikan', 'humas', 'media'] as const).map((key) => {
                            const node = CIRCUIT_NODES[key];
                            const isSelected = activeNode === key;
                            return (
                                <g
                                    key={key}
                                    role="button"
                                    tabIndex={0}
                                    aria-label={`Pilih node ${node.label}`}
                                    onClick={() => selectNode(key)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' || e.key === ' ') {
                                            e.preventDefault();
                                            selectNode(key);
                                        }
                                    }}
                                    className="cursor-pointer focus:outline-none"
                                >
                                    <circle
                                        cx={node.cx}
                                        cy={node.cy}
                                        r={isSelected ? 15 : 13}
                                        fill={isSelected ? 'var(--btn-primary)' : 'var(--surface)'}
                                        stroke={isSelected ? 'var(--accent)' : 'var(--btn-primary)'}
                                        strokeWidth={isSelected ? '1.75' : '1.25'}
                                        className="transition-all duration-300"
                                    />
                                    <text
                                        x={node.cx}
                                        y={node.cy + 3}
                                        textAnchor="middle"
                                        fill={isSelected ? 'var(--btn-primary-text)' : 'var(--text)'}
                                        className="font-sans font-semibold"
                                        fontSize="7.2"
                                        letterSpacing="0.5"
                                    >
                                        {node.short}
                                    </text>
                                </g>
                            );
                        })}

                        {/* Terminal Pads */}
                        <circle cx="20" cy="45" r="3" fill="var(--surface)" stroke="var(--btn-primary)" strokeWidth="1.25" />
                        <circle cx="300" cy="45" r="3" fill="var(--accent)" />
                        <circle cx="20" cy="135" r="3" fill="var(--accent)" />
                        <circle cx="300" cy="135" r="3" fill="var(--surface)" stroke="var(--btn-primary)" strokeWidth="1.25" />
                        <circle cx="160" cy="18" r="3" fill="var(--accent)" />
                        <circle cx="160" cy="162" r="3" fill="var(--surface)" stroke="var(--btn-primary)" strokeWidth="1.25" />
                    </svg>
                </div>

                <div className="lg:col-span-6 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                        {(['mentor', 'inti', 'pendidikan', 'humas', 'media'] as const).map((key) => {
                            const isSelected = activeNode === key;
                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => selectNode(key)}
                                    className={`py-2 px-2 rounded-[4px] border text-[10px] font-semibold uppercase tracking-[0.06em] transition-all duration-200 ${
                                        isSelected
                                            ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                            : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--btn-primary)] hover:text-[var(--text)]'
                                    }`}
                                >
                                    {CIRCUIT_NODES[key].label}
                                </button>
                            );
                        })}
                    </div>

                    <div
                        key={activeNode}
                        className="modal-enter p-4 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] space-y-2"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                {activeNode === 'mentor' ? 'Mentor & Pembina' : `Divisi ${selectedNodeInfo.label}`}
                            </span>
                            <Link
                                href={selectedNodeInfo.href}
                                className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)] hover:underline inline-flex items-center gap-1"
                            >
                                <span>{selectedNodeInfo.linkLabel}</span>
                                <ArrowRight size={11} />
                            </Link>
                        </div>
                        <p className="text-sm font-semibold text-[var(--text)]">{selectedNodeInfo.role}</p>
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                            {selectedNodeInfo.desc}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
