import { useState, useEffect, useRef } from 'react';
import { Plus, Search, ArrowLeft, Upload, Printer, Loader2, AlertCircle, CheckCircle2, UserX, Clock, ChevronDown, ChevronUp, FileCheck2, X, Shirt, Users, FileSpreadsheet, LogOut } from 'lucide-react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { TeamDashboardLayout } from './TeamDashboardLayout';
import { AdminDashboardLayout } from '../../admin/ui/AdminDashboardLayout';
import { PlayerCard, Player } from './PlayerCard';
import { AddPlayerModal } from './AddPlayerModal';
import { MassUploadPlayerModal } from './MassUploadPlayerModal';
import { PlayerProfileModal } from './PlayerProfileModal';
import { Navbar } from '../../league-dashboard/ui/Navbar';
import { GlobalFooter } from '../../league-dashboard/ui/GlobalFooter';
import { TeamStanding } from '../../league-dashboard/ui/StandingsTable';
import { TeamOverviewWidget } from './TeamOverviewWidget';
import { SecureImage } from './SecureImage';
import { leagueApi } from '@/shared/api/league-api';
import { useTenantSettings } from '@/shared/hooks/useTenantSettings';
import { useToast } from '@/shared/components/ui/ToastContext';

// Local type extending the base Player to include dashboard-specific info
type ExtendedPlayer = Player & {
    teamName?: string;
    teamLogo?: string;
    stats?: {
        matchesPlayed?: number;
        goals?: number;
        yellowCards?: number;
        redCards?: number;
        suspendedUntilMatchday?: number;
    };
};

// Public Layout Component
const PublicTeamLayout = ({ children }: { children: React.ReactNode }) => (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 flex flex-col">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
            {children}
        </main>
        <GlobalFooter />
    </div>
);

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isValidUuid = (val?: string | null): val is string => !!val && UUID_REGEX.test(val);

export const RosterDashboard = () => {
    const { teamId } = useParams();
    const location = useLocation();

    // Mode Detection
    const isAdminMode = location.pathname.includes('/admin/');
    const isTeamRepMode = location.pathname.includes('/team-dashboard');
    const isPublicMode = !isAdminMode && !isTeamRepMode;

    const [players, setPlayers] = useState<Player[]>([]);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isMassUploadModalOpen, setIsMassUploadModalOpen] = useState(false);
    const [selectedPlayer, setSelectedPlayer] = useState<ExtendedPlayer | null>(null);
    const [verifyingPlayer, setVerifyingPlayer] = useState<Player | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [teamName, setTeamName] = useState('Cargando...');
    const [teamLogo, setTeamLogo] = useState<string | undefined>(undefined);
    const [teamRep, setTeamRep] = useState<{ name: string, phone: string | null, photoUrl?: string | null }>({ name: 'Sin Asignar', phone: null });
    const [resolvedTeamId, setResolvedTeamId] = useState<string | undefined>(teamId || (isTeamRepMode ? localStorage.getItem('teamId') || undefined : undefined));
    const { showToast, showConfirm } = useToast();
    const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
    const [isInactiveCollapsed, setIsInactiveCollapsed] = useState(false);
    const [isCredentialsMenuOpen, setIsCredentialsMenuOpen] = useState(false);
    const [isSelectionMode, setIsSelectionMode] = useState(false);
    const [selectedPlayerIds, setSelectedPlayerIds] = useState<Set<string>>(new Set());
    const credentialsMenuRef = useRef<HTMLDivElement>(null);

    // Reactivation Jersey Conflict Modal State
    const [reactivatingPlayer, setReactivatingPlayer] = useState<Player | null>(null);
    const [conflictJersey, setConflictJersey] = useState<number | null>(null);
    const [conflictActivePlayerName, setConflictActivePlayerName] = useState<string | null>(null);
    const [newJerseyInput, setNewJerseyInput] = useState<string>('');
    const [reactivationError, setReactivationError] = useState<string | null>(null);
    const [isReactivatingSubmitting, setIsReactivatingSubmitting] = useState(false);

    const handleDownloadCredentials = async (playerSubset?: string[]) => {
        const targetId = resolvedTeamId || teamId;
        if (!settings?.tenantId || !targetId) return;

        try {
            setIsGeneratingPdf(true);
            const { data: rawPlayers } = await leagueApi.getTeamPlayers(settings.tenantId, targetId);

            let activePlayers = (rawPlayers || []).filter((p: any) => p.status === 'ACTIVE');

            if (playerSubset && playerSubset.length > 0) {
                activePlayers = activePlayers.filter((p: any) => playerSubset.includes(p.id));
            }

            if (activePlayers.length === 0) {
                showToast('No hay jugadores seleccionados para generar credenciales', 'warning');
                return;
            }
            
            let generateCredentialsPdf;
            try {
                const module = await import('../lib/generateCredentialsPdf');
                generateCredentialsPdf = module.generateCredentialsPdf;
            } catch (importErr: any) {
                if (importErr?.message?.includes('Failed to fetch dynamically imported module')) {
                    window.location.reload();
                    return;
                }
                throw importErr;
            }
            
            await generateCredentialsPdf({
                team: { id: targetId, name: teamName, logoUrl: teamLogo } as any,
                players: activePlayers,
                leagueLogoUrl: settings?.logoUrl,
                requireJerseyNumbers: settings?.requireJerseyNumbers,
                showJerseyNumberOnCredentials: settings?.showJerseyNumberOnCredentials,
                themeClass: settings?.themeClass,
                tenantId: settings?.tenantId,
                leagueName: settings?.name
            });
            showToast('Credenciales generadas con éxito', 'success');
        } catch (error: any) {
            console.error('Error generating PDF:', error);
            showToast(error.message || 'Ocurrió un error al generar las credenciales', 'error');
        } finally {
            setIsGeneratingPdf(false);
        }
    };

    const handleTogglePlayerSelection = (id: string) => {
        setSelectedPlayerIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id); else next.add(id);
            return next;
        });
    };

    const handleEnterSelectionMode = () => {
        setIsSelectionMode(true);
        setSelectedPlayerIds(new Set());
        setIsCredentialsMenuOpen(false);
    };

    const handleCancelSelectionMode = () => {
        setIsSelectionMode(false);
        setSelectedPlayerIds(new Set());
    };

    const handleGenerateSelectedPdf = async () => {
        await handleDownloadCredentials(Array.from(selectedPlayerIds));
        handleCancelSelectionMode();
    };

    // Layout Selection
    const Layout = isAdminMode ? AdminDashboardLayout : (isTeamRepMode ? TeamDashboardLayout : PublicTeamLayout);

    const [isLoading, setIsLoading] = useState(false);
    const [noActiveSeason, setNoActiveSeason] = useState(false);
    const { settings } = useTenantSettings();

    const fetchRoster = async (showLoading = true) => {
        if (!settings?.tenantId) return;
        if (showLoading) setIsLoading(true);
        setNoActiveSeason(false);
        try {
            // Fetch all teams to find the team name
            const { data: allTeams } = await leagueApi.getTeams(settings.tenantId);

            let targetTeamId = teamId;
            if (!targetTeamId && isTeamRepMode) {
                const storedTeamId = localStorage.getItem('teamId');
                if (storedTeamId) {
                    targetTeamId = storedTeamId;
                }
            }

            if (targetTeamId && isValidUuid(targetTeamId)) {
                setResolvedTeamId(targetTeamId);
                const team = allTeams.find(t => t.id === targetTeamId);
                if (team && isTeamRepMode) {
                    localStorage.setItem('teamName', team.name);
                    localStorage.setItem('teamId', targetTeamId);
                }
                setTeamName(team?.name || 'Equipo Desconocido');
                setTeamLogo(team?.signedLogoUrl || team?.logoUrl);
                if (team && team.representative) {
                    const { firstName, lastName, phone, profilePhotoUrl } = team.representative;
                    const fullName = `${firstName || ''} ${lastName || ''}`.trim() || 'Sin Asignar';
                    setTeamRep({
                        name: fullName,
                        phone: phone || null,
                        photoUrl: profilePhotoUrl || null
                    });
                } else if (team) {
                    setTeamRep({ name: 'Sin Asignar', phone: null });
                }

                // Fetch actual players
                const { data: fetchedPlayers } = await leagueApi.getTeamPlayers(settings.tenantId, targetTeamId);
                setPlayers(fetchedPlayers.map((p: any) => ({
                    id: p.id,
                    name: `${p.firstName} ${p.lastName}`,
                    photoUrl: p.profilePhotoUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${p.firstName} ${p.lastName}`,
                    isActive: p.status === 'ACTIVE',
                    status: p.status,
                    jerseyNumber: p.jerseyNumber,
                    curp: p.curp,
                    birthDate: p.birthDate,
                    suspendedUntilMatchday: p.suspendedUntilMatchday,
                    stats: {
                        suspendedUntilMatchday: p.suspendedUntilMatchday
                    }
                })));
            } else {
                setResolvedTeamId(undefined);
                setTeamName(targetTeamId ? 'Equipo no encontrado' : (isTeamRepMode ? 'Sin Equipo Asignado' : 'Equipo Desconocido'));
                setTeamRep({ name: 'Sin Asignar', phone: null });
                setPlayers([]);
            }
        } catch (error: any) {
            const status = error?.response?.status;
            const msg = String(error?.response?.data?.message || '').toLowerCase();
            if (status === 404 && (msg.includes('torneo activo') || msg.includes('season'))) {
                setNoActiveSeason(true);
                setPlayers([]);
                return;
            }
            console.error("Error fetching roster data:", error);
            showToast("Error al cargar la plantilla", "error");
        } finally {
            if (showLoading) setIsLoading(false);
        }
    };

    // Fetch real data on mount / param changes
    useEffect(() => {
        fetchRoster(true);
    }, [teamId, isTeamRepMode, settings?.tenantId]);


    const isTeamRepRestricted = Boolean(settings?.allowAdminExceedRosterLimit && isTeamRepMode);
    const REP_LIMIT_MSG = 'Has alcanzado el límite de 20 jugadores. Para registrar más, contacta al administrador de la liga.';
    const maxActivePlayers = isTeamRepRestricted 
        ? 20 
        : (settings?.allowAdminExceedRosterLimit ? 999 : (settings?.themeClass === 'theme-san-lucas' ? 25 : 30));
    const activePlayersCount = players.filter(p => p.isActive).length;
    const inactivePlayersCount = players.filter(p => !p.isActive && p.status !== 'PENDING_VERIFICATION').length;
    const pendingPlayersCount = players.filter(p => p.status === 'PENDING_VERIFICATION').length;

    const handleToggleStatus = async (id: string) => {
        if (isPublicMode) return; // Guard

        const player = players.find(p => p.id === id);
        if (!player) return;

        if (!player.isActive && activePlayersCount >= maxActivePlayers) {
            showToast(isTeamRepRestricted ? REP_LIMIT_MSG : '¡Límite de jugadores activos alcanzado!', 'error');
            return;
        }

        // Pre-validation for occupied jersey when reactivating an inactive player
        if (!player.isActive && player.jerseyNumber != null) {
            const conflictingPlayer = players.find(
                p => p.isActive && p.id !== player.id && p.jerseyNumber === player.jerseyNumber
            );
            if (conflictingPlayer) {
                setReactivatingPlayer(player);
                setConflictJersey(player.jerseyNumber);
                setConflictActivePlayerName(conflictingPlayer.name);
                setNewJerseyInput('');
                setReactivationError(`El dorsal #${player.jerseyNumber} ya está ocupado por ${conflictingPlayer.name}. Por favor, asigna otro número disponible.`);
                return;
            }
        }

        try {
            if (!settings?.tenantId) return;
            if (player.isActive) {
                await leagueApi.deactivatePlayer(settings.tenantId, id);
                showToast('Jugador dado de baja (Inactivo).', 'success');
            } else {
                await leagueApi.activatePlayer(settings.tenantId, id);
                showToast('Jugador dado de alta (Activo).', 'success');
            }
            // Temporarily update local state to reflect UI changes quickly before reloading or re-fetching
            setPlayers(prev => prev.map(p => p.id === id ? { ...p, isActive: !p.isActive } : p));
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Error al cambiar estado del jugador.';
            if (!player.isActive && errorMsg.toLowerCase().includes('dorsal') && errorMsg.toLowerCase().includes('ocupado')) {
                setReactivatingPlayer(player);
                setConflictJersey(player.jerseyNumber ?? null);
                setConflictActivePlayerName(null);
                setNewJerseyInput('');
                setReactivationError(errorMsg);
                return;
            }
            showToast(errorMsg, 'error');
        }
    };

    const handleConfirmReactivateWithNewJersey = async (e?: React.FormEvent) => {
        if (!reactivatingPlayer || !settings?.tenantId) return;

        const trimmed = newJerseyInput.trim();
        if (!trimmed) {
            setReactivationError('Por favor ingresa un número de dorsal.');
            return;
        }

        const parsedJersey = parseInt(trimmed, 10);
        if (isNaN(parsedJersey) || parsedJersey < 0 || parsedJersey > 99) {
            setReactivationError('Ingresa un número de dorsal válido entre 0 y 99.');
            return;
        }

        // Validate if the newly entered jersey is also occupied by another active teammate
        const activeOccupant = players.find(
            p => p.isActive && p.id !== reactivatingPlayer.id && p.jerseyNumber === parsedJersey
        );
        if (activeOccupant) {
            setReactivationError(`¡El dorsal #${parsedJersey} también está ocupado por ${activeOccupant.name}! Por favor elige otro número que no esté ocupado.`);
            return;
        }

        try {
            setIsReactivatingSubmitting(true);
            setReactivationError(null);
            await leagueApi.activatePlayer(settings.tenantId, reactivatingPlayer.id, parsedJersey);
            showToast(`Jugador reactivado exitosamente con el dorsal #${parsedJersey}.`, 'success');
            setReactivatingPlayer(null);
            setNewJerseyInput('');
            setConflictJersey(null);
            setConflictActivePlayerName(null);
            await fetchRoster(false);
        } catch (error: any) {
            const errorMsg = error.response?.data?.message || 'Error al reactivar jugador con el nuevo dorsal.';
            setReactivationError(errorMsg);
        } finally {
            setIsReactivatingSubmitting(false);
        }
    };

    const handleCancelReactivation = () => {
        setReactivatingPlayer(null);
        setNewJerseyInput('');
        setConflictJersey(null);
        setConflictActivePlayerName(null);
        setReactivationError(null);
    };

    const handleDelete = (id: string) => {
        if (isPublicMode) return; // Guard
        showConfirm('¿Estás seguro de eliminar este jugador?', () => {
            setPlayers(prev => prev.filter(p => p.id !== id));
            showToast('Jugador eliminado.', 'success');
        }, "Sí, eliminar", "Cancelar");
    };

    const handleDiscardPendingPlayer = (id: string, playerName: string) => {
        if (isPublicMode || !settings?.tenantId) return;
        const tenantId = settings.tenantId;

        showConfirm(
            `¿Estás seguro de descartar el pre-registro de ${playerName}? Se liberará su dorsal y el cupo en el equipo.`,
            async () => {
                try {
                    await leagueApi.discardPlayerRoster(tenantId, id);
                    showToast(`Pre-registro de ${playerName} descartado con éxito.`, 'success');
                    await fetchRoster(false);
                } catch (error: any) {
                    const errorMsg = error.response?.data?.message || 'Error al descartar el pre-registro.';
                    showToast(errorMsg, 'error');
                }
            },
            "Sí, descartar",
            "Cancelar"
        );
    };

    const handleAddPlayer = async (newPlayer: { name: string; photoUrl: string, jerseyNumber?: number }) => {
        const targetId = teamId || localStorage.getItem('teamId');
        if (!settings?.tenantId || !targetId) return;

        if (activePlayersCount >= maxActivePlayers) {
            showToast(isTeamRepRestricted ? REP_LIMIT_MSG : `¡Límite de jugadores alcanzado! Máximo ${maxActivePlayers} activos.`, 'error');
            return;
        }

        try {
            await leagueApi.registerPlayer(settings.tenantId, {
                teamId: targetId,
                firstName: newPlayer.name.split(' ')[0],
                lastName: newPlayer.name.split(' ').slice(1).join(' '),
                profilePhotoUrl: newPlayer.photoUrl,
                jerseyNumber: newPlayer.jerseyNumber
            });
            showToast('Jugador agregado exitosamente.', 'success');
            setIsAddModalOpen(false);
            await fetchRoster(false);
        } catch (e: any) {
            showToast(e.response?.data?.message || 'Error al agregar jugador', 'error');
        }
    };

    const handleSaveMassUpload = async (parsedPlayers: any[]) => {
        const targetId = teamId || localStorage.getItem('teamId');
        if (!settings?.tenantId || !targetId) return;

        if (activePlayersCount + parsedPlayers.length > maxActivePlayers) {
            const errorMsg = isTeamRepRestricted
                ? 'Solo puedes subir 20 jugadores de inicio. Acota tu archivo Excel y, si quieres subir más de 20 jugadores, contacta al administrador de la liga.'
                : `No se pueden registrar ${parsedPlayers.length} jugadores. El equipo tiene ${activePlayersCount} activos y el límite es ${maxActivePlayers}.`;
            showToast(errorMsg, 'error');
            throw new Error(errorMsg);
        }

        try {
            await leagueApi.batchCreatePlayers(settings.tenantId, targetId, parsedPlayers);
            const count = parsedPlayers.length;
            showToast(`${count} ${count === 1 ? 'jugador importado' : 'jugadores importados'} exitosamente.`, 'success');
            setIsMassUploadModalOpen(false);
            await fetchRoster(false);
        } catch (e: any) {
            const errorMsg = e.response?.data?.message || 'Error al guardar lote de jugadores';
            showToast(errorMsg, 'error');
            throw new Error(errorMsg);
        }
    };

    // Derived state
    const filteredPlayers = players.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase())
    );

    const activeFilteredPlayers = filteredPlayers.filter(p => p.isActive);
    const inactiveFilteredPlayers = filteredPlayers.filter(p => !p.isActive && p.status !== 'PENDING_VERIFICATION');
    const pendingFilteredPlayers = filteredPlayers.filter(p => p.status === 'PENDING_VERIFICATION');

    // Permissions
    const canEdit = !isPublicMode && !noActiveSeason && (!isTeamRepMode || !!resolvedTeamId);

    const renderPlayerCard = (player: ExtendedPlayer) => (
        <div key={player.id} className="cursor-pointer" onClick={() => {
            if (player.status === 'PENDING_VERIFICATION' && canEdit) {
                setVerifyingPlayer(player);
                setIsAddModalOpen(true);
            } else if (player.status !== 'PENDING_VERIFICATION') {
                setSelectedPlayer({ ...player, teamName, teamLogo });
            }
        }}>
            <PlayerCard
                player={player}
                onToggleStatus={canEdit && player.status !== 'PENDING_VERIFICATION' ? handleToggleStatus : undefined}
                onDiscard={canEdit ? handleDiscardPendingPlayer : undefined}
                requireJerseyNumbers={settings?.requireJerseyNumbers}
            />
        </div>
    );

    return (
        <Layout>
            <div className="w-full">
                {isAdminMode && (
                    <div className="mb-6">
                        <Link to={`/${location.pathname.split('/')[1]}/admin/teams`} className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors">
                            <ArrowLeft className="w-5 h-5" />
                            <span>Volver a Equipos</span>
                        </Link>
                    </div>
                )}

                {isPublicMode && (
                    <div className="mb-6">
                        <Link to={`/${location.pathname.split('/')[1]}`} className="inline-flex items-center gap-2 text-slate-500 hover:text-blue-600 transition-colors">
                            <ArrowLeft className="w-5 h-5" />
                            <span>Volver a Tabla General</span>
                        </Link>
                    </div>
                )}

                {isTeamRepMode && !resolvedTeamId && !isLoading && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 mb-6 flex items-start gap-4 text-amber-900 shadow-sm">
                        <AlertCircle className="w-6 h-6 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-bold text-base text-amber-900">No tienes un equipo asignado</h3>
                            <p className="text-sm text-amber-700 mt-1">
                                Tu cuenta de usuario no tiene un equipo vinculado en la plataforma. Por favor comunícate con el administrador de la liga para que enlace tu equipo a tu cuenta.
                            </p>
                        </div>
                    </div>
                )}

                {/* Header Actions */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-5">
                        <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-slate-950 border border-slate-800 p-3 shadow-xl ring-4 ring-slate-100 flex items-center justify-center overflow-hidden shrink-0 relative">
                            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(255,255,255,0.15)_0%,_transparent_70%)] pointer-events-none" />
                            <SecureImage
                                srcKey={teamLogo}
                                fallbackSrc={`https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(teamName)}`}
                                alt={teamName}
                                className="w-full h-full object-contain filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)] relative z-10"
                            />
                        </div>
                        <div>
                            <h1 className="text-3xl font-black text-slate-900 tracking-tight">{teamName}</h1>
                            <p className="text-sm font-semibold text-slate-500 mt-0.5">
                                {isAdminMode ? 'Gestión de Plantilla (Admin)' : isTeamRepMode ? 'Mi Plantilla' : 'Plantilla Oficial'}
                            </p>
                        </div>
                    </div>
                    {canEdit && (
                        <div className="flex items-center flex-wrap justify-end gap-3">
                            {isAdminMode && (
                                <div className="relative" ref={credentialsMenuRef}>
                                    {/* Single button — opens dropdown only */}
                                    <button
                                        onClick={() => setIsCredentialsMenuOpen(v => !v)}
                                        disabled={isGeneratingPdf}
                                        className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-medium rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm shadow-sm"
                                        aria-label="Opciones de credenciales"
                                    >
                                        {isGeneratingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                                        <span className="hidden sm:inline">{isGeneratingPdf ? 'Generando...' : 'Credenciales'}</span>
                                        <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${isCredentialsMenuOpen ? 'rotate-180' : ''}`} />
                                    </button>

                                    {/* Dropdown Menu */}
                                    {isCredentialsMenuOpen && (
                                        <>
                                            {/* backdrop */}
                                            <div className="fixed inset-0 z-10" onClick={() => setIsCredentialsMenuOpen(false)} />
                                            <div className="absolute right-0 mt-1.5 w-56 bg-white border border-slate-200 rounded-xl shadow-xl z-20 overflow-hidden">
                                                <button
                                                    onClick={() => { handleDownloadCredentials(); setIsCredentialsMenuOpen(false); }}
                                                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
                                                >
                                                    <Printer className="w-4 h-4 text-slate-400 shrink-0" />
                                                    <span className="font-medium whitespace-nowrap">Todos los activos</span>
                                                </button>
                                                <div className="h-px bg-slate-100 mx-3" />
                                                <button
                                                    onClick={handleEnterSelectionMode}
                                                    className="w-full flex items-center gap-3 px-4 py-3 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 transition-colors"
                                                >
                                                    <FileCheck2 className="w-4 h-4 text-blue-400 shrink-0" />
                                                    <span className="font-medium whitespace-nowrap">Seleccionar jugadores</span>
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                            <button
                                onClick={() => {
                                    if (activePlayersCount >= maxActivePlayers) {
                                        showToast(isTeamRepRestricted ? REP_LIMIT_MSG : `El equipo ya alcanzó el límite máximo de ${maxActivePlayers} jugadores activos. Debes dar de baja a un jugador antes de importar más.`, 'error');
                                        return;
                                    }
                                    setIsMassUploadModalOpen(true);
                                }}
                                className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-300 hover:border-blue-400 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-medium rounded-lg transition-all"
                            >
                                <Upload className="w-4 h-4" />
                                <span className="hidden sm:inline">Carga Masiva</span>
                            </button>
                            <button
                                onClick={() => {
                                    if (activePlayersCount >= maxActivePlayers) {
                                        showToast(isTeamRepRestricted ? REP_LIMIT_MSG : `El equipo ya alcanzó el límite máximo de ${maxActivePlayers} jugadores activos. Debes dar de baja a un jugador antes de registrar otro.`, 'error');
                                        return;
                                    }
                                    setIsAddModalOpen(true);
                                }}
                                className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg shadow-lg shadow-blue-500/20 transition-all transform hover:scale-[1.02]"
                            >
                                <Plus className="w-5 h-5" />
                                Agregar Jugador
                            </button>
                        </div>
                    )}
                </div>

                {noActiveSeason ? (
                    <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm px-6 pt-4 pb-8 sm:pt-6 sm:pb-10 text-center max-w-xl mx-auto my-6 overflow-hidden">
                        <div className="mx-auto w-56 h-48 sm:w-64 sm:h-52 flex items-center justify-center overflow-hidden mb-1">
                            <img
                                src="/empty-no-season.jpg"
                                alt="Balón de fútbol ponchado"
                                className="w-full h-full object-contain scale-[1.55] mix-blend-multiply select-none"
                            />
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold mb-3">
                            <Clock className="w-3.5 h-3.5" />
                            Torneo pendiente de creación
                        </span>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                            {isAdminMode
                                ? 'Aún no hay un torneo activo'
                                : 'Aún no hay un torneo creado para tu equipo'}
                        </h2>
                        <p className="text-sm sm:text-base text-slate-500 mt-2.5 leading-relaxed max-w-md mx-auto">
                            {isAdminMode
                                ? 'Debes crear e iniciar un torneo antes de registrar o gestionar jugadores en la plantilla de este equipo.'
                                : 'Tus credenciales ya están listas, pero el administrador de la liga todavía no ha creado o iniciado el torneo. Contáctalo para que te avise cuando ya puedas registrar a tus jugadores.'}
                        </p>
                        {isAdminMode ? (
                            <Link
                                to={`/${location.pathname.split('/')[1] || 'ligaNuestroDeporte'}/admin/seasons`}
                                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-all shadow-sm"
                            >
                                Ir a Torneos
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={() => {
                                    const leagueSlug = location.pathname.split('/')[1] || 'ligaNuestroDeporte';
                                    localStorage.clear();
                                    sessionStorage.clear();
                                    window.location.replace(`/${leagueSlug}/login`);
                                }}
                                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition-all shadow-sm"
                            >
                                <LogOut className="w-4 h-4" />
                                Cerrar sesión
                            </button>
                        )}
                    </div>
                ) : (
                <>
                {/* Banner de alerta de límite alcanzado para delegados en Metepec */}
                {isTeamRepRestricted && activePlayersCount >= 20 && (
                    <div className="mb-6 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-3 text-amber-800 dark:text-amber-300 shadow-sm animate-fadeIn">
                        <AlertCircle className="w-5 h-5 flex-shrink-0 text-amber-600" />
                        <span className="text-sm font-medium">
                            {REP_LIMIT_MSG}
                        </span>
                    </div>
                )}

                {/* Combined Overview Widget */}
                {/* Integrates both Roster Stats and Rep Info */}
                <TeamOverviewWidget
                    activeCount={activePlayersCount}
                    inactiveCount={inactivePlayersCount}
                    maxCount={maxActivePlayers}
                    representative={teamRep}
                />

                {/* Search Toolbar */}
                {players.length > 0 && (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-3 mb-8">
                        <div className="relative w-full">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                            <input
                                type="text"
                                placeholder="Buscar jugador por nombre..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-10 pr-9 py-2 bg-slate-50 text-slate-900 font-medium placeholder:text-slate-400 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400 text-sm transition-all"
                            />
                            {searchTerm && (
                                <button
                                    onClick={() => setSearchTerm('')}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-700 bg-slate-200/60 rounded-full w-4 h-4 flex items-center justify-center font-bold"
                                    title="Limpiar búsqueda"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    </div>
                )}

                {/* Selection Mode Banner */}
                {isSelectionMode && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 px-4 py-3 bg-blue-50 border border-blue-200 rounded-xl shadow-sm">
                        <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-md bg-blue-600 flex items-center justify-center shrink-0">
                                <FileCheck2 className="w-3.5 h-3.5 text-white" />
                            </div>
                            <p className="text-sm font-semibold text-blue-800">
                                {selectedPlayerIds.size === 0
                                    ? 'Selecciona los jugadores para imprimir'
                                    : `${selectedPlayerIds.size} ${selectedPlayerIds.size === 1 ? 'jugador seleccionado' : 'jugadores seleccionados'}`
                                }
                            </p>
                        </div>
                        <div className="flex items-center gap-2 self-end sm:self-auto">
                            <button
                                onClick={handleCancelSelectionMode}
                                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-slate-200"
                            >
                                <X className="w-3.5 h-3.5" />
                                Cancelar
                            </button>
                            <button
                                onClick={handleGenerateSelectedPdf}
                                disabled={selectedPlayerIds.size === 0 || isGeneratingPdf}
                                className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
                            >
                                {isGeneratingPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Printer className="w-3.5 h-3.5" />}
                                Generar PDF
                            </button>
                        </div>
                    </div>
                )}

                {/* Content Sections */}
                <div className="space-y-10">
                        {/* SECTION: ACTIVOS */}
                        <section>
                            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-200">
                                <div className="w-8 h-8 rounded-lg bg-green-100 text-green-700 flex items-center justify-center font-bold shrink-0">
                                    <CheckCircle2 className="w-5 h-5" />
                                </div>
                                <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">Jugadores Activos</h2>
                            </div>

                            {activeFilteredPlayers.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                                    {activeFilteredPlayers.map(player => (
                                        <div
                                            key={player.id}
                                            className="cursor-pointer"
                                            onClick={() => {
                                                // In selection mode, PlayerCard handles the click internally
                                                if (isSelectionMode) return;
                                                if (player.status === 'PENDING_VERIFICATION' && canEdit) {
                                                    setVerifyingPlayer(player);
                                                    setIsAddModalOpen(true);
                                                } else if (player.status !== 'PENDING_VERIFICATION') {
                                                    setSelectedPlayer({ ...player, teamName, teamLogo });
                                                }
                                            }}
                                        >
                                            <PlayerCard
                                                player={player}
                                                onToggleStatus={!isSelectionMode && canEdit && player.status !== 'PENDING_VERIFICATION' ? handleToggleStatus : undefined}
                                                onDiscard={!isSelectionMode && canEdit ? handleDiscardPendingPlayer : undefined}
                                                requireJerseyNumbers={settings?.requireJerseyNumbers}
                                                isSelected={isSelectionMode ? selectedPlayerIds.has(player.id) : undefined}
                                                onSelect={isSelectionMode ? handleTogglePlayerSelection : undefined}
                                            />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="py-8 text-center text-slate-400 bg-slate-50 rounded-xl border-dashed border-2 border-slate-200 text-sm">
                                    No hay jugadores activos.
                                </div>
                            )}
                        </section>

                        {/* SECTION: PENDIENTES */}
                        {pendingFilteredPlayers.length > 0 && (
                            <section className="pt-2">
                                <div className="flex items-center gap-3 mb-4 pb-3 border-b border-amber-200">
                                    <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center font-bold shrink-0">
                                        <Clock className="w-5 h-5" />
                                    </div>
                                    <h2 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">Pendientes de Verificación</h2>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                                    {pendingFilteredPlayers.map(renderPlayerCard)}
                                </div>
                            </section>
                        )}

                        {/* SECTION: INACTIVOS */}
                        {inactiveFilteredPlayers.length > 0 && (
                            <section className="pt-4">
                                <div className="flex items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-200">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center font-bold shrink-0">
                                            <UserX className="w-5 h-5" />
                                        </div>
                                        <h2 className="text-lg sm:text-xl font-black text-slate-700 tracking-tight">Jugadores Inactivos</h2>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setIsInactiveCollapsed(!isInactiveCollapsed)}
                                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 transition-colors self-start sm:self-auto px-3 py-1.5 rounded-lg hover:bg-slate-100"
                                    >
                                        {isInactiveCollapsed ? (
                                            <>
                                                <span>Mostrar inactivos</span>
                                                <ChevronDown className="w-4 h-4" />
                                            </>
                                        ) : (
                                            <>
                                                <span>Ocultar inactivos</span>
                                                <ChevronUp className="w-4 h-4" />
                                            </>
                                        )}
                                    </button>
                                </div>

                                {!isInactiveCollapsed && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                                        {inactiveFilteredPlayers.map(renderPlayerCard)}
                                    </div>
                                )}
                            </section>
                        )}

                        {/* Search Empty State: solo cuando hay jugadores en la plantilla pero la búsqueda no arroja coincidencias */}
                        {searchTerm.trim() !== '' && filteredPlayers.length === 0 && (
                            <div className="py-14 text-center text-slate-400 bg-slate-50 rounded-2xl border-dashed border-2 border-slate-200">
                                <p className="text-base font-semibold text-slate-700">No se encontraron jugadores que coincidan con la búsqueda</p>
                                <button
                                    onClick={() => setSearchTerm('')}
                                    className="mt-3 px-4 py-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-bold transition-colors"
                                >
                                    Limpiar búsqueda
                                </button>
                            </div>
                        )}
                    </div>
                </>
                )}

                {/* Add/Verify Player (Admin/Rep) */}
                {canEdit && (
                    <>
                        <AddPlayerModal
                            isOpen={isAddModalOpen}
                            onClose={() => {
                                setIsAddModalOpen(false);
                                setVerifyingPlayer(null);
                            }}
                            onSuccess={() => fetchRoster(false)}
                            onDiscard={canEdit ? handleDiscardPendingPlayer : undefined}
                            teamId={resolvedTeamId || teamId}
                            tenantId={settings?.tenantId}
                            requireJerseyNumbers={settings?.requireJerseyNumbers}
                            existingPlayer={verifyingPlayer}
                        />
                        <MassUploadPlayerModal
                            isOpen={isMassUploadModalOpen}
                            onClose={() => setIsMassUploadModalOpen(false)}
                            onSave={handleSaveMassUpload}
                            requireJerseyNumbers={settings?.requireJerseyNumbers}
                        />
                    </>
                )}

                {/* View Player (Public/All) */}
                <PlayerProfileModal
                    isOpen={!!selectedPlayer && selectedPlayer.status !== 'PENDING_VERIFICATION'}
                    onClose={() => setSelectedPlayer(null)}
                    player={selectedPlayer ? { ...selectedPlayer, teamLogo: selectedPlayer.teamLogo || teamLogo } as any : null}
                />

                {/* Reactivation Jersey Conflict Modal */}
                {reactivatingPlayer && (
                    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
                        <div
                            className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden relative animate-in zoom-in-95 duration-200 border border-slate-100"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {/* Modal Header */}
                            <div className="p-6 pb-4 border-b border-slate-100 flex items-start justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                                        <Shirt className="w-5 h-5" />
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-bold text-slate-800">Dorsal Ocupado</h3>
                                        <p className="text-xs text-slate-500">Reactivación de {reactivatingPlayer.name}</p>
                                    </div>
                                </div>
                                <button
                                    onClick={handleCancelReactivation}
                                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Modal Body */}
                            <form onSubmit={handleConfirmReactivateWithNewJersey} className="p-6 space-y-4">
                                <div className="p-3.5 bg-amber-50/80 rounded-xl border border-amber-200/80 text-xs text-amber-900 flex items-start gap-2.5">
                                    <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                                    <div className="leading-relaxed">
                                        {conflictJersey != null ? (
                                            <>
                                                El dorsal <strong className="font-bold font-mono">#{conflictJersey}</strong> que tenía este jugador ya está ocupado por <strong className="font-bold">{conflictActivePlayerName || 'otro jugador activo'}</strong>.
                                            </>
                                        ) : (
                                            <>El dorsal previo de este jugador se encuentra ocupado por otro jugador activo.</>
                                        )}
                                        <div className="mt-1 text-amber-800">
                                            Por favor, ingresa un número de dorsal que no esté ocupado para reactivarlo en la plantilla.
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                                        Nuevo Número de Dorsal
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="number"
                                            min="0"
                                            max="99"
                                            autoFocus
                                            value={newJerseyInput}
                                            onChange={(e) => {
                                                setNewJerseyInput(e.target.value);
                                                if (reactivationError) setReactivationError(null);
                                            }}
                                            placeholder="Ingresa otro dorsal (ej. 17)"
                                            className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-slate-900 font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm"
                                        />
                                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                                            #
                                        </span>
                                    </div>
                                </div>

                                {reactivationError && (
                                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2 text-xs text-red-700 animate-in fade-in duration-150">
                                        <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                                        <span className="font-medium leading-relaxed">{reactivationError}</span>
                                    </div>
                                )}

                                <div className="pt-2 flex items-center justify-end gap-3">
                                    <button
                                        type="button"
                                        onClick={handleCancelReactivation}
                                        disabled={isReactivatingSubmitting}
                                        className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={isReactivatingSubmitting}
                                        className="px-5 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-md shadow-blue-500/20 transition-all flex items-center gap-2"
                                    >
                                        {isReactivatingSubmitting ? (
                                            <>
                                                <Loader2 className="w-4 h-4 animate-spin" />
                                                <span>Verificando...</span>
                                            </>
                                        ) : (
                                            <span>Asignar y Reactivar</span>
                                        )}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
};

