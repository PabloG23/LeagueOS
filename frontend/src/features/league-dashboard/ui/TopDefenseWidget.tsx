import { Shield } from 'lucide-react';
import { useTenantSettings } from '@/shared/hooks/useTenantSettings';
import { cn } from '@/shared/lib/utils';

interface TopDefenseWidgetProps {
    data: {
        team: string;
        goalsAgainst: number;
    }[];
}

export const TopDefenseWidget = ({ data }: TopDefenseWidgetProps) => {
    const { settings } = useTenantSettings();
    const isMetepec = settings?.themeClass === 'theme-metepec' || settings?.tenantId === 'e39a6b17-5646-452d-929c-ca9a8dc4e44d';
    const isNuestroDeporte = settings?.themeClass === 'theme-nuestro-deporte' || settings?.tenantId === '11111111-1111-1111-1111-111111111111';

    // Sort data ascending by goals against (lower is better)
    const sortedData = [...data].sort((a, b) => a.goalsAgainst - b.goalsAgainst).slice(0, 5);
    const maxGoalsAgainst = Math.max(...sortedData.map(d => d.goalsAgainst), 1);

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
                "flex flex-col space-y-1.5 px-4 py-3.5 border-b",
                isMetepec
                    ? "bg-[#070B09]/95 border-[#C9A54A]/25"
                    : isNuestroDeporte ? "bg-[#060B1A]/80 border-blue-900/30" : "bg-slate-50/50 border-slate-100"
            )}>
                <h3 className={cn(
                    "tracking-tight font-bold flex items-center gap-2",
                    isMetepec || isNuestroDeporte
                        ? "font-['Bebas_Neue'] tracking-wider text-xl text-white"
                        : "text-lg"
                )}>
                    <Shield className={cn(
                        "w-5 h-5",
                        isMetepec ? "text-[#C9A54A]" : isNuestroDeporte ? "text-emerald-400" : "text-green-500"
                    )} />
                    Mejor Defensiva
                </h3>
            </div>
            <div className="p-5 flex-1">
                <div className="space-y-4">
                    {sortedData.map((item, index) => (
                        <div key={item.team} className="space-y-1.5">
                            <div className="flex items-center justify-between text-sm">
                                <div className="flex items-center gap-3">
                                    <span className={cn(
                                        "font-mono font-bold w-5 text-center shrink-0",
                                        isMetepec
                                            ? index === 0
                                                ? "rounded-md bg-[#C9A54A] text-[#0E1210] text-xs py-0.5 font-black"
                                                : "text-slate-400 text-xs"
                                            : isNuestroDeporte ? "text-slate-500 w-4" : "text-muted-foreground w-4"
                                    )}>
                                        {index + 1}
                                    </span>
                                    <span className={cn(
                                        "font-semibold",
                                        isMetepec
                                            ? index === 0 ? "text-white font-bold" : "text-slate-200"
                                            : isNuestroDeporte ? "text-slate-200" : "text-slate-700"
                                    )}>
                                        {item.team}
                                    </span>
                                </div>
                                <span className={cn(
                                    "font-black",
                                    isMetepec
                                        ? cn(
                                            "px-2 py-0.5 rounded-md text-xs border",
                                            index === 0
                                                ? "bg-[#C9A54A]/20 text-[#C9A54A] border-[#C9A54A]/45"
                                                : "bg-[#1C261F] text-[#93C572] border-[#93C572]/30"
                                        )
                                        : isNuestroDeporte ? "text-emerald-400" : "text-primary"
                                )}>
                                    {item.goalsAgainst}
                                </span>
                            </div>
                            <div className={cn(
                                "h-2 w-full rounded-full overflow-hidden",
                                isMetepec ? "bg-[#1C261F]" : isNuestroDeporte ? "bg-blue-950/60" : "bg-slate-100"
                            )}>
                                <div
                                    className={cn(
                                        "h-full rounded-full transition-all duration-500",
                                        isMetepec
                                            ? index === 0
                                                ? "bg-gradient-to-r from-[#C9A54A] to-[#93C572]"
                                                : "bg-gradient-to-r from-[#93C572]/60 to-[#93C572]"
                                            : isNuestroDeporte ? "bg-gradient-to-r from-emerald-600 to-emerald-400" : "bg-green-500"
                                    )}
                                    style={{ width: `${(item.goalsAgainst / maxGoalsAgainst) * 100}%` }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};
