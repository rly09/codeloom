import React, { useMemo } from 'react';
import ReactFlow, { 
    Background, 
    Controls, 
    MiniMap, 
    BackgroundVariant,
    Node,
    Edge,
    OnNodesChange,
    OnEdgesChange,
    NodeMouseHandler
} from 'reactflow';
import 'reactflow/dist/style.css';
import FileNode from './FileNode';
import { GraphIntelligence } from '../hooks/useAtlasGraph';

const nodeTypes = {
    fileNode: FileNode,
};

interface GraphCanvasProps {
    nodes: Node[];
    edges: Edge[];
    onNodesChange: OnNodesChange;
    onEdgesChange: OnEdgesChange;
    onNodeClick?: NodeMouseHandler;
    intelligence?: GraphIntelligence;
}

const GraphCanvas = ({ nodes, edges, onNodesChange, onEdgesChange, onNodeClick, intelligence }: GraphCanvasProps) => {
    const defaultEdgeOptions = useMemo(() => ({
        style: { stroke: '#3f3f46', strokeWidth: 1.5 },
        animated: true,
    }), []);

    const enrichedNodes = useMemo(() => {
        if (!intelligence) return nodes;
        return nodes.map(node => {
            const isDeadCode = intelligence.deadCode.includes(node.id);
            const isCycle = intelligence.cycles.some(cycle => cycle.includes(node.id));
            if (isDeadCode || isCycle) {
                return {
                    ...node,
                    data: {
                        ...node.data,
                        isDeadCode,
                        isCycle
                    }
                };
            }
            return node;
        });
    }, [nodes, intelligence]);

    const enrichedEdges = useMemo(() => {
        if (!intelligence) return edges;
        return edges.map(edge => {
            const isCycle = intelligence.cycles.some(cycle => cycle.includes(edge.source) && cycle.includes(edge.target));
            if (isCycle) {
                return {
                    ...edge,
                    style: { stroke: '#ef4444', strokeWidth: 2 },
                    animated: true,
                };
            }
            return edge;
        });
    }, [edges, intelligence]);

    return (
        <div className="h-full w-full bg-zinc-950 relative">
            {nodes.length === 0 && (
                <div className="absolute inset-0 flex items-center justify-center z-10 text-zinc-500 pointer-events-none">
                    <p>No graph nodes found. Run "Analyze Project" or check filters.</p>
                </div>
            )}
            <ReactFlow
                nodes={enrichedNodes}
                edges={enrichedEdges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onNodeClick={onNodeClick}
                nodeTypes={nodeTypes}
                defaultEdgeOptions={defaultEdgeOptions}
                fitView
                className="bg-zinc-950"
            >
                <Background 
                    color="#27272a" 
                    variant={BackgroundVariant.Dots} 
                    gap={20} 
                    size={1} 
                />
                <Controls 
                    className="!bg-zinc-900 !border-zinc-800 !fill-zinc-400 [&_button]:!border-zinc-800 [&_button:hover]:!bg-zinc-800"
                />
                <MiniMap 
                    nodeStrokeColor="#3f3f46"
                    nodeColor="#18181b"
                    maskColor="rgba(9, 9, 11, 0.7)"
                    className="!bg-zinc-900 !border-zinc-800"
                />
            </ReactFlow>
        </div>
    );
};

export default GraphCanvas;
