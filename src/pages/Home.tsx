import ControlPanel from '../components/ControlPanel';
import AdsorbentCanvas from '../components/AdsorbentCanvas';
import MetricsPanel from '../components/MetricsPanel';
import KineticsPanel from '../components/KineticsPanel';
import DeactivationChannels from '../components/DeactivationChannels';
import SnapshotPanel from '../components/SnapshotPanel';
import { useSimulationLoop } from '../hooks/useSimulationLoop';

export default function Home() {
  useSimulationLoop();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      <header className="py-6 px-8 border-b border-slate-800/50">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 via-cyan-400 to-emerald-400 bg-clip-text text-transparent">
              DAC 吸附剂失活模拟器
            </h1>
            <p className="text-slate-500 text-sm mt-1">
              直接空气捕获 - 胺基功能化吸附剂失活过程模拟
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="px-4 py-2 bg-slate-800/50 rounded-xl border border-slate-700/50">
              <span className="text-slate-400 text-xs">失活通道</span>
              <p className="text-slate-200 text-sm font-medium">尿素形成 · 孔堵塞 · 胺氧化</p>
            </div>
            <div className="px-4 py-2 bg-slate-800/50 rounded-xl border border-slate-700/50">
              <span className="text-slate-400 text-xs">求解器</span>
              <p className="text-slate-200 text-sm font-medium">亚网格 + 扩散-反应紧耦合</p>
            </div>
          </div>
        </div>
      </header>

      <main className="py-8 px-6">
        <div className="max-w-7xl mx-auto flex items-start justify-center gap-6">
          <div className="flex flex-col gap-6">
            <ControlPanel />
            <SnapshotPanel />
          </div>

          <div className="flex flex-col items-center gap-6">
            <div className="relative">
              <AdsorbentCanvas />
              <div className="absolute -top-3 -right-3 flex gap-2">
                <LegendDot color="bg-emerald-500" label="活跃位点" />
                <LegendDot color="bg-red-500" label="失活位点" />
                <LegendDot color="bg-purple-500" label="氧化位点" />
                <LegendDot color="bg-amber-500" label="孔堵塞" />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-0">
            <MetricsPanel />
            <DeactivationChannels />
          </div>
        </div>
      </main>

      <footer className="py-4 px-8 border-t border-slate-800/50 mt-auto">
        <div className="max-w-7xl mx-auto text-center text-slate-600 text-xs">
          基于简化的尿素形成机理、孔堵塞模型和孔内扩散动力学 · 仅供科研教学演示使用
        </div>
      </footer>
    </div>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800/80 rounded-full border border-slate-700/50">
      <span className={`w-2 h-2 rounded-full ${color}`} />
      <span className="text-slate-400 text-xs">{label}</span>
    </div>
  );
}