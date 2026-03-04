import { GeneratedTreeState } from '../games/generated-tree';
import type { TreeNode } from '../games/generated-tree';
import type { IGame } from '../games/IGame';

export const Algorithms = {
    minimax: function* (initialState: GeneratedTreeState, game?: IGame<any, any>): Generator<any, any, any> {
        // Generate deep copy of nodeStates so we don't mutate state history
        // Also clone treeData deeply if we are going to lazily expand it
        const cloneTree = (n: TreeNode): TreeNode => ({ ...n, children: n.children ? n.children.map(cloneTree) : [] });

        let currentS = new GeneratedTreeState(
            cloneTree(initialState.treeData),
            { ...initialState.nodeStates },
            initialState.activeNodeId,
            { ...initialState.stats },
            { ...initialState.gameStates }
        );

        function* traverse(node: TreeNode, depth: number): Generator<any, number, any> {
            currentS.activeNodeId = node.id;
            currentS.stats.nodesEvaluated++;

            // Lazy Expansion
            if (game && currentS.gameStates && currentS.gameStates[node.id]) {
                const gState = currentS.gameStates[node.id];
                // If it claims not to be a leaf but has no children, we must expand it
                if (!node.isLeaf && (!node.children || node.children.length === 0)) {
                    if (game.isTerminal(gState)) {
                        node.isLeaf = true;
                        node.value = game.utility(gState, 1);
                    } else {
                        const actions = game.actions(gState);
                        if (actions.length === 0) {
                            node.isLeaf = true;
                            node.value = game.utility(gState, 1);
                        } else {
                            node.children = actions.map((action, idx) => {
                                const childId = `${node.id}-${idx}`;
                                const childState = game.result(gState, action);
                                currentS.gameStates![childId] = childState;
                                return {
                                    id: childId,
                                    isMax: game.player(childState) === 1,
                                    isLeaf: game.isTerminal(childState),
                                    value: game.isTerminal(childState) ? game.utility(childState, 1) : null,
                                    children: []
                                };
                            });
                            // Trigger a top-level clone of treeData so React detects the structural change
                            currentS.treeData = { ...currentS.treeData };
                        }
                    }
                }
            }

            // Initialize node state
            currentS.nodeStates[node.id] = {
                value: node.isMax ? -Infinity : Infinity
            };

            yield { state: { ...currentS, nodeStates: { ...currentS.nodeStates } }, note: 'NODE_VISITED', event: 'NODE_VISITED' };

            if (node.isLeaf) {
                currentS.nodeStates[node.id].value = node.value as number;
                yield { state: { ...currentS, nodeStates: { ...currentS.nodeStates } }, note: 'VALUE_RETURNED', event: 'VALUE_RETURNED' };
                return node.value as number;
            }

            let bestValue = node.isMax ? -Infinity : Infinity;
            let bestChildId: string | undefined = undefined;

            for (const child of node.children) {
                const childValue = yield* traverse(child, depth + 1);

                currentS.activeNodeId = node.id; // Return to current node

                if (node.isMax) {
                    if (childValue > bestValue) {
                        bestValue = childValue;
                        bestChildId = child.id;
                    }
                } else {
                    if (childValue < bestValue) {
                        bestValue = childValue;
                        bestChildId = child.id;
                    }
                }

                currentS.nodeStates[node.id].value = bestValue;
                currentS.nodeStates[node.id].bestChild = bestChildId;
                yield { state: { ...currentS, nodeStates: { ...currentS.nodeStates } }, note: 'UPDATED_VALUE', event: 'UPDATED_VALUE' };
            }

            yield { state: { ...currentS, nodeStates: { ...currentS.nodeStates } }, note: 'VALUE_RETURNED', event: 'VALUE_RETURNED' };
            return bestValue;
        }

        yield* traverse(currentS.treeData, 0);

        // Trace best path
        let currNode: TreeNode | undefined = currentS.treeData;
        while (currNode) {
            currentS.nodeStates[currNode.id].isBestPath = true;
            const childId: string | undefined = currentS.nodeStates[currNode.id].bestChild;
            if (childId) {
                currNode = currNode.children.find(c => c.id === childId);
            } else {
                currNode = undefined;
            }
        }

        currentS.activeNodeId = null; // Finished
        return { state: currentS, note: 'Finished Minimax' };
    }
};
