import { Zap, Clock, Activity, CircleDot, Hexagon, FlaskConical, TrendingDown } from 'lucide-react';
import useSimulationStore from '../store/useSimulationStore';

export default function KineticsPanel() {
  const { kinetics } = useSimulationStore();

  const formatRemainingLife = (hours: number): string => {
    if (hours >= 9999) return '> 9999 h';
    if (hours >= 24) {
      const days = hours / 24;
      return `${days.toFixed(1)} 天`;
    }
    return `${hours.toFixed(1)} 小时`;
  };

  const getEfficiencyColor = (value: number): string => {
    if (value > 70) return 'from-emerald-400 to-green-500';
    if (value > 40) return 'from-amber-400 to-orange-500';
    return 'from-red-400 to-rose-500';
  };

  const getRateColor = (rate: number): string => {
    if (rate < 1) return 'text-emerald-400';
    if (rate < 5) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <div className="w-80 bg-gradient-to-b from-slate-800 to-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-700/50 mt-6">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="w-2 h-6 bg-cyan-500 rounded-full"></span>
        失活动力学
      </h2>

      <div className="space-y-4">
        <KineticsCard
          icon={<Zap className="text-cyan-400" />}
          label="胺基效率"
          value={kinetics.amineEfficiency.toFixed(1)}
          unit="%"
          colorClass={getEfficiencyColor(kinetics.amineEfficiency)}
          description="综合活性位点与孔可及性"
          showProgress
          progressValue={kinetics.amineEfficiency}
        />

        <div className="grid grid-cols-2 gap-3">
          <MiniKineticsCard
            icon={<TrendingDown size={14} />}
            label="失活速率"
            value={kinetics.deactivationRatePerHour.toFixed(2)}
            unit="%/h"
            valueColor={getRateColor(kinetics.deactivationRatePerHour)}
          />
          <MiniKineticsCard
            icon={<Clock size={14} />}
            label="剩余寿命"
            value={formatRemainingLife(kinetics.estimatedRemainingLife)}
            unit=""
            valueColor="text-blue-400"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <MiniKineticsCard
            icon={<CircleDot size={14} />}
            label="活性位点比"
            value={kinetics.activeSiteRatio.toFixed(1)}
            unit="%"
            valueColor="text-emerald-400"
          />
          <MiniKineticsCard
            icon={<Hexagon size={14} />}
            label="孔可及性"
            value={kinetics.poreAccessibility.toFixed(1)}
            unit="%"
            valueColor="text-purple-400"
          />
        </div>

        <KineticsCard
          icon={<FlaskConical className="text-pink-400" />}
          label="尿素生成速率"
          value={kinetics.ureaFormationRate.toFixed(3)}
          unit="mg/g·h"
          colorClass="from-pink-400 to-rose-500"
          description="当前工况下的生成速率"
          showProgress={false}
        />
      </div>

      <div className="mt-6 p-4 bg-gradient-to-br from-cyan-500/10 to-blue-500/10 rounded-xl border border-cyan-500/20">
        <div className="flex items-center gap-2 mb-2">
          <Activity size={16} className="text-cyan-400" />
          <span className="text-cyan-300 text-sm font-medium">寿命评估</span>
        </div>
        <p className="text-slate-400 text-xs leading-relaxed">
          基于当前失活速率估算。实际寿命受工况波动影响，建议定期保存快照进行趋势分析。
        </p>
      </div>
    </div>
  );
}

interface KineticsCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  colorClass: string;
  description: string;
  showProgress: boolean;
  progressValue?: number;
}

function KineticsCard({
  icon,
  label,
  value,
  unit,
  colorClass,
  description,
  showProgress,
  progressValue = 0
}: KineticsCardProps) {
  return (
    <div className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/30">
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-slate-300 text-sm font-medium">{label}</span>
        </div>
      </div>

      <div className="flex items-baseline gap-2 mb-2">
        <span className={`text-2xl font-mono font-bold bg-gradient-to-r ${colorClass} bg-clip-text text-transparent`}>
          {value}
        </span>
        <span className="text-slate-500 text-sm">{unit}</span>
      </div>

      {showProgress && (
        <div className="relative h-2 bg-slate-600/50 rounded-full overflow-hidden mb-2">
          <div
            className={`absolute inset-y-0 left-0 bg-gradient-to-r ${colorClass} rounded-full transition-all duration-500`}
            style={{ width: `${progressValue}%` }}
          />
        </div>
      )}

      <p className="text-slate-500 text-xs">{description}</p>
    </div>
  );
}

interface MiniKineticsCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  unit: string;
  valueColor: string;
}

function MiniKineticsCard({ icon, label, value, unit, valueColor }: MiniKineticsCardProps) {
  return (
    <div className="bg-slate-700/30 rounded-xl p-3 border border-slate-600/30">
      <div className="flex items-center gap-1.5 text-slate-400 mb-1.5">
        {icon}
        <span className="text-xs">{label}</span>
      </div>
      <div className="flex items-baseline gap-1">
        <span className={`font-mono font-bold text-sm ${valueColor}`}>
          {value}
        </span>
        <span className="text-slate-500 text-xs">{unit}</span>
      </div>
    </div>
  );
}
