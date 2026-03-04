import React from 'react';
import { GeneratedTreeState } from '../core/games/generated-tree';

interface StatCardProps {
    label: string;
    value: number | string | undefined | null;
    color?: string;
}

const StatCard: React.FC<StatCardProps> = ({ label, value, color }) => (
    <div className="bg-slate-700 p-3 rounded text-center flex-1">
        <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1">{label}</div>
        <div className={`text-xl font-bold ${color || 'text-white'}`}>
            {value !== undefined && value !== null ? value : '-'}
        </div>
    </div>
);

interface NodeInspectorProps {
    state: GeneratedTreeState;
}

const NodeInspector: React.FC<NodeInspectorProps> = ({ state }) => {
    if (!state) return <div className="p-4 text-slate-500">Loading inspector...</div>;
    const { nodeStates, activeNodeId, stats } = state;
    const activeState = activeNodeId && nodeStates ? (nodeStates[activeNodeId] || {}) : {};

    const formatBound = (val: number | undefined): string | number => {
        if (val === Infinity) return '+∞';
        if (val === -Infinity) return '-∞';
        return val !== undefined ? val : '-';
    };

    return (
        <div className="bg-slate-800 p-4 rounded-lg shadow-lg text-slate-200 flex flex-col gap-6 h-full w-full">

            {/* Global Stats */}
            <div>
                <h3 className="text-sm font-bold uppercase text-slate-500 mb-3 tracking-wider">Algorithm Global Stats</h3>
                <div className="flex gap-2 mb-2">
                    <StatCard label="Evaluations" value={stats?.nodesEvaluated || 0} color="text-blue-400" />
                    <StatCard label="Pruned Nodes" value={stats?.branchesPruned || 0} color="text-red-400" />
                </div>
            </div>

            <div className="h-px bg-slate-700 w-full" />

            {/* Active Node Context */}
            <div>
                <h3 className="text-sm font-bold uppercase text-slate-500 mb-3 tracking-wider flex items-center gap-2">
                    Active Node Focus
                    {activeState.isPruned && (
                        <span className="text-[9px] bg-red-900/50 text-red-400 px-2 py-0.5 rounded-full border border-red-800 uppercase">Pruned</span>
                    )}
                </h3>

                {activeNodeId ? (
                    <div className="space-y-4">
                        <div className="bg-slate-900 p-3 rounded border border-slate-700 font-mono text-sm text-center shadow-inner">
                            ID: <span className="text-purple-400">{activeNodeId}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <StatCard label="Alpha (α)" value={formatBound(activeState.alpha)} color="text-blue-300" />
                            <StatCard label="Beta (β)" value={formatBound(activeState.beta)} color="text-green-300" />
                        </div>

                        <StatCard
                            label="Current Utility / Bound"
                            value={formatBound(activeState.value)}
                            color={(activeState.value !== undefined && activeState.value !== null && activeState.value > 0) ? "text-green-400" : (activeState.value !== undefined && activeState.value !== null && activeState.value < 0) ? "text-red-400" : "text-slate-300"}
                        />

                    </div>
                ) : (
                    <div className="h-32 flex items-center justify-center border-2 border-dashed border-slate-700 rounded text-slate-500 text-sm">
                        No Active Node
                    </div>
                )}
            </div>

        </div>
    );
};

export default NodeInspector;
