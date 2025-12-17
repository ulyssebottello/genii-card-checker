import type { DragEvent } from 'react';
import type { FieldSource } from '../types';

interface DraggableFieldProps {
  fieldKey: string;
  source: FieldSource;
  sampleValue?: string;
  isUsed?: boolean;
}

export function DraggableField({ fieldKey, source, sampleValue, isUsed }: DraggableFieldProps) {
  const handleDragStart = (e: DragEvent<HTMLDivElement>) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ key: fieldKey, source }));
    e.dataTransfer.effectAllowed = 'copy';
    
    // Add visual feedback
    const target = e.target as HTMLElement;
    target.classList.add('dragging');
  };

  const handleDragEnd = (e: DragEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    target.classList.remove('dragging');
  };

  const sourceStyles = {
    xml: {
      bg: 'bg-emerald-50 hover:bg-emerald-100',
      border: 'border-emerald-200 hover:border-emerald-400',
      text: 'text-emerald-700',
      dot: 'bg-emerald-500',
      icon: '📄',
    },
    og: {
      bg: 'bg-purple-50 hover:bg-purple-100',
      border: 'border-purple-200 hover:border-purple-400',
      text: 'text-purple-700',
      dot: 'bg-purple-500',
      icon: '🏷️',
    },
  };

  const style = sourceStyles[source];
  const truncatedValue = sampleValue && sampleValue.length > 40 
    ? sampleValue.slice(0, 40) + '...' 
    : sampleValue;

  return (
    <div
      draggable
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      className={`
        group flex items-center gap-2 px-2 py-1.5 rounded-lg border cursor-grab active:cursor-grabbing
        transition-all duration-200 select-none overflow-hidden
        ${style.bg} ${style.border} ${style.text}
        ${isUsed ? 'opacity-40' : 'hover:shadow-md hover:-translate-y-0.5'}
        draggable-field
      `}
      title={sampleValue || fieldKey}
    >
      {/* Drag handle */}
      <svg className="w-2.5 h-2.5 opacity-40 flex-shrink-0" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="5" cy="5" r="2"/>
        <circle cx="12" cy="5" r="2"/>
        <circle cx="5" cy="12" r="2"/>
        <circle cx="12" cy="12" r="2"/>
        <circle cx="5" cy="19" r="2"/>
        <circle cx="12" cy="19" r="2"/>
      </svg>
      
      {/* Content */}
      <div className="flex-1 min-w-0 overflow-hidden">
        <div className="flex items-center gap-1.5">
          <span className={`w-1.5 h-1.5 rounded-full ${style.dot} flex-shrink-0`} />
          <span className="font-mono text-[11px] font-medium truncate block">
            {fieldKey}
          </span>
          {isUsed && (
            <span className="flex-shrink-0 text-[9px] bg-white/60 px-1 rounded">✓</span>
          )}
        </div>
        
        {truncatedValue && (
          <div className="text-[9px] opacity-60 truncate mt-0.5 pl-3">
            {truncatedValue}
          </div>
        )}
      </div>
    </div>
  );
}

