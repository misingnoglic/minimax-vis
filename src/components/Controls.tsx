import React from 'react';
import { Play, Pause, RotateCcw, SkipForward, Zap, Shuffle } from 'lucide-react';

interface ControlsProps {
    algorithm: string;
    setAlgorithm: (val: string) => void;
    gameId: string;
    setGameId: (id: string) => void;
    gameMode: 'cvc' | 'hvc';
    setGameMode: (mode: 'cvc' | 'hvc') => void;
    gameRegistry: Record<string, any>;
    gameParams: any;
    setGameParams: React.Dispatch<React.SetStateAction<any>>;
    isPlaying: boolean;
    isTurbo: boolean;
    isFinished: boolean;
    onPlayPause: () => void;
    onStep: () => void;
    onRestart: () => void;
    onNewProblem: () => void;
    onTurbo: () => void;
    speed: number;
    setSpeed: (val: number) => void;
}

const Controls: React.FC<ControlsProps> = ({
    algorithm,
    setAlgorithm,
    gameId,
    setGameId,
    gameMode,
    setGameMode,
    gameRegistry,
    gameParams,
    setGameParams,
    isPlaying,
    isTurbo,
    isFinished,
    onPlayPause,
    onStep,
    onRestart,
    onNewProblem,
    onTurbo,
    speed,
    setSpeed,
}) => {

    const handleParamChange = (key: string, value: string | number | boolean) => {
        setGameParams((prev: any) => ({ ...prev, [key]: value }));
    };

    return (
        <div className="bg-slate-800 p-4 rounded-lg shadow-lg text-slate-200 flex flex-col gap-4 h-full overflow-y-auto w-full">
            <h2 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">
                Adversarial Search
            </h2>

            {/* Game Selection */}
            <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-slate-400">Environment</label>
                <select
                    value={gameId}
                    onChange={(e) => setGameId(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1"
                    disabled={isPlaying}
                >
                    {Object.entries(gameRegistry).map(([id, game]) => (
                        <option key={id} value={id}>{game.name}</option>
                    ))}
                </select>
            </div>

            {/* Game Mode */}
            {gameId !== 'generated-tree' && (
                <div className="space-y-2">
                    <label className="text-xs font-semibold uppercase text-slate-400">Mode</label>
                    <select
                        value={gameMode}
                        onChange={(e) => setGameMode(e.target.value as 'cvc' | 'hvc')}
                        className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1"
                        disabled={isPlaying}
                    >
                        <option value="cvc">Computer vs Computer</option>
                        <option value="hvc">Human vs Computer</option>
                    </select>
                </div>
            )}

            {/* Game Params (Tree Generation) */}
            {gameId === 'generated-tree' && (
                <>
                    <div className="space-y-2 flex items-center gap-2 mb-2">
                        <input
                            type="checkbox"
                            id="useCustomTree"
                            checked={!!gameParams.useCustomTree}
                            onChange={(e) => handleParamChange('useCustomTree', e.target.checked)}
                            className="bg-slate-700 border-slate-600 rounded"
                            disabled={isPlaying}
                        />
                        <label htmlFor="useCustomTree" className="text-xs font-semibold uppercase text-slate-300 cursor-pointer">
                            Use Custom Tree
                        </label>
                    </div>

                    {!gameParams.useCustomTree ? (
                        <>
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase text-slate-400">Tree Depth</label>
                                <input
                                    type="number"
                                    min="1" max="8"
                                    value={gameParams.depth !== undefined ? gameParams.depth : ''}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === '') handleParamChange('depth', '');
                                        else {
                                            const num = parseInt(val, 10);
                                            handleParamChange('depth', Math.min(8, Math.max(1, num)));
                                        }
                                    }}
                                    className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1"
                                    disabled={isPlaying}
                                />
                                <span className="text-[10px] text-slate-500">Max Depth: 8 to prevent memory exhaustion (O(b^d))</span>
                            </div>
                            <div className="space-y-2">
                                <label className="text-xs font-semibold uppercase text-slate-400">Branching Factor</label>
                                <input
                                    type="number"
                                    min="1" max="5"
                                    value={gameParams.branchingFactor !== undefined ? gameParams.branchingFactor : ''}
                                    onChange={(e) => {
                                        const val = e.target.value;
                                        if (val === '') handleParamChange('branchingFactor', '');
                                        else {
                                            const num = parseInt(val, 10);
                                            handleParamChange('branchingFactor', Math.min(5, Math.max(1, num)));
                                        }
                                    }}
                                    className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1"
                                    disabled={isPlaying}
                                />
                                <span className="text-[10px] text-slate-500">Max Branching Factor: 5</span>
                            </div>
                        </>
                    ) : (
                        <div className="space-y-2">
                            <label className="text-xs font-semibold uppercase text-slate-400">Tree Syntax</label>
                            <textarea
                                value={gameParams.treeSyntax !== undefined ? gameParams.treeSyntax : '[[3, 12], [8, 2]]'}
                                onChange={(e) => handleParamChange('treeSyntax', e.target.value)}
                                className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1 text-sm font-mono"
                                rows={4}
                                disabled={isPlaying}
                                placeholder="e.g. [[3, 12], [8, 2]]"
                            />
                            <span className="text-[10px] text-slate-500">Nested arrays, integers = leaf utilities</span>
                        </div>
                    )}
                    <div className="space-y-2 mt-4">
                        <label className="text-xs font-semibold uppercase text-slate-400">Move Ordering</label>
                        <select
                            value={gameParams.moveOrdering || 'random'}
                            onChange={(e) => handleParamChange('moveOrdering', e.target.value)}
                            className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1"
                            disabled={isPlaying}
                        >
                            <option value="random">Random</option>
                            <option value="optimal">Optimal (Best-First)</option>
                            <option value="worst">Worst (Worst-First)</option>
                        </select>
                        <span className="text-[10px] text-slate-500">Controls alpha-beta pruning efficiency</span>
                    </div>
                </>
            )}

            {/* Algorithm Selection */}
            <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-slate-400">Algorithm</label>
                <select
                    value={algorithm}
                    onChange={(e) => setAlgorithm(e.target.value)}
                    className="w-full bg-slate-700 border border-slate-600 rounded px-2 py-1"
                    disabled={isPlaying}
                >
                    <option value="minimax">Vanilla Minimax</option>
                    <option value="alphaBeta">Alpha-Beta Pruning</option>
                </select>
            </div>

            {/* Execution Controls */}
            <div className="mt-auto space-y-4 pt-4 border-t border-slate-700">
                <div className="flex gap-2">
                    <button
                        onClick={onTurbo}
                        disabled={isFinished}
                        className={`flex-1 py-2 px-2 rounded font-bold text-sm tracking-wide flex items-center justify-center gap-1 transition-all ${isTurbo
                            ? 'bg-purple-600 text-white shadow-[0_0_15px_rgba(147,51,234,0.5)] scale-105'
                            : 'bg-slate-700 text-purple-400 hover:bg-slate-600 hover:text-purple-300'
                            }`}
                    >
                        <Zap size={16} className={isTurbo ? "fill-current" : ""} /> TURBO
                    </button>
                </div>

                <div className="space-y-2">
                    <div className="flex justify-between text-xs text-slate-400 uppercase">
                        <span>Speed</span>
                        <span>{speed}ms</span>
                    </div>
                    <input
                        type="range"
                        min="10" max="1000" step="10"
                        value={speed}
                        onChange={(e) => setSpeed(parseInt(e.target.value))}
                        className="w-full accent-blue-500"
                    />
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={isFinished ? () => { onRestart(); setTimeout(onPlayPause, 0); } : onPlayPause}
                        className={`flex-1 py-2 rounded flex items-center justify-center gap-2 font-bold ${isPlaying
                            ? 'bg-red-500 hover:bg-red-600'
                            : isFinished
                                ? 'bg-blue-500 hover:bg-blue-600'
                                : 'bg-green-500 hover:bg-green-600'
                            }`}
                    >
                        {isPlaying ? <Pause size={18} /> : isFinished ? <RotateCcw size={18} /> : <Play size={18} />}
                        {isPlaying ? 'Pause' : isFinished ? 'Restart' : 'Play'}
                    </button>

                    <button
                        onClick={onStep}
                        disabled={isPlaying || isFinished}
                        className="px-3 py-2 bg-slate-700 rounded hover:bg-slate-600 disabled:opacity-50 text-slate-200"
                        title="Step Forward"
                    >
                        <SkipForward size={18} />
                    </button>
                </div>

                <div className="flex gap-2">
                    <button
                        onClick={onRestart}
                        className="flex-1 px-3 py-2 bg-slate-700 rounded hover:bg-slate-600 text-slate-200 text-xs flex items-center justify-center gap-1"
                    >
                        <RotateCcw size={14} /> Same Tree
                    </button>
                    <button
                        onClick={onNewProblem}
                        className="flex-1 px-3 py-2 bg-slate-700 rounded hover:bg-slate-600 text-slate-200 text-xs flex items-center justify-center gap-1"
                    >
                        <Shuffle size={14} /> New Tree
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Controls;
