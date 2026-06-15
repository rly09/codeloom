import React from 'react';
import { Node, Edge } from 'reactflow';
import { Activity, Box, GitBranch, Terminal, Layers } from 'lucide-react';
import { getHealthScore, categorizeFile } from '../utils/architecture';
import { GraphIntelligence } from '../hooks/useAtlasGraph';

interface DashboardProps {
  nodes: Node[];
  edges: Edge[];
  intelligence?: GraphIntelligence;
}

const Dashboard: React.FC<DashboardProps> = ({ nodes, edges, intelligence }) => {
  const healthScore = getHealthScore(nodes, edges);
  
  const stats = [
    { label: 'Files', value: nodes.length, icon: Box },
    { label: 'Nodes', value: nodes.length, icon: GitBranch },
    { label: 'Deps', value: edges.length, icon: Activity },
    { label: 'Dead', value: intelligence?.deadCode.length || 0, icon: Terminal },
  ];

  const categories = nodes.reduce((acc, node) => {
    const cat = categorizeFile(node.data.label || '');
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="p-4 sm:p-8 max-w-7xl mx-auto min-h-full bg-dot-pattern animate-in fade-in duration-500 overflow-x-hidden">
      <div className="mb-10">
        <h1 className="text-4xl font-bold text-white tracking-tighter">Overview</h1>
        <p className="text-zinc-500 mt-2 text-sm font-mono tracking-tight">Repository metrics and architecture breakdown.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        
        {/* Main Health Card (Spans 8 cols) */}
        <div className="lg:col-span-8 bento-card p-6 md:p-8 flex flex-col justify-between min-h-[250px] md:min-h-[320px]">
          <div>
            <h3 className="text-[10px] md:text-xs font-bold text-zinc-500 uppercase tracking-[0.3em] mb-2">System Health</h3>
            <p className="text-zinc-400 text-xs md:text-sm max-w-md">
              A holistic score based on dependency coupling, architectural cycles, and dead code ratios.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-6 mt-8 md:mt-12">
            <span className="text-6xl md:text-8xl font-bold text-white tracking-tighter leading-none">{healthScore}</span>
            <div className="pb-1 md:pb-2">
              <div className="h-1 w-24 md:w-32 bg-zinc-900 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-white transition-all duration-1000" 
                  style={{ width: `${healthScore}%` }}
                />
              </div>
              <span className="text-[9px] md:text-[10px] text-zinc-500 font-mono mt-2 block">Score Out of 100</span>
            </div>
          </div>
        </div>

        {/* 4 Stats Grid (Spans 4 cols, 2x2 inner grid) */}
        <div className="lg:col-span-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {stats.map((stat, i) => (
            <div key={i} className="bento-card p-4 sm:p-6 flex flex-col justify-between min-h-[120px] sm:min-h-[152px]">
              <stat.icon size={16} className="text-zinc-500" />
              <div>
                <span className="text-3xl font-bold text-white tracking-tighter">{stat.value}</span>
                <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em] block mt-1">{stat.label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Architecture Breakdown (Spans 12 cols) */}
        <div className="lg:col-span-12 bento-card p-8">
          <div className="flex items-center gap-2 mb-8">
            <Layers size={16} className="text-zinc-500" />
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-[0.3em]">Architecture Layering</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 md:gap-12">
            {Object.entries(categories).map(([cat, count]) => {
              const percentage = Math.round((count / nodes.length) * 100);
              return (
                <div key={cat} className="space-y-4">
                  <div className="flex justify-between items-baseline">
                    <span className="text-white font-semibold tracking-tight">{cat}</span>
                    <span className="text-zinc-500 font-mono text-xs">{count} files</span>
                  </div>
                  <div className="h-0.5 w-full bg-zinc-900">
                    <div 
                      className="h-full bg-white transition-all duration-1000" 
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-zinc-600 block text-right">{percentage}% of codebase</span>
                </div>
              );
            })}
          </div>
        </div>
        
      </div>
    </div>
  );
};

export default Dashboard;
