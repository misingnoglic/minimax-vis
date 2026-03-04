import React, { useMemo } from 'react';
import type { TreeNode, NodeState } from '../core/games/generated-tree';

interface LayoutNode extends TreeNode {
    x: number;
    y: number;
    width: number;
    displayX?: number;
    displayY?: number;
    children: LayoutNode[];
}

const layoutTree = (node: TreeNode | null, depth: number, width: number, totalWidth: number): LayoutNode | null => {
    if (!node) return null;

    if (!node.children || node.children.length === 0) {
        return { ...node, x: width / 2, y: depth, width: width, children: [] } as LayoutNode;
    }

    const childWidth = width / node.children.length;
    let currentX = 0;

    const layoutChildren = node.children.map(child => {
        const childLayout = layoutTree(child, depth + 1, childWidth, totalWidth);
        const shiftedLayout = shiftTree(childLayout, currentX);
        currentX += childWidth;
        return shiftedLayout as LayoutNode;
    });

    const x = layoutChildren.reduce((sum, c) => sum + (c ? c.x : 0), 0) / layoutChildren.length;

    return { ...node, x, y: depth, width, children: layoutChildren } as LayoutNode;
};

const shiftTree = (layout: LayoutNode | null, dx: number): LayoutNode | null => {
    if (!layout) return null;
    return {
        ...layout,
        x: layout.x + dx,
        children: layout.children ? layout.children.map(c => shiftTree(c as LayoutNode, dx) as LayoutNode) : []
    };
};

interface TreeVisualizerProps {
    treeData: TreeNode;
    nodeStates: Record<string, NodeState>;
    activeNodeId: string | null;
}

const TreeVisualizer: React.FC<TreeVisualizerProps> = ({ treeData, nodeStates, activeNodeId }) => {
    const containerWidth = 1000;
    const paddingY = 40;
    const paddingX = 20;

    const totalNodes = useMemo(() => {
        if (!treeData) return 0;
        const count = (n: TreeNode): number => {
            if (!n) return 0;
            return 1 + (n.children ? n.children.reduce((sum, c) => sum + count(c), 0) : 0);
        };
        return count(treeData);
    }, [treeData]);

    const globalMaxDepth = useMemo(() => {
        if (!treeData) return 0;
        let max = 0;
        const findD = (n: TreeNode, d: number) => {
            if (d > max) max = d;
            if (n.children) n.children.forEach(c => findD(c, d + 1));
        };
        findD(treeData, 0);
        return max;
    }, [treeData]);

    const parentMap = useMemo(() => {
        const map = new Map<string, string>();
        if (!treeData) return map;
        const traverse = (n: TreeNode) => {
            if (n.children) {
                for (const c of n.children) {
                    map.set(c.id, n.id);
                    traverse(c);
                }
            }
        };
        traverse(treeData);
        return map;
    }, [treeData]);

    const activePathSet = useMemo(() => {
        const set = new Set<string>();
        let curr = activeNodeId;
        while (curr) {
            set.add(curr);
            curr = parentMap.get(curr) || null;
        }
        return set;
    }, [activeNodeId, parentMap]);

    const displayTree = useMemo(() => {
        if (!treeData) return null;
        if (totalNodes <= 400) return treeData;

        const bestPathSet = new Set<string>();
        let p: TreeNode | null = treeData;
        while (p) {
            if (nodeStates[p.id]?.isBestPath) {
                bestPathSet.add(p.id);
                const bestChildId: string | undefined = nodeStates[p.id]?.bestChild;
                if (bestChildId && p.children) {
                    p = p.children.find(c => c.id === bestChildId) || null;
                } else {
                    break;
                }
            } else {
                break;
            }
        }

        const buildPartial = (n: TreeNode, depth: number): TreeNode => {
            let children: TreeNode[] = [];

            const expandTopLevels = 2;
            const expandForActive = activePathSet.has(n.id);
            const expandForBest = bestPathSet.has(n.id);

            if (depth < expandTopLevels || expandForActive || expandForBest) {
                children = (n.children || []).map(c => buildPartial(c, depth + 1));
            }

            return { ...n, children };
        };

        return buildPartial(treeData, 0);
    }, [treeData, totalNodes, activePathSet, nodeStates]);

    const layout = useMemo(() => {
        if (!displayTree) return null;
        return layoutTree(displayTree, 0, containerWidth - paddingX * 2, containerWidth);
    }, [displayTree]);

    if (!layout) return <div>Computing layout...</div>;

    const localMaxDepth = (() => {
        let max = 0;
        const findDepth = (n: LayoutNode) => {
            if (n.y > max) max = n.y;
            if (n.children) n.children.forEach(findDepth);
        };
        findDepth(layout);
        return max;
    })();

    const actualMaxDepth = totalNodes <= 400 ? localMaxDepth : globalMaxDepth;
    const containerHeight = Math.max(400, actualMaxDepth * 60 + paddingY * 2);
    // Ensure we don't divide by zero if tree is just the root node
    const depthStep = actualMaxDepth > 0 ? (containerHeight - paddingY * 2) / actualMaxDepth : 60;

    // Flatten the layout to easily map SVG nodes and edges
    const nodes: LayoutNode[] = [];
    const edges: { source: LayoutNode, target: LayoutNode }[] = [];

    const traverse = (node: LayoutNode, parent: LayoutNode | null) => {
        const finalY = paddingY + node.y * depthStep;
        const finalX = paddingX + node.x;

        const vNode = { ...node, displayX: finalX, displayY: finalY };
        nodes.push(vNode);

        if (parent) {
            edges.push({
                source: parent,
                target: vNode,
            });
        }

        if (node.children) {
            node.children.forEach(c => traverse(c, vNode));
        }
    };

    traverse(layout, null);

    // Compute bounding box to center the visible portion of the tree
    const padding = 60;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    if (nodes.length > 0) {
        nodes.forEach(n => {
            if (n.displayX !== undefined && n.displayX < minX) minX = n.displayX;
            if (n.displayX !== undefined && n.displayX > maxX) maxX = n.displayX;
            if (n.displayY !== undefined && n.displayY < minY) minY = n.displayY;
            if (n.displayY !== undefined && n.displayY > maxY) maxY = n.displayY;
        });
    } else {
        minX = 0;
        maxX = containerWidth;
        minY = 0;
        maxY = containerHeight;
    }

    const viewBoxWidth = Math.max(containerWidth, maxX - minX + padding * 2);
    const viewBoxHeight = Math.max(containerHeight, maxY - minY + padding * 2);

    // Fallback to center if it's smaller than minimum
    const vX = minX === Infinity ? 0 : minX - padding;
    const vY = minY === Infinity ? 0 : minY - padding;

    const renderNode = (n: LayoutNode) => {
        const state = nodeStates[n.id] || {};
        const isActive = n.id === activeNodeId;
        const isPruned = state.isPruned;

        const isBestPath = state.isBestPath;
        const isActivePath = activePathSet.has(n.id);

        // Style colors
        let fill = '#1e293b'; // slate-800
        let stroke = '#94a3b8'; // slate-400
        let textColor = '#f8fafc'; // slate-50

        if (isPruned) {
            fill = '#334155'; // slate-700
            stroke = '#475569'; // slate-600
            textColor = '#64748b'; // slate-500
        } else if (isActive) {
            fill = '#3b82f6'; // blue-500
            stroke = '#60a5fa'; // blue-400
        } else if (isBestPath) {
            fill = '#ca8a04'; // yellow-600
            stroke = '#fde047'; // yellow-300
            textColor = '#fef08a'; // yellow-200
        } else if (isActivePath) {
            fill = '#1e3a8a'; // blue-900 
            stroke = '#3b82f6'; // blue-500
        }

        // Shape (Max = Square, Min = Circle)
        const size = 28;
        const isCollapsed = !n.isLeaf && n.children.length === 0;

        // Determine the value to show (either resolved value or current bound)
        let displayValue: string | number = '';
        if (state.value !== undefined && state.value !== null && state.value !== Infinity && state.value !== -Infinity) {
            displayValue = state.value;
        } else if (n.isLeaf && n.value !== null) {
            displayValue = n.value;
        }

        const shape = n.isMax ? (
            <polygon points={`0,${-size / 2} ${-size / 2},${size / 2} ${size / 2},${size / 2}`} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
        ) : (
            <polygon points={`0,${size / 2} ${-size / 2},${-size / 2} ${size / 2},${-size / 2}`} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
        );

        return (
            <g key={n.id} transform={`translate(${n.displayX}, ${n.displayY})`}>
                {shape}
                <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={textColor}
                    fontSize="12"
                    fontWeight="bold"
                    y={n.isMax ? 5 : -5}
                >
                    {displayValue}
                </text>

                {isCollapsed && (
                    <text y={size / 2 + 10} textAnchor="middle" fill="#475569" fontSize="12" fontWeight="bold">...</text>
                )}

                {/* Hover/Tooltip debug via title */}
                <title>{`ID: ${n.id}\nMax: ${n.isMax}\nAlpha: ${state.alpha}\nBeta: ${state.beta}`}</title>
            </g>
        );
    };

    return (
        <svg width="100%" height="100%" viewBox={`${vX} ${vY} ${viewBoxWidth} ${viewBoxHeight}`} preserveAspectRatio="xMidYMid meet" style={{ minHeight: containerHeight, minWidth: containerWidth }}>
            {/* Edges */}
            {edges.map((e, idx) => {
                const sourceState = nodeStates[e.source.id] || {};
                const targetState = nodeStates[e.target.id] || {};
                const isPruned = targetState.isPruned;
                const isBestPath = sourceState.bestChild === e.target.id && sourceState.isBestPath;
                const isActivePath = activePathSet.has(e.source.id) && activePathSet.has(e.target.id);

                let color = '#475569';
                let strokeWidth = 2;
                let strokeDasharray = "none";

                if (isPruned) {
                    color = '#334155';
                    strokeWidth = 1;
                    strokeDasharray = "4 4";
                } else if (isBestPath) {
                    color = '#eab308'; // yellow-500
                    strokeWidth = 4;
                } else if (isActivePath) {
                    color = '#3b82f6'; // blue-500
                    strokeWidth = 3;
                }

                return (
                    <line
                        key={idx}
                        x1={e.source.displayX}
                        y1={e.source.displayY}
                        x2={e.target.displayX}
                        y2={e.target.displayY}
                        stroke={color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={strokeDasharray}
                    />
                );
            })}

            {/* Nodes */}
            {nodes.map(renderNode)}
        </svg>
    );
};

export default TreeVisualizer;
