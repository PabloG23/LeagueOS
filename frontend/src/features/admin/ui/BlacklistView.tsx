import { useEffect, useMemo, useState } from 'react';
import {
    Ban,
    Plus,
    Search,
    Edit2,
    Trash2,
    Loader2,
    ShieldOff,
    X,
} from 'lucide-react';
import {
    leagueApi,
    BanType,
    PlayerLeagueBanDTO,
    PlayerLeagueBanRequest,
} from '@/shared/api/league-api';
import { useTenantSettings } from '@/features/tenant/context/TenantSettingsContext';
import { useToast } from '@/shared/components/ui/ToastContext';

const formatDate = (iso?: string | null) => {
    if (!iso) return '—';
    const [year, month, day] = iso.slice(0, 10).split('-');
    if (!year || !month || !day) return iso;
    return `${day}/${month}/${year}`;
};

const addYearsPreview = (startsAt: string, years: number) => {
    if (!startsAt || !years || years <= 0) return '';
    const date = new Date(`${startsAt}T00:00:00`);
    if (Number.isNaN(date.getTime())) return '';
    date.setFullYear(date.getFullYear() + years);
    return date.toISOString().slice(0, 10);
};

const getBanTypeLabel = (ban: PlayerLeagueBanDTO) => {
    if (ban.banType === 'PERMANENT') return 'De por vida';
    if (ban.banType === 'INDEFINITE') return 'Indefinido';
    if (ban.durationYears) {
        return `${ban.durationYears} ${ban.durationYears === 1 ? 'año' : 'años'}`;
    }
    return 'Temporal';
};

export const BlacklistView = () => {
    const { settings } = useTenantSettings();
    const { showToast } = useToast();
    const tenantId = settings.tenantId || '';

    const [bans, setBans] = useState<PlayerLeagueBanDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    // Form Modal state
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingBan, setEditingBan] = useState<PlayerLeagueBanDTO | null>(null);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState<PlayerLeagueBanRequest>({
        fullName: '',
        teamNameSnapshot: '',
        curp: '',
        sourceMatchday: '',
        banType: 'TEMPORARY',
        durationYears: 1,
        startsAt: new Date().toISOString().slice(0, 10),
        endsAt: '',
        reason: '',
    });

    // Lift modal state
    const [liftingBan, setLiftingBan] = useState<PlayerLeagueBanDTO | null>(null);
    const [liftReason, setLiftReason] = useState('');
    const [lifting, setLifting] = useState(false);

    const fetchBans = async () => {
        if (!tenantId) return;
        setLoading(true);
        try {
            const { data } = await leagueApi.getBlacklist(tenantId, 'ALL');
            setBans(Array.isArray(data) ? data : []);
        } catch (err: any) {
            const message = err?.response?.data?.message || 'No se pudo cargar la lista negra.';
            showToast(message, 'error');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBans();
    }, [tenantId]);

    const totalActive = useMemo(() => bans.filter(b => b.currentlyEnforced).length, [bans]);

    const filteredBans = useMemo(() => {
        const q = searchQuery.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        if (!q) return bans;
        return bans.filter(b => {
            const haystack = [b.fullName, b.teamNameSnapshot, b.reason, b.curp, b.sourceMatchday]
                .filter(Boolean)
                .join(' ')
                .toLowerCase()
                .normalize('NFD')
                .replace(/[\u0300-\u036f]/g, '');
            return haystack.includes(q);
        });
    }, [bans, searchQuery]);

    const openCreateModal = () => {
        setEditingBan(null);
        setForm({
            fullName: '',
            teamNameSnapshot: '',
            curp: '',
            sourceMatchday: '',
            banType: 'TEMPORARY',
            durationYears: 1,
            startsAt: new Date().toISOString().slice(0, 10),
            endsAt: '',
            reason: '',
        });
        setIsFormOpen(true);
    };

    const openEditModal = (ban: PlayerLeagueBanDTO) => {
        setEditingBan(ban);
        setForm({
            playerId: ban.playerId ?? undefined,
            personId: ban.personId ?? undefined,
            fullName: ban.fullName,
            teamNameSnapshot: ban.teamNameSnapshot ?? '',
            curp: ban.curp ?? '',
            sourceMatchday: ban.sourceMatchday ?? '',
            banType: ban.banType,
            durationYears: ban.durationYears ?? 1,
            startsAt: ban.startsAt,
            endsAt: ban.endsAt ?? '',
            reason: ban.reason ?? '',
        });
        setIsFormOpen(true);
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!tenantId) return;
        if (!form.fullName.trim()) {
            showToast('El nombre completo es obligatorio.', 'error');
            return;
        }
        setSaving(true);
        try {
            const payload: PlayerLeagueBanRequest = {
                ...form,
                fullName: form.fullName.trim(),
                teamNameSnapshot: form.teamNameSnapshot?.trim() || null,
                curp: form.curp?.trim().toUpperCase() || null,
                sourceMatchday: form.sourceMatchday?.trim() || null,
                reason: form.reason?.trim() || null,
                durationYears: form.banType === 'TEMPORARY' ? Number(form.durationYears) || null : null,
                endsAt:
                    form.banType === 'TEMPORARY'
                        ? (form.endsAt || addYearsPreview(form.startsAt, Number(form.durationYears) || 0) || null)
                        : null,
            };

            if (editingBan) {
                await leagueApi.updateLeagueBan(tenantId, editingBan.id, payload);
                showToast('Veto actualizado correctamente.', 'success');
            } else {
                await leagueApi.createLeagueBan(tenantId, payload);
                showToast('Jugador agregado a la lista negra.', 'success');
            }
            setIsFormOpen(false);
            await fetchBans();
        } catch (err: any) {
            const message = err?.response?.data?.message || 'Error al guardar el registro.';
            showToast(message, 'error');
        } finally {
            setSaving(false);
        }
    };

    const handleLiftConfirm = async () => {
        if (!tenantId || !liftingBan) return;
        setLifting(true);
        try {
            await leagueApi.liftLeagueBan(tenantId, liftingBan.id, liftReason.trim() || undefined);
            showToast(`Veto levantado para ${liftingBan.fullName}.`, 'success');
            setLiftingBan(null);
            setLiftReason('');
            await fetchBans();
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'No se pudo levantar el veto.', 'error');
        } finally {
            setLifting(false);
        }
    };

    const handleDelete = async (ban: PlayerLeagueBanDTO) => {
        if (!tenantId) return;
        if (!window.confirm(`¿Eliminar definitivamente el registro de "${ban.fullName}"? (Si solo cumplió o se indultó, usa "Levantar veto").`)) {
            return;
        }
        try {
            await leagueApi.deleteLeagueBan(tenantId, ban.id);
            showToast('Registro eliminado.', 'success');
            await fetchBans();
        } catch (err: any) {
            showToast(err?.response?.data?.message || 'No se pudo eliminar el registro.', 'error');
        }
    };

    if (!settings.enableLeagueBlacklist) {
        return (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-xl mx-auto">
                <Ban className="w-10 h-10 text-slate-400 mx-auto mb-3" />
                <h2 className="text-lg font-bold text-slate-900">Lista Negra no habilitada</h2>
                <p className="text-sm text-slate-500 mt-1">
                    Esta función no está activada para {settings.name}.
                </p>
            </div>
        );
    }

    const previewEndDate =
        form.banType === 'TEMPORARY' && form.durationYears
            ? addYearsPreview(form.startsAt, Number(form.durationYears))
            : '';

    return (
        <div className="space-y-4 sm:space-y-6 w-full max-w-full">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-xl sm:text-2xl font-bold text-slate-900 flex items-center gap-2">
                            <Ban className="w-6 h-6 sm:w-7 sm:h-7 text-red-600 shrink-0" />
                            <span>Lista Negra de la Liga</span>
                        </h1>
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 border border-red-200 whitespace-nowrap">
                            {totalActive} {totalActive === 1 ? 'vigente' : 'vigentes'}
                        </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                        Control exclusivo de administración. Todo jugador vigente aquí será rechazado al intentar registrarse en cualquier equipo.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={openCreateModal}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-sm shadow-sm transition-colors shrink-0"
                >
                    <Plus className="w-4 h-4" />
                    Agregar a lista negra
                </button>
            </div>

            {/* Search (full width) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-3 sm:p-4">
                <div className="relative w-full">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder="Buscar por nombre, equipo o motivo..."
                        className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                    />
                </div>
            </div>

            {/* List / Table */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                {loading ? (
                    <div className="p-12 flex items-center justify-center text-slate-500 gap-2">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-sm font-medium">Cargando lista negra...</span>
                    </div>
                ) : filteredBans.length === 0 ? (
                    <div className="p-12 text-center text-slate-500">
                        <Ban className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                        <p className="text-sm font-medium">No hay registros que coincidan con la búsqueda.</p>
                    </div>
                ) : (
                    <>
                        {/* Mobile cards */}
                        <div className="divide-y divide-slate-100 md:hidden">
                            {filteredBans.map(ban => (
                                <div key={`m-${ban.id}`} className="p-4 space-y-2.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="font-bold text-slate-900 text-sm break-words">{ban.fullName}</p>
                                            {ban.curp && (
                                                <p className="text-[11px] font-mono text-slate-400">{ban.curp}</p>
                                            )}
                                            <p className="text-xs text-slate-500 mt-0.5">
                                                {ban.teamNameSnapshot || 'Sin equipo registrado'}
                                                {ban.sourceMatchday ? ` · ${ban.sourceMatchday}` : ''}
                                            </p>
                                        </div>
                                        {ban.status === 'LIFTED' ? (
                                            <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 shrink-0">
                                                Levantado
                                            </span>
                                        ) : ban.expired ? (
                                            <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 shrink-0">
                                                Cumplido
                                            </span>
                                        ) : (
                                            <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-600 text-white shrink-0">
                                                Vigente
                                            </span>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                                        <span
                                            className={`inline-flex px-2 py-0.5 rounded-full font-semibold ${
                                                ban.banType === 'PERMANENT'
                                                    ? 'bg-red-100 text-red-700'
                                                    : ban.banType === 'INDEFINITE'
                                                    ? 'bg-purple-100 text-purple-700'
                                                    : 'bg-amber-100 text-amber-800'
                                            }`}
                                        >
                                            {getBanTypeLabel(ban)}
                                        </span>
                                        <span>Inicio: {formatDate(ban.startsAt)}</span>
                                        <span className="text-slate-400">·</span>
                                        <span>Fin: {ban.endsAt ? formatDate(ban.endsAt) : 'Sin vencimiento'}</span>
                                    </div>

                                    {(ban.reason || ban.liftedReason) && (
                                        <div className="text-xs text-slate-600 bg-slate-50 rounded-lg px-2.5 py-2">
                                            {ban.reason && <p>{ban.reason}</p>}
                                            {ban.liftedReason && (
                                                <p className="text-emerald-700 mt-0.5">Levantado: {ban.liftedReason}</p>
                                            )}
                                        </div>
                                    )}

                                    <div className="flex items-center justify-end gap-1 pt-1">
                                        <button
                                            type="button"
                                            onClick={() => openEditModal(ban)}
                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
                                        >
                                            <Edit2 className="w-3.5 h-3.5" /> Editar
                                        </button>
                                        {ban.status === 'ACTIVE' && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setLiftingBan(ban);
                                                    setLiftReason('');
                                                }}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-colors"
                                            >
                                                <ShieldOff className="w-3.5 h-3.5" /> Levantar
                                            </button>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(ban)}
                                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                                            aria-label="Eliminar registro"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Desktop table */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 font-semibold">
                                    <tr>
                                        <th className="px-4 py-3">Jugador</th>
                                        <th className="px-4 py-3">Equipo origen</th>
                                        <th className="px-4 py-3">Sanción</th>
                                        <th className="px-4 py-3">Inicio / Fin</th>
                                        <th className="px-4 py-3">Motivo / Notas</th>
                                        <th className="px-4 py-3">Estado</th>
                                        <th className="px-4 py-3 text-right">Acciones</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {filteredBans.map(ban => (
                                        <tr key={ban.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="px-4 py-3 font-semibold text-slate-900">
                                                <div>{ban.fullName}</div>
                                                {ban.curp && (
                                                    <div className="text-[11px] font-mono text-slate-400">{ban.curp}</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3 text-slate-600">
                                                <div>{ban.teamNameSnapshot || '—'}</div>
                                                {ban.sourceMatchday && (
                                                    <div className="text-[11px] text-slate-400">{ban.sourceMatchday}</div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <span
                                                    className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                        ban.banType === 'PERMANENT'
                                                            ? 'bg-red-100 text-red-700'
                                                            : ban.banType === 'INDEFINITE'
                                                            ? 'bg-purple-100 text-purple-700'
                                                            : 'bg-amber-100 text-amber-800'
                                                    }`}
                                                >
                                                    {getBanTypeLabel(ban)}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                                                <div>Inicio: {formatDate(ban.startsAt)}</div>
                                                <div className="text-slate-400">
                                                    Fin: {ban.endsAt ? formatDate(ban.endsAt) : 'Sin vencimiento'}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-600 max-w-xs">
                                                <div className="line-clamp-2">{ban.reason || '—'}</div>
                                                {ban.liftedReason && (
                                                    <div className="text-[11px] text-emerald-700 mt-0.5">
                                                        Levantado: {ban.liftedReason}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                {ban.status === 'LIFTED' ? (
                                                    <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                                                        Levantado
                                                    </span>
                                                ) : ban.expired ? (
                                                    <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                                                        Cumplido
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-semibold bg-red-600 text-white">
                                                        Vigente
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => openEditModal(ban)}
                                                        title="Editar"
                                                        className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
                                                    >
                                                        <Edit2 className="w-4 h-4" />
                                                    </button>
                                                    {ban.status === 'ACTIVE' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setLiftingBan(ban);
                                                                setLiftReason('');
                                                            }}
                                                            title="Levantar veto"
                                                            className="p-2 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                                                        >
                                                            <ShieldOff className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(ban)}
                                                        title="Eliminar registro"
                                                        className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                                                    >
                                                        <Trash2 className="w-4 h-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}
            </div>

            {/* Create/Edit Modal */}
            {isFormOpen && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                            <h2 className="text-lg font-bold text-slate-900">
                                {editingBan ? 'Editar registro de lista negra' : 'Agregar jugador a lista negra'}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setIsFormOpen(false)}
                                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="p-6 space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Nombre completo *
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={form.fullName}
                                    onChange={e => setForm(prev => ({ ...prev, fullName: e.target.value }))}
                                    placeholder="Ej. Juan Carlos García"
                                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Equipo de origen
                                    </label>
                                    <input
                                        type="text"
                                        value={form.teamNameSnapshot ?? ''}
                                        onChange={e => setForm(prev => ({ ...prev, teamNameSnapshot: e.target.value }))}
                                        placeholder="Ej. San Salvador"
                                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Jornada (opcional)
                                    </label>
                                    <input
                                        type="text"
                                        value={form.sourceMatchday ?? ''}
                                        onChange={e => setForm(prev => ({ ...prev, sourceMatchday: e.target.value }))}
                                        placeholder="Ej. Fecha 18"
                                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Tipo de sanción *
                                    </label>
                                    <select
                                        value={form.banType}
                                        onChange={e => setForm(prev => ({ ...prev, banType: e.target.value as BanType }))}
                                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                                    >
                                        <option value="TEMPORARY">Temporal (años calendario)</option>
                                        <option value="PERMANENT">De por vida</option>
                                        <option value="INDEFINITE">Indefinido</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Fecha de inicio *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={form.startsAt}
                                        onChange={e => setForm(prev => ({ ...prev, startsAt: e.target.value }))}
                                        className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                                    />
                                </div>
                            </div>

                            {form.banType === 'TEMPORARY' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Años de castigo *
                                        </label>
                                        <input
                                            type="number"
                                            min={1}
                                            max={99}
                                            required
                                            value={form.durationYears ?? 1}
                                            onChange={e =>
                                                setForm(prev => ({
                                                    ...prev,
                                                    durationYears: Number(e.target.value),
                                                    endsAt: '',
                                                }))
                                            }
                                            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">
                                            Fin estimado
                                        </label>
                                        <input
                                            type="text"
                                            readOnly
                                            value={form.endsAt ? formatDate(form.endsAt) : formatDate(previewEndDate)}
                                            className="w-full px-3 py-2 text-sm rounded-xl border border-slate-200 bg-slate-50 text-slate-600"
                                        />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    CURP (opcional, mejora coincidencia exacta)
                                </label>
                                <input
                                    type="text"
                                    maxLength={18}
                                    value={form.curp ?? ''}
                                    onChange={e => setForm(prev => ({ ...prev, curp: e.target.value.toUpperCase() }))}
                                    placeholder="Opcional si no se cuenta con CURP"
                                    className="w-full px-3 py-2 text-sm font-mono uppercase rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Motivo / Observaciones
                                </label>
                                <textarea
                                    rows={3}
                                    value={form.reason ?? ''}
                                    onChange={e => setForm(prev => ({ ...prev, reason: e.target.value }))}
                                    placeholder="Ej. Por agredir al árbitro, Folio 050..."
                                    className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setIsFormOpen(false)}
                                    className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-60"
                                >
                                    {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                                    {editingBan ? 'Guardar cambios' : 'Registrar veto'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Lift Ban Modal */}
            {liftingBan && (
                <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                                <ShieldOff className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="text-base font-bold text-slate-900">Levantar veto</h3>
                                <p className="text-xs text-slate-500">{liftingBan.fullName}</p>
                            </div>
                        </div>
                        <p className="text-sm text-slate-600">
                            El registro se conservará en el historial como <strong>Levantado</strong> y el jugador podrá volver a ser registrado.
                        </p>
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Motivo (opcional)
                            </label>
                            <textarea
                                rows={2}
                                value={liftReason}
                                onChange={e => setLiftReason(e.target.value)}
                                placeholder="Ej. Cumplió sanción / Acuerdo de asamblea"
                                className="w-full px-3 py-2 text-sm rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setLiftingBan(null)}
                                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleLiftConfirm}
                                disabled={lifting}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
                            >
                                {lifting && <Loader2 className="w-4 h-4 animate-spin" />}
                                Confirmar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
