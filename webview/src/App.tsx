import React, { useState } from 'react';
import GraphCanvas from './components/GraphCanvas';
import Dashboard from './components/Dashboard';
import IntelligencePanel from './components/IntelligencePanel';
import { useAtlasGraph } from './hooks/useAtlasGraph';
import { LayoutDashboard, Share2, Search, X } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type ViewMode = 'graph' | 'dashboard';

const App: React.FC = () => {
  const { nodes, edges, onNodesChange, onEdgesChange, loading, intelligence, lastCommand, setLastCommand } = useAtlasGraph();
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('graph');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [blastRadiusNodeId, setBlastRadiusNodeId] = useState<string | null>(null);

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  const computeBlastRadius = (startNodeId: string) => {
    const visited = new Set<string>();
    const queue = [startNodeId];
    while (queue.length > 0) {
      const current = queue.shift()!;
      if (!visited.has(current)) {
        visited.add(current);
        const dependents = edges.filter(e => e.target === current).map(e => e.source);
        queue.push(...dependents);
      }
    }
    return visited;
  };

  const activeNodes = blastRadiusNodeId ? computeBlastRadius(blastRadiusNodeId) : null;

  React.useEffect(() => {
    if (!lastCommand) return;
    
    if (lastCommand === 'codeloom.openDashboard' || lastCommand === 'codeloom.showArchitecture') {
      setViewMode('dashboard');
    } else if (lastCommand === 'codeloom.findCircularDependencies') {
      setViewMode('graph');
      if (intelligence?.cycles && intelligence.cycles.length > 0) {
        setSelectedNodeId(intelligence.cycles[0][0]);
      }
    } else if (lastCommand === 'codeloom.detectDeadCode') {
      setViewMode('graph');
      if (intelligence?.deadCode && intelligence.deadCode.length > 0) {
        setSelectedNodeId(intelligence.deadCode[0]);
      }
    } else if (lastCommand === 'codeloom.openGraph') {
      setViewMode('graph');
    }
    
    setLastCommand(null);
  }, [lastCommand, setLastCommand, intelligence]);

  return (
    <div className="flex h-screen w-full bg-bg-dark overflow-hidden text-text-primary font-sans selection:bg-white/20">
      
      {/* Main Content */}
      <main className="flex-1 relative flex flex-col min-w-0 bg-dot-pattern">
        
        {/* Floating Header */}
        <header className="absolute top-0 left-0 right-0 h-16 flex items-center justify-between px-8 z-20 pointer-events-none">
          <div className="flex items-center gap-3 pointer-events-auto">
            <span className="text-xs font-bold text-white tracking-widest uppercase">
              {viewMode === 'graph' ? 'Knowledge Graph' : 'Repository Dashboard'}
            </span>
          </div>

          <div className="flex items-center gap-4 pointer-events-auto">
            <div className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
            <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.2em]">System Ready</span>
          </div>
        </header>

        {/* Floating Pill Navigation */}
        <div className="absolute bottom-4 sm:bottom-8 left-1/2 -translate-x-1/2 z-50 pill-nav p-1.5 flex flex-wrap sm:flex-nowrap justify-center items-center gap-1 w-max max-w-[95%]">
          <button
            onClick={() => setViewMode('graph')}
            className={cn(
              "px-3 sm:px-6 py-2 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-widest transition-all",
              viewMode === 'graph' ? "bg-white text-black" : "text-zinc-500 hover:text-white hover:bg-white/5"
            )}
          >
            <span className="flex items-center gap-1 sm:gap-2"><Share2 size={14} /> Graph</span>
          </button>
          <button
            onClick={() => setViewMode('dashboard')}
            className={cn(
              "px-3 sm:px-6 py-2 rounded-full text-[10px] sm:text-xs font-bold uppercase tracking-widest transition-all",
              viewMode === 'dashboard' ? "bg-white text-black" : "text-zinc-500 hover:text-white hover:bg-white/5"
            )}
          >
            <span className="flex items-center gap-1 sm:gap-2"><LayoutDashboard size={14} /> Dashboard</span>
          </button>
          
          <div className="hidden sm:block w-px h-4 bg-white/10 mx-2" />
          
          <button
            onClick={() => setShowSearch(!showSearch)}
            className={cn(
              "p-2 rounded-full transition-all ml-1 sm:ml-0",
              showSearch ? "bg-white/10 text-white" : "text-zinc-500 hover:text-white hover:bg-white/5"
            )}
          >
            <Search size={14} />
          </button>
        </div>

        {/* Search Overlay */}
        {showSearch && viewMode === 'graph' && (
          <div className="absolute top-16 sm:top-20 left-1/2 -translate-x-1/2 z-40 animate-in slide-in-from-top-4 duration-200 w-[90%] sm:w-auto">
            <div className="relative flex items-center shadow-2xl w-full sm:w-auto">
              <Search size={14} className="absolute left-4 text-zinc-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter nodes..."
                className="pl-10 pr-10 py-3 bg-[#0a0a0a]/90 backdrop-blur-xl border border-white/10 rounded-2xl text-sm text-white focus:outline-none focus:border-white/30 transition-all w-full sm:w-80 font-mono"
                autoFocus
              />
              <button 
                onClick={() => { setShowSearch(false); setSearchQuery(''); }}
                className="absolute right-4 text-zinc-500 hover:text-white"
              >
                <X size={14} />
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 relative mt-16">
          {loading ? (
            <div className="h-full w-full flex items-center justify-center">
              <div className="flex flex-col items-center gap-4">
                <div className="h-0.5 w-32 bg-zinc-900 overflow-hidden">
                  <div className="h-full bg-white w-1/2 animate-[slide_1s_ease-in-out_infinite_alternate]" />
                </div>
                <span className="text-[10px] text-zinc-500 font-bold uppercase tracking-[0.3em]">Indexing</span>
              </div>
            </div>
          ) : viewMode === 'graph' ? (
            <GraphCanvas 
              nodes={nodes
                .filter(n => !searchQuery || n.data.label.toLowerCase().includes(searchQuery.toLowerCase()))
                .map(n => {
                  if (activeNodes && !activeNodes.has(n.id)) {
                    return { ...n, style: { ...n.style, opacity: 0.1, transition: 'opacity 0.3s' } };
                  }
                  return { ...n, style: { ...n.style, opacity: 1, transition: 'opacity 0.3s' } };
                })
              } 
              edges={edges.map(e => {
                if (activeNodes && (!activeNodes.has(e.source) || !activeNodes.has(e.target))) {
                  return { ...e, style: { ...e.style, opacity: 0.1, transition: 'opacity 0.3s' } };
                }
                return { ...e, animated: activeNodes ? true : e.animated, style: { ...e.style, opacity: 1, stroke: activeNodes ? '#fff' : undefined, transition: 'opacity 0.3s' } };
              })}
              onNodesChange={onNodesChange} 
              onEdgesChange={onEdgesChange}
              onNodeClick={(_, node) => setSelectedNodeId(node.id)}
              intelligence={intelligence}
            />
          ) : (
            <div className="h-full overflow-y-auto custom-scrollbar">
              <Dashboard nodes={nodes} edges={edges} intelligence={intelligence} />
            </div>
          )}
        </div>
      </main>

      {/* Right Sidebar - Intelligence Panel Drawer */}
      {viewMode === 'graph' && selectedNodeId && (
        <aside className="w-full sm:w-80 absolute sm:relative right-0 h-full border-l border-white/5 bg-[#050505] z-30 flex flex-col shadow-2xl sm:shadow-none">
          <button 
            onClick={() => setSelectedNodeId(null)}
            className="absolute top-6 right-6 text-zinc-500 hover:text-white transition-colors z-50"
          >
            <X size={16} />
          </button>
          <IntelligencePanel 
            selectedNode={selectedNode} 
            nodes={nodes} 
            edges={edges}
            intelligence={intelligence}
            onSelectNode={(id) => setSelectedNodeId(id)}
            onAnalyzeImpact={() => setBlastRadiusNodeId(blastRadiusNodeId === selectedNodeId ? null : selectedNodeId)}
            isAnalyzingImpact={blastRadiusNodeId === selectedNodeId}
          />
        </aside>
      )}
    </div>
  );
};

export default App;
