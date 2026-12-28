import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import {
    ArrowRight,
    ArrowUpRight,
    Check,
    ChevronDown,
    Menu,
    MessageCircle,
    Presentation,
    Sparkles,
    X,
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

interface StoryChapterProps {
    number: string;
    eyebrow: string;
    title: React.ReactNode;
    description: string;
    highlights: string[];
    children: React.ReactNode;
    reverse?: boolean;
}

const StoryChapter: React.FC<StoryChapterProps> = ({
    number,
    eyebrow,
    title,
    description,
    highlights,
    children,
    reverse = false,
}) => {
    const reduceMotion = useReducedMotion();

    return (
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-28">
            <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                className={reverse ? 'lg:order-2' : ''}
            >
                <div className="inline-flex items-center gap-2.5 rounded-full border border-cyan-300/20 bg-cyan-300/[0.06] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-200">
                    <span className="font-mono text-cyan-300">{number}</span>
                    <span className="h-1 w-1 rounded-full bg-cyan-300/60" />
                    <span>{eyebrow}</span>
                </div>
                <h3 className="mt-5 max-w-xl text-3xl font-black leading-[1.06] tracking-[-0.045em] text-white sm:text-5xl">
                    {title}
                </h3>
                <p className="mt-5 max-w-lg text-base leading-7 text-slate-400 sm:text-lg">
                    {description}
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-slate-300">
                    {highlights.map((item) => (
                        <li key={item} className="flex items-center gap-2.5">
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan-300/12 text-cyan-300">
                                <Check className="h-3 w-3" />
                            </span>
                            <span>{item}</span>
                        </li>
                    ))}
                </ul>
            </motion.div>

            <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 36, scale: 0.97 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.7, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
                className={reverse ? 'lg:order-1' : ''}
            >
                {children}
            </motion.div>
        </div>
    );
};

export const LeagueOSLandingLabPage: React.FC = () => {
    const reduceMotion = useReducedMotion();
    const heroRef = useRef<HTMLElement | null>(null);
    const storyRef = useRef<HTMLElement | null>(null);

    const { scrollYProgress: heroProgress } = useScroll({
        target: heroRef,
        offset: ['start start', 'end start'],
    });
    const heroVisualY = useTransform(heroProgress, [0, 1], ['0%', reduceMotion ? '0%' : '18%']);
    const heroVisualScale = useTransform(heroProgress, [0, 1], [1, reduceMotion ? 1 : 1.08]);
    const heroCopyY = useTransform(heroProgress, [0, 1], ['0%', reduceMotion ? '0%' : '26%']);
    const heroCopyOpacity = useTransform(heroProgress, [0, 0.85], [1, reduceMotion ? 1 : 0.15]);

    const { scrollYProgress: storyProgress } = useScroll({
        target: storyRef,
        offset: ['start center', 'end center'],
    });
    const smoothStoryProgress = useSpring(storyProgress, {
        stiffness: 140,
        damping: 28,
        restDelta: 0.001,
    });

    const [menuOpen, setMenuOpen] = useState(false);
    const [name, setName] = useState('');
    const [league, setLeague] = useState('');
    const [teams, setTeams] = useState('20');
    const [contact, setContact] = useState('');

    const handleSubmit = (event: React.FormEvent) => {
        event.preventDefault();
        const message = [
            'Hola LeagueOS, quiero agendar una demostración.',
            '',
            `Nombre: ${name.trim()}`,
            `Liga: ${league.trim()}`,
            `Equipos aproximados: ${teams}`,
            `Contacto: ${contact.trim()}`,
        ].join('\n');
        window.open(
            `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`,
            '_blank',
            'noopener,noreferrer'
        );
    };

    return (
        <div className="min-h-screen overflow-x-clip bg-[#05070d] font-sans text-white selection:bg-cyan-300 selection:text-slate-950">
            <header className="fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#05070d]/75 backdrop-blur-2xl">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
                    <div className="flex items-center gap-3">
                        <Link to="/landing-lab" aria-label="LeagueOS Lab, inicio">
                            <LeagueOSBrand />
                        </Link>
                        <span className="hidden rounded-full border border-cyan-300/25 bg-cyan-300/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-200 sm:inline-block">
                            3D Lab
                        </span>
                    </div>

                    <nav
                        className="hidden items-center gap-7 text-sm font-medium text-slate-300 md:flex"
                        aria-label="Navegación principal"
                    >
                        <a className="transition hover:text-white" href="#historia">
                            Flujo en vivo
                        </a>
                        <a className="transition hover:text-white" href="#plataforma">
                            Plataforma
                        </a>
                        <a className="transition hover:text-white" href="#ligas">
                            Ligas activas
                        </a>
                        <Link
                            to="/presentacion"
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-3.5 py-1.5 text-xs font-semibold text-cyan-200 transition hover:border-cyan-300/45 hover:bg-cyan-300/10 hover:text-white"
                        >
                            <Presentation className="h-3.5 w-3.5" />
                            Modo Presentación
                        </Link>
                        <Link className="transition hover:text-white" to="/login">
                            Ingresar
                        </Link>
                    </nav>

                    <a
                        href="#demo"
                        className="hidden rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-950 shadow-[0_0_30px_rgba(103,232,249,0.22)] transition hover:bg-cyan-200 md:inline-flex"
                    >
                        Agendar demo
                    </a>

                    <button
                        type="button"
                        className="flex h-11 w-11 items-center justify-center rounded-full text-white md:hidden"
                        onClick={() => setMenuOpen((value) => !value)}
                        aria-expanded={menuOpen}
                        aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
                    >
                        {menuOpen ? <X /> : <Menu />}
                    </button>
                </div>

                {menuOpen && (
                    <nav
                        className="space-y-1 border-t border-white/10 bg-[#05070d]/95 px-5 py-4 backdrop-blur-2xl md:hidden"
                        aria-label="Navegación móvil"
                    >
                        <a
                            onClick={() => setMenuOpen(false)}
                            className="block rounded-xl px-3 py-3 text-slate-200"
                            href="#historia"
                        >
                            Flujo en vivo
                        </a>
                        <a
                            onClick={() => setMenuOpen(false)}
                            className="block rounded-xl px-3 py-3 text-slate-200"
                            href="#plataforma"
                        >
                            Plataforma
                        </a>
                        <a
                            onClick={() => setMenuOpen(false)}
                            className="block rounded-xl px-3 py-3 text-slate-200"
                            href="#ligas"
                        >
                            Ligas activas
                        </a>
                        <Link
                            onClick={() => setMenuOpen(false)}
                            className="flex items-center gap-2 rounded-xl px-3 py-3 font-semibold text-cyan-200"
                            to="/presentacion"
                        >
                            <Presentation className="h-4 w-4" /> Modo Presentación
                        </Link>
                        <Link
                            onClick={() => setMenuOpen(false)}
                            className="block rounded-xl px-3 py-3 text-slate-200"
                            to="/login"
                        >
                            Ingresar
                        </Link>
                        <a
                            onClick={() => setMenuOpen(false)}
                            className="mt-2 block rounded-xl bg-white px-3 py-3 text-center font-bold text-slate-950"
                            href="#demo"
                        >
                            Agendar demo
                        </a>
                    </nav>
                )}
            </header>

            <main>
                {/* HERO MINIMALISMO 3D */}
                <section
                    ref={heroRef}
                    className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-hidden pb-20 pt-28"
                >
                    {/* Ambient radial light */}
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-1/2 top-1/4 h-[520px] w-[780px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/10 blur-[150px]"
                    />

                    {/* 3D Minimalist Pitch Backdrop */}
                    <motion.div
                        style={{ y: heroVisualY, scale: heroVisualScale }}
                        className="pointer-events-none absolute inset-0 flex items-center justify-center"
                        aria-hidden="true"
                    >
                        <img
                            src={heroMinimalPitchImg}
                            alt=""
                            className="h-full w-full max-w-[1600px] object-cover object-center opacity-85 mix-blend-lighten"
                        />
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_54%,rgba(5,7,13,0.08)_0%,rgba(5,7,13,0.72)_62%,#05070d_92%)]" />
                        <div className="absolute inset-0 bg-gradient-to-b from-[#05070d]/80 via-transparent to-[#05070d]" />
                    </motion.div>

                    <motion.div
                        style={{ y: heroCopyY, opacity: heroCopyOpacity }}
                        className="relative z-10 mx-auto w-full max-w-5xl px-5 text-center sm:px-8"
                    >
                        <motion.div
                            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.55 }}
                            className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 shadow-[0_0_40px_rgba(103,232,249,0.12)] backdrop-blur-xl"
                        >
                            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
                            El sistema operativo para ligas deportivas modernas
                        </motion.div>

                        <motion.h1
                            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.65, delay: 0.08 }}
                            className="text-[clamp(3.1rem,8.8vw,7.4rem)] font-black leading-[0.9] tracking-[-0.065em] text-white"
                        >
                            Tu liga.
                            <br />
                            <span className="bg-gradient-to-r from-cyan-200 via-white to-emerald-200 bg-clip-text text-transparent">
                                En otro nivel.
                            </span>
                        </motion.h1>

                        <motion.p
                            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.65, delay: 0.16 }}
                            className="mx-auto mt-7 max-w-2xl text-base leading-7 text-slate-300 sm:text-xl sm:leading-8"
                        >
                            Registro con lectura de INE, cédulas digitales, estadísticas y portales en vivo en una sola plataforma. Precisión profesional sin hojas sueltas.
                        </motion.p>

                        <motion.div
                            initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.65, delay: 0.24 }}
                            className="mt-9 flex flex-col items-center justify-center gap-3.5 sm:flex-row"
                        >
                            <a
                                href="#demo"
                                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 font-bold text-slate-950 shadow-[0_12px_40px_rgba(103,232,249,0.28)] transition hover:-translate-y-0.5 hover:bg-cyan-200 sm:w-auto"
                            >
                                Agendar demo <ArrowRight className="h-4 w-4" />
                            </a>
                        </motion.div>

                        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs font-medium text-slate-400">
                            <span className="inline-flex items-center gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                                OCR de INE + Validación CURP
                            </span>
                            <span className="inline-flex items-center gap-2">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                                Tablas y Liguilla Automáticas
                            </span>
                            <a
                                href="https://www.nuestrodeporte.com/"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-cyan-200 underline-offset-4 hover:underline"
                            >
                                Ver liga real en producción <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                        </div>
                    </motion.div>

                    <a
                        href="#historia"
                        className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400 transition hover:text-white"
                    >
                        Explorar flujo <ChevronDown className="h-4 w-4 animate-bounce" />
                    </a>
                </section>

                {/* FLUJO INTERACTIVO 01 -> 02 -> 03 CON HILO LÁSER */}
                <section
                    id="historia"
                    ref={storyRef}
                    className="relative border-t border-white/[0.08] bg-gradient-to-b from-[#05070d] via-[#070c16] to-[#05070d]"
                >
                    <div className="mx-auto max-w-4xl px-5 pt-24 pb-10 text-center sm:px-8 lg:pt-32">
                        <p className="text-xs font-bold uppercase tracking-[0.26em] text-cyan-300">
                            Una jornada · Todo conectado
                        </p>
                        <h2 className="mt-5 text-4xl font-black leading-tight tracking-[-0.045em] text-white sm:text-6xl">
                            Del registro al silbatazo final.
                            <br />
                            <span className="text-slate-500">Pruébalo aquí mismo.</span>
                        </h2>
                        <p className="mx-auto mt-4 max-w-xl text-sm text-slate-400 sm:text-base">
                            Cada ventana es interactiva: simula la lectura de una credencial, registra un gol al último minuto o alterna entre tabla y liguilla.
                        </p>
                    </div>

                    <div className="relative">
                        {/* Subtle center vertical progress thread on large screens */}
                        <div
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-24 left-1/2 top-12 hidden w-px -translate-x-1/2 bg-white/[0.06] lg:block"
                        >
                            <motion.div
                                style={{ scaleY: smoothStoryProgress }}
                                className="h-full w-full origin-top bg-gradient-to-b from-cyan-300 via-emerald-300 to-cyan-300 shadow-[0_0_16px_#67e8f9]"
                            />
                        </div>

                        <StoryChapter
                            number="01"
                            eyebrow="Antes del partido"
                            title={<>De una identificación a un jugador habilitado.</>}
                            description="Escanea el INE del jugador y LeagueOS extrae nombre, valida la estructura y unicidad de la CURP en toda la liga y deja lista su credencial digital."
                            highlights={[
                                'Detección inmediata de registros duplicados entre equipos',
                                'Asignación de categoría, plantel y dorsal en segundos',
                            ]}
                        >
                            <InteractiveRegistrationDemo />
                        </StoryChapter>

                        <StoryChapter
                            number="02"
                            eyebrow="Durante la jornada"
                            title={<>Cae el gol. Toda la liga se recalcula.</>}
                            description="Captura goles, tarjetas, asistencia y foto de la cédula oficial. En cuanto cierras el partido, puntos, diferencia de goles y tabla de goleo se actualizan solos."
                            highlights={[
                                'Respaldo fotográfico del acta física vinculada al partido',
                                'Control automático de suspendidos para la siguiente fecha',
                            ]}
                            reverse
                        >
                            <InteractiveMatchDemo />
                        </StoryChapter>

                        <StoryChapter
                            number="03"
                            eyebrow="Toda la temporada"
                            title={<>Un portal oficial digno de una liga profesional.</>}
                            description="Cada liga cuenta con su propio espacio público con escudo, colores, calendario, plantillas, tabla general y llaves de liguilla listas para compartir."
                            highlights={[
                                'Experiencia impecable en celular para jugadores y afición',
                                'Múltiples categorías o fuerzas bajo una misma administración',
                            ]}
                        >
                            <InteractiveCompetitionDemo />
                        </StoryChapter>
                    </div>
                </section>

                {/* BENTO GRID OSCURO DE ALTO CONTRASTE (4 PILARES) */}
                <section id="plataforma" className="relative border-t border-white/[0.08] bg-[#060a12] py-24 lg:py-32">
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/35 to-transparent"
                    />
                    <div className="mx-auto max-w-7xl px-5 sm:px-8">
                        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                            <div className="max-w-2xl">
                                <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-300">
                                    Arquitectura completa
                                </p>
                                <h2 className="mt-4 text-4xl font-black tracking-[-0.045em] text-white sm:text-5xl">
                                    Hecho para quienes hacen posible cada jornada.
                                </h2>
                            </div>
                            <p className="max-w-md text-sm leading-6 text-slate-400">
                                Todo lo que necesita el presidente de liga, coordinadores, árbitros y delegados reunido en un entorno limpio y veloz.
                            </p>
                        </div>

                        <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {PILLAR_ITEMS.map(({ icon: Icon, eyebrow, title, text, accent }) => (
                                <SpotlightCard key={title} accentColor={accent} tiltDegrees={3.5}>
                                    <div className="flex h-full flex-col justify-between p-6 sm:p-7">
                                        <div>
                                            <div className="flex items-center justify-between">
                                                <span
                                                    className={`flex h-11 w-11 items-center justify-center rounded-2xl border ${
                                                        accent === 'emerald'
                                                            ? 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300'
                                                            : 'border-cyan-300/25 bg-cyan-300/10 text-cyan-300'
                                                    }`}
                                                >
                                                    <Icon className="h-5 w-5" strokeWidth={1.8} />
                                                </span>
                                                <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
                                                    {eyebrow}
                                                </span>
                                            </div>
                                            <h3 className="mt-6 text-xl font-bold tracking-tight text-white">
                                                {title}
                                            </h3>
                                            <p className="mt-2.5 text-sm leading-6 text-slate-400">{text}</p>
                                        </div>
                                        <div className="mt-6 h-px w-full bg-gradient-to-r from-white/15 via-white/5 to-transparent" />
                                    </div>
                                </SpotlightCard>
                            ))}
                        </div>
                    </div>
                </section>

                {/* LIGAS REALES EN VIVO */}
                <section id="ligas" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
                    <div className="text-center">
                        <p className="text-xs font-bold uppercase tracking-[0.24em] text-cyan-300">
                            Ligas reales · Portales en vivo
                        </p>
                        <h2 className="mt-5 text-4xl font-black tracking-[-0.045em] text-white sm:text-5xl">
                            No te lo contamos.
                            <br />
                            <span className="text-slate-500">Puedes explorarlo hoy.</span>
                        </h2>
                    </div>

                    <div className="mt-14 grid gap-6 md:grid-cols-3">
                        {ACTIVE_LEAGUES.map((item) => (
                            <SpotlightCard key={item.name} tiltDegrees={4} accentColor="cyan">
                                <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex h-full flex-col justify-between p-7"
                                >
                                    <div>
                                        <div className="flex items-center justify-between">
                                            <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-300">
                                                {item.tag}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
                                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                                                En vivo
                                            </span>
                                        </div>
                                        <div className="my-7 flex h-24 items-center justify-center rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                                            <img
                                                src={item.logo}
                                                alt={`Logo de ${item.name}`}
                                                className="max-h-16 max-w-28 object-contain"
                                            />
                                        </div>
                                        <h3 className="text-xl font-bold text-white">{item.name}</h3>
                                        <p className="mt-2 text-sm leading-6 text-slate-400">{item.detail}</p>
                                    </div>

                                    <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-cyan-200">
                                        Abrir portal oficial{' '}
                                        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                                    </span>
                                </a>
                            </SpotlightCard>
                        ))}
                    </div>
                </section>

                {/* DEMO WHATSAPP */}
                <section
                    id="demo"
                    className="relative overflow-hidden border-t border-white/[0.08] bg-[#070b14]"
                >
                    <div
                        className="pointer-events-none absolute left-1/2 top-0 h-96 w-[34rem] -translate-x-1/2 rounded-full bg-cyan-400/10 blur-[140px]"
                        aria-hidden="true"
                    />
                    <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-32">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-300">
                                La próxima temporada empieza aquí
                            </p>
                            <h2 className="mt-5 text-4xl font-black leading-[0.98] tracking-[-0.05em] text-white sm:text-6xl">
                                Hagamos que tu liga se sienta increíble.
                            </h2>
                            <p className="mt-6 max-w-lg text-base leading-7 text-slate-400 sm:text-lg">
                                Cuéntanos cuántos equipos participan en tu torneo y agendemos una demostración enfocada en tu operación real.
                            </p>
                            <div className="mt-8 space-y-3 text-sm text-slate-300">
                                {[
                                    'Recorrido guiado con datos reales de una jornada',
                                    'Portal configurado con el escudo e identidad de tu liga',
                                    'Acompañamiento directo por WhatsApp',
                                ].map((item) => (
                                    <p key={item} className="flex items-center gap-3">
                                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300">
                                            <Check className="h-3 w-3" />
                                        </span>
                                        {item}
                                    </p>
                                ))}
                            </div>
                        </div>

                        <SpotlightCard tiltDegrees={2.5} accentColor="emerald">
                            <form onSubmit={handleSubmit} className="p-6 sm:p-8">
                                <div className="space-y-5">
                                    <div>
                                        <label
                                            htmlFor="lab-name"
                                            className="mb-2 block text-sm font-semibold text-slate-200"
                                        >
                                            Tu nombre
                                        </label>
                                        <input
                                            id="lab-name"
                                            required
                                            value={name}
                                            onChange={(event) => setName(event.target.value)}
                                            placeholder="Nombre y apellido"
                                            className="min-h-12 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20"
                                        />
                                    </div>
                                    <div>
                                        <label
                                            htmlFor="lab-league"
                                            className="mb-2 block text-sm font-semibold text-slate-200"
                                        >
                                            Nombre de tu liga
                                        </label>
                                        <input
                                            id="lab-league"
                                            required
                                            value={league}
                                            onChange={(event) => setLeague(event.target.value)}
                                            placeholder="Ej. Liga Premier Metepec"
                                            className="min-h-12 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20"
                                        />
                                    </div>
                                    <div className="grid gap-5 sm:grid-cols-2">
                                        <div>
                                            <label
                                                htmlFor="lab-teams"
                                                className="mb-2 block text-sm font-semibold text-slate-200"
                                            >
                                                Equipos
                                            </label>
                                            <input
                                                id="lab-teams"
                                                required
                                                type="number"
                                                min="2"
                                                max="500"
                                                value={teams}
                                                onChange={(event) => setTeams(event.target.value)}
                                                className="min-h-12 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-white outline-none transition focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20"
                                            />
                                        </div>
                                        <div>
                                            <label
                                                htmlFor="lab-contact"
                                                className="mb-2 block text-sm font-semibold text-slate-200"
                                            >
                                                WhatsApp o correo
                                            </label>
                                            <input
                                                id="lab-contact"
                                                required
                                                value={contact}
                                                onChange={(event) => setContact(event.target.value)}
                                                placeholder="Tu contacto"
                                                className="min-h-12 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20"
                                            />
                                        </div>
                                    </div>
                                    <button
                                        type="submit"
                                        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-6 py-3.5 font-bold text-emerald-950 shadow-[0_10px_35px_rgba(52,211,153,0.28)] transition hover:-translate-y-0.5 hover:bg-emerald-300"
                                    >
                                        <MessageCircle className="h-5 w-5" /> Agendar mi demo por WhatsApp
                                    </button>
                                    <p className="text-center text-xs leading-5 text-slate-500">
                                        Se abrirá WhatsApp con los datos listos para enviar.
                                    </p>
                                </div>
                            </form>
                        </SpotlightCard>
                    </div>
                </section>
            </main>

            <footer className="border-t border-white/10 bg-[#04060b]">
                <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
                    <div>
                        <LeagueOSBrand />
                        <p className="mt-2 text-sm text-slate-500">
                            El sistema operativo para ligas deportivas.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-5 text-sm text-slate-400">
                        <a href="#historia" className="hover:text-white">
                            Flujo en vivo
                        </a>
                        <a href="#ligas" className="hover:text-white">
                            Ligas activas
                        </a>
                        <Link to="/presentacion" className="text-cyan-200 hover:text-white">
                            Modo Presentación
                        </Link>
                        <Link to="/landing" className="hover:text-white">
                            Landing clásico
                        </Link>
                        <Link to="/login" className="hover:text-white">
                            Ingresar
                        </Link>
                    </div>
                    <p className="text-xs text-slate-600">© {new Date().getFullYear()} LeagueOS</p>
                </div>
            </footer>
        </div>
    );
};
