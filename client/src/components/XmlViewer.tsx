import { useMemo } from 'react';
import type { ParsedXmlData, XmlItem } from '../types';
import { DraggableField } from './DraggableField';
import { VirtualizedSelect } from './ui/VirtualizedSelect';

interface XmlViewerProps {
  data: ParsedXmlData | null;
  selectedItemIndex: number;
  onSelectItem: (index: number) => void;
  usedFields?: string[]; // Fields that are already mapped
}

function getNestedValue(obj: XmlItem, path: string): string | undefined {
  const parts = path.split('.');
  let current: unknown = obj;

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }

  return typeof current === 'string' ? current : undefined;
}

export function XmlViewer({ data, selectedItemIndex, onSelectItem, usedFields = [] }: XmlViewerProps) {
  if (!data) {
    return (
      <div className="bg-surface rounded-2xl shadow-lg p-4 border border-border">
        <h2 className="text-base font-semibold text-ink mb-3 flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 text-sm">
            📄
          </span>
          XML
        </h2>
        <div className="py-8 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-emerald-50 flex items-center justify-center">
            <svg className="w-6 h-6 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                    d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-ink-subtle text-xs">
            Chargez un XML pour voir les champs
          </p>
        </div>
      </div>
    );
  }

  const currentItem = data.items[selectedItemIndex];

  // Memoize options for virtualized select
  const itemOptions = useMemo(() => 
    data.items.map((_, i) => ({
      value: String(i),
      label: `Item ${i + 1}`
    })),
    [data.items.length]
  );

  return (
    <div className="bg-surface rounded-2xl shadow-lg p-4 border border-border">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-ink flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 text-sm">
            📄
          </span>
          XML
        </h2>
        
        <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-medium">
          {data.items.length} items
        </span>
      </div>

      {/* Item selector */}
      <div className="mb-3">
        <VirtualizedSelect
          value={String(selectedItemIndex)}
          onValueChange={(value) => onSelectItem(Number(value))}
          options={itemOptions}
          placeholder="Sélectionner un item"
        />
      </div>

      {/* Draggable fields */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-xs font-medium text-ink-muted">
            Champs disponibles
          </h3>
          <span className="text-[10px] text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded">
            {data.availableFields.length}
          </span>
        </div>
        
        <div className="grid gap-1.5 max-h-[220px] overflow-y-auto overflow-x-hidden">
          {data.availableFields.map((field) => {
            const sampleValue = currentItem ? getNestedValue(currentItem, field) : undefined;
            const isUsed = usedFields.includes(`xml:${field}`);
            
            return (
              <DraggableField
                key={field}
                fieldKey={field}
                source="xml"
                sampleValue={sampleValue}
                isUsed={isUsed}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
