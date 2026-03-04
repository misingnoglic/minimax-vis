import { useState } from 'react';
import TreeVisualizer from './TreeVisualizer';
import D3TreeVisualizer from './D3TreeVisualizer';
import HalvingGameBoard from './HalvingGameBoard';
import { GeneratedTreeState } from '../core/games/generated-tree';
import type { HalvingGameAction } from '../core/games/halving-game';
// We just cast the games as any since gameRegistry is only accessed in Controls for iteration,
// and the main app instantiates game states without needing strict IGame generic conformance here safely for these components.
// We remove the gameRegistry definition from here since it's not even used in VisualizationPanel.

interface VisualizationPanelProps {
    gameId: string;
    state: GeneratedTreeState & { gameStates?: Record<string, any> };
    isHumanTurn?: boolean;
    onHumanAction?: (action: any) => void;
}

const VisualizationPanel: React.FC<VisualizationPanelProps> = ({ gameId, state, isHumanTurn, onHumanAction }) => {
    const [useD3, setUseD3] = useState(true);

    const renderGameBoard = () => {
        if (gameId === 'halving-game') {
            const rootGameState = state.gameStates ? state.gameStates[state.treeData.id] : undefined;
            const rootNodeState = state.nodeStates[state.treeData.id];

            // The score expected by the algorithm at the root node
            let expectedScore: number | string = 'Evaluating...';
            if (rootNodeState && rootNodeState.value !== -Infinity && rootNodeState.value !== Infinity && rootNodeState.value !== undefined) {
                expectedScore = rootNodeState.value;
            } else if (state.treeData.isLeaf && state.treeData.value !== null) {
                expectedScore = state.treeData.value;
            }

            return (
                <div className="flex-1 bg-slate-900 rounded-lg shadow border border-slate-800 flex items-center justify-center relative overflow-hidden">
                    <HalvingGameBoard
                        gameState={rootGameState}
                        isHumanTurn={isHumanTurn ?? false}
                        expectedScore={expectedScore}
                        onAction={(action: HalvingGameAction) => {
                            if (onHumanAction) onHumanAction(action);
                        }}
                    />
                </div>
            );
        }
        return null; // Return null if no specific board for the game
    };

    const hasBoard = gameId === 'halving-game';

    return (
        <div className="w-full h-full flex flex-col gap-4">
            {/* Top Pane - Game Board */}
            {hasBoard && renderGameBoard()}

            {/* Bottom Pane - Tree Visualizer */}
            <div className={`${hasBoard ? 'h-[40%] min-h-[40%]' : 'flex-1'} bg-slate-900 rounded-lg shadow border border-slate-800 p-2 overflow-hidden flex flex-col relative`}>
                <div className="absolute top-2 right-4 z-20 flex gap-2">
                    <button
                        onClick={() => setUseD3(false)}
                        className={`text-xs px-2 py-1 rounded transition-colors ${!useD3 ? 'bg-blue-600 text-white font-bold' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'} `}
                    >
                        Standard SVG
                    </button>
                    <button
                        onClick={() => setUseD3(true)}
                        className={`text-xs px-2 py-1 rounded transition-colors ${useD3 ? 'bg-blue-600 text-white font-bold' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'} `}
                    >
                        Interactive D3
                    </button>
                </div>

                <div className="flex-1 w-full h-full">
                    {useD3 ? (
                        <D3TreeVisualizer treeData={state.treeData} nodeStates={state.nodeStates} activeNodeId={state.activeNodeId} />
                    ) : (
                        <TreeVisualizer treeData={state.treeData} nodeStates={state.nodeStates} activeNodeId={state.activeNodeId} />
                    )}
                </div>
            </div>
        </div>
    );
};

export default VisualizationPanel;
