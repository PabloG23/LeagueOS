// Type-only import: this file is also bundled by the Vercel Edge middleware (middleware.ts).
import type { BoardMember, TenantSettings } from '../context/TenantSettingsContext';

export interface TenantDefinition {
    tenantId: string;
    primarySlug: string;
    slugs: string[];
    hostnames?: string[];
    /** Optional lighter image for social previews (WhatsApp ignores images > ~300KB). Defaults to settings.logoUrl. */
    ogImageUrl?: string;
    settings: Partial<TenantSettings>;
}

export const TENANT_ID_NUESTRO_DEPORTE = '11111111-1111-1111-1111-111111111111';
export const TENANT_ID_SAN_LUCAS = '22222222-2222-2222-2222-222222222222';
export const TENANT_ID_METEPEC = 'e39a6b17-5646-452d-929c-ca9a8dc4e44d';
export const TENANT_ID_DEFAULT_PLATFORM = '00000000-0000-0000-0000-000000000000';

export const TENANT_REGISTRY: Record<string, TenantDefinition> = {
    [TENANT_ID_SAN_LUCAS]: {
        tenantId: TENANT_ID_SAN_LUCAS,
        primarySlug: 'ligaSanLucas',
        slugs: ['ligasanlucas', 'sanlucas'],
        settings: {
            tenantId: TENANT_ID_SAN_LUCAS,
            name: "Liga Ejidal de Futbol San Sebastian y San Lucas",
            logoUrl: "/san_lucas_logo.png",
            themeClass: 'theme-san-lucas',
            allowTransfers: false,
            footerAddress: "Zaragoza S/N, San Sebastián, Metepec C.P. 52146",
            footerPhone: "722 634 4082",
            footerBackgroundClass: "bg-emerald-800",
            slogan: "Uniendo tradición y pasión en cada encuentro deportivo.",
            facebookUrl: "https://www.facebook.com/share/1DrWt7euqW/?mibextid=wwXIfr",
            instagramUrl: undefined,
            twitterUrl: undefined,
            matchTickerBackgroundClass: "bg-emerald-800",
            matchCardBackgroundClass: "bg-sidebar",
            matchCardBorderClass: "border-white/30 hover:border-white/70 hover:shadow-white/10",
            matchTickerTextClass: "text-black",
            enableRoundRobinFixtures: true,
            enableShootoutExtraPoint: false,
            showDisciplineWidget: true,
            showOffenseDefenseWidgets: false,
            requireJerseyNumbers: true,
            showJerseyNumberOnCredentials: true,
            allowMultipleTeamsPerPlayer: false,
            tiebreakerOrder: 'PTS_GD_GF_NAME',
            allowAdminExceedRosterLimit: false,
            rejectExpiredIne: false,
            enableAccumulatedYellowSuspensions: false,
            enableLeagueBlacklist: false,
            allowQuickScore: true,
            enableTournamentTypeSelection: false,
            boardMembers: [
                { role: "Presidente", name: "Alejo Reyes Mejía" },
                { role: "Secretario", name: "Eduardo García Díaz" },
                { role: "Tesorero", name: "Ma. de Lourdes Inés Careaga Díaz" },
                { role: "Consejo de Vigilancia", name: "Bartolo Gerardo Ramos García" }
            ]
        }
    },
    [TENANT_ID_NUESTRO_DEPORTE]: {
        tenantId: TENANT_ID_NUESTRO_DEPORTE,
        primarySlug: 'ligaNuestroDeporte',
        slugs: ['liganuestrodeporte', 'nuestrodeporte'],
        hostnames: ['nuestrodeporte'],
        settings: {
            tenantId: TENANT_ID_NUESTRO_DEPORTE,
            name: "Liga Nuestro Deporte",
            logoUrl: "/nuestro_deporte_logo.png",
            themeClass: 'theme-nuestro-deporte',
            allowTransfers: true,
            requireJerseyNumbers: true,
            showJerseyNumberOnCredentials: true,
            footerAddress: "Liga Nuestro Deporte",
            footerPhone: "722 170 3324",
            footerBackgroundClass: "bg-[#060B1C]",
            slogan: "Tu pasión, nuestro deporte.",
            facebookUrl: "https://www.facebook.com/share/1LNGV1MDGz/?mibextid=wwXIfr",
            instagramUrl: "https://www.instagram.com/liga.nuestrodeporte?igsi=MTVzZ2FzbmNuN2szbg==",
            twitterUrl: "",
            matchTickerBackgroundClass: "bg-[#040812]",
            matchCardBackgroundClass: "bg-[#0D1A3C]",
            matchTickerTextClass: "text-white",
            enableRoundRobinFixtures: true,
            enableShootoutExtraPoint: true,
            showDisciplineWidget: false,
            showOffenseDefenseWidgets: false,
            allowMultipleTeamsPerPlayer: false,
            tiebreakerOrder: 'PTS_GD_GF_NAME',
            allowAdminExceedRosterLimit: false,
            rejectExpiredIne: false,
            enableAccumulatedYellowSuspensions: false,
            enableLeagueBlacklist: false,
            allowQuickScore: true,
            enableTournamentTypeSelection: false,
            boardMembers: [
                { role: "Presidente", name: "Mike Portocarrero" },
                { role: "Vicepresidente", name: "Carlos Mejía" },
                { role: "Secretario", name: "Rubén Hidalgo" },
                { role: "Tesorero", name: "Alberto Suárez" },
                { role: "Comisión Disciplinaria", name: "Igor Almaraz y Emmanuel Sánchez" },
                { role: "Marketing", name: "MGX Studio" },
                { role: "Staff Mesa Directiva", name: "Oliver Tello y Mario Lagunas" }
            ]
        }
    },
    [TENANT_ID_METEPEC]: {
        tenantId: TENANT_ID_METEPEC,
        primarySlug: 'ligaMetepec',
        slugs: ['ligametepec', 'metepec'],
        ogImageUrl: '/ligaMunicipalMetepec.jpeg',
        settings: {
            tenantId: TENANT_ID_METEPEC,
            name: "LIGA MUNICIPAL DE FUTBOL DE METEPEC A.C.",
            logoUrl: "/ligaMunicipalMetepec.png",
            themeClass: 'theme-metepec',
            allowTransfers: false,
            requireJerseyNumbers: false,
            showJerseyNumberOnCredentials: false,
            footerAddress: "Calle Josefa Ortiz de Domínguez 501, Coaxustenco, 52140 Metepec, Méx.",
            footerPhone: "+52 722 960 9949",
            footerBackgroundClass: "bg-[#0E1210]",
            slogan: "Forjando el talento y la pasión deportiva en nuestra comunidad.",
            facebookUrl: "https://www.facebook.com/share/1FenUj4krW/?mibextid=wwXIfr",
            instagramUrl: undefined,
            twitterUrl: undefined,
            matchTickerBackgroundClass: "bg-[#0E1210]",
            matchCardBackgroundClass: "bg-[#1C261F]",
            matchCardBorderClass: "border-[#93C572]/25 hover:border-[#93C572]/70 hover:shadow-[#93C572]/10",
            matchTickerTextClass: "text-[#93C572]",
            enableRoundRobinFixtures: true,
            enableShootoutExtraPoint: false,
            showDisciplineWidget: true,
            showOffenseDefenseWidgets: true,
            allowMultipleTeamsPerPlayer: false,
            tiebreakerOrder: 'PTS_GD_GF_FP_NAME',
            allowAdminExceedRosterLimit: true,
            rejectExpiredIne: true,
            enableAccumulatedYellowSuspensions: true,
            enableLeagueBlacklist: true,
            allowQuickScore: false,
            enableTournamentTypeSelection: true,
            refereeSheetSanctionsCatalog: {
                cautionsTitle: 'MARCAR EL NÚMERO QUE CORRESPONDA AL MOTIVO DE AMONESTACIÓN',
                cautions: [
                    { code: '1', description: 'Conducta Antideportiva' },
                    { code: '2', description: 'Jugar en forma estimada brusca' },
                    { code: '3', description: 'Desaprobar decisiones con palabras o acciones' },
                    { code: '4', description: 'Infringir persistentemente en las reglas de juego' },
                    { code: '5', description: 'Retardar intencionalmente la reanudación del juego' },
                    { code: '6', description: 'No respetar la distancia en saque de banda, de esquina o tiro libre' },
                    { code: '7', description: 'Entrar y salir del terreno de juego sin autorización' },
                ],
                expulsionsTitle: 'MARCAR LA LETRA QUE CORRESPONDA AL MOTIVO DE EXPULSIÓN',
                expulsions: [
                    { code: 'A', description: 'Recibir una segunda amonestación en el mismo partido' },
                    { code: 'B', description: 'Juego brusco grave.' },
                    { code: 'C', description: 'Escupir a un adversario u otra persona.' },
                    { code: 'D', description: 'Impedir con la mano intencionalmente un gol' },
                    { code: 'E', description: 'Malograr jugada manifiesta de gol mediante una falta' },
                    { code: 'F', description: 'Conducta grosera (adversario, árbitro o compañero)' },
                    { code: 'G', description: 'Agredir a un contrario, compañero o árbitro.' },
                    { code: 'H', description: 'Conducta violenta' },
                ],
            },
            boardMembers: [
                { role: "Presidente", name: "Luis Rendón" },
                { role: "Vicepresidente", name: "Omar Rea" },
                { role: "Secretario", name: "Juan Martínez Estrada" },
                { role: "Tesorería", name: "Jorge Cruz" },
                { role: "Aux. de Tesorería", name: "Jorge Flores Hernández" },
                { role: "Comisión Disciplinaria", name: "Félix Marín" },
                { role: "Aux. de Comisión Disciplinaria", name: "Jorge Carrillo García" },
                { role: "Estadísticas", name: "Julio Enrique Estrada Segura" },
                { role: "Control Administrativo", name: "Sergio Cano" },
                { role: "Relaciones Públicas", name: "Juan Rodríguez" }
            ]
        }
    }
};

export function resolveTenantBySlug(slug: string): TenantDefinition | undefined {
    const normalized = slug.toLowerCase();
    return Object.values(TENANT_REGISTRY).find(t => t.slugs.includes(normalized));
}

export function resolveTenantByHostname(hostname: string): TenantDefinition | undefined {
    const lower = hostname.toLowerCase();
    return Object.values(TENANT_REGISTRY).find(t => t.hostnames?.some(h => lower.includes(h)));
}

export function resolveTenantById(tenantId: string): TenantDefinition | undefined {
    return TENANT_REGISTRY[tenantId];
}
