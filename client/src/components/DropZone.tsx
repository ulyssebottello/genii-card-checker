import type { DragEvent } from 'react';
import { useState } from 'react';
import type { FieldSource } from '../types';

interface DropZoneProps {
  slotKey: string;
  label: string;
  icon: string;
  description: string;
  currentValue: string;
  currentFieldDisplay?: {
    key: string;
    source: FieldSource;
    sampleValue?: string;
  };
  onDrop: (slotKey: string, fieldKey: string, source: FieldSource) => void;
  onClear: (slotKey: string) => void;
}

export function DropZone({
  slotKey,
  label,
  icon,
  description,
  currentValue,
  currentFieldDisplay,
  onDrop,
  onClear,
}: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);

    try {
      const data = JSON.parse(e.dataTransfer.getData('application/json'));
      if (data.key && data.source) {
        onDrop(slotKey, data.key, data.source);
      }
    } catch (err) {
      console.error('Drop failed:', err);
    }
  };

  const sourceStyles = {
    xml: {
      bg: 'bg-emerald-50',
      border: 'border-emerald-300',
      text: 'text-emerald-700',
      badge: 'bg-emerald-100 text-emerald-700',
    },
    og: {
      bg: 'bg-purple-50',
      border: 'border-purple-300',
      text: 'text-purple-700',
      badge: 'bg-purple-100 text-purple-700',
    },
  };

  const hasValue = currentValue && currentFieldDisplay;
  const style = currentFieldDisplay ? sourceStyles[currentFieldDisplay.source] : null;

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`
        relative p-4 rounded-xl border-2 border-dashed transition-all duration-200
        ${isDragOver 
          ? 'border-accent bg-accent/10 scale-[1.02] shadow-lg' 
          : hasValue 
            ? `${style?.border} ${style?.bg}` 
            : 'border-border-strong bg-surface-raised hover:border-ink-subtle'
        }
        ${!hasValue && !isDragOver ? 'hover:bg-surface' : ''}
      `}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-lg">{icon}</span>
          <span className="font-semibold text-ink">{label}</span>
        </div>
        
        {hasValue && (
          <button
            onClick={() => onClear(slotKey)}
            className="w-6 h-6 rounded-full bg-ink-subtle/20 hover:bg-red-100 
                       flex items-center justify-center text-ink-subtle hover:text-red-600
                       transition-colors duration-200"
            title="Supprimer le mapping"
          >
            ×
          </button>
        )}
      </div>

      {/* Content */}
      {hasValue && currentFieldDisplay ? (
        <div className="space-y-2">
          {/* Mapped field */}
          <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${style?.badge}`}>
            <span className="font-mono text-sm font-medium">
              {currentFieldDisplay.key}
            </span>
            <span className="text-xs opacity-70 px-1.5 py-0.5 rounded bg-white/50">
              {currentFieldDisplay.source.toUpperCase()}
            </span>
          </div>
          
          {/* Sample value */}
          {currentFieldDisplay.sampleValue && (
            <div className="text-xs text-ink-muted truncate px-1">
              → {currentFieldDisplay.sampleValue.slice(0, 60)}
              {currentFieldDisplay.sampleValue.length > 60 && '...'}
            </div>
          )}
        </div>
      ) : (
        <div className={`
          py-6 text-center transition-all duration-200
          ${isDragOver ? 'text-accent' : 'text-ink-subtle'}
        `}>
          {isDragOver ? (
            <div className="flex flex-col items-center gap-2">
              <span className="text-2xl animate-bounce">⬇️</span>
              <span className="font-medium">Déposer ici</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <svg className="w-8 h-8 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                      d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
              </svg>
              <span className="text-sm">{description}</span>
            </div>
          )}
        </div>
      )}

      {/* Drop indicator animation */}
      {isDragOver && (
        <div className="absolute inset-0 rounded-xl border-2 border-accent animate-pulse pointer-events-none" />
      )}
    </div>
  );
}

