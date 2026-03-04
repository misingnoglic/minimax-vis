export interface TreeNode {
    id: string;
    isMax: boolean;
    isLeaf: boolean;
    value: number | null;
    children: TreeNode[];
}

export interface NodeState {
    value?: number;
    alpha?: number;
    beta?: number;
    isPruned?: boolean;
    bestChild?: string;
    isBestPath?: boolean;
}

export interface TreeStats {
    nodesEvaluated: number;
    branchesPruned: number;
}

export class GeneratedTreeState {
    treeData: TreeNode;
    nodeStates: Record<string, NodeState>;
    activeNodeId: string | null;
    stats: TreeStats;
    gameStates: Record<string, any>;

    constructor(
        treeData: TreeNode,
        nodeStates: Record<string, NodeState> = {},
        activeNodeId: string | null = null,
        stats: TreeStats = { nodesEvaluated: 0, branchesPruned: 0 },
        gameStates: Record<string, any> = {}
    ) {
        this.treeData = treeData;
        this.nodeStates = nodeStates;
        this.activeNodeId = activeNodeId;
        this.stats = stats;
        this.gameStates = gameStates;
    }
}

export const GeneratedTreeGame = {
    id: 'generated-tree',
    name: 'Generated Tree',
    description: 'An abstract N-ary tree for visualizing adversarial search algorithms.',

    defaultParams: {
        depth: 3,
        branchingFactor: 3,
        moveOrdering: 'random',
        useCustomTree: false,
        treeSyntax: '[[3, 12], [8, 2]]'
    },

    initialState: (params: any) => {
        let treeData: TreeNode;
        let nextId = 0;

        if (params.useCustomTree) {
            let parsedData: any;
            try {
                parsedData = new Function(`return ${params.treeSyntax}`)();
                // Ensure it parsed into something usable
                if (parsedData === undefined || parsedData === null) {
                    parsedData = [[0, 0]];
                }
            } catch (e) {
                // User is likely actively typing an incomplete array syntax
                parsedData = [[0, 0]];
            }

            const parseNode = (data: any, isMax: boolean): TreeNode => {
                const id = `node-${nextId++}`;
                if (typeof data === 'number') {
                    return { id, isMax, isLeaf: true, value: data, children: [] };
                }
                if (Array.isArray(data)) {
                    // Special case for the root of the "slides" example where 4 arrays are given flatly
                    // If we are at the Max Root and given exactly 4 arrays of numbers, let's auto-group them 
                    // into 2 branches of 2 to match the classic depth-3 Alpha-Beta example shape.
                    if (isMax && data.length === 4 && data.every(d => Array.isArray(d))) {
                        const leftChild = parseNode([data[0], data[1]], !isMax);
                        const rightChild = parseNode([data[2], data[3]], !isMax);
                        return { id, isMax, isLeaf: false, value: null, children: [leftChild, rightChild] };
                    }

                    const children = data.map(child => parseNode(child, !isMax));
                    return { id, isMax, isLeaf: false, value: null, children };
                }
                return { id, isMax, isLeaf: true, value: 0, children: [] };
            };

            treeData = parseNode(parsedData, true);
        } else {
            const safeParse = (val: any, defaultVal: number, maxVal: number) => {
                if (val === undefined || val === null || val === '') return defaultVal;
                const parsed = parseInt(val, 10);
                if (isNaN(parsed) || parsed < 0) return defaultVal;
                return Math.min(parsed, maxVal);
            };

            const depth = safeParse(params.depth, 3, 8);
            const branchingFactor = safeParse(params.branchingFactor, 3, 5);

            const generateNode = (currentDepth: number, isMax: boolean): TreeNode => {
                const id = `node-${nextId++}`;
                if (currentDepth <= 0) {
                    return { id, isMax, isLeaf: true, value: Math.floor(Math.random() * 21) - 10, children: [] };
                }

                const children: TreeNode[] = [];
                for (let i = 0; i < branchingFactor; i++) {
                    children.push(generateNode(currentDepth - 1, !isMax));
                }
                return { id, isMax, isLeaf: false, value: null, children };
            };

            treeData = generateNode(depth, true);
        }

        const moveOrdering = params.moveOrdering || 'random';
        if (moveOrdering !== 'random') {
            const evaluateAndSortTree = (node: TreeNode): number => {
                if (node.isLeaf) return node.value as number;

                const childPairs = node.children.map(c => ({ node: c, val: evaluateAndSortTree(c) }));

                if (moveOrdering === 'optimal') {
                    childPairs.sort((a, b) => node.isMax ? b.val - a.val : a.val - b.val);
                } else if (moveOrdering === 'worst') {
                    childPairs.sort((a, b) => node.isMax ? a.val - b.val : b.val - a.val);
                }

                node.children = childPairs.map(p => p.node);

                return node.isMax
                    ? Math.max(...childPairs.map(p => p.val))
                    : Math.min(...childPairs.map(p => p.val));
            };

            evaluateAndSortTree(treeData);
        }

        return new GeneratedTreeState(treeData, {}, treeData.id, { nodesEvaluated: 0, branchesPruned: 0 });
    },
};
