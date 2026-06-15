import { useState, useCallback, useEffect } from 'react';
import { Node, Edge, useNodesState, useEdgesState } from 'reactflow';
import { AtlasGraph, AtlasNode, AtlasEdge } from '../../../types/graph';

export interface GraphIntelligence {
    cycles: string[][];
    deadCode: string[];
}

export const useAtlasGraph = () => {
    const [nodes, setNodes, onNodesChange] = useNodesState([]);
    const [edges, setEdges, onEdgesChange] = useEdgesState([]);
    const [loading, setLoading] = useState(true);
    const [intelligence, setIntelligence] = useState<GraphIntelligence>({ cycles: [], deadCode: [] });
    const [lastCommand, setLastCommand] = useState<string | null>(null);

    const transformGraph = useCallback((graph: AtlasGraph, currentIntelligence?: GraphIntelligence) => {
        console.log('Transforming graph data:', graph);
        
        if (!graph.nodes || graph.nodes.length === 0) {
            console.warn('Received empty graph nodes');
            setNodes([]);
            setEdges([]);
            setLoading(false);
            return;
        }

        const rfEdges: Edge[] = graph.edges.map((edge: AtlasEdge) => ({
            id: edge.id,
            source: edge.source,
            target: edge.target,
            label: edge.type,
            animated: edge.type === 'import',
            style: { stroke: '#3f3f46', strokeWidth: 1.5 },
        }));

        import('dagre').then((dagre) => {
            const dagreGraph = new dagre.graphlib.Graph();
            dagreGraph.setDefaultEdgeLabel(() => ({}));
            // Configure layout
            dagreGraph.setGraph({ rankdir: 'LR', nodesep: 100, ranksep: 200 });

            // Add nodes to dagre
            const initialRfNodes: Node[] = graph.nodes.map((node: AtlasNode) => ({
                id: node.id,
                type: 'fileNode',
                position: { x: 0, y: 0 },
                data: { 
                    label: node.label, 
                    type: node.type,
                    metadata: node.metadata 
                },
            }));

            initialRfNodes.forEach((node) => {
                // Approximate width/height of a FileNode
                dagreGraph.setNode(node.id, { width: 250, height: 60 });
            });

            rfEdges.forEach((edge) => {
                dagreGraph.setEdge(edge.source, edge.target);
            });

            // Calculate layout
            dagre.layout(dagreGraph);

            // Apply calculated positions
            const positionedNodes = initialRfNodes.map((node) => {
                const nodeWithPosition = dagreGraph.node(node.id);
                // Adjust position to center node
                return {
                    ...node,
                    position: {
                        x: nodeWithPosition.x - 250 / 2,
                        y: nodeWithPosition.y - 60 / 2,
                    },
                };
            });

            console.log('React Flow Nodes (Dagre):', positionedNodes);
            console.log('React Flow Edges:', rfEdges);

            setNodes(positionedNodes);
            setEdges(rfEdges);
            if (currentIntelligence) {
                setIntelligence(currentIntelligence);
            }
            setLoading(false);
        }).catch(err => {
            console.error('Failed to load dagre', err);
            setLoading(false);
        });
    }, [setNodes, setEdges]);

    useEffect(() => {
        const handleMessage = (event: MessageEvent) => {
            const message = event.data;
            console.log('Webview received message:', message);
            
            switch (message.type) {
                case 'UPDATE_GRAPH':
                    transformGraph(message.payload.graph, message.payload.intelligence);
                    break;
                case 'COMMAND':
                    setLastCommand(message.command);
                    break;
            }
        };

        window.addEventListener('message', handleMessage);
        
        // Initial request for data
        // @ts-ignore
        if (!window.vscodeApi) {
            // @ts-ignore
            window.vscodeApi = window.acquireVsCodeApi ? window.acquireVsCodeApi() : null;
        }
        
        // @ts-ignore
        const vscode = window.vscodeApi;
        if (vscode) {
            console.log('Webview sending ready signal');
            vscode.postMessage({ type: 'ready' });
        }

        return () => window.removeEventListener('message', handleMessage);
    }, [transformGraph]);

    return {
        nodes,
        edges,
        onNodesChange,
        onEdgesChange,
        loading,
        intelligence,
        lastCommand,
        setLastCommand
    };
};
