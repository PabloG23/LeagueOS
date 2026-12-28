import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    Check,
    FileSpreadsheet,
    LayoutGrid,
    LogIn,
    Maximize2,
    MessageCircle,
    Minimize2,
    Sparkles,
    X,
    Zap,
} from 'lucide-react';
import heroMinimalPitchImg from '@/assets/marketing/hero_3d_minimal_pitch.jpg';
import {
    ACTIVE_LEAGUES,
    LeagueOSBrand,
    PILLAR_ITEMS,
    WHATSAPP_NUMBER,
} from './landingData';
import { SpotlightCard } from './SpotlightWindow';
import {
    InteractiveCompetitionDemo,
    InteractiveMatchDemo,
    InteractiveRegistrationDemo,
} from './InteractiveLandingDemos';

interface SlideMeta {
    id: string;
    number: string;
    shortTitle: string;
    eyebrow: string;
}

const SLIDES: SlideMeta[] = [
    {
        id: 'portada',
        number: '01',
        shortTitle: 'Bienvenida',
        eyebrow: 'LeagueOS · Presentación en vivo',
    },
    {
        id: 'contraste',
        number: '02',
        shortTitle: 'El problema vs LeagueOS',
        eyebrow: 'Por qué cambiar la operación',
    },
    {
        id: 'registro',
        number: '03',
        shortTitle: 'Registro OCR e INE',
        eyebrow: 'Antes del partido · Identidad verificada',
    },
    {
        id: 'jornada',
        number: '04',
        shortTitle: 'Cédula y Tabla en Vivo',
        eyebrow: 'Durante la jornada · Cero captura doble',
    },
    {
        id: 'competencia',
        number: '05',
        shortTitle: 'Portales y Liguilla',
        eyebrow: 'Toda la temporada · Ligas reales',
    },
    {
        id: 'cierre',
        number: '06',
        shortTitle: 'Demo en Vivo',
        eyebrow: 'Siguiente paso · Entrar al sistema',
    },
];

export const LeagueOSPresentationPage: React.FC = () => {
    const reduceMotion = useReducedMotion();
    const [activeIndex, setActiveIndex] = useState<number>(0);
    const [direction, setDirection] = useState<number>(1);
    const [overviewOpen, setOverviewOpen] = useState<boolean>(false);
    const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

    const goToSlide = useCallback(
        (targetIndex: number) => {
            const clamped = Math.max(0, Math.min(SLIDES.length - 1, targetIndex));
            if (clamped === activeIndex) return;
            setDirection(clamped > activeIndex ? 1 : -1);
            setActiveIndex(clamped);
            setOverviewOpen(false);
        },
        [activeIndex]
    );

    const goNext = useCallback(() => {
        if (activeIndex < SLIDES.length - 1) {
            setDirection(1);
            setActiveIndex((prev) => prev + 1);
        }
    }, [activeIndex]);

    const goPrev = useCallback(() => {
        if (activeIndex > 0) {
            setDirection(-1);
            setActiveIndex((prev) => prev - 1);
        }
    }, [activeIndex]);

    const toggleFullscreen = useCallback(async () => {
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen?.();
            } else {
                await document.exitFullscreen?.();
            }
        } catch {
            // Ignore fullscreen errors in restricted environments
        }
    }, []);

    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(Boolean(document.fullscreenElement));
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            const target = event.target as HTMLElement | null;
            const tagName = target?.tagName;
            const isTextInput =
                tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
            if (isTextInput) return;

            const isInteractiveTarget = tagName === 'BUTTON' || tagName === 'A';

            if (event.key === 'ArrowRight' || event.key === 'PageDown') {
                event.preventDefault();
                goNext();
                return;
            }
            if (event.key === ' ' && !isInteractiveTarget) {
                event.preventDefault();
                goNext();
                return;
            }
            if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
                event.preventDefault();
                goPrev();
                return;
            }
            if (event.key === 'Escape') {
                setOverviewOpen(false);
                return;
            }
            if (event.key === 'g' || event.key === 'G') {
                event.preventDefault();
                setOverviewOpen((value) => !value);
                return;
            }
            if (event.key === 'f' || event.key === 'F') {
                event.preventDefault();
                void toggleFullscreen();
                return;
            }
            const numeric = Number(event.key);
            if (numeric >= 1 && numeric <= SLIDES.length) {
                event.preventDefault();
                goToSlide(numeric - 1);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [goNext, goPrev, goToSlide, toggleFullscreen]);

    const currentSlide = SLIDES[activeIndex];

    const slideVariants = {
        enter: (dir: number) =>
            reduceMotion
                ? { opacity: 1 }
                : {
                      opacity: 0,
                      x: dir > 0 ? 48 : -48,
                      scale: 0.985,
                  },
        center: {
            opacity: 1,
            x: 0,
            scale: 1,
        },
        exit: (dir: number) =>
            reduceMotion
                ? { opacity: 0 }
                : {
                      opacity: 0,
                      x: dir > 0 ? -48 : 48,
                      scale: 0.985,
                  },
    };

    const whatsappDirectUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(
        'Hola LeagueOS, acabamos de ver la presentación y queremos configurar nuestra liga.'
    )}`;

    return (
        <div className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#05070d] font-sans text-white selection:bg-cyan-300 selection:text-slate-950">
            {/* Subtle top presenter bar */}
            <header className="relative z-30 flex items-center justify-between px-5 py-4 sm:px-8">
                <div className="flex items-center gap-4">
                    <Link to="/landing-lab" aria-label="Volver al Landing Lab">
                        <LeagueOSBrand />
                    </Link>
                    <span className="hidden h-4 w-px bg-white/15 sm:inline-block" />
                    <span className="hidden text-xs font-semibold uppercase tracking-[0.2em] text-slate-400 sm:inline-block">
                        {currentSlide.number} · {currentSlide.eyebrow}
                    </span>
                </div>

                <div className="flex items-center gap-2">
                    <Link
                        to="/login"
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-cyan-300/45 hover:bg-cyan-300/10 hover:text-white"
                    >
                        <LogIn className="h-3.5 w-3.5 text-cyan-300" />
                        <span className="hidden sm:inline">Abrir sistema real</span>
                    </Link>
                    <button
                        type="button"
                        onClick={() => setOverviewOpen((value) => !value)}
                        aria-label="Índice de diapositivas"
                        title="Índice de escenas (G)"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 transition hover:border-white/30 hover:text-white"
                    >
                        <LayoutGrid className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => void toggleFullscreen()}
                        aria-label={isFullscreen ? 'Salir de pantalla completa' : 'Pantalla completa'}
                        title="Pantalla completa (F)"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-slate-300 transition hover:border-white/30 hover:text-white"
                    >
                        {isFullscreen ? (
                            <Minimize2 className="h-4 w-4" />
                        ) : (
                            <Maximize2 className="h-4 w-4" />
                        )}
                    </button>
                </div>
            </header>

            {/* Main Interactive Stage */}
            <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-4 sm:px-10">
                <AnimatePresence mode="wait" custom={direction}>
                    <motion.section
                        key={currentSlide.id}
                        custom={direction}
                        variants={slideVariants}
                        initial="enter"
                        animate="center"
                        exit="exit"
                        transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                        aria-label={`Escena ${currentSlide.number}: ${currentSlide.shortTitle}`}
                        className="w-full max-w-7xl"
                    >
                        {activeIndex === 0 && (
                            <div className="relative flex min-h-[72svh] flex-col items-center justify-center overflow-hidden rounded-[2.25rem] border border-white/10 bg-[#05070d] px-6 py-14 text-center shadow-[0_40px_120px_rgba(0,0,0,0.75)]">
                                <img
                                    src={heroMinimalPitchImg}
                                    alt=""
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-85 mix-blend-lighten"
                                />
                                <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_52%,rgba(5,7,13,0.12)_0%,rgba(5,7,13,0.78)_68%,#05070d_96%)]"
                                />

                                <div className="relative z-10 max-w-4xl">
                                    <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/25 bg-black/45 px-4 py-1.5 text-xs font-semibold text-cyan-200 backdrop-blur-xl">
                                        <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                                        El sistema operativo de tu liga
                                    </span>
                                    <h1 className="mt-6 text-[clamp(2.9rem,8vw,6.8rem)] font-black leading-[0.92] tracking-[-0.06em] text-white">
                                        Tu liga.
                                        <br />
                                        <span className="bg-gradient-to-r from-cyan-200 via-white to-emerald-200 bg-clip-text text-transparent">
                                            En otro nivel.
                                        </span>
                                    </h1>
                                    <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-300 sm:text-xl">
                                        Inscripciones con INE, arbitraje, tablas automáticas y portal oficial para tus equipos y afición.
                                    </p>

                                    <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
                                        <button
                                            type="button"
                                            onClick={goNext}
                                            className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-slate-950 shadow-[0_12px_40px_rgba(103,232,249,0.28)] transition hover:-translate-y-0.5 hover:bg-cyan-200"
                                        >
                                            Iniciar recorrido <ArrowRight className="h-4 w-4" />
                                        </button>
                                        <span className="rounded-full border border-white/10 bg-black/40 px-4 py-2 text-xs text-slate-400 backdrop-blur-md">
                                            Usa <kbd className="font-mono text-slate-200">→</kbd> o{' '}
                                            <kbd className="font-mono text-slate-200">Espacio</kbd> para avanzar
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeIndex === 1 && (
                            <div className="mx-auto max-w-6xl">
                                <div className="mb-10 text-center">
                                    <span className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-300">
                                        02 · Diagnóstico en las ligas hoy
                                    </span>
                                    <h2 className="mt-4 text-4xl font-black tracking-[-0.045em] text-white sm:text-6xl">
                                        Menos escritorio.{' '}
                                        <span className="text-slate-500">Más fútbol.</span>
                                    </h2>
                                </div>

                                <div className="grid gap-6 lg:grid-cols-2">
                                    <div className="rounded-[1.75rem] border border-white/10 bg-white/[0.02] p-7 sm:p-9">
                                        <div className="inline-flex items-center gap-2 rounded-full border border-rose-400/25 bg-rose-400/10 px-3 py-1 text-xs font-semibold text-rose-200">
                                            <FileSpreadsheet className="h-3.5 w-3.5" /> Operación tradicional
                                        </div>
                                        <h3 className="mt-5 text-2xl font-bold text-slate-200">
                                            Hojas sueltas, grupos de WhatsApp y captura manual
                                        </h3>
                                        <ul className="mt-6 space-y-3.5 text-sm text-slate-400">
                                            {[
                                                'Credenciales y registros capturados a mano con errores o cachirules',
                                                'Horas cada lunes pasando goles y tarjetas a hojas de Excel',
                                                'Tablas enviadas en capturas borrosas que generan reclamos',
                                                'Sin historial claro de jugadores suspendidos o elegibilidad',
                                            ].map((point) => (
                                                <li key={point} className="flex items-start gap-3">
                                                    <X className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                                                    <span>{point}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>

                                    <SpotlightCard accentColor="emerald" tiltDegrees={3}>
                                        <div className="p-7 sm:p-9">
                                            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-400/12 px-3 py-1 text-xs font-semibold text-emerald-200">
                                                <Zap className="h-3.5 w-3.5" /> Ecosistema LeagueOS
                                            </div>
                                            <h3 className="mt-5 text-2xl font-bold text-white">
                                                Una sola plataforma conectada en tiempo real
                                            </h3>
                                            <ul className="mt-6 space-y-3.5 text-sm text-slate-200">
                                                {[
                                                    'Escaneo OCR de INE con validación de CURP contra duplicados',
                                                    'Cédula digital + foto del acta física respaldada por partido',
                                                    'Tabla general, goleo y sanciones actualizadas al instante',
                                                    'Portal oficial con la identidad de tu liga 24/7 en cualquier celular',
                                                ].map((point) => (
                                                    <li key={point} className="flex items-start gap-3">
                                                        <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                                                            <Check className="h-3 w-3" />
                                                        </span>
                                                        <span>{point}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </SpotlightCard>
                                </div>
                            </div>
                        )}

                        {activeIndex === 2 && (
                            <div className="grid items-center gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:gap-14">
                                <div>
                                    <span className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-300">
                                        03 · Antes del partido
                                    </span>
                                    <h2 className="mt-4 text-4xl font-black leading-[1.04] tracking-[-0.045em] text-white sm:text-5xl">
                                        De una foto del INE a un jugador registrado.
                                    </h2>
                                    <p className="mt-5 text-base leading-7 text-slate-400 sm:text-lg">
                                        Sin transcribir letra por letra. El sistema lee la identificación, verifica la CURP y alerta si el jugador ya está inscrito en otro plantel.
                                    </p>
                                    <div className="mt-6 rounded-2xl border border-cyan-300/20 bg-cyan-300/[0.05] p-4 text-xs text-cyan-100">
                                        <strong className="font-bold text-cyan-300">Tip para demo:</strong> Haz clic en{' '}
                                        <span className="underline">Simular lectura INE</span> en la ventana para mostrar la extracción en vivo.
                                    </div>
                                </div>
                                <InteractiveRegistrationDemo />
                            </div>
                        )}

                        {activeIndex === 3 && (
                            <div className="grid items-center gap-10 lg:grid-cols-[0.88fr_1.12fr] lg:gap-14">
                                <div>
                                    <span className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-300">
                                        04 · Durante la jornada
                                    </span>
                                    <h2 className="mt-4 text-4xl font-black leading-[1.04] tracking-[-0.045em] text-white sm:text-5xl">
                                        Termina el partido. La tabla ya está lista.
                                    </h2>
                                    <p className="mt-5 text-base leading-7 text-slate-400 sm:text-lg">
                                        Registra goles, tarjetas y fotografía de la cédula firmada. Las posiciones, la diferencia de goles y los líderes de goleo se recalculan sin tocar Excel.
                                    </p>
                                    <div className="mt-6 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.05] p-4 text-xs text-emerald-100">
                                        <strong className="font-bold text-emerald-300">Tip para demo:</strong> Alterna el botón superior derecho entre el empate <span className="font-semibold">2–2</span> y el gol del triunfo <span className="font-semibold">3–2</span> para ver el cambio de líder.
                                    </div>
                                </div>
                                <InteractiveMatchDemo />
                            </div>
                        )}

                        {activeIndex === 4 && (
                            <div className="grid items-center gap-8 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
                                <InteractiveCompetitionDemo />

                                <div>
                                    <span className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-300">
                                        05 · Portales reales en producción
                                    </span>
                                    <h2 className="mt-3 text-3xl font-black leading-tight tracking-[-0.045em] text-white sm:text-5xl">
                                        Tu liga se ve y opera como liga profesional.
                                    </h2>
                                    <p className="mt-4 text-sm leading-6 text-slate-400 sm:text-base">
                                        Abre cualquiera de estas ligas activas durante la llamada para mostrar resultados y plantillas reales:
                                    </p>

                                    <div className="mt-6 space-y-3">
                                        {ACTIVE_LEAGUES.map((item) => (
                                            <a
                                                key={item.name}
                                                href={item.url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="group flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3.5 transition hover:border-cyan-300/45 hover:bg-white/[0.06]"
                                            >
                                                <div className="flex items-center gap-3.5">
                                                    <img
                                                        src={item.logo}
                                                        alt={item.name}
                                                        className="h-10 w-10 rounded-lg bg-white/5 p-1 object-contain"
                                                    />
                                                    <div>
                                                        <p className="text-sm font-bold text-white">{item.name}</p>
                                                        <p className="text-xs text-slate-400">{item.detail}</p>
                                                    </div>
                                                </div>
                                                <ArrowUpRight className="h-4 w-4 shrink-0 text-cyan-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeIndex === 5 && (
                            <div className="mx-auto max-w-5xl text-center">
                                <span className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-300">
                                    06 · Todo listo para arrancar
                                </span>
                                <h2 className="mt-4 text-4xl font-black leading-tight tracking-[-0.05em] text-white sm:text-6xl">
                                    Llevemos tu próxima jornada a LeagueOS.
                                </h2>
                                <p className="mx-auto mt-4 max-w-2xl text-base text-slate-400 sm:text-lg">
                                    Configuramos tu liga con su escudo, categorías y equipos actuales para que empieces sin fricción.
                                </p>

                                <div className="mt-10 grid gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
                                    {PILLAR_ITEMS.map(({ icon: Icon, title, eyebrow, accent }) => (
                                        <div
                                            key={title}
                                            className="rounded-2xl border border-white/10 bg-white/[0.03] p-5"
                                        >
                                            <Icon
                                                className={`h-5 w-5 ${
                                                    accent === 'emerald' ? 'text-emerald-300' : 'text-cyan-300'
                                                }`}
                                            />
                                            <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                                                {eyebrow}
                                            </p>
                                            <p className="mt-1 text-base font-bold text-white">{title}</p>
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-10 flex flex-col items-center justify-center gap-3.5 sm:flex-row">
                                    <Link
                                        to="/login"
                                        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-bold text-slate-950 shadow-[0_12px_40px_rgba(103,232,249,0.28)] transition hover:-translate-y-0.5 hover:bg-cyan-200 sm:w-auto"
                                    >
                                        <LogIn className="h-4 w-4" /> Entrar al Panel Admin en Vivo
                                    </Link>
                                    <a
                                        href={whatsappDirectUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-7 py-3.5 text-sm font-bold text-emerald-950 transition hover:-translate-y-0.5 hover:bg-emerald-300 sm:w-auto"
                                    >
                                        <MessageCircle className="h-4 w-4" /> Configurar mi liga por WhatsApp
                                    </a>
                                    <Link
                                        to="/landing-lab"
                                        className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 sm:w-auto"
                                    >
                                        Ver Landing completo
                                    </Link>
                                </div>
                            </div>
                        )}
                    </motion.section>
                </AnimatePresence>
            </main>

            {/* Floating Bottom Presenter HUD */}
            <footer className="relative z-30 mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 py-4">
                <button
                    type="button"
                    onClick={goPrev}
                    disabled={activeIndex === 0}
                    aria-label="Escena anterior"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#090f1c]/90 px-4 py-2 text-xs font-semibold text-slate-200 backdrop-blur-xl transition hover:border-white/30 disabled:cursor-not-allowed disabled:opacity-35"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Anterior</span>
                </button>

                <div
                    role="tablist"
                    aria-label="Escenas de la presentación"
                    className="flex items-center gap-2 rounded-full border border-white/10 bg-[#090f1c]/90 px-4 py-2 backdrop-blur-xl"
                >
                    {SLIDES.map((slide, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                            <button
                                key={slide.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                aria-label={`Ir a escena ${slide.number}: ${slide.shortTitle}`}
                                onClick={() => goToSlide(idx)}
                                className={`h-2 rounded-full transition-all ${
                                    isActive
                                        ? 'w-8 bg-gradient-to-r from-cyan-300 to-emerald-300'
                                        : 'w-2 bg-white/25 hover:bg-white/50'
                                }`}
                            />
                        );
                    })}
                    <span className="ml-2 font-mono text-[11px] text-slate-400">
                        {currentSlide.number}/{String(SLIDES.length).padStart(2, '0')}
                    </span>
                </div>

                <button
                    type="button"
                    onClick={goNext}
                    disabled={activeIndex === SLIDES.length - 1}
                    aria-label="Siguiente escena"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#090f1c]/90 px-4 py-2 text-xs font-semibold text-slate-200 backdrop-blur-xl transition hover:border-cyan-300/45 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                >
                    <span className="hidden sm:inline">Siguiente</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                </button>
            </footer>

            {/* Slide Overview Grid Modal (G) */}
            <AnimatePresence>
                {overviewOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-[#05070d]/90 p-5 backdrop-blur-2xl"
                    >
                        <div className="w-full max-w-4xl rounded-3xl border border-white/15 bg-[#090f1c] p-6 shadow-2xl sm:p-8">
                            <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                <div>
                                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">
                                        Índice rápido
                                    </p>
                                    <h2 className="mt-1 text-xl font-bold text-white">
                                        Saltar a cualquier escena (teclas 1–6)
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setOverviewOpen(false)}
                                    aria-label="Cerrar índice"
                                    className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 text-slate-300 hover:text-white"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                                {SLIDES.map((slide, idx) => {
                                    const active = idx === activeIndex;
                                    return (
                                        <button
                                            key={slide.id}
                                            type="button"
                                            onClick={() => goToSlide(idx)}
                                            className={`rounded-2xl border p-4 text-left transition ${
                                                active
                                                    ? 'border-cyan-300/60 bg-cyan-300/12'
                                                    : 'border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]'
                                            }`}
                                        >
                                            <span className="font-mono text-xs font-bold text-cyan-300">
                                                {slide.number}
                                            </span>
                                            <p className="mt-1.5 text-base font-bold text-white">
                                                {slide.shortTitle}
                                            </p>
                                            <p className="mt-1 text-xs text-slate-400">{slide.eyebrow}</p>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
