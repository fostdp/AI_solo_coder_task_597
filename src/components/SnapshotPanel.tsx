import { useEffect, useState } from 'react';
import { History, Trash2, Upload, Clock, Droplets, Wind } from 'lucide-react';
import useSimulationStore from '../store/useSimulationStore';
import type { Snapshot } from '../types';

export default function SnapshotPanel() {
  const { snapshots, isLoading, loadSnapshots, deleteSnapshot, loadSnapshot } = useSimulationStore();
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    loadSnapshots();
  }, [loadSnapshots]);

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-80 bg-gradient-to-b from-slate-800 to-slate-900 rounded-2xl shadow-2xl border border-slate-700/50 overflow-hidden">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between p-6 hover:bg-slate-700/20 transition-colors"
      >
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <span className="w-2 h-6 bg-purple-500 rounded-full"></span>
          历史快照
        </h2>
        <span className="text-slate-400 text-sm">
          {snapshots.length} 条记录
        </span>
      </button>

      {isExpanded && (
        <div className="px-6 pb-6 max-h-96 overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full" />
            </div>
          ) : snapshots.length === 0 ? (
            <div className="text-center py-8">
              <History size={48} className="mx-auto text-slate-600 mb-3" />
              <p className="text-slate-500 text-sm">暂无快照记录</p>
              <p className="text-slate-600 text-xs mt-1">点击"保存快照"保存当前状态</p>
            </div>
          ) : (
            <div className="space-y-3">
              {snapshots.map((snapshot) => (
                <SnapshotCard
                  key={snapshot.id}
                  snapshot={snapshot}
                  formatDate={formatDate}
                  formatTime={formatTime}
                  onLoad={() => loadSnapshot(snapshot)}
                  onDelete={() => deleteSnapshot(snapshot.id)}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface SnapshotCardProps {
  snapshot: Snapshot;
  formatDate: (date: string) => string;
  formatTime: (seconds: number) => string;
  onLoad: () => void;
  onDelete: () => void;
}

function SnapshotCard({ snapshot, formatDate, formatTime, onLoad, onDelete }: SnapshotCardProps) {
  const getCapacityColor = (value: number): string => {
    if (value > 70) return 'text-emerald-400';
    if (value > 40) return 'text-amber-400';
    return 'text-red-400';
  };

  return (
    <div className="bg-slate-700/30 rounded-xl p-4 border border-slate-600/30 hover:border-purple-500/30 transition-all duration-300 group">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-slate-400 text-xs">
          <Clock size={12} />
          {formatDate(snapshot.createdAt)}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onLoad}
            className="p-1.5 rounded-lg hover:bg-purple-500/20 text-purple-400 hover:text-purple-300 transition-colors"
            title="加载快照"
          >
            <Upload size={14} />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg hover:bg-red-500/20 text-red-400 hover:text-red-300 transition-colors"
            title="删除快照"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-3">
        <div className="flex items-center gap-1.5 text-xs">
          <Droplets size={12} className="text-cyan-400" />
          <span className="text-slate-400">湿度:</span>
          <span className="text-slate-200 font-mono">{snapshot.humidity}%</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs">
          <Wind size={12} className="text-emerald-400" />
          <span className="text-slate-400">CO₂:</span>
          <span className="text-slate-200 font-mono">{snapshot.co2Concentration}ppm</span>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1">
          <span className="text-slate-500">容量:</span>
          <span className={`font-mono font-bold ${getCapacityColor(snapshot.adsorptionCapacity)}`}>
            {snapshot.adsorptionCapacity.toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center gap-1">
          <span className="text-slate-500">时长:</span>
          <span className="text-slate-300 font-mono">{formatTime(snapshot.simulationTime)}</span>
        </div>
      </div>

      <div className="mt-2 h-1 bg-slate-600/50 rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full transition-all"
          style={{ width: `${snapshot.adsorptionCapacity}%` }}
        />
      </div>
    </div>
  );
}
