import React from 'react';
import {
    CalendarDays,
    FileCheck2,
    ScanLine,
    ShieldCheck,
    type LucideIcon,
} from 'lucide-react';

export const WHATSAPP_NUMBER = '527221372365';

export interface ActiveLeagueItem {
    name: string;
    detail: string;
    tag: string;
    logo: string;
    url: string;
}

export const ACTIVE_LEAGUES: ActiveLeagueItem[] = [
    {
        name: 'Nuestro Deporte',
        detail: 'Categorías Libre y Femenil con estadísticas completas',
        tag: 'Dominio propio',
        logo: '/nuestro_deporte_logo.png',
        url: 'https://www.nuestrodeporte.com/',
    },
    {
        name: 'San Lucas',
        detail: 'Torneo dominical con tabla y rol en tiempo real',
        tag: 'Portal activo',
        logo: '/san_lucas_logo.png',
        url: 'https://league-os-weld.vercel.app/ligaSanLucas',
    },
    {
        name: 'Municipal Metepec',
        detail: 'Tres fuerzas integradas en una misma operación',
        tag: 'Multicategoría',
        logo: '/ligaMunicipalMetepec.png',
        url: 'https://league-os-weld.vercel.app/ligaMetepec',
    },
];

export interface PillarItem {
    icon: LucideIcon;
    eyebrow: string;
    title: string;
    text: string;
    accent: 'cyan' | 'emerald';
}

export const PILLAR_ITEMS: PillarItem[] = [
    {
        icon: ScanLine,
        eyebrow: 'Identidad sin fricción',
        title: 'Registro inteligente',
        text: 'OCR de INE, validación automática de CURP, detección de duplicados, fotografía y carga masiva.',
        accent: 'cyan',
    },
    {
        icon: CalendarDays,
        eyebrow: 'Motor de torneos',
        title: 'Competencia completa',
        text: 'Generador Round Robin, importación por Excel, fase regular, Copa y llaves de liguilla.',
        accent: 'emerald',
    },
    {
        icon: ShieldCheck,
        eyebrow: 'Operación blindada',
        title: 'Control deportivo',
        text: 'Cédulas digitales, sanciones, elegibilidad de alineación y respaldo fotográfico por partido.',
        accent: 'cyan',
    },
    {
        icon: FileCheck2,
        eyebrow: 'Entregables listos',
        title: 'Documentos oficiales',
        text: 'Credenciales digitales o imprimibles y hojas de partido oficiales en PDF en un clic.',
        accent: 'emerald',
    },
];

export function LeagueOSBrand({ size = 'md' }: { size?: 'md' | 'lg' }) {
    return (
        <span
            className={`font-black tracking-[-0.045em] text-white ${
                size === 'lg' ? 'text-2xl sm:text-3xl' : 'text-xl'
            }`}
        >
            League
            <span className="bg-gradient-to-r from-cyan-300 to-emerald-300 bg-clip-text text-transparent">
                OS
            </span>
        </span>
    );
}
