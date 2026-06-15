import { AtlasGraph, AtlasNode } from '../types/graph';

/**
 * Detects cycles in the graph using a DFS-based approach.
 * Returns a list of cycles, where each cycle is a list of node IDs.
 */
export function detectCycles(graph: AtlasGraph): string[][] {
    const cycles: string[][] = [];
    const visited = new Set<string>();
    const recStack = new Set<string>();
    const path: string[] = [];

    const adj = new Map<string, string[]>();
    for (const edge of graph.edges) {
        if (!adj.has(edge.source)) adj.set(edge.source, []);
        adj.get(edge.source)!.push(edge.target);
    }

    function dfs(nodeId: string) {
        visited.add(nodeId);
        recStack.add(nodeId);
        path.push(nodeId);

        const neighbors = adj.get(nodeId) || [];
        for (const neighbor of neighbors) {
            if (!visited.has(neighbor)) {
                dfs(neighbor);
            } else if (recStack.has(neighbor)) {
                // Cycle detected
                const cycleStartIdx = path.indexOf(neighbor);
                if (cycleStartIdx !== -1) {
                    cycles.push(path.slice(cycleStartIdx));
                }
            }
        }

        recStack.delete(nodeId);
        path.pop();
    }

    for (const node of graph.nodes) {
        if (!visited.has(node.id)) {
            dfs(node.id);
        }
    }

    return cycles;
}

/**
 * Finds dead code (nodes with 0 incoming edges, excluding potential entry points).
 * For now, we consider any node with 0 incoming edges as a candidate, 
 * but in a real app we might exclude index.ts, main.ts, etc.
 */
export function findDeadCode(graph: AtlasGraph): AtlasNode[] {
    const incomingEdgeCount = new Map<string, number>();

    for (const node of graph.nodes) {
        incomingEdgeCount.set(node.id, 0);
    }

    for (const edge of graph.edges) {
        const count = incomingEdgeCount.get(edge.target) || 0;
        incomingEdgeCount.set(edge.target, count + 1);
    }

    return graph.nodes.filter(node => {
        // Exclude common entry point patterns
        const isEntryPoint = /index\.(ts|js)$|main\.(ts|js)$|App\.(tsx|jsx)$/.test(node.label);
        return incomingEdgeCount.get(node.id) === 0 && !isEntryPoint && node.type === 'file';
    });
}
