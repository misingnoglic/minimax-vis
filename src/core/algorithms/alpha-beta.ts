import { GeneratedTreeState } from '../games/generated-tree';
import type { TreeNode } from '../games/generated-tree';
import type { IGame } from '../games/IGame';

export const AlphaBeta = {
    alphaBeta: function* (initialState: GeneratedTreeState, game?: IGame<any, any>): Generator<any, any, any> {
        const cloneTree = (n: TreeNode): TreeNode => ({ ...n, children: n.children ? n.children.map(cloneTree) : [] });

        let currentS = new GeneratedTreeState(
            cloneTree(initialState.treeData),
            { ...initialState.nodeStates },
            initialState.activeNodeId,
            { ...initialState.stats },
            { ...initialState.gameStates }
        );

        function* traverse(node: TreeNode, alpha: number, beta: number, depth: number): Generator<any, number, any> {
            currentS.activeNodeId = node.id;
            currentS.stats.nodesEvaluated++;

            // Lazy Expansion
            if (game && currentS.gameStates && currentS.gameStates[node.id]) {
                const gState = currentS.gameStates[node.id];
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

            currentS.nodeStates[node.id] = {
                value: node.isMax ? -Infinity : Infinity,
                alpha,
                beta,
                isPruned: false
            };

            yield { state: { ...currentS, nodeStates: { ...currentS.nodeStates } }, note: 'NODE_VISITED', event: 'NODE_VISITED' };

            if (node.isLeaf) {
                currentS.nodeStates[node.id].value = node.value as number;
                yield { state: { ...currentS, nodeStates: { ...currentS.nodeStates } }, note: 'VALUE_RETURNED', event: 'VALUE_RETURNED' };
                return node.value as number;
            }

            let bestValue = node.isMax ? -Infinity : Infinity;
            let bestChildId: string | undefined = undefined;

            for (let i = 0; i < node.children.length; i++) {
                const child = node.children[i];

                const childValue = yield* traverse(child, alpha, beta, depth + 1);

                currentS.activeNodeId = node.id; // Return context

                if (node.isMax) {
                    if (childValue > bestValue) {
                        bestValue = childValue;
                        bestChildId = child.id;
                    }
                    alpha = Math.max(alpha, bestValue);
                    currentS.nodeStates[node.id].alpha = alpha;
                } else {
                    if (childValue < bestValue) {
                        bestValue = childValue;
                        bestChildId = child.id;
                    }
                    beta = Math.min(beta, bestValue);
                    currentS.nodeStates[node.id].beta = beta;
                }

                currentS.nodeStates[node.id].value = bestValue;
                currentS.nodeStates[node.id].bestChild = bestChildId;
                yield { state: { ...currentS, nodeStates: { ...currentS.nodeStates } }, note: 'UPDATED_BOUNDS', event: 'UPDATED_BOUNDS' };

                // Alpha-Beta Pruning Condition
                if (beta <= alpha) {
                    // Count how many nodes we are saving from evaluation
                    let prunedNodesCount = 0;

                    // Mark remaining children as pruned
                    for (let j = i + 1; j < node.children.length; j++) {
                        const prunedChild = node.children[j];
                        const markPruned = (n: TreeNode) => {
                            prunedNodesCount++;
                            currentS.nodeStates[n.id] = { ...(currentS.nodeStates[n.id] || {}), isPruned: true };
                            if (n.children) n.children.forEach(markPruned);
                        };
                        markPruned(prunedChild);
                    }

                    currentS.stats.branchesPruned += prunedNodesCount;

                    yield { state: { ...currentS, nodeStates: { ...currentS.nodeStates } }, note: 'BRANCH_PRUNED', event: 'BRANCH_PRUNED' };
                    break; // Stop evaluating further children
                }
            }

            yield { state: { ...currentS, nodeStates: { ...currentS.nodeStates } }, note: 'VALUE_RETURNED', event: 'VALUE_RETURNED' };
            return bestValue;
        }

        yield* traverse(currentS.treeData, -Infinity, Infinity, 0);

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

        currentS.activeNodeId = null;
        return { state: currentS, note: 'Finished Alpha-Beta' };
    }
};
