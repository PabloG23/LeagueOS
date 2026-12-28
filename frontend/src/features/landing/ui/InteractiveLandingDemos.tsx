import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
    BadgeCheck,
    Check,
    GitBranch,
    Goal,
    RotateCcw,
    ScanLine,
    Sparkles,
    TableProperties,
    Trophy,
} from 'lucide-react';
import identityScanImg from '@/assets/marketing/scene_3d_identity_scan.jpg';
import trophyBracketImg from '@/assets/marketing/scene_3d_trophy_bracket.jpg';
import { SpotlightWindow } from './SpotlightWindow';

const SCAN_FIELDS = [
    { label: 'Jugador', value: 'Carlos Ruiz', tag: 'OCR 99.4%' },
    { label: 'CURP', value: 'RUGC980412HMC', tag: 'Sin duplicados' },
    { label: 'Equipo', value: 'Galácticos FC', tag: 'Primera Fuerza' },
    { label: 'Dorsal', value: '#10 · Habilitado', tag: 'Credencial lista' },
];

export const InteractiveRegistrationDemo: React.FC = () => {
    const reduceMotion = useReducedMotion();
    const [revealedCount, setRevealedCount] = useState<number>(4);
    const [isScanning, setIsScanning] = useState<boolean>(false);

    useEffect(() => {
        if (!isScanning) return;
        if (revealedCount >= SCAN_FIELDS.length) {
            const doneTimer = window.setTimeout(() => setIsScanning(false), 350);
            return () => window.clearTimeout(doneTimer);
        }
        const stepTimer = window.setTimeout(
            () => setRevealedCount((prev) => Math.min(SCAN_FIELDS.length, prev + 1)),
            reduceMotion ? 120 : 420
        );
        return () => window.clearTimeout(stepTimer);
    }, [isScanning, revealedCount, reduceMotion]);

    const triggerScan = () => {
        setRevealedCount(0);
        setIsScanning(true);
    };

    const allVerified = !isScanning && revealedCount === SCAN_FIELDS.length;

    return (
        <SpotlightWindow
            label="01 · Registro OCR e Identidad"
            statusText={isScanning ? 'Escaneando...' : 'Verificado'}
            accentColor="cyan"
            headerAction={
                <button
                    type="button"
                    onClick={triggerScan}
                    className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/35 bg-cyan-300/10 px-3 py-1 text-[11px] font-semibold text-cyan-200 transition hover:border-cyan-300/70 hover:bg-cyan-300/20"
                >
                    <ScanLine className="h-3.5 w-3.5" />
                    {isScanning ? 'Leyendo INE...' : 'Simular lectura INE'}
                </button>
            }
        >
            <div className="grid gap-6 p-5 sm:grid-cols-[0.95fr_1.05fr] sm:p-7">
                <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-[#05070d]">
                    <img
                        src={identityScanImg}
                        alt="Escaneo 3D minimalista de credencial de jugador"
                        className="h-full w-full object-cover object-center opacity-95 transition duration-700 group-hover:scale-[1.03]"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#05070d] via-transparent to-[#05070d]/40" />

                    {!reduceMotion && (
                        <motion.div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-6 h-[2px] bg-gradient-to-r from-transparent via-cyan-300 to-transparent shadow-[0_0_20px_#67e8f9]"
                            animate={
                                isScanning
                                    ? { y: [-88, 88, -88], opacity: [0.6, 1, 0.6] }
                                    : { y: [-46, 46, -46], opacity: [0.25, 0.55, 0.25] }
                            }
                            transition={{
                                duration: isScanning ? 1.5 : 4.5,
                                repeat: Infinity,
                                ease: 'easeInOut',
                            }}
                        />
                    )}

                    <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between rounded-xl border border-white/10 bg-[#05070d]/85 px-3.5 py-2 text-[11px] backdrop-blur-md">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-cyan-200">
                            <ScanLine className="h-3.5 w-3.5 text-cyan-300" />
                            {isScanning ? 'Extrayendo campos OCR' : 'Lectura biométrica y CURP'}
                        </span>
                        <span className="font-mono text-[10px] text-emerald-300">
                            {Math.round((revealedCount / SCAN_FIELDS.length) * 100)}%
                        </span>
                    </div>
                </div>

                <div className="flex flex-col justify-between">
                    <div>
                        <div className="mb-4 flex items-center justify-between gap-2">
                            <span
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition ${
                                    allVerified
                                        ? 'bg-emerald-400/12 text-emerald-300'
                                        : 'bg-cyan-400/12 text-cyan-200'
                                }`}
                            >
                                <BadgeCheck className="h-4 w-4" />
                                {allVerified ? 'Identidad validada' : 'Procesando credencial...'}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                                {revealedCount}/{SCAN_FIELDS.length} campos
                            </span>
                        </div>

                        <dl className="space-y-3 text-sm">
                            {SCAN_FIELDS.map((field, index) => {
                                const visible = index < revealedCount;
                                return (
                                    <div
                                        key={field.label}
                                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] px-3.5 py-2.5"
                                    >
                                        <dt className="text-xs font-medium text-slate-400">{field.label}</dt>
                                        {visible ? (
                                            <motion.dd
                                                initial={reduceMotion ? false : { opacity: 0, y: 6 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                className="flex items-center gap-2 text-right"
                                            >
                                                <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-cyan-200">
                                                    {field.tag}
                                                </span>
                                                <span className="font-semibold text-white">{field.value}</span>
                                            </motion.dd>
                                        ) : (
                                            <dd className="h-4 w-28 animate-pulse rounded bg-white/10" />
                                        )}
                                    </div>
                                );
                            })}
                        </dl>
                    </div>

                    <div className="mt-4 flex items-center justify-between rounded-xl border border-emerald-400/20 bg-emerald-400/[0.07] px-3.5 py-2.5 text-xs font-medium text-emerald-200">
                        <span className="flex items-center gap-2">
                            <Check className="h-4 w-4 text-emerald-300" />
                            {allVerified
                                ? 'Listo para alinear en la jornada 13'
                                : 'Verificando historial en la liga...'}
                        </span>
                    </div>
                </div>
            </div>
        </SpotlightWindow>
    );
};

export const InteractiveMatchDemo: React.FC = () => {
    const reduceMotion = useReducedMotion();
    const [goalScored, setGoalScored] = useState<boolean>(true);

    const standings = goalScored
        ? [
              { team: 'Galácticos FC', pj: 12, pts: 28, delta: '+3 pts', highlight: true },
              { team: 'Real San Lucas', pj: 12, pts: 25, delta: '0 pts', highlight: false },
              { team: 'Deportivo Metepec', pj: 12, pts: 23, delta: '—', highlight: false },
          ]
        : [
              { team: 'Real San Lucas', pj: 12, pts: 26, delta: '+1 pt', highlight: false },
              { team: 'Galácticos FC', pj: 12, pts: 26, delta: '+1 pt', highlight: true },
              { team: 'Deportivo Metepec', pj: 12, pts: 23, delta: '—', highlight: false },
          ];

    return (
        <SpotlightWindow
            label="02 · Cédula y Tabla en Vivo"
            statusText={goalScored ? 'Finalizado' : "Min 88' · En juego"}
            accentColor="emerald"
            headerAction={
                <button
                    type="button"
                    onClick={() => setGoalScored((value) => !value)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition ${
                        goalScored
                            ? 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10'
                            : 'border-emerald-300/40 bg-emerald-400/15 text-emerald-200 hover:bg-emerald-400/25'
                    }`}
                >
                    {goalScored ? (
                        <>
                            <RotateCcw className="h-3.5 w-3.5" /> Volver a 2–2 (88&apos;)
                        </>
                    ) : (
                        <>
                            <Goal className="h-3.5 w-3.5 text-emerald-300" /> Registrar gol 89&apos; (3–2)
                        </>
                    )}
                </button>
            }
        >
            <div className="p-5 sm:p-7">
                <div className="relative grid grid-cols-[1fr_auto_1fr] items-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.02] p-5 text-center">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Local</p>
                        <p className="mt-1 text-sm font-bold text-white sm:text-base">GALÁCTICOS FC</p>
                    </div>

                    <div className="px-2">
                        <AnimatePresence mode="wait" initial={false}>
                            <motion.p
                                key={goalScored ? '3-2' : '2-2'}
                                initial={reduceMotion ? false : { opacity: 0, y: -10, scale: 0.92 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={reduceMotion ? undefined : { opacity: 0, y: 10, scale: 0.92 }}
                                transition={{ duration: 0.22 }}
                                className="text-4xl font-black tracking-tight text-white sm:text-5xl"
                            >
                                {goalScored ? '3–2' : '2–2'}
                            </motion.p>
                        </AnimatePresence>
                        <p
                            className={`mt-1 text-[10px] font-bold uppercase tracking-[0.2em] ${
                                goalScored ? 'text-emerald-300' : 'text-cyan-300'
                            }`}
                        >
                            {goalScored ? 'Silbatazo final' : 'Minuto 88 · En vivo'}
                        </p>
                    </div>

                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Visita</p>
                        <p className="mt-1 text-sm font-bold text-white sm:text-base">REAL SAN LUCAS</p>
                    </div>
                </div>

                <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                    {[
                        ['Goleo individual', goalScored ? "Carlos Ruiz · 2 goles (89')" : 'Carlos Ruiz · 1 gol'],
                        ['Disciplina', 'Tarjetas sincronizadas'],
                        ['Evidencia', 'Cédula fotografiada'],
                    ].map(([title, text]) => (
                        <div key={title} className="rounded-xl border border-white/10 bg-[#050811]/80 p-3.5">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{title}</p>
                            <p className="mt-1.5 text-xs font-medium text-slate-200">{text}</p>
                        </div>
                    ))}
                </div>

                <div className="mt-4 rounded-2xl border border-white/10 bg-[#050811]/70 p-4">
                    <div className="mb-2.5 flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-300">
                            <Trophy className="h-3.5 w-3.5 text-emerald-300" />
                            Recálculo automático de posiciones
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-300">
                            {goalScored ? 'Galácticos toma el liderato' : 'Empate parcial'}
                        </span>
                    </div>
                    <div className="space-y-1.5">
                        {standings.map((row, index) => (
                            <motion.div
                                key={row.team}
                                layout={!reduceMotion}
                                transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                                className={`grid grid-cols-[1.5rem_1fr_auto_auto] items-center gap-3 rounded-xl px-3 py-2 text-xs ${
                                    row.highlight
                                        ? 'border border-emerald-400/25 bg-emerald-400/10 text-white'
                                        : 'bg-white/[0.025] text-slate-300'
                                }`}
                            >
                                <span className="font-mono font-bold text-slate-400">#{index + 1}</span>
                                <span className="font-semibold">{row.team}</span>
                                <span className="text-[11px] text-emerald-300">{row.delta}</span>
                                <span className="font-bold text-cyan-200">{row.pts} PTS</span>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>
        </SpotlightWindow>
    );
};

export const InteractiveCompetitionDemo: React.FC = () => {
    const [tab, setTab] = useState<'standings' | 'bracket'>('standings');

    return (
        <SpotlightWindow
            label="03 · Portal Oficial y Liguilla"
            statusText="Portal público"
            accentColor="cyan"
            headerAction={
                <div
                    role="tablist"
                    aria-label="Vista de competencia"
                    className="inline-flex rounded-full border border-white/10 bg-black/40 p-0.5 text-[11px]"
                >
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'standings'}
                        onClick={() => setTab('standings')}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                            tab === 'standings' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        <TableProperties className="h-3 w-3" /> Tabla
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={tab === 'bracket'}
                        onClick={() => setTab('bracket')}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition ${
                            tab === 'bracket' ? 'bg-white text-slate-950' : 'text-slate-300 hover:text-white'
                        }`}
                    >
                        <GitBranch className="h-3 w-3" /> Liguilla 3D
                    </button>
                </div>
            }
        >
            <div className="p-5 sm:p-7">
                <div className="relative mb-5 h-36 overflow-hidden rounded-2xl border border-white/10 bg-[#05070d]">
                    <img
                        src={trophyBracketImg}
                        alt="Escultura 3D minimalista de llaves de torneo y trofeo"
                        className="h-full w-full object-cover object-center opacity-90 transition duration-700 group-hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-[#05070d]/90 via-[#05070d]/35 to-transparent" />
                    <div className="absolute inset-y-0 left-0 flex flex-col justify-center p-4 sm:p-5">
                        <div className="flex items-center gap-3">
                            <img
                                src="/ligaMunicipalMetepec.png"
                                alt="Liga Municipal Metepec"
                                className="h-11 w-11 rounded-xl bg-white/5 p-1 object-contain"
                            />
                            <div>
                                <p className="text-sm font-bold text-white sm:text-base">Liga Municipal Metepec</p>
                                <p className="text-xs text-cyan-200">Primera, Segunda y Tercera Fuerza</p>
                            </div>
                        </div>
                    </div>
                </div>

                {tab === 'standings' ? (
                    <div className="space-y-2">
                        {[
                            ['1', 'Galácticos FC', '12 PJ', '+14 DG', '28 PTS'],
                            ['2', 'Real San Lucas', '12 PJ', '+9 DG', '25 PTS'],
                            ['3', 'Deportivo Metepec', '12 PJ', '+7 DG', '23 PTS'],
                            ['4', 'Atlético Toluca', '12 PJ', '+4 DG', '21 PTS'],
                        ].map(([rank, team, played, diff, points]) => (
                            <div
                                key={team}
                                className="grid grid-cols-[1.75rem_1fr_auto_auto_auto] items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] px-3.5 py-2.5 text-sm"
                            >
                                <span className="font-mono text-xs text-slate-400">#{rank}</span>
                                <span className="font-semibold text-white">{team}</span>
                                <span className="hidden text-xs text-slate-400 sm:inline">{played}</span>
                                <span className="text-xs text-emerald-300">{diff}</span>
                                <span className="text-right font-bold text-cyan-200">{points}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                        <div className="space-y-2.5">
                            <div className="rounded-xl border border-cyan-300/25 bg-cyan-300/[0.06] p-3 text-xs">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                                    Semifinal A · Global
                                </p>
                                <div className="mt-1.5 flex justify-between font-semibold text-white">
                                    <span>#1 Galácticos FC</span>
                                    <span className="text-emerald-300">4</span>
                                </div>
                                <div className="mt-1 flex justify-between text-slate-400">
                                    <span>#4 Atlético Toluca</span>
                                    <span>2</span>
                                </div>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Semifinal B · Global
                                </p>
                                <div className="mt-1.5 flex justify-between font-semibold text-white">
                                    <span>#2 Real San Lucas</span>
                                    <span className="text-emerald-300">3</span>
                                </div>
                                <div className="mt-1 flex justify-between text-slate-400">
                                    <span>#3 Deportivo Metepec</span>
                                    <span>2</span>
                                </div>
                            </div>
                        </div>

                        <div className="hidden h-16 w-px bg-gradient-to-b from-transparent via-cyan-300/60 to-transparent sm:block" />

                        <div className="rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-emerald-400/12 to-cyan-400/5 p-4">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                                <Sparkles className="h-3.5 w-3.5" /> Gran Final · Domingo 10:00
                            </span>
                            <p className="mt-2 text-sm font-bold text-white">Galácticos FC vs Real San Lucas</p>
                            <p className="mt-1 text-xs text-slate-400">
                                Campo Central · Cédula y gafetes PDF generados
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </SpotlightWindow>
    );
};
