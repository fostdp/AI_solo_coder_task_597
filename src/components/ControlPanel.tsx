import { Play, Pause, RotateCcw, Save, Droplets, Wind } from 'lucide-react';
import useSimulationStore from '../store/useSimulationStore';

export default function ControlPanel() {
  const {
    humidity,
    co2Concentration,
    isRunning,
    simulationTime,
    setHumidity,
    setCo2Concentration,
    toggleRunning,
    resetSimulation,
    saveSnapshot
  } = useSimulationStore();

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-72 bg-gradient-to-b from-slate-800 to-slate-900 rounded-2xl p-6 shadow-2xl border border-slate-700/50">
      <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
        <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
        模拟控制
      </h2>

      <div className="mb-6 p-4 bg-slate-700/30 rounded-xl border border-slate-600/30">
        <div className="text-slate-400 text-sm mb-1">模拟时长</div>
        <div className="text-3xl font-mono font-bold text-blue-400">
          {formatTime(simulationTime)}
        </div>
      </div>

      <div className="mb-6">
        <label className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-3">
          <Droplets size={18} className="text-cyan-400" />
          环境湿度
        </label>
        <div className="relative">
          <input
            type="range"
            min="0"
            max="100"
            value={humidity}
            onChange={(e) => setHumidity(Number(e.target.value))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer slider"
            style={{
              background: `linear-gradient(to right, #06b6d4 0%, #06b6d4 ${humidity}%, #334155 ${humidity}%, #334155 100%)`
            }}
          />
        </div>
        <div className="flex justify-between mt-2">
          <span className="text-slate-500 text-xs">0%</span>
          <span className="text-cyan-400 font-mono font-bold text-lg">{humidity}%</span>
          <span className="text-slate-500 text-xs">100%</span>
        </div>
      </div>

      <div className="mb-8">
        <label className="flex items-center gap-2 text-slate-300 text-sm font-medium mb-3">
          <Wind size={18} className="text-emerald-400" />
          CO₂ 浓度
        </label>
        <div className="relative">
          <input
            type="range"
            min="0"
            max="1000"
            value={co2Concentration}
            onChange={(e) => setCo2Concentration(Number(e.target.value))}
            className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer"
            style={{
              background: `linear-gradient(to right, #10b981 0%, #10b981 ${co2Concentration / 10}%, #334155 ${co2Concentration / 10}%, #334155 100%)`
            }}
          />
        </div>
        <div className="flex justify-between mt-2">
          <span className="text-slate-500 text-xs">0 ppm</span>
          <span className="text-emerald-400 font-mono font-bold text-lg">{co2Concentration} ppm</span>
          <span className="text-slate-500 text-xs">1000 ppm</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <button
          onClick={toggleRunning}
          className={`flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold transition-all duration-300 ${
            isRunning
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white shadow-lg shadow-orange-500/30'
              : 'bg-gradient-to-r from-emerald-500 to-green-500 hover:from-emerald-600 hover:to-green-600 text-white shadow-lg shadow-emerald-500/30'
          }`}
        >
          {isRunning ? <Pause size={18} /> : <Play size={18} />}
          {isRunning ? '暂停' : '开始'}
        </button>

        <button
          onClick={resetSimulation}
          className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold bg-slate-700 hover:bg-slate-600 text-slate-200 transition-all duration-300 border border-slate-600"
        >
          <RotateCcw size={18} />
          重置
        </button>
      </div>

      <button
        onClick={saveSnapshot}
        className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-semibold bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600 text-white transition-all duration-300 shadow-lg shadow-blue-500/30"
      >
        <Save size={18} />
        保存快照
      </button>

      <div className="mt-6 p-4 bg-slate-700/20 rounded-xl border border-slate-600/20">
        <div className="text-slate-400 text-xs mb-2">模拟说明</div>
        <ul className="text-slate-500 text-xs space-y-1">
          <li>• 湿度越高，尿素形成越快</li>
          <li>• CO₂ 浓度影响失活速率</li>
          <li>• <span className="text-emerald-400">绿点</span> = 活跃胺位点</li>
          <li>• <span className="text-red-400">红点</span> = 失活胺位点</li>
          <li>• <span className="text-amber-400">橙色</span> = 孔堵塞</li>
        </ul>
      </div>
    </div>
  );
}
