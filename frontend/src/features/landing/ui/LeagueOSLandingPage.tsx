import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import {
    ArrowRight,
    BadgeCheck,
    CalendarDays,
    Check,
    ChevronDown,
    FileCheck2,
    Menu,
    MessageCircle,
    ScanLine,
    ShieldCheck,
    Sparkles,
    Trophy,
    X,
} from 'lucide-react';
import heroDashboardImg from '@/assets/marketing/hero_dashboard.jpg';

const WHATSAPP_NUMBER = '527221372365';

const leagues = [
    {
        name: 'Nuestro Deporte',
        detail: 'Categorías Libre y Femenil',
        logo: '/nuestro_deporte_logo.png',
        url: 'https://www.nuestrodeporte.com/',
    },
    {
        name: 'San Lucas',
        detail: 'Torneo dominical',
        logo: '/san_lucas_logo.png',
        url: 'https://league-os-weld.vercel.app/ligaSanLucas',
    },
    {
        name: 'Municipal Metepec',
        detail: 'Tres fuerzas en una misma liga',
        logo: '/ligaMunicipalMetepec.png',
        url: 'https://league-os-weld.vercel.app/ligaMetepec',
    },
];

function Brand() {
    return (
        <span className="text-xl font-black tracking-[-0.04em] text-white">
            League<span className="text-cyan-300">OS</span>
        </span>
    );
}

function ProductWindow({ children, label }: { children: React.ReactNode; label: string }) {
    return (
        <div className="overflow-hidden rounded-[1.75rem] border border-white/15 bg-[#0b1220]/95 shadow-[0_40px_100px_rgba(0,0,0,0.45)] backdrop-blur-xl">
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                <div className="flex gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                    <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">{label}</span>
                <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_12px_#34d399]" aria-label="En línea" />
            </div>
            {children}
        </div>
    );
}

function RegistrationDemo() {
    const reduceMotion = useReducedMotion();
    return (
        <ProductWindow label="Registro de jugador">
            <div className="grid gap-6 p-5 sm:grid-cols-[0.85fr_1.15fr] sm:p-7">
                <div className="relative flex min-h-56 items-center justify-center overflow-hidden rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-cyan-950/70 to-slate-950">
                    <div className="absolute inset-5 rounded-xl border border-dashed border-cyan-300/30" />
                    <div className="relative w-44 rounded-xl border border-white/15 bg-slate-100 p-3 text-slate-900 shadow-2xl">
                        <div className="mb-3 flex items-center gap-3">
                            <div className="flex h-12 w-10 items-center justify-center rounded bg-slate-300 text-[9px] font-bold text-slate-600">FOTO</div>
                            <div className="space-y-1.5">
                                <div className="h-1.5 w-24 rounded bg-slate-400" />
                                <div className="h-1.5 w-16 rounded bg-slate-300" />
                                <div className="h-1.5 w-20 rounded bg-slate-300" />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <div className="h-1.5 w-full rounded bg-slate-300" />
                            <div className="h-1.5 w-4/5 rounded bg-slate-300" />
                        </div>
                    </div>
                    <motion.div
                        aria-hidden="true"
                        className="absolute inset-x-8 h-0.5 bg-cyan-300 shadow-[0_0_18px_#67e8f9]"
                        animate={reduceMotion ? { y: 0 } : { y: [-72, 72, -72] }}
                        transition={reduceMotion ? { duration: 0 } : { duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                    />
                    <span className="absolute bottom-4 inline-flex items-center gap-1.5 rounded-full bg-slate-950/90 px-3 py-1.5 text-[11px] font-semibold text-cyan-200">
                        <ScanLine className="h-3.5 w-3.5" /> Leyendo INE
                    </span>
                </div>
                <div className="flex flex-col justify-center">
                    <span className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
                        <BadgeCheck className="h-4 w-4" /> Identidad validada
                    </span>
                    <dl className="space-y-4 text-sm">
                        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                            <dt className="text-slate-400">Jugador</dt><dd className="font-semibold text-white">Carlos Ruiz</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                            <dt className="text-slate-400">CURP</dt><dd className="font-semibold text-white">Verificada</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-3">
                            <dt className="text-slate-400">Equipo</dt><dd className="font-semibold text-white">Galácticos FC</dd>
                        </div>
                        <div className="flex items-center justify-between gap-4">
                            <dt className="text-slate-400">Dorsal</dt><dd className="font-semibold text-white">#10</dd>
                        </div>
                    </dl>
                    <div className="mt-5 flex items-center gap-2 text-xs font-medium text-emerald-300">
                        <Check className="h-4 w-4" /> Listo para formar parte de la plantilla
                    </div>
                </div>
            </div>
        </ProductWindow>
    );
}

function MatchDemo() {
    return (
        <ProductWindow label="Cédula y resultado">
            <div className="p-5 sm:p-7">
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 text-center">
                    <div><p className="text-xs text-slate-400">LOCAL</p><p className="mt-1 text-sm font-bold text-white sm:text-base">GALÁCTICOS FC</p></div>
                    <div><p className="text-4xl font-black tracking-tight text-white sm:text-5xl">3–2</p><p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-emerald-300">Finalizado</p></div>
                    <div><p className="text-xs text-slate-400">VISITA</p><p className="mt-1 text-sm font-bold text-white sm:text-base">REAL SAN LUCAS</p></div>
                </div>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    {[
                        ['Goleo', 'Carlos Ruiz · 2 goles'],
                        ['Disciplina', 'Tarjetas registradas'],
                        ['Respaldo', 'Cédula fotografiada'],
                    ].map(([title, text]) => (
                        <div key={title} className="rounded-xl border border-white/10 bg-slate-950/60 p-4">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">{title}</p>
                            <p className="mt-2 text-xs font-medium text-slate-200">{text}</p>
                        </div>
                    ))}
                </div>
                <div className="mt-5 flex items-center justify-between rounded-xl bg-emerald-400/10 px-4 py-3 text-xs font-semibold text-emerald-200">
                    <span className="flex items-center gap-2"><Trophy className="h-4 w-4" /> Tabla actualizada</span>
                    <span>+3 puntos</span>
                </div>
            </div>
        </ProductWindow>
    );
}

function StoryStep({
    number,
    eyebrow,
    title,
    description,
    children,
    reverse = false,
}: {
    number: string;
    eyebrow: string;
    title: React.ReactNode;
    description: string;
    children: React.ReactNode;
    reverse?: boolean;
}) {
    const reduceMotion = useReducedMotion();
    return (
        <section className="mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-20 lg:py-32">
            <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{ duration: 0.65 }}
                className={reverse ? 'lg:order-2' : ''}
            >
                <span className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-300">{number} · {eyebrow}</span>
                <h2 className="mt-5 max-w-xl text-4xl font-black leading-[1.04] tracking-[-0.045em] text-white sm:text-5xl lg:text-6xl">{title}</h2>
                <p className="mt-6 max-w-lg text-base leading-7 text-slate-400 sm:text-lg">{description}</p>
            </motion.div>
            <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 40, scale: 0.98 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.7, delay: 0.1 }}
                className={reverse ? 'lg:order-1' : ''}
            >
                {children}
            </motion.div>
        </section>
    );
}

export const LeagueOSLandingPage: React.FC = () => {
    const reduceMotion = useReducedMotion();
    const heroRef = useRef<HTMLElement | null>(null);
    const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
    const heroImageY = useTransform(scrollYProgress, [0, 1], ['0%', reduceMotion ? '0%' : '16%']);
    const heroContentY = useTransform(scrollYProgress, [0, 1], ['0%', reduceMotion ? '0%' : '28%']);
    const heroOpacity = useTransform(scrollYProgress, [0, 0.85], [1, reduceMotion ? 1 : 0.2]);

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
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    };

    return (
        <div className="min-h-screen overflow-x-clip bg-[#05070d] font-sans text-white selection:bg-cyan-300 selection:text-slate-950">
            <header className="fixed inset-x-0 top-0 z-50 border-b border-white/10 bg-[#05070d]/80 backdrop-blur-2xl">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
                    <Link to="/landing" aria-label="LeagueOS, inicio"><Brand /></Link>
                    <nav className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex" aria-label="Navegación principal">
                        <a className="transition hover:text-white" href="#historia">Cómo funciona</a>
                        <a className="transition hover:text-white" href="#ligas">Ligas activas</a>
                        <Link className="transition hover:text-white" to="/login">Ingresar</Link>
                    </nav>
                    <a href="#demo" className="hidden rounded-full bg-white px-5 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-200 md:inline-flex">Agendar demo</a>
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
                    <nav className="space-y-1 border-t border-white/10 bg-[#05070d] px-5 py-4 md:hidden" aria-label="Navegación móvil">
                        <a onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-3 text-slate-200" href="#historia">Cómo funciona</a>
                        <a onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-3 text-slate-200" href="#ligas">Ligas activas</a>
                        <Link className="block rounded-xl px-3 py-3 text-slate-200" to="/login">Ingresar</Link>
                        <a onClick={() => setMenuOpen(false)} className="mt-2 block rounded-xl bg-white px-3 py-3 text-center font-bold text-slate-950" href="#demo">Agendar demo</a>
                    </nav>
                )}
            </header>

            <main>
                <section ref={heroRef} className="relative flex min-h-[100svh] items-center overflow-hidden pb-20 pt-28">
                    <motion.div style={{ y: heroImageY }} className="absolute inset-0" aria-hidden="true">
                        <img src={heroDashboardImg} alt="" className="h-full w-full object-cover object-center opacity-55" />
                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(5,7,13,0.12),rgba(5,7,13,0.9)_78%)]" />
                        <div className="absolute inset-0 bg-gradient-to-b from-[#05070d]/40 via-transparent to-[#05070d]" />
                    </motion.div>
                    <motion.div style={{ y: heroContentY, opacity: heroOpacity }} className="relative z-10 mx-auto w-full max-w-5xl px-5 text-center sm:px-8">
                        <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/30 px-4 py-2 text-xs font-semibold text-slate-200 backdrop-blur-xl">
                            <Sparkles className="h-3.5 w-3.5 text-cyan-300" /> El sistema operativo de tu liga
                        </div>
                        <h1 className="text-[clamp(3.1rem,9vw,7.5rem)] font-black leading-[0.9] tracking-[-0.065em]">
                            Tu liga.<br />
                            <span className="bg-gradient-to-r from-cyan-200 via-white to-emerald-200 bg-clip-text text-transparent">En otro nivel.</span>
                        </h1>
                        <p className="mx-auto mt-7 max-w-2xl text-base leading-7 text-slate-200 sm:text-xl sm:leading-8">
                            Inscripciones, partidos y estadísticas en una sola plataforma. Menos administración. Más fútbol.
                        </p>
                        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
                            <a href="#demo" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-white px-7 py-3.5 font-bold text-slate-950 shadow-xl transition hover:-translate-y-0.5 hover:bg-cyan-200 sm:w-auto">
                                Ver demo <ArrowRight className="h-4 w-4" />
                            </a>
                            <a href="https://www.nuestrodeporte.com/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-white/25 bg-black/20 px-7 py-3.5 font-semibold text-white backdrop-blur-lg transition hover:bg-white/10 sm:w-auto">
                                Explorar una liga real
                            </a>
                        </div>
                    </motion.div>
                    <a href="#historia" className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 flex-col items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400 transition hover:text-white">
                        Descúbrelo <ChevronDown className="h-4 w-4 animate-bounce" />
                    </a>
                </section>

                <section id="historia" className="relative border-t border-white/10 bg-[#070b13]">
                    <div className="mx-auto max-w-4xl px-5 py-24 text-center sm:px-8 lg:py-36">
                        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-slate-500">Una jornada. Todo conectado.</p>
                        <h2 className="mt-6 text-4xl font-black leading-tight tracking-[-0.045em] sm:text-6xl">
                            Del registro al silbatazo final.<br /><span className="text-slate-500">Sin hojas sueltas.</span>
                        </h2>
                    </div>

                    <StoryStep
                        number="01"
                        eyebrow="Antes del partido"
                        title={<>De una identificación a un jugador registrado.</>}
                        description="Escanea el INE y LeagueOS extrae los datos, valida la CURP y ayuda a detectar duplicados. Después, asigna equipo y dorsal sin volver a capturar todo a mano."
                    >
                        <RegistrationDemo />
                    </StoryStep>

                    <StoryStep
                        number="02"
                        eyebrow="Durante la jornada"
                        title={<>Termina el partido. La liga se actualiza.</>}
                        description="Captura el resultado y la cédula con goles, tarjetas y participación. Las posiciones, el goleo y la disciplina se recalculan automáticamente."
                        reverse
                    >
                        <MatchDemo />
                    </StoryStep>

                    <StoryStep
                        number="03"
                        eyebrow="Toda la temporada"
                        title={<>Tu liga no solo se organiza mejor. Se ve profesional.</>}
                        description="Cada liga tiene su propio portal con su identidad, calendario, equipos, plantillas, estadísticas y liguillas. Una experiencia para administradores, delegados, árbitros y aficionados."
                    >
                        <ProductWindow label="Portal oficial de la liga">
                            <div className="p-5 sm:p-7">
                                <div className="flex items-center justify-between border-b border-white/10 pb-5">
                                    <div className="flex items-center gap-3"><img src="/ligaMunicipalMetepec.png" alt="Liga Municipal Metepec" className="h-12 w-12 object-contain" /><div><p className="font-bold">Liga Municipal Metepec</p><p className="text-xs text-slate-400">Portal oficial</p></div></div>
                                    <span className="rounded-full bg-emerald-400/10 px-3 py-1 text-[10px] font-bold text-emerald-300">EN VIVO</span>
                                </div>
                                <div className="mt-5 space-y-2">
                                    {[
                                        ['1', 'Galácticos FC', '12', '28'],
                                        ['2', 'Real San Lucas', '12', '25'],
                                        ['3', 'Deportivo Metepec', '12', '23'],
                                    ].map(([rank, team, played, points]) => (
                                        <div key={team} className="grid grid-cols-[2rem_1fr_3rem_3rem] items-center rounded-xl bg-white/[0.03] px-3 py-3 text-sm">
                                            <span className="text-slate-500">{rank}</span><span className="font-semibold">{team}</span><span className="text-center text-xs text-slate-400">{played} PJ</span><span className="text-right font-bold text-cyan-200">{points} PTS</span>
                                        </div>
                                    ))}
                                </div>
                                <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold text-slate-300">
                                    <span className="rounded-lg bg-white/5 px-2 py-3">Calendario</span><span className="rounded-lg bg-white/5 px-2 py-3">Goleo</span><span className="rounded-lg bg-white/5 px-2 py-3">Liguilla</span>
                                </div>
                            </div>
                        </ProductWindow>
                    </StoryStep>
                </section>

                <section className="border-y border-white/10 bg-white text-slate-950">
                    <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
                        <div className="max-w-3xl">
                            <p className="text-sm font-bold uppercase tracking-[0.2em] text-cyan-700">Todo en el mismo lugar</p>
                            <h2 className="mt-4 text-4xl font-black tracking-[-0.045em] sm:text-5xl">Hecho para quienes hacen posible cada jornada.</h2>
                        </div>
                        <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                            {[
                                { icon: ScanLine, title: 'Registro inteligente', text: 'OCR de INE, validación de CURP, fotografías y carga masiva.' },
                                { icon: CalendarDays, title: 'Competencia completa', text: 'Round Robin, calendario por Excel, Liga, Copa y liguillas.' },
                                { icon: ShieldCheck, title: 'Control deportivo', text: 'Resultados, sanciones, elegibilidad y respaldo fotográfico.' },
                                { icon: FileCheck2, title: 'Documentos oficiales', text: 'Credenciales de jugadores y hojas de partido en PDF.' },
                            ].map(({ icon: Icon, title, text }) => (
                                <div key={title} className="border-t border-slate-200 pt-6">
                                    <Icon className="h-7 w-7 text-cyan-700" strokeWidth={1.7} />
                                    <h3 className="mt-5 text-lg font-bold">{title}</h3>
                                    <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="ligas" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:py-32">
                    <div className="text-center">
                        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-cyan-300">Ligas reales. Portales en vivo.</p>
                        <h2 className="mt-5 text-4xl font-black tracking-[-0.045em] sm:text-5xl">No te lo contamos.<br /><span className="text-slate-500">Puedes verlo.</span></h2>
                    </div>
                    <div className="mt-14 grid gap-5 md:grid-cols-3">
                        {leagues.map((item) => (
                            <a key={item.name} href={item.url} target="_blank" rel="noopener noreferrer" className="group rounded-3xl border border-white/10 bg-white/[0.035] p-7 transition hover:-translate-y-1 hover:border-cyan-300/40 hover:bg-white/[0.06]">
                                <div className="flex h-24 items-center justify-center"><img src={item.logo} alt={`Logo de ${item.name}`} className="max-h-20 max-w-28 object-contain" /></div>
                                <h3 className="mt-6 text-xl font-bold">{item.name}</h3>
                                <p className="mt-2 text-sm text-slate-400">{item.detail}</p>
                                <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-cyan-200">Explorar portal <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /></span>
                            </a>
                        ))}
                    </div>
                </section>

                <section id="demo" className="relative overflow-hidden border-t border-white/10 bg-[#080d17]">
                    <div className="absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-cyan-500/10 blur-[120px]" aria-hidden="true" />
                    <div className="relative mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:items-center lg:py-32">
                        <div>
                            <p className="text-sm font-semibold uppercase tracking-[0.22em] text-emerald-300">La próxima jornada puede ser diferente</p>
                            <h2 className="mt-5 text-5xl font-black leading-[0.98] tracking-[-0.055em] sm:text-6xl">Hagamos que tu liga se sienta increíble.</h2>
                            <p className="mt-6 max-w-lg text-lg leading-8 text-slate-400">Cuéntanos sobre tu torneo y agenda una demostración personalizada por WhatsApp.</p>
                            <div className="mt-8 space-y-3 text-sm text-slate-300">
                                {['Demostración enfocada en tu operación', 'Configuración con la identidad de tu liga', 'Atención directa por WhatsApp'].map((item) => (
                                    <p key={item} className="flex items-center gap-3"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/15 text-emerald-300"><Check className="h-3 w-3" /></span>{item}</p>
                                ))}
                            </div>
                        </div>
                        <form onSubmit={handleSubmit} className="rounded-3xl border border-white/15 bg-slate-950/75 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
                            <div className="space-y-5">
                                <div>
                                    <label htmlFor="landing-name" className="mb-2 block text-sm font-semibold text-slate-200">Tu nombre</label>
                                    <input id="landing-name" required value={name} onChange={(event) => setName(event.target.value)} placeholder="Nombre y apellido" className="min-h-12 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20" />
                                </div>
                                <div>
                                    <label htmlFor="landing-league" className="mb-2 block text-sm font-semibold text-slate-200">Nombre de tu liga</label>
                                    <input id="landing-league" required value={league} onChange={(event) => setLeague(event.target.value)} placeholder="Ej. Liga Municipal" className="min-h-12 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20" />
                                </div>
                                <div className="grid gap-5 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="landing-teams" className="mb-2 block text-sm font-semibold text-slate-200">Equipos</label>
                                        <input id="landing-teams" required type="number" min="2" max="500" value={teams} onChange={(event) => setTeams(event.target.value)} className="min-h-12 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white outline-none transition focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20" />
                                    </div>
                                    <div>
                                        <label htmlFor="landing-contact" className="mb-2 block text-sm font-semibold text-slate-200">WhatsApp o correo</label>
                                        <input id="landing-contact" required value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Tu contacto" className="min-h-12 w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-white outline-none transition placeholder:text-slate-600 focus:border-cyan-300 focus:ring-2 focus:ring-cyan-300/20" />
                                    </div>
                                </div>
                                <button type="submit" className="inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-6 py-3.5 font-bold text-emerald-950 transition hover:-translate-y-0.5 hover:bg-emerald-300">
                                    <MessageCircle className="h-5 w-5" /> Agendar mi demo
                                </button>
                                <p className="text-center text-xs leading-5 text-slate-500">Se abrirá WhatsApp con los datos de tu solicitud.</p>
                            </div>
                        </form>
                    </div>
                </section>
            </main>

            <footer className="border-t border-white/10 bg-[#04060a]">
                <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:px-8 md:flex-row md:items-center md:justify-between">
                    <div><Brand /><p className="mt-2 text-sm text-slate-500">El sistema operativo para ligas deportivas.</p></div>
                    <div className="flex flex-wrap gap-5 text-sm text-slate-400"><a href="#historia" className="hover:text-white">Cómo funciona</a><a href="#ligas" className="hover:text-white">Ligas</a><Link to="/login" className="hover:text-white">Ingresar</Link></div>
                    <p className="text-xs text-slate-600">© {new Date().getFullYear()} LeagueOS</p>
                </div>
            </footer>
        </div>
    );
};
