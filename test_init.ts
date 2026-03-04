import { ZeroGame } from './src/core/games/zero-game';
import { GeneratedTreeState } from './src/core/games/generated-tree';

const gState = ZeroGame.initialState({ startNumber: 20 });
const rootNode = {
    id: 'root',
    isMax: ZeroGame.player(gState) === 1,
    isLeaf: ZeroGame.isTerminal(gState),
    value: ZeroGame.isTerminal(gState) ? ZeroGame.utility(gState, 1) : null,
    children: []
};
const freshState = new GeneratedTreeState(rootNode, {}, rootNode.id, { nodesEvaluated: 0, branchesPruned: 0 }, { [rootNode.id]: gState });
console.log(JSON.stringify(freshState, null, 2));
