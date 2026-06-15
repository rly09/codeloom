import React, { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { File, Folder, Code, Terminal, AlertTriangle, AlertCircle } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ICON_MAP: Record<string, any> = {
  file: File,
  folder: Folder,
  class: Code,
  function: Terminal,
};

const FileNode = ({ data, selected }: NodeProps) => {
  const Icon = ICON_MAP[data.type] || File;

  const isDeadCode = data.isDeadCode;
  const isCycle = data.isCycle;

  let layerColor = 'text-zinc-500';
  if (data.label?.toLowerCase().includes('ui') || data.label?.toLowerCase().includes('components') || data.label?.endsWith('.tsx')) {
    layerColor = 'text-blue-500';
  } else if (data.label?.toLowerCase().includes('service') || data.label?.toLowerCase().includes('logic')) {
    layerColor = 'text-emerald-500';
  } else if (data.label?.toLowerCase().includes('api') || data.label?.toLowerCase().includes('db')) {
    layerColor = 'text-purple-500';
  }

  return (
    <div
      className={cn(
        'group relative flex items-center gap-3 px-4 py-2 transition-all duration-200',
        'bg-[#0a0a0a] border',
        'rounded-md', /* Sharp, minimal code-tab look */
        isCycle ? 'border-red-500/50' : 
        isDeadCode ? 'border-amber-500/50' : 
        'border-white/10 hover:border-white/20 hover:bg-[#0f0f0f]',
        selected && !isCycle && !isDeadCode ? 'border-white/50 bg-[#141414]' : '',
        selected && isCycle ? 'border-red-500 bg-red-500/10' : '',
        selected && isDeadCode ? 'border-amber-500 bg-amber-500/10' : ''
      )}
    >
      <div className={cn('flex items-center justify-center transition-colors', layerColor)}>
        <Icon size={14} strokeWidth={2} />
      </div>

      <div className="flex flex-col min-w-[80px]">
        <div className="flex items-center gap-2">
          <span className={cn(
            'text-xs font-mono tracking-tight transition-colors',
            selected ? 'text-white' : 'text-zinc-400 group-hover:text-zinc-200',
            isCycle && 'text-red-400',
            isDeadCode && 'text-amber-400'
          )}>
            {data.label}
          </span>
          {isCycle && <AlertCircle size={10} className="text-red-500" />}
          {isDeadCode && <AlertTriangle size={10} className="text-amber-500" />}
        </div>
      </div>

      <Handle
        type="target"
        position={Position.Top}
        className={cn(
          "!h-1.5 !w-1.5 !rounded-none !border-none transition-all duration-300",
          selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          isCycle ? "!bg-red-500" : isDeadCode ? "!bg-amber-500" : "!bg-white"
        )}
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className={cn(
          "!h-1.5 !w-1.5 !rounded-none !border-none transition-all duration-300",
          selected ? "opacity-100" : "opacity-0 group-hover:opacity-100",
          isCycle ? "!bg-red-500" : isDeadCode ? "!bg-amber-500" : "!bg-white"
        )}
      />
    </div>
  );
};

export default memo(FileNode);
