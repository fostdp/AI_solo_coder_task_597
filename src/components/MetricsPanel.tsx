import { Activity, CircleDot, Hexagon, FlaskConical, TrendingDown } from 'lucide-react';
import useSimulationStore from '../store/useSimulationStore';

export default function MetricsPanel() {
  const { metrics } = useSimulationStore();

  const getProgressColor = (value: number, inverse = false): string => {
    const v = inverse ? 100 - value : value;
    if (v > 70) return 'from-emerald-400 to-green-500';
    if (v > 40) return 'from-amber-400 to-orange-500';
    return 'from-red-400 to-rose-500';
  };

  return (
    <div className="w-80 bg-gradient-to-b from-slate-800 to-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-700/50">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="w-2 h-6 bg-emerald-500 rounded-full"></span>
        性能指标
      </h2>

      <div className="space-y-5">
        <MetricCard
          icon={<Activity className="text-blue-400" />}
          label="吸附容量"
          value={metrics.adsorptionCapacity}
          unit="%"
          trend="down"
          colorClass={getProgressColor(metrics.adsorptionCapacity)}
          description="相对初始容量"
        />

        <MetricCard
          icon={<CircleDot className="text-emerald-400" />}
          label="活性胺位点"
          value={metrics.activeSites}
          unit="%"
          trend="down"
          colorClass={getProgressColor(metrics.activeSites)}
          description="剩余活性位点比例"
        />

        <MetricCard
          icon={<Hexagon className="text-amber-400" />}
          label="孔堵塞率"
          value={metrics.poreBlockage}
          unit="%"
          trend="up"
          inverse
          colorClass={getProgressColor(metrics.poreBlockage, true)}
          description="孔隙被堵塞比例"
        />

        <MetricCard
          icon={<FlaskConical className="text-purple-400" />}
          label="尿素生成量"
          value={metrics.ureaFormation}
          unit="mg/g"
          colorClass="from-purple-400 to-indigo-500"
          description="累计生成副产物"
          showProgress={false}
          decimals={2}
        />
      </div>

      <div className="mt-6 p-4 bg-gradient-to-br from-blue-500/10 to-indigo-500/10 rounded-xl border border-blue-500/20">
        <div className="flex items-center gap-2 mb-2">
          <TrendingDown size={16} className="text-blue-400" />
          <span className="text-blue-300 text-sm font-medium">失活分析</span>
        </div>
        <p className="text-slate-400 text-xs leading-relaxed">
          高湿度和高 CO₂ 浓度会加速胺基吸附剂的尿素形成，导致活性位点失活和孔道堵塞，
          最终降低吸附容量。
        </p>
      </div>
    </div>
  );
}

interface MetricCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  unit: string;
  trend?: 'up' | 'down';
  inverse?: boolean;
  colorClass: string;
  description: string;
  showProgress?: boolean;
  decimals?: number;
}

function MetricCard({
  icon,
  label,
  value,
  unit,
  trend,
  inverse = false,
  colorClass,
  description,
  showProgress = true,
  decimals = 1
}: MetricCardProps) {
  const displayValue = value.toFixed(decimals);

  return (
    <div className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/30 hover:border-slate-500/50 transition-all duration-300">
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {icon}
          <span className="text-slate-300 text-sm font-medium">{label}</span>
        </div>
        {trend && (
          <span className={`text-xs px-2 py-0.5 rounded-full ${
            trend === 'up' 
              ? 'bg-red-500/20 text-red-400' 
              : 'bg-emerald-500/20 text-emerald-400'
          }`}>
            {trend === 'up' ? '↑ 上升' : '↓ 下降'}
          </span>
        )}
      </div>

      <div className="flex items-baseline gap-2 mb-2">
        <span className={`text-3xl font-mono font-bold bg-gradient-to-r ${colorClass} bg-clip-text text-transparent`}>
          {displayValue}
        </span>
        <span className="text-slate-500 text-sm">{unit}</span>
      </div>

      {showProgress && (
        <div className="relative h-2 bg-slate-600/50 rounded-full overflow-hidden mb-2">
          <div
            className={`absolute inset-y-0 left-0 bg-gradient-to-r ${colorClass} rounded-full transition-all duration-500`}
            style={{ width: `${inverse ? 100 - value : value}%` }}
          />
        </div>
      )}

      <p className="text-slate-500 text-xs">{description}</p>
    </div>
  );
}
