import { FlaskConical, Hexagon, Flame, TrendingUp, Activity } from 'lucide-react';
import useSimulationStore from '../store/useSimulationStore';
import { CHANNEL_PARAMS } from '../utils/simulationEngine';

export default function DeactivationChannels() {
  const { channels, channelRates, diffusionState } = useSimulationStore();

  return (
    <div className="w-80 bg-gradient-to-b from-slate-800 to-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-700/50 mt-6">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="w-2 h-6 bg-rose-500 rounded-full"></span>
        失活通道
      </h2>

      <div className="space-y-4">
        <ChannelCard
          icon={<FlaskConical size={20} className="text-amber-400" />}
          title="尿素形成"
          description="胺-CO2-H2O副反应"
          cumulative={channels.ureaFormation}
          rate={channelRates?.ureaFormation.rate || 0}
          contribution={channelRates?.ureaFormation.contribution || 0}
          color="amber"
          rateConstant={CHANNEL_PARAMS.ureaFormation.rateConstant}
        />

        <ChannelCard
          icon={<Hexagon size={20} className="text-orange-400" />}
          title="孔道堵塞"
          description="副产物沉积"
          cumulative={channels.poreBlockage}
          rate={channelRates?.poreBlockage.rate || 0}
          contribution={channelRates?.poreBlockage.contribution || 0}
          color="orange"
          rateConstant={CHANNEL_PARAMS.poreBlockage.rateConstant}
        />

        <ChannelCard
          icon={<Flame size={20} className="text-rose-400" />}
          title="胺基氧化"
          description="氧化降解"
          cumulative={channels.amineOxidation}
          rate={channelRates?.amineOxidation.rate || 0}
          contribution={channelRates?.amineOxidation.contribution || 0}
          color="rose"
          rateConstant={CHANNEL_PARAMS.amineOxidation.rateConstant}
        />
      </div>

      {diffusionState && (
        <div className="mt-6 p-4 bg-gradient-to-br from-blue-500/10 to-cyan-500/10 rounded-xl border border-blue-500/20">
          <div className="flex items-center gap-2 mb-3">
            <Activity size={16} className="text-blue-400" />
            <span className="text-blue-300 text-sm font-medium">孔内扩散状态</span>
          </div>
          
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-slate-800/50 rounded-lg p-2">
              <div className="text-slate-500 text-xs mb-1">表面浓度</div>
              <div className="text-cyan-400 font-mono text-sm font-bold">
                {diffusionState.surfaceConcentration.toFixed(4)}
              </div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-2">
              <div className="text-slate-500 text-xs mb-1">浓度梯度</div>
              <div className="text-blue-400 font-mono text-sm font-bold">
                {diffusionState.concentrationGradient.toFixed(4)}
              </div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-2">
              <div className="text-slate-500 text-xs mb-1">有效扩散率</div>
              <div className="text-purple-400 font-mono text-sm font-bold">
                {diffusionState.effectiveDiffusivity.toFixed(5)}
              </div>
            </div>
            <div className="bg-slate-800/50 rounded-lg p-2">
              <div className="text-slate-500 text-xs mb-1">Thiele模数</div>
              <div className="text-pink-400 font-mono text-sm font-bold">
                {calculateThieleModulus(diffusionState).toFixed(3)}
              </div>
            </div>
          </div>

          <div className="mt-3">
            <div className="text-slate-500 text-xs mb-1">径向浓度分布</div>
            <div className="flex items-end gap-0.5 h-16 bg-slate-800/30 rounded-lg p-2">
              {diffusionState.radialConcentration.map((c, i) => (
                <div
                  key={i}
                  className="flex-1 bg-gradient-to-t from-cyan-500 to-blue-400 rounded-t transition-all duration-300"
                  style={{ height: `${Math.max(5, c * 100)}%` }}
                  title={`r=${i}: ${c.toFixed(3)}`}
                />
              ))}
            </div>
            <div className="flex justify-between text-slate-600 text-[10px] mt-1">
              <span>中心</span>
              <span>表面</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

interface ChannelCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  cumulative: number;
  rate: number;
  contribution: number;
  color: 'amber' | 'orange' | 'rose';
  rateConstant: number;
}

function ChannelCard({ 
  icon, 
  title, 
  description, 
  cumulative, 
  rate, 
  contribution, 
  color 
}: ChannelCardProps) {
  const colorClasses = {
    amber: 'from-amber-500 to-yellow-500',
    orange: 'from-orange-500 to-amber-500',
    rose: 'from-rose-500 to-pink-500'
  };

  const bgClasses = {
    amber: 'bg-amber-500/10 border-amber-500/30',
    orange: 'bg-orange-500/10 border-orange-500/30',
    rose: 'bg-rose-500/10 border-rose-500/30'
  };

  const textClasses = {
    amber: 'text-amber-400',
    orange: 'text-orange-400',
    rose: 'text-rose-400'
  };

  return (
    <div className={`rounded-xl p-4 border ${bgClasses[color]}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          {icon}
          <div>
            <h3 className={`font-semibold ${textClasses[color]}`}>{title}</h3>
            <p className="text-slate-500 text-xs">{description}</p>
          </div>
        </div>
        {contribution > 0 && (
          <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-800/50`}>
            <TrendingUp size={12} className={textClasses[color]} />
            <span className={`text-xs font-mono ${textClasses[color]}`}>
              {contribution.toFixed(0)}%
            </span>
          </div>
        )}
      </div>

      <div className="flex items-baseline gap-3 mb-3">
        <div>
          <div className="text-slate-500 text-[10px]">累积损伤</div>
          <div className={`text-2xl font-mono font-bold bg-gradient-to-r ${colorClasses[color]} bg-clip-text text-transparent`}>
            {cumulative.toFixed(1)}
          </div>
        </div>
        <div>
          <div className="text-slate-500 text-[10px]">瞬时速率</div>
          <div className={`font-mono text-sm ${textClasses[color]}`}>
            {(rate * 1000).toFixed(3)} ×10⁻³/s
          </div>
        </div>
      </div>

      <div className="relative h-2 bg-slate-700/50 rounded-full overflow-hidden">
        <div
          className={`absolute inset-y-0 left-0 bg-gradient-to-r ${colorClasses[color]} rounded-full transition-all duration-500`}
          style={{ width: `${Math.min(100, cumulative)}%` }}
        />
      </div>
    </div>
  );
}

function calculateThieleModulus(diffusionState: { surfaceConcentration: number; averageConcentration: number }): number {
  if (diffusionState.surfaceConcentration === 0) return 0;
  const effectiveness = diffusionState.averageConcentration / diffusionState.surfaceConcentration;
  return Math.sqrt(2 / (3 * effectiveness) - 2 / 3);
}
