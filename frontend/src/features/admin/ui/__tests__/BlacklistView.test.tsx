import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BlacklistView } from '../BlacklistView';
import { TenantSettingsContext } from '@/features/tenant/context/TenantSettingsContext';
import { ToastProvider } from '@/shared/components/ui/ToastContext';
import { leagueApi, PlayerLeagueBanDTO } from '@/shared/api/league-api';

vi.mock('@/shared/api/league-api', () => ({
    leagueApi: {
        getBlacklist: vi.fn(),
        createLeagueBan: vi.fn(),
        updateLeagueBan: vi.fn(),
        liftLeagueBan: vi.fn(),
        deleteLeagueBan: vi.fn(),
    },
}));

const sampleBans: PlayerLeagueBanDTO[] = [
    {
        id: 'ban-1',
        fullName: 'Julio Taguilan',
        teamNameSnapshot: 'Atletico de Madrid',
        banType: 'TEMPORARY',
        durationYears: 1,
        startsAt: '2026-04-14',
        endsAt: '2027-04-14',
        reason: null,
        status: 'ACTIVE',
        currentlyEnforced: true,
        expired: false,
        createdAt: '2026-04-14T10:00:00',
    },
    {
        id: 'ban-2',
        fullName: 'Raúl Ayala',
        teamNameSnapshot: 'Santos de Brasil',
        banType: 'PERMANENT',
        startsAt: '2026-08-18',
        endsAt: null,
        reason: 'Por agredir al árbitro 3 veces',
        status: 'ACTIVE',
        currentlyEnforced: true,
        expired: false,
        createdAt: '2026-08-18T10:00:00',
    },
    {
        id: 'ban-3',
        fullName: 'Carlos Levantado',
        teamNameSnapshot: 'Atlas',
        banType: 'TEMPORARY',
        durationYears: 2,
        startsAt: '2024-01-01',
        endsAt: '2026-01-01',
        reason: 'Riña',
        status: 'LIFTED',
        currentlyEnforced: false,
        expired: false,
        liftedReason: 'Acuerdo de asamblea',
        createdAt: '2024-01-01T10:00:00',
    },
];

const renderView = (enableLeagueBlacklist = true) =>
    render(
        <ToastProvider>
            <TenantSettingsContext.Provider
                value={{
                    isLoading: false,
                    updateSettings: vi.fn(),
                    settings: {
                        tenantId: 'tenant-metepec',
                        name: 'Liga Metepec',
                        logoUrl: '',
                        boardMembers: [],
                        showOffenseDefenseWidgets: false,
                        showDisciplineWidget: false,
                        enableAutoSuspensions: false,
                        minMatchesForPlayoffs: 0,
                        allowTransfers: false,
                        requireJerseyNumbers: false,
                        footerAddress: '',
                        footerPhone: '',
                        footerBackgroundClass: '',
                        slogan: '',
                        matchTickerBackgroundClass: '',
                        matchCardBackgroundClass: '',
                        matchTickerTextClass: '',
                        enableRoundRobinFixtures: true,
                        enableLeagueBlacklist,
                    },
                }}
            >
                <BlacklistView />
            </TenantSettingsContext.Provider>
        </ToastProvider>
    );

describe('BlacklistView', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(leagueApi.getBlacklist).mockResolvedValue({ data: sampleBans } as any);
        vi.mocked(leagueApi.createLeagueBan).mockResolvedValue({ data: sampleBans[0] } as any);
        vi.mocked(leagueApi.updateLeagueBan).mockResolvedValue({ data: sampleBans[0] } as any);
        vi.mocked(leagueApi.liftLeagueBan).mockResolvedValue({ data: sampleBans[2] } as any);
        vi.mocked(leagueApi.deleteLeagueBan).mockResolvedValue({ data: undefined } as any);
        vi.spyOn(window, 'confirm').mockReturnValue(true);
    });

    it('shows disabled message when feature flag is false', () => {
        renderView(false);
        expect(screen.getByText('Lista Negra no habilitada')).toBeInTheDocument();
    });

    it('loads bans and filters by search query', async () => {
        renderView(true);
        await waitFor(() => expect(screen.getAllByText('Julio Taguilan').length).toBeGreaterThan(0));
        expect(screen.getAllByText('Raúl Ayala').length).toBeGreaterThan(0);
        expect(screen.getAllByText('Carlos Levantado').length).toBeGreaterThan(0);

        const search = screen.getByPlaceholderText(/Buscar por nombre/i);
        fireEvent.change(search, { target: { value: 'arbitro' } });
        expect(screen.getAllByText('Raúl Ayala').length).toBeGreaterThan(0);
        expect(screen.queryByText('Julio Taguilan')).not.toBeInTheDocument();
    });

    it('creates, edits, lifts and deletes a ban', async () => {
        renderView(true);
        await waitFor(() => expect(screen.getAllByText('Julio Taguilan').length).toBeGreaterThan(0));

        // Create
        fireEvent.click(screen.getByRole('button', { name: /Agregar a lista negra/i }));
        fireEvent.change(screen.getByPlaceholderText(/Juan Carlos García/i), {
            target: { value: 'Nuevo Vetado' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Registrar veto' }));
        await waitFor(() => expect(leagueApi.createLeagueBan).toHaveBeenCalledTimes(1));

        // Edit
        fireEvent.click(screen.getAllByTitle('Editar')[0]);
        fireEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));
        await waitFor(() => expect(leagueApi.updateLeagueBan).toHaveBeenCalledTimes(1));

        // Lift
        fireEvent.click(screen.getAllByTitle('Levantar veto')[0]);
        fireEvent.change(screen.getByPlaceholderText(/Cumplió sanción/i), {
            target: { value: 'Indulto' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Confirmar' }));
        await waitFor(() => expect(leagueApi.liftLeagueBan).toHaveBeenCalledWith('tenant-metepec', 'ban-1', 'Indulto'));

        // Delete
        fireEvent.click(screen.getAllByTitle('Eliminar registro')[0]);
        await waitFor(() => expect(leagueApi.deleteLeagueBan).toHaveBeenCalledWith('tenant-metepec', 'ban-1'));
    });

    it('fills optional modal fields and handles ban type change', async () => {
        renderView(true);
        await waitFor(() => expect(screen.getAllByText('Julio Taguilan').length).toBeGreaterThan(0));

        fireEvent.click(screen.getByRole('button', { name: /Agregar a lista negra/i }));
        fireEvent.change(screen.getByPlaceholderText(/Juan Carlos García/i), { target: { value: 'Luis Test' } });
        fireEvent.change(screen.getByPlaceholderText(/San Salvador/i), { target: { value: 'Atlas' } });
        fireEvent.change(screen.getByPlaceholderText(/Fecha 18/i), { target: { value: 'Fecha 2' } });
        fireEvent.change(screen.getByPlaceholderText(/Opcional si no se cuenta con CURP/i), { target: { value: 'test900101hdfrrn01' } });
        fireEvent.change(screen.getByPlaceholderText(/Por agredir al árbitro/i), { target: { value: 'Folio 050' } });

        const selects = screen.getAllByRole('combobox');
        fireEvent.change(selects[0], { target: { value: 'PERMANENT' } });
        fireEvent.change(selects[0], { target: { value: 'TEMPORARY' } });

        fireEvent.click(screen.getByRole('button', { name: 'Registrar veto' }));
        await waitFor(() => expect(leagueApi.createLeagueBan).toHaveBeenCalledTimes(1));
    });

    it('shows error toast when loading fails', async () => {
        vi.mocked(leagueApi.getBlacklist).mockRejectedValueOnce({
            response: { data: { message: 'Error de red' } },
        });
        renderView(true);
        await waitFor(() => expect(screen.getByText('Error de red')).toBeInTheDocument());
    });
});
