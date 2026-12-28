import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { PlayerYellowCardsDTO } from '@/shared/api/league-api';
import { useTenantSettings } from '@/shared/hooks/useTenantSettings';
import { cn } from '@/shared/lib/utils';

interface TopYellowCardsWidgetProps {
    data: PlayerYellowCardsDTO[];
    loading?: boolean;
}

export const TopYellowCardsWidget = ({ data = [], loading = false }: TopYellowCardsWidgetProps) => {
    const { settings } = useTenantSettings();
    const isMetepec = settings?.themeClass === 'theme-metepec' || settings?.tenantId === 'e39a6b17-5646-452d-929c-ca9a8dc4e44d';
    const isNuestroDeporte = settings?.themeClass === 'theme-nuestro-deporte' || settings?.tenantId === '11111111-1111-1111-1111-111111111111';

    const topList = data.slice(0, 5);

    return (
        <div className={cn(
            "rounded-2xl border shadow-xl h-full flex flex-col transition-colors duration-300 overflow-hidden",
            isMetepec
                ? "border-[#C9A54A]/35 bg-[#0B100D] text-white shadow-black/60"
                : isNuestroDeporte
                    ? "border-blue-900/30 bg-[#0A1224] text-white shadow-blue-950/40"
                    : "border-slate-200 bg-white text-slate-900 shadow-slate-200/40"
        )}>
            <div className={cn(
                "flex items-center justify-between gap-2 px-4 py-3.5 border-b",
                isMetepec
                    ? "bg-[#070B09]/95 border-[#C9A54A]/25"
                    : isNuestroDeporte
                        ? "bg-[#060B1A]/80 border-blue-900/30"
                        : "bg-slate-50/50 border-slate-100"
            )}>
                <h3 className={cn(
                    "tracking-tight font-bold flex items-center gap-2",
                    isMetepec || isNuestroDeporte
                        ? "font-['Bebas_Neue'] tracking-wider text-xl text-white"
                        : "text-lg text-slate-800"
                )}>
                    {/* Tarjeta Amarilla Visual */}
                    <div className={cn(
                        "w-3.5 h-4.5 rounded-sm shadow-sm border inline-block mr-1",
                        isMetepec
                            ? "bg-[#C9A54A] border-[#C9A54A]/60"
                            : "bg-amber-400 border-amber-500/40"
                    )} />
                    Tarjetas Amarillas
                </h3>
                <span className={cn(
                    "text-[11px] font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0",
                    isMetepec
                        ? "bg-[#C9A54A]/15 text-[#C9A54A] border border-[#C9A54A]/40"
                        : "bg-amber-100 text-amber-800"
                )}>
                    5 = Suspensión
                </span>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between">
                {loading ? (
                    <div className={cn("py-8 text-center text-sm", isMetepec ? "text-slate-400" : "text-slate-400")}>
                        Cargando amonestaciones...
                    </div>
                ) : topList.length === 0 ? (
                    <div className="py-8 text-center flex flex-col items-center justify-center">
                        {isMetepec && (
                            <div className="w-12 h-12 rounded-full flex items-center justify-center mb-3 bg-[#C9A54A]/10 text-[#C9A54A] border border-[#C9A54A]/35">
                                <AlertTriangle className="w-6 h-6 opacity-70" />
                            </div>
                        )}
                        <p className={cn("text-sm font-medium", isMetepec ? "text-slate-300 text-xs font-bold" : "text-slate-400")}>
                            Sin tarjetas amarillas registradas.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-2">
                        {topList.map((item, index) => {
                            const playerName = item.playerName || item.name || '';
                            const teamName = item.teamName || item.team || '';
                            const count = item.yellowCards ?? item.redCards ?? 0;
                            const matchesSuspended = item.matchesSuspended ?? 0;
                            const cycleCount = count % 5 === 0 && count > 0 ? 5 : count % 5;
                            const isAtLimit = cycleCount >= 4;

                            return (
                                <div key={item.playerId || item.id || index} className={cn(
                                    "flex items-center justify-between text-sm py-2 border-b last:border-none",
                                    isMetepec ? "border-[#93C572]/15" : "border-slate-100"
                                )}>
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <span className={cn(
                                            "font-mono font-bold w-5 text-xs shrink-0 text-center",
                                            isMetepec
                                                ? index === 0
                                                    ? "rounded-md bg-[#C9A54A] text-[#0E1210] py-0.5 font-black"
                                                    : "text-slate-400"
                                                : isNuestroDeporte ? "text-slate-500 w-4" : "text-slate-400 w-4"
                                        )}>
                                            {index + 1}
                                        </span>
                                        <div className="min-w-0">
                                            <div className={cn(
                                                "font-bold text-sm truncate",
                                                isMetepec || isNuestroDeporte ? "text-slate-200" : "text-slate-800"
                                            )}>
                                                {playerName}
                                            </div>
                                            <div className={cn(
                                                "text-[11px] truncate",
                                                isMetepec || isNuestroDeporte ? "text-slate-400" : "text-slate-500"
                                            )}>
                                                {teamName}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 shrink-0">
                                        {matchesSuspended > 0 && (
                                            <span className={cn(
                                                "inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded",
                                                isMetepec
                                                    ? "bg-rose-500/15 text-rose-300 border border-rose-500/35"
                                                    : "bg-rose-100 text-rose-700"
                                            )}>
                                                <ShieldAlert className="w-3 h-3" /> Suspendido
                                            </span>
                                        )}
                                        <span className={cn(
                                            "font-black text-sm px-2 py-0.5 rounded-lg border",
                                            isMetepec
                                                ? isAtLimit
                                                    ? "bg-[#C9A54A]/20 text-[#C9A54A] border-[#C9A54A]/45"
                                                    : "bg-[#1C261F] text-[#93C572] border-[#93C572]/30"
                                                : isAtLimit
                                                    ? "bg-amber-100 text-amber-900 border-amber-300"
                                                    : "bg-slate-100 text-slate-800 border-slate-200"
                                        )}>
                                            {count} 🟨
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};
