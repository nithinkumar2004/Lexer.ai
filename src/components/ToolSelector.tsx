import React from 'react';
import { Sparkles, RefreshCw, FileText, AlignLeft, CheckCircle, StickyNote, Wand2, ShieldCheck, Search } from 'lucide-react';
import { ToolType } from '../types';
import { cn } from '../lib/utils';

interface ToolSelectorProps {
  activeTool: ToolType;
  onSelect: (tool: ToolType) => void;
  isLoading: boolean;
  tone: string;
  onToneChange: (tone: string) => void;
}

const tools = [
  { id: 'humanize' as ToolType, label: 'Humanize', icon: Wand2, color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { id: 'detect' as ToolType, label: 'AI Detection', icon: ShieldCheck, color: 'text-rose-600', bg: 'bg-rose-50' },
  { id: 'plagiarism' as ToolType, label: 'Plagiarism', icon: Search, color: 'text-sky-600', bg: 'bg-sky-50' },
  { id: 'paraphrase' as ToolType, label: 'Paraphrase', icon: RefreshCw, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  { id: 'summarize' as ToolType, label: 'Summarize', icon: AlignLeft, color: 'text-amber-600', bg: 'bg-amber-50' },
  { id: 'grammar' as ToolType, label: 'Fix Grammar', icon: CheckCircle, color: 'text-blue-600', bg: 'bg-blue-50' },
  { id: 'note' as ToolType, label: 'Notes', icon: StickyNote, color: 'text-purple-600', bg: 'bg-purple-50' },
];

export const ToolSelector = ({ activeTool, onSelect, isLoading, tone, onToneChange }: ToolSelectorProps) => {
  const supportsTone = !['detect', 'plagiarism'].includes(activeTool);

  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-4 bg-white border-b border-stone-200">
      <div className="flex flex-wrap gap-2">
        {tools.map((tool) => (
          <button
            key={tool.id}
            disabled={isLoading}
            onClick={() => onSelect(tool.id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all border",
              activeTool === tool.id
                ? `${tool.bg} ${tool.color} border-current shadow-sm ring-1 ring-current/20`
                : "bg-white border-stone-200 text-stone-600 hover:bg-stone-50 hover:border-stone-300"
            )}
          >
            <tool.icon size={18} />
            <span>{tool.label}</span>
          </button>
        ))}
      </div>

      {supportsTone && (
        <div className="flex items-center gap-2 bg-stone-50 p-1 rounded-xl border border-stone-100">
          {['natural', 'professional', 'casual', 'academic'].map((t) => (
            <button
              key={t}
              onClick={() => onToneChange(t)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all",
                tone === t
                  ? "bg-white text-stone-900 shadow-sm border border-stone-200"
                  : "text-stone-400 hover:text-stone-600"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
