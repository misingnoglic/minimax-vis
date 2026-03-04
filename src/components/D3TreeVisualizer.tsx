import React, { useMemo, useRef, useEffect, useState } from 'react';
import * as d3 from 'd3';
import type { TreeNode, NodeState } from '../core/games/generated-tree';

interface D3TreeVisualizerProps {
    treeData: TreeNode | null;
    nodeStates: Record<string, NodeState>;
    activeNodeId: string | null;
}

const D3TreeVisualizer: React.FC<D3TreeVisualizerProps> = ({ treeData, nodeStates, activeNodeId }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const svgRef = useRef<SVGSVGElement>(null);
    const gRef = useRef<SVGGElement>(null);
    const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
    const [hoverTooltip, setHoverTooltip] = useState<{ id: string, x: number, y: number } | null>(null);

    // Track SVG dimensions to re-center
    useEffect(() => {
        const updateDimensions = () => {
            if (containerRef.current) {
                setDimensions({
                    width: containerRef.current.clientWidth,
                    height: containerRef.current.clientHeight
                });
            }
        };

        window.addEventListener('resize', updateDimensions);
        updateDimensions();
        // Give it a tiny delay to ensure layout shifts are done
        setTimeout(updateDimensions, 50);

        return () => window.removeEventListener('resize', updateDimensions);
    }, []);

    // Setup D3 Zoom on the SVG element
    useEffect(() => {
        if (!svgRef.current || !gRef.current) return;

        const svg = d3.select(svgRef.current);
        const g = d3.select(gRef.current);

        const zoom = d3.zoom<SVGSVGElement, unknown>()
            .scaleExtent([0.1, 3])
            .on('zoom', (event) => {
                g.attr('transform', event.transform.toString());
            });

        svg.call(zoom);

        // Initial center
        if (dimensions.width > 0 && dimensions.height > 0) {
            svg.call(zoom.transform, d3.zoomIdentity.translate(dimensions.width / 2, 50).scale(1));
        }
    }, [dimensions]);

    const activePathSet = useMemo(() => {
        const map = new Map<string, string>();
        if (treeData) {
            const traverseMap = (n: TreeNode) => {
                if (n.children) {
                    for (const c of n.children) {
                        map.set(c.id, n.id);
                        traverseMap(c);
                    }
                }
            };
            traverseMap(treeData);
        }

        const set = new Set<string>();
        let curr = activeNodeId;
        while (curr) {
            set.add(curr);
            curr = map.get(curr) || null;
        }
        return set;
    }, [activeNodeId, treeData]);

    const displayData = useMemo(() => {
        if (!treeData) return null;

        // Optionally, we could truncate the tree for D3 if it's too massive, 
        // but D3 handles large DOMs better than standard React rendering. 
        // For now, we will render the whole tree as we did for the SVG.

        // If the tree is larger than 500 nodes, truncate it to the active path/best path to save performance
        let count = 0;
        const countNodes = (n: TreeNode) => { count++; if (n.children) n.children.forEach(countNodes); };
        countNodes(treeData);

        if (count <= 500) return treeData;

        // Truncate logic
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
            const expandTopLevels = 2; // Always show first 2 levels
            if (depth < expandTopLevels || activePathSet.has(n.id) || bestPathSet.has(n.id)) {
                children = (n.children || []).map(c => buildPartial(c, depth + 1));
            }
            return { ...n, children };
        };

        return buildPartial(treeData, 0);
    }, [treeData, activePathSet, nodeStates]);

    const layoutData = useMemo(() => {
        if (!displayData) return { nodes: [], links: [] };

        // Define the hierarchy
        const root = d3.hierarchy<TreeNode>(displayData, d => d.children);

        // A standard d3.tree layout calculates absolute x/y
        // We set nodeSize or size. nodeSize is usually better for scrolling/panning large trees
        const treeLayout = d3.tree<TreeNode>().nodeSize([60, 80]); // dx=60, dy=80

        treeLayout(root);

        const nodes = root.descendants();
        const links = root.links();

        return { nodes, links };
    }, [displayData]);

    if (!treeData) return <div className="p-4 text-slate-400">Loading tree data...</div>;

    const renderLink = (link: d3.HierarchyLink<TreeNode>) => {
        const sourceState = nodeStates[link.source.data.id] || {};
        const targetState = nodeStates[link.target.data.id] || {};

        const isPruned = targetState.isPruned;
        const isBestPath = sourceState.bestChild === link.target.data.id && sourceState.isBestPath;
        const isActivePath = activePathSet.has(link.source.data.id) && activePathSet.has(link.target.data.id);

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

        // Draw a smooth bezier curve between nodes
        const d = d3.linkVertical<any, any>()
            .x(d => d.x)
            .y(d => d.y)({
                source: link.source,
                target: link.target
            });

        return (
            <path
                key={`${link.source.data.id}-${link.target.data.id}`}
                d={d || undefined}
                fill="none"
                stroke={color}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
            />
        );
    };

    const renderNode = (n: d3.HierarchyPointNode<TreeNode>) => {
        const data = n.data;
        const state = nodeStates[data.id] || {};
        const isActive = data.id === activeNodeId;
        const isPruned = state.isPruned;
        const isBestPath = state.isBestPath;
        const isActivePath = activePathSet.has(data.id);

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

        const size = 28;
        const isCollapsed = !data.isLeaf && (!data.children || data.children.length === 0);

        let displayValue: string | number = '';
        if (state.value !== undefined && state.value !== null && state.value !== Infinity && state.value !== -Infinity) {
            displayValue = state.value;
        } else if (data.isLeaf && data.value !== null) {
            displayValue = data.value;
        }

        const shape = data.isMax ? (
            <polygon points={`0,${-size / 2} ${-size / 2},${size / 2} ${size / 2},${size / 2}`} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
        ) : (
            <polygon points={`0,${size / 2} ${-size / 2},${-size / 2} ${size / 2},${-size / 2}`} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
        );

        return (
            <g
                key={data.id}
                transform={`translate(${n.x}, ${n.y})`}
                className="cursor-pointer"
                onMouseEnter={(e) => setHoverTooltip({ id: data.id, x: e.clientX, y: e.clientY })}
                onMouseMove={(e) => setHoverTooltip(prev => prev ? { ...prev, x: e.clientX, y: e.clientY } : prev)}
                onMouseLeave={() => setHoverTooltip(null)}
            >
                {shape}
                <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={textColor}
                    fontSize="12"
                    fontWeight="bold"
                    pointerEvents="none"
                    y={data.isMax ? 5 : -5}
                >
                    {displayValue}
                </text>

                {isCollapsed && (
                    <text y={size / 2 + 10} textAnchor="middle" fill="#475569" fontSize="12" fontWeight="bold">...</text>
                )}
            </g>
        );
    };

    return (
        <div ref={containerRef} className="w-full h-full relative overflow-hidden bg-slate-900 rounded-lg">
            {/* Legend / Overlay */}
            <div className="absolute top-4 left-4 flex gap-4 text-xs font-mono p-2 bg-slate-800/80 rounded border border-slate-700 backdrop-blur-sm z-10 text-slate-400">
                <div className="flex items-center gap-2 pointer-events-none select-none">
                    <div className="w-3 h-3 bg-blue-500 rounded-sm"></div> Active
                </div>
                <div className="flex items-center gap-2 pointer-events-none select-none">
                    <div className="w-3 h-3 bg-yellow-500 rounded-sm"></div> Best Path
                </div>
                <div className="flex items-center gap-2 pointer-events-none select-none">
                    <div className="w-3 h-3 border border-slate-600 border-dashed rounded-sm"></div> Pruned
                </div>
                <div className="flex items-center gap-2 text-slate-500 pointer-events-none select-none ml-4">
                    Hover nodes for details
                </div>
            </div>

            {/* SVG Interactive Canvas */}
            <svg
                ref={svgRef}
                width="100%"
                height="100%"
                className="cursor-move focus:outline-none"
            >
                <g ref={gRef}>
                    {/* Render Links */}
                    <g className="links">
                        {layoutData.links.map(renderLink)}
                    </g>
                    {/* Render Nodes */}
                    <g className="nodes">
                        {(layoutData.nodes as d3.HierarchyPointNode<TreeNode>[]).map(renderNode)}
                    </g>
                </g>
            </svg>

            {/* Hover Tooltip Overlay */}
            {hoverTooltip && (() => {
                const node = layoutData.nodes.find(n => n.data.id === hoverTooltip.id);
                if (!node) return null;
                const state = nodeStates[hoverTooltip.id] || {};

                const formatBound = (val: number | undefined) => {
                    if (val === Infinity) return '∞';
                    if (val === -Infinity) return '-∞';
                    if (val === undefined) return '-';
                    return val;
                };

                return (
                    <div
                        className="fixed z-50 pointer-events-none bg-slate-800/95 border border-slate-600 p-3 rounded-lg shadow-xl text-xs text-slate-200 min-w-[140px] backdrop-blur transition-opacity duration-150"
                        style={{ left: hoverTooltip.x + 15, top: hoverTooltip.y + 15 }}
                    >
                        <div className="font-bold text-sm mb-2 text-white border-b border-slate-700 pb-1 flex justify-between">
                            <span>{node.data.isMax ? 'Max Node' : 'Min Node'}</span>
                            <span className="text-slate-400 font-mono text-[10px] ml-2 mt-0.5">{node.data.id}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
                            <div className="text-slate-400">Value:</div>
                            <div className="font-semibold">{formatBound(state.value !== undefined ? state.value : node.data.value ? node.data.value : undefined)}</div>

                            <div className="text-red-400">Alpha (α):</div>
                            <div className="font-mono text-white">{formatBound(state.alpha)}</div>

                            <div className="text-blue-400">Beta (β):</div>
                            <div className="font-mono text-white">{formatBound(state.beta)}</div>

                            <div className="text-slate-400">Status:</div>
                            <div className={state.isPruned ? 'text-red-400 font-semibold' : 'text-emerald-400'}>
                                {state.isPruned ? 'Pruned' : 'Explored'}
                            </div>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
};

export default D3TreeVisualizer;
