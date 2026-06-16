import React from 'react';
import { Node, Edge } from 'reactflow';
import { Info, ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import { GraphIntelligence } from '../hooks/useAtlasGraph';

interface IntelligencePanelProps {
  selectedNode: Node | undefined;
  nodes: Node[];
  edges: Edge[];
  intelligence?: GraphIntelligence;
  onSelectNode?: (id: string) => void;
  onAnalyzeImpact?: () => void;
  isAnalyzingImpact?: boolean;
}

const IntelligencePanel: React.FC<IntelligencePanelProps> = ({ selectedNode, nodes, edges, intelligence, onSelectNode, onAnalyzeImpact, isAnalyzingImpact }) => {
  if (!selectedNode) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8 bg-[#050505]">
        <div className="mb-6 opacity-20">
          <Info size={48} />
        </div>
        <h3 className="text-zinc-400 font-mono text-sm tracking-tight">NO NODE SELECTED</h3>
      </div>
    );
  }

  const dependencies = edges
    .filter(e => e.source === selectedNode.id)
    .map(e => nodes.find(n => n.id === e.target))
    .filter(Boolean) as Node[];

  const dependents = edges
    .filter(e => e.target === selectedNode.id)
    .map(e => nodes.find(n => n.id === e.source))
    .filter(Boolean) as Node[];

  const getPurpose = (node: Node) => {
    const label = (node.data?.label || '').toLowerCase();
    if (label.includes('component') || label.endsWith('.tsx')) return 'UI Component for rendering views.';
    if (label.includes('service')) return 'Business logic provider for core domain operations.';
    if (label.includes('hook')) return 'Reusable stateful logic for React components.';
    if (label.includes('api')) return 'Data fetching and external communication layer.';
    if (label.includes('util')) return 'General purpose utility functions.';
    return 'Core module part of the application infrastructure.';
  };

  const complexityScore = (selectedNode.data.metadata?.symbols?.length || 0) * 5 + (dependencies.length * 10);
  const normalizedComplexity = Math.min(100, complexityScore || 25);

  const isDeadCode = intelligence ? intelligence.deadCode.includes(selectedNode.id) : false;
  const isCycle = intelligence ? intelligence.cycles.some(cycle => cycle.includes(selectedNode.id)) : false;

  return (
    <div className="flex flex-col h-full bg-[#050505] border-l border-white/5 animate-in slide-in-from-right duration-300">
      
      {/* Header */}
      <div className="p-6 border-b border-white/5">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="px-2 py-0.5 border border-white/10 text-zinc-400 text-[9px] font-mono uppercase tracking-widest">
            {selectedNode.data.type}
          </span>
          {isDeadCode && (
            <span className="px-2 py-0.5 border border-amber-500/30 text-amber-500 text-[9px] font-mono uppercase tracking-widest">
              Dead Code
            </span>
          )}
          {isCycle && (
            <span className="px-2 py-0.5 border border-red-500/30 text-red-500 text-[9px] font-mono uppercase tracking-widest">
              Cycle detected
            </span>
          )}
        </div>
        <h2 className="text-xl font-bold text-white tracking-tight break-all">{selectedNode.data.label}</h2>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-8">
        
        {/* Purpose */}
        <section>
          <h4 className="text-[10px] text-zinc-500 font-bold uppercase tracking-[0.2em] mb-3">Context</h4>
          <p className="text-sm text-zinc-300 leading-relaxed font-mono">
            {getPurpose(selectedNode)}
          </p>
        </section>

        {/* Complexity Bar */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[10px] text-zinc-500 font-bold uppercase tracking-[0.2em]">Complexity</h4>
            <span className="text-xs font-mono text-zinc-300">{normalizedComplexity} / 100</span>
          </div>
          <div className="h-0.5 w-full bg-zinc-900">
            <div 
              className="h-full bg-white transition-all duration-700" 
              style={{ width: `${normalizedComplexity}%` }}
            />
          </div>
        </section>

        {/* Dependencies */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[10px] text-zinc-500 font-bold uppercase tracking-[0.2em] flex items-center gap-2">
              <ArrowUpRight size={12} /> Outbound
            </h4>
            <span className="text-[10px] font-mono text-zinc-500">{dependencies.length}</span>
          </div>
          <div className="space-y-1">
            {dependencies.length > 0 ? dependencies.map(dep => (
              <div 
                key={dep.id} 
                onClick={() => onSelectNode?.(dep.id)}
                className="group flex items-center justify-between py-2 px-3 hover:bg-white/5 cursor-pointer transition-colors"
              >
                <span className="text-xs text-zinc-400 group-hover:text-white transition-colors truncate font-mono">{dep.data.label}</span>
              </div>
            )) : (
              <p className="text-xs text-zinc-600 font-mono py-2">None</p>
            )}
          </div>
        </section>

        {/* Dependents */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-[10px] text-zinc-500 font-bold uppercase tracking-[0.2em] flex items-center gap-2">
              <ArrowDownLeft size={12} /> Inbound
            </h4>
            <span className="text-[10px] font-mono text-zinc-500">{dependents.length}</span>
          </div>
          <div className="space-y-1">
            {dependents.length > 0 ? dependents.map(dep => (
              <div 
                key={dep.id} 
                onClick={() => onSelectNode?.(dep.id)}
                className="group flex items-center justify-between py-2 px-3 hover:bg-white/5 cursor-pointer transition-colors"
              >
                <span className="text-xs text-zinc-400 group-hover:text-white transition-colors truncate font-mono">{dep.data.label}</span>
              </div>
            )) : (
              <p className="text-xs text-zinc-600 font-mono py-2">None</p>
            )}
          </div>
        </section>

      </div>

      <div className="p-6 border-t border-white/5 space-y-3">
        <button 
          onClick={onAnalyzeImpact}
          className={`w-full py-3 px-4 ${isAnalyzingImpact ? 'bg-amber-500 hover:bg-amber-400 text-black' : 'bg-zinc-900 hover:bg-zinc-800 text-white'} text-[10px] font-bold uppercase tracking-[0.2em] transition-colors active:scale-[0.98]`}>
          {isAnalyzingImpact ? 'Clear Impact Analysis' : 'Analyze Blast Radius'}
        </button>
        <button 
          onClick={() => {
            // @ts-ignore
            if (window.vscodeApi) {
              // @ts-ignore
              window.vscodeApi.postMessage({ type: 'open_file', file: selectedNode.id });
            }
          }}
          className="w-full py-3 px-4 bg-white hover:bg-zinc-200 text-black text-[10px] font-bold uppercase tracking-[0.2em] transition-colors active:scale-[0.98]">
          Open In Editor
        </button>
      </div>
    </div>
  );
};

export default IntelligencePanel;
