import { describe, it, expect, vi, beforeEach } from 'vitest';
import { generateRefereeMatchSheetPDF } from '../refereeSheetPdf';
import {
    TENANT_REGISTRY,
    TENANT_ID_METEPEC,
    TENANT_ID_SAN_LUCAS,
    TENANT_ID_NUESTRO_DEPORTE,
} from '@/features/tenant/config/tenantsRegistry';

let lastJsPdfInstance: any = null;
const autoTableMock = vi.fn();

vi.mock('jspdf', () => {
    class MockJsPDF {
        internal = {
            pageSize: {
                getWidth: () => 279.4,
                getHeight: () => 215.9,
            },
        };
        setFillColor = vi.fn();
        setDrawColor = vi.fn();
        setLineWidth = vi.fn();
        setTextColor = vi.fn();
        setFontSize = vi.fn();
        setFont = vi.fn();
        rect = vi.fn();
        roundedRect = vi.fn();
        line = vi.fn();
        text = vi.fn();
        addImage = vi.fn();
        setPage = vi.fn();
        getNumberOfPages = vi.fn().mockReturnValue(1);
        deletePage = vi.fn();
        getTextWidth = vi.fn().mockImplementation((str: string) => (str ? str.length * 1.1 : 0));
        save = vi.fn();

        constructor() {
            lastJsPdfInstance = this;
        }
    }
    return {
        default: MockJsPDF,
    };
});

vi.mock('jspdf-autotable', () => ({
    default: (...args: any[]) => autoTableMock(...args),
}));

describe('generateRefereeMatchSheetPDF', () => {
    const mockMatch: any = {
        id: 'match-1',
        matchday: 5,
        matchDate: '2026-05-10T10:00:00',
        location: 'Unidad Deportiva Metepec',
        referee: { name: 'Carlos Mendoza' },
    };

    const mockHomeRoster: any[] = [
        { id: 'p1', firstName: 'Juan', lastName: 'Pérez', jerseyNumber: null, status: 'ACTIVE' },
        { id: 'p2', firstName: 'Pedro', lastName: 'López', jerseyNumber: 9, status: 'ACTIVE' },
    ];

    const mockAwayRoster: any[] = [
        { id: 'p3', firstName: 'Luis', lastName: 'García', jerseyNumber: 10, status: 'ACTIVE' },
    ];

    beforeEach(() => {
        lastJsPdfInstance = null;
        autoTableMock.mockClear();
    });

    it('isolates refereeSheetSanctionsCatalog exclusively to Liga Metepec in TENANT_REGISTRY', () => {
        expect(TENANT_REGISTRY[TENANT_ID_METEPEC].settings.refereeSheetSanctionsCatalog).toBeDefined();
        expect(TENANT_REGISTRY[TENANT_ID_SAN_LUCAS].settings.refereeSheetSanctionsCatalog).toBeUndefined();
        expect(TENANT_REGISTRY[TENANT_ID_NUESTRO_DEPORTE].settings.refereeSheetSanctionsCatalog).toBeUndefined();
    });

    it('preserves exact standard layout for tenants without sanctionsCatalog', async () => {
        await generateRefereeMatchSheetPDF({
            match: mockMatch,
            homeTeamName: 'Deportivo Centro',
            awayTeamName: 'Atlético Sur',
            homeRoster: mockHomeRoster,
            awayRoster: mockAwayRoster,
            seasonName: 'Apertura 2026',
            leagueName: TENANT_REGISTRY[TENANT_ID_SAN_LUCAS].settings.name,
            sanctionsCatalog: TENANT_REGISTRY[TENANT_ID_SAN_LUCAS].settings.refereeSheetSanctionsCatalog,
        });

        expect(lastJsPdfInstance).not.toBeNull();
        const textCalls: string[] = lastJsPdfInstance.text.mock.calls.map((c: any[]) => String(c[0]));

        // Must NOT render sanctions catalog or autogol
        expect(textCalls.some((t) => t.includes('MOTIVO DE AMONESTACIÓN'))).toBe(false);
        expect(textCalls.some((t) => t.includes('MOTIVO DE EXPULSIÓN'))).toBe(false);
        expect(textCalls.some((t) => t.includes('AUTOGOL'))).toBe(false);

        // Standard table headers and cells
        expect(autoTableMock).toHaveBeenCalledTimes(2);
        const homeTableConfig = autoTableMock.mock.calls[0][1];
        const headerTexts = homeTableConfig.head[0].map((h: any) => h.content);
        expect(headerTexts).toEqual(['#', 'NOMBRE DEL JUGADOR', 'J', 'G', 'TA', 'TR']);
        expect(homeTableConfig.margin.bottom).toBe(28);
        // Player without jersey number shows '-' and TA/TR have checkboxes
        const playerWithoutNumberRow = homeTableConfig.body.find((r: string[]) => r[1] === 'JUAN PÉREZ');
        expect(playerWithoutNumberRow).toEqual(['-', 'JUAN PÉREZ', '[  ]', '', '[  ]', '[  ]']);
    });

    it('renders sanctions catalog, autogol, and code-ready TA/TR columns on a single page for Liga Metepec', async () => {
        const metepecCatalog = TENANT_REGISTRY[TENANT_ID_METEPEC].settings.refereeSheetSanctionsCatalog;

        await generateRefereeMatchSheetPDF({
            match: mockMatch,
            homeTeamName: 'Metepec FC',
            awayTeamName: 'Real Coaxustenco',
            homeRoster: mockHomeRoster,
            awayRoster: mockAwayRoster,
            seasonName: 'Primera Fuerza 2026',
            leagueName: TENANT_REGISTRY[TENANT_ID_METEPEC].settings.name,
            sanctionsCatalog: metepecCatalog,
        });

        expect(lastJsPdfInstance).not.toBeNull();
        const textCalls: string[] = lastJsPdfInstance.text.mock.calls.map((c: any[]) => String(c[0]));

        // Catalog titles (with corrected "MARCAR LA LETRA")
        expect(textCalls).toContain('MARCAR EL NÚMERO QUE CORRESPONDA AL MOTIVO DE AMONESTACIÓN');
        expect(textCalls).toContain('MARCAR LA LETRA QUE CORRESPONDA AL MOTIVO DE EXPULSIÓN');

        // All caution codes (1-7) and expulsion codes (A-H)
        ['1.-', '2.-', '3.-', '4.-', '5.-', '6.-', '7.-'].forEach((code) => {
            expect(textCalls).toContain(code);
        });
        ['A.-', 'B.-', 'C.-', 'D.-', 'E.-', 'F.-', 'G.-', 'H.-'].forEach((code) => {
            expect(textCalls).toContain(code);
        });

        // Spot-check descriptions
        expect(textCalls.some((t) => t.includes('Conducta Antideportiva'))).toBe(true);
        expect(textCalls.some((t) => t.includes('Conducta violenta'))).toBe(true);

        // Autogol + Final Score + Signatures
        expect(textCalls.some((t) => t.includes('AUTOGOL LOCAL:'))).toBe(true);
        expect(textCalls.some((t) => t.includes('AUTOGOL VISITANTE:'))).toBe(true);
        expect(textCalls).toContain('Firma Capitán Local');
        expect(textCalls).toContain('Firma Árbitro Central');
        expect(textCalls).toContain('Firma Capitán Visitante');

        // Table keeps '#' column, updates TA/TR headers with code ranges, and leaves TA/TR blank for writing codes
        expect(autoTableMock).toHaveBeenCalledTimes(2);
        const homeTableConfig = autoTableMock.mock.calls[0][1];
        const headerTexts = homeTableConfig.head[0].map((h: any) => h.content);
        expect(headerTexts).toEqual(['#', 'NOMBRE DEL JUGADOR', 'J', 'G', 'TA (1-7)', 'TR (A-H)']);
        expect(homeTableConfig.margin.bottom).toBe(58);

        const playerWithoutNumberRow = homeTableConfig.body.find((r: string[]) => r[1] === 'JUAN PÉREZ');
        expect(playerWithoutNumberRow).toEqual(['', 'JUAN PÉREZ', '[  ]', '', '', '']);

        expect(lastJsPdfInstance.save).toHaveBeenCalledTimes(1);
    });

    it('excludes suspended and tournament-banned players and includes players who served their suspension', async () => {
        const rosterWithSuspensions: any[] = [
            { id: 'p-served', firstName: 'Carlos', lastName: 'Activo', jerseyNumber: 7, status: 'ACTIVE', suspendedUntilMatchday: 4, remainingSuspensionMatches: 0 },
            { id: 'p-susp', firstName: 'Mario', lastName: 'Suspendido', jerseyNumber: 8, status: 'ACTIVE', suspendedUntilMatchday: 5 },
            { id: 'p-remaining', firstName: 'Diego', lastName: 'Restante', jerseyNumber: 12, status: 'ACTIVE', remainingSuspensionMatches: 2 },
            { id: 'p-banned', firstName: 'Hugo', lastName: 'Baneado', jerseyNumber: 11, status: 'ACTIVE', tournamentBanned: true },
        ];

        await generateRefereeMatchSheetPDF({
            match: { ...mockMatch, matchday: 5 },
            homeTeamName: 'Metepec FC',
            awayTeamName: 'Real Coaxustenco',
            homeRoster: rosterWithSuspensions,
            awayRoster: mockAwayRoster,
            seasonName: 'Primera Fuerza 2026',
            leagueName: TENANT_REGISTRY[TENANT_ID_METEPEC].settings.name,
        });

        const homeNames = autoTableMock.mock.calls[0][1].body.map((r: string[]) => r[1]);
        expect(homeNames).toContain('CARLOS ACTIVO');
        expect(homeNames).not.toContain('MARIO SUSPENDIDO');
        expect(homeNames).not.toContain('DIEGO RESTANTE');
        expect(homeNames).not.toContain('HUGO BANEADO');
    });
});
