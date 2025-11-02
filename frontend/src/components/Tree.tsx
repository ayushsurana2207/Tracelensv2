import { AgentSpan } from "../lib/api";
import { useState } from "react";

type Node = AgentSpan & { children: Node[] };

function buildTree(spans: AgentSpan[]): Node[] {
  const map = new Map<number, Node>();
  spans.forEach(s => map.set(s.id, { ...s, children: [] }));
  const roots: Node[] = [];
  spans.forEach(s => {
    const node = map.get(s.id)!;
    if (s.parent_id && map.has(s.parent_id)) {
      map.get(s.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  });
  return roots;
}

function getSpanTypeIcon(type: string) {
  switch (type) {
    case "agent": return "🤖";
    case "tool": return "🔧";
    case "reasoning": return "🧠";
    case "llm_call": return "💬";
    default: return "📦";
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case "success": return "text-green-400";
    case "failure": return "text-red-400";
    case "running": return "text-blue-400";
    default: return "text-slate-400";
  }
}

function Row({ node, depth, isExpanded, onToggle }: { 
  node: Node; 
  depth: number; 
  isExpanded: boolean;
  onToggle: () => void;
}) {
  const hasChildren = node.children && node.children.length > 0;
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(false);

  return (
    <div className="relative">
      {/* Connection line */}
      {depth > 0 && (
        <div className="absolute left-0 top-0 bottom-0 w-px bg-slate-700" style={{ left: `${depth * 24 - 12}px` }} />
      )}
      
      <div className="flex items-start gap-2 py-1.5 pl-2" style={{ paddingLeft: `${depth * 24}px` }}>
        <button 
          onClick={onToggle}
          className={`flex-shrink-0 w-5 h-5 flex items-center justify-center rounded hover:bg-white/10 transition-colors ${
            hasChildren ? 'cursor-pointer' : 'cursor-default opacity-0'
          }`}
          disabled={!hasChildren}
        >
          {hasChildren && (
            <span className="text-xs text-slate-400">
              {isExpanded ? "▼" : "▶"}
            </span>
          )}
        </button>
        
        <div className="flex-1 min-w-0">
          <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-3 hover:bg-slate-800/60 transition-colors">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <span className="text-base flex-shrink-0">{getSpanTypeIcon(node.span_type)}</span>
                <span className="badge bg-blue-500/20 text-blue-300 border-blue-500/20 text-xs flex-shrink-0">
                  {node.span_type}
                </span>
                <span className="font-medium text-sm truncate">{node.name}</span>
                <span className={`badge text-xs flex-shrink-0 ${node.status === "success" ? "status-success" : "status-failure"}`}>
                  {node.status}
                </span>
              </div>
              
              <div className="flex items-center gap-3 text-xs text-slate-400 flex-shrink-0">
                {node.latency_ms > 0 && (
                  <span className={`font-medium ${getStatusColor(node.status)}`}>
                    {node.latency_ms}ms
                  </span>
                )}
                {node.tokens_used > 0 && (
                  <span className="text-slate-400">{node.tokens_used} tokens</span>
                )}
                {node.cost_usd > 0 && (
                  <span className="text-green-400">${node.cost_usd.toFixed(4)}</span>
                )}
                {node.model_used && (
                  <span className="text-xs bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded">
                    {node.model_used}
                  </span>
                )}
              </div>
            </div>
            
            {/* Compact metadata */}
            <div className="flex items-center gap-3 mt-2 text-xs text-slate-500">
              <span>{new Date(node.created_at).toLocaleTimeString()}</span>
              {node.started_at && (
                <span>• {node.ended_at ? 
                  `${Math.round((new Date(node.ended_at).getTime() - new Date(node.started_at).getTime()) / 1000)}s` : 
                  'Running'
                }</span>
              )}
            </div>
            
            {/* Expandable details */}
            {(node.prompt || node.output || node.error || node.tool_calls || node.reasoning_steps) && (
              <div className="mt-2">
                <button
                  onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
                  className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1"
                >
                  {isDetailsExpanded ? "▼" : "▶"} Details
                </button>
                
                {isDetailsExpanded && (
                  <div className="mt-2 space-y-2 border-t border-slate-700/50 pt-2">
                    {node.prompt && (
                      <div className="text-xs">
                        <span className="font-medium text-slate-400">Prompt:</span> 
                        <div className="mt-1 p-2 bg-slate-900/60 rounded text-slate-300 max-h-32 overflow-y-auto text-xs font-mono">
                          {node.prompt.length > 300 ? `${node.prompt.substring(0, 300)}...` : node.prompt}
                        </div>
                      </div>
                    )}
                    
                    {node.output && (
                      <div className="text-xs">
                        <span className="font-medium text-slate-400">Output:</span>
                        <div className="mt-1 p-2 bg-slate-900/60 rounded text-slate-300 max-h-32 overflow-y-auto text-xs font-mono">
                          {node.output.length > 300 ? `${node.output.substring(0, 300)}...` : node.output}
                        </div>
                      </div>
                    )}
                    
                    {node.error && (
                      <div className="text-xs">
                        <span className="font-medium text-red-400">Error:</span>
                        <div className="mt-1 p-2 bg-red-500/10 border border-red-500/20 rounded text-red-300 text-xs">
                          {node.error}
                        </div>
                      </div>
                    )}
                    
                    {node.tool_calls && (
                      <div className="text-xs">
                        <span className="font-medium text-slate-400">Tool Calls:</span>
                        <div className="mt-1 p-2 bg-slate-900/60 rounded text-slate-300 overflow-x-auto">
                          <pre className="text-xs font-mono">{JSON.stringify(node.tool_calls, null, 2)}</pre>
                        </div>
                      </div>
                    )}
                    
                    {node.reasoning_steps && (
                      <div className="text-xs">
                        <span className="font-medium text-slate-400">Reasoning Steps:</span>
                        <div className="mt-1 p-2 bg-slate-900/60 rounded text-slate-300 overflow-x-auto">
                          <pre className="text-xs font-mono">{JSON.stringify(node.reasoning_steps, null, 2)}</pre>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TreeNode({ node, depth, expandedNodes, onToggle }: { 
  node: Node; 
  depth: number;
  expandedNodes: Set<number>;
  onToggle: (id: number) => void;
}) {
  const isExpanded = expandedNodes.has(node.id);
  
  return (
    <>
      <Row 
        node={node} 
        depth={depth} 
        isExpanded={isExpanded}
        onToggle={() => onToggle(node.id)}
      />
      {isExpanded && node.children.map(child => (
        <TreeNode 
          key={child.id} 
          node={child} 
          depth={depth + 1}
          expandedNodes={expandedNodes}
          onToggle={onToggle}
        />
      ))}
    </>
  );
}

export default function Tree({ spans }: { spans: AgentSpan[] }) {
  const [expandedNodes, setExpandedNodes] = useState<Set<number>>(new Set());
  
  const roots = buildTree(spans);
  
  const toggleNode = (id: number) => {
    setExpandedNodes(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  if (roots.length === 0) {
    return (
      <div className="text-center py-8 text-slate-400">
        No spans available for this session
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {roots.map(root => (
        <TreeNode 
          key={root.id} 
          node={root} 
          depth={0}
          expandedNodes={expandedNodes}
          onToggle={toggleNode}
        />
      ))}
    </div>
  );
}
