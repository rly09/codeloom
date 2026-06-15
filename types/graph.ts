export type AtlasNodeType = 'file' | 'folder' | 'class' | 'function';
export type AtlasEdgeType = 'import' | 'call' | 'inheritance';

export interface AtlasNode {
    id: string;
    label: string;
    type: AtlasNodeType;
    metadata: any;
    position?: {
        x: number;
        y: number;
    };
}

export interface AtlasEdge {
    id: string;
    source: string;
    target: string;
    type: AtlasEdgeType;
}

export interface AtlasGraph {
    nodes: AtlasNode[];
    edges: AtlasEdge[];
}
