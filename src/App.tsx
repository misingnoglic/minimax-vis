import { useState, useEffect, useRef, useCallback } from 'react';
import { GeneratedTreeGame, GeneratedTreeState, HalvingGame } from './core/games/index';
import { Algorithms } from './core/algorithms/index';
import Controls from './components/Controls';
import VisualizationPanel from './components/VisualizationPanel';
import NodeInspector from './components/NodeInspector';

export const GAME_REGISTRY: Record<string, any> = {
  [GeneratedTreeGame.id]: GeneratedTreeGame,
  [HalvingGame.id]: HalvingGame,
};

function App() {
  const [selectedGameId, setSelectedGameId] = useState<string>(GeneratedTreeGame.id);
  const [gameMode, setGameMode] = useState<'cvc' | 'hvc'>('cvc');
  const [algorithm, setAlgorithm] = useState<string>('minimax');
  const [gameParams, setGameParams] = useState<any>(GeneratedTreeGame.defaultParams);
  const [speed, setSpeed] = useState<number>(100);

  // Execution State
  const [currentState, setCurrentState] = useState<GeneratedTreeState | null>(null);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isTurbo, setIsTurbo] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [algoNote, setAlgoNote] = useState<string>('');

  // Refs for execution
  const iteratorRef = useRef<Generator<any, any, any> | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentStateRef = useRef<GeneratedTreeState | null>(currentState);

  useEffect(() => {
    currentStateRef.current = currentState;
  }, [currentState]);

  const currentGame = GAME_REGISTRY[selectedGameId];

  const resetToState = useCallback((state: GeneratedTreeState) => {
    setIsPlaying(false);
    setIsTurbo(false);
    setIsFinished(false);
    iteratorRef.current = null;
    setCurrentState(state);
    setAlgoNote('Ready');
  }, []);

  const generateNewGame = useCallback(() => {
    if (currentGame.id === 'generated-tree' || currentGame.id === 'custom-tree') {
      const freshState = currentGame.initialState(gameParams);
      resetToState(freshState);
    } else {
      // For IGame implementations like HalvingGame
      const gState = currentGame.initialState(gameParams);
      const rootNode = {
        id: 'root',
        isMax: currentGame.player(gState) === 1,
        isLeaf: currentGame.isTerminal(gState),
        value: currentGame.isTerminal(gState) ? currentGame.utility(gState, 1) : null,
        children: []
      };
      const freshState = new GeneratedTreeState(rootNode, {}, rootNode.id, { nodesEvaluated: 0, branchesPruned: 0 }, { [rootNode.id]: gState });
      resetToState(freshState);
    }
  }, [currentGame, gameParams, resetToState]);

  // Handle Params Change or Init
  useEffect(() => {
    generateNewGame();
  }, [generateNewGame]);

  const handleRestart = useCallback(() => {
    generateNewGame();
  }, [generateNewGame]);

  useEffect(() => {
    handleRestart();
  }, [algorithm, handleRestart]);

  const startAlgorithm = useCallback(() => {
    if (!iteratorRef.current && currentStateRef.current) {
      iteratorRef.current = (Algorithms as any)[algorithm](currentStateRef.current, currentGame);
    }
  }, [algorithm, currentGame]);

  const runBatch = useCallback((batchSize: number) => {
    if (!iteratorRef.current) startAlgorithm();
    if (!iteratorRef.current) return;

    let lastResult = null;
    let lastValidState = null;

    for (let i = 0; i < batchSize; i++) {
      lastResult = iteratorRef.current.next();
      if (lastResult.done) break;
      if (lastResult.value && lastResult.value.state) {
        lastValidState = lastResult.value.state;
      }
    }

    if (!lastResult) return;

    if (lastValidState) {
      setCurrentState(lastValidState);
    }

    if (lastResult.value && lastResult.value.note) {
      setAlgoNote(lastResult.value.note);
    }

    if (lastResult.done) {
      setIsPlaying(false);
      setIsTurbo(false);
      setIsFinished(true);
      if (lastResult.value && typeof lastResult.value === 'object') {
        const { state, note } = lastResult.value;
        if (state) setCurrentState(state);
        if (note) setAlgoNote(note);

        // Auto-play computer move in HvC mode
        if (gameMode === 'hvc') {
          const rState = state as GeneratedTreeState;
          const rootState = rState.nodeStates[rState.treeData.id];
          const bestChildId = rootState?.bestChild;
          if (bestChildId && rState.gameStates) {
            const nextGameState = rState.gameStates[bestChildId];
            if (nextGameState) {
              setTimeout(() => {
                const rootNode = {
                  id: 'root',
                  isMax: currentGame.player(nextGameState) === 1,
                  isLeaf: currentGame.isTerminal(nextGameState),
                  value: currentGame.isTerminal(nextGameState) ? currentGame.utility(nextGameState, 1) : null,
                  children: []
                };
                const newState = new GeneratedTreeState(rootNode, {}, rootNode.id, { nodesEvaluated: 0, branchesPruned: 0 }, { [rootNode.id]: nextGameState });
                resetToState(newState);

                // If it is STILL the computer's turn (e.g. computer gets two moves?), we would set isPlaying(true).
                // But in alternating games, it's now Human's turn. 
                // However, what if the computer made a move that ended the game? 
                // We should check if it's terminal. If not, the human can play.
              }, 1500); // Wait 1.5s to show the yellow best path before making the move
            }
          }
        }
      }
    }
  }, [startAlgorithm, gameMode, currentGame, resetToState]);

  const step = useCallback(() => {
    runBatch(1);
  }, [runBatch]);

  const togglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
      setIsTurbo(false);
    } else {
      setIsPlaying(true);
    }
  };

  const toggleTurbo = () => {
    if (isTurbo) {
      setIsTurbo(false);
      setIsPlaying(false);
    } else {
      setIsTurbo(true);
      setIsPlaying(true);
    }
  };

  // Timer / Animation Loop
  useEffect(() => {
    if (!isPlaying) return;

    if (isTurbo) {
      let animId: number;
      const loop = () => {
        runBatch(10);
        animId = requestAnimationFrame(loop);
      };
      loop();
      return () => cancelAnimationFrame(animId);
    } else {
      timerRef.current = setInterval(step, speed);
      return () => {
        if (timerRef.current) clearInterval(timerRef.current);
      };
    }
  }, [isPlaying, isTurbo, speed, step, runBatch]);

  // Determine if it is currently the Human's turn
  const checkIsHumanTurn = () => {
    if (gameMode !== 'hvc' || !currentState || !currentState.gameStates) return false;
    const rootGameState = currentState.gameStates[currentState.treeData.id];
    if (!rootGameState) return false;
    // Assume Human is Player 1
    return currentGame.player(rootGameState) === 1 && !currentGame.isTerminal(rootGameState);
  };

  const isHumanTurn = checkIsHumanTurn();

  // If it's a human turn, we should pause playback automatically
  useEffect(() => {
    if (isHumanTurn && isPlaying) {
      setIsPlaying(false);
      setIsTurbo(false);
      setAlgoNote('Waiting for Human Move...');
    }
  }, [isHumanTurn, isPlaying]);

  const handleHumanAction = (action: any) => {
    if (!currentState || !currentState.gameStates) return;
    const rootGameState = currentState.gameStates[currentState.treeData.id];
    const nextGameState = currentGame.result(rootGameState, action);

    // Create a new fresh state setting this as the root
    const rootNode = {
      id: 'root',
      isMax: currentGame.player(nextGameState) === 1,
      isLeaf: currentGame.isTerminal(nextGameState),
      value: currentGame.isTerminal(nextGameState) ? currentGame.utility(nextGameState, 1) : null,
      children: []
    };

    const newState = new GeneratedTreeState(rootNode, {}, rootNode.id, { nodesEvaluated: 0, branchesPruned: 0 }, { [rootNode.id]: nextGameState });
    resetToState(newState);

    // After human move, auto-play for system
    if (!currentGame.isTerminal(nextGameState)) {
      setTimeout(() => {
        setIsPlaying(true);
      }, 500);
    }
  };

  return (
    <div className="flex w-full h-screen bg-slate-900 text-slate-100 font-sans overflow-hidden min-w-[1280px]">
      {/* Left Sidebar */}
      <div className="w-80 flex-shrink-0 border-r border-slate-800 p-4 h-full">
        <Controls
          algorithm={algorithm}
          setAlgorithm={setAlgorithm}
          gameId={selectedGameId}
          setGameId={(id) => {
            setIsPlaying(false); setIsTurbo(false); setCurrentState(null); setSelectedGameId(id);
          }}
          gameMode={gameMode}
          setGameMode={(mode) => {
            setIsPlaying(false); setIsTurbo(false); setGameMode(mode); handleRestart();
          }}
          gameRegistry={GAME_REGISTRY}
          gameParams={gameParams}
          setGameParams={setGameParams}
          isPlaying={isPlaying}
          isTurbo={isTurbo}
          isFinished={isFinished}
          onPlayPause={togglePlay}
          onStep={step}
          onRestart={handleRestart}
          onNewProblem={generateNewGame}
          onTurbo={toggleTurbo}
          speed={speed}
          setSpeed={setSpeed}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-grow flex flex-col h-full bg-slate-950 overflow-hidden relative">
        {/* Header Ribbon */}
        <div className="h-16 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900">
          <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent">Minimax Visualizer</h1>
          <div className="text-slate-400 text-sm font-mono bg-slate-800 px-3 py-1 rounded">
            {algoNote}
          </div>
        </div>

        {/* Center Panel - Tree View */}
        <div className="flex-grow p-6 overflow-hidden flex flex-col gap-4">
          {currentState && (
            <VisualizationPanel
              gameId={selectedGameId}
              state={currentState}
              isHumanTurn={isHumanTurn}
              onHumanAction={handleHumanAction}
            />
          )}
        </div>
      </div>

      {/* Right Sidebar */}
      <div className="w-80 flex-shrink-0 border-l border-slate-800 p-4 h-full">
        {currentState && <NodeInspector state={currentState} />}
      </div>
    </div>
  );
}

export default App;
