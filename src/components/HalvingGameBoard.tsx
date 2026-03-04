import React from 'react';
import type { HalvingGameState, HalvingGameAction } from '../core/games/halving-game';

interface HalvingGameBoardProps {
    gameState?: HalvingGameState;
    isHumanTurn: boolean;
    expectedScore?: string | number;
    onAction: (action: HalvingGameAction) => void;
}

const HalvingGameBoard: React.FC<HalvingGameBoardProps> = ({ gameState, isHumanTurn, expectedScore, onAction }) => {
    if (!gameState) return <div className="text-slate-500">No active state</div>;

    return (
        <div className="flex flex-col items-center justify-center p-8 h-full bg-slate-900 rounded-lg">
            <h2 className="text-2xl font-bold mb-4 text-slate-200">The Halving Game</h2>

            <div className="flex items-center gap-8 mb-8">
                <div className="flex flex-col items-center bg-slate-800 p-6 rounded-xl border border-slate-700 shadow-lg">
                    <span className="text-sm font-semibold text-slate-400 uppercase tracking-widest mb-2">Current Number</span>
                    <span className="text-6xl font-black text-blue-400">{gameState.n}</span>
                </div>
            </div>

            <div className="flex gap-4">
                <button
                    onClick={() => onAction('SUBTRACT_1')}
                    disabled={!isHumanTurn || gameState.n <= 0}
                    className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold rounded shadow transition-colors"
                >
                    Subtract 1
                </button>
                <button
                    onClick={() => onAction('DIVIDE_2')}
                    disabled={!isHumanTurn || gameState.n <= 1}
                    className="px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:bg-slate-700 disabled:text-slate-500 text-white font-bold rounded shadow transition-colors"
                >
                    Divide by 2
                </button>
            </div>

            <div className="mt-8 text-sm text-slate-400">
                Player to move: <span className="font-bold text-slate-200">Player {gameState.playerToMove}</span>
            </div>
            {gameState.n <= 0 && (
                <div className="mt-4 text-xl font-bold text-yellow-400 border border-yellow-500 px-4 py-2 rounded bg-yellow-900/20">
                    Game Over! Player {gameState.playerToMove === 1 ? 2 : 1} wins!
                </div>
            )}

            {/* AI Expectations & History */}
            <div className="mt-8 w-full max-w-2xl bg-slate-800 rounded-lg border border-slate-700 p-4">
                <div className="flex justify-between items-center mb-4 border-b border-slate-700 pb-2">
                    <h3 className="font-bold text-slate-300">Game Information</h3>
                    <div className="text-sm">
                        <span className="text-slate-400 mr-2">Expected Score (P1):</span>
                        <span className={`font-mono font-bold px-2 py-1 rounded ${expectedScore === 'Evaluating...' ? 'bg-slate-700 text-slate-300' :
                                Number(expectedScore) > 0 ? 'bg-green-900/50 text-green-400 border border-green-800' :
                                    Number(expectedScore) < 0 ? 'bg-red-900/50 text-red-400 border border-red-800' :
                                        'bg-slate-700 text-slate-300'
                            }`}>
                            {expectedScore !== undefined ? expectedScore : '-'}
                        </span>
                    </div>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto pr-2 custom-scrollbar">
                    {gameState.history.map((move, index) => (
                        <div key={index} className="flex items-start text-sm">
                            <span className="text-slate-500 w-8 flex-shrink-0">{index === 0 ? 'Init' : `${index}.`}</span>
                            <span className="text-slate-300">{move}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default HalvingGameBoard;
