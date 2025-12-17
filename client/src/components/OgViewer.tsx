import { useState } from 'react';
import type { OgData } from '../types';
import { DraggableField } from './DraggableField';

interface OgViewerProps {
  productUrl: string | null;
  ogData: OgData | null;
  onFetchOg: (url: string) => Promise<void>;
  isLoading: boolean;
  usedFields?: string[]; // Fields that are already mapped
}

export function OgViewer({ productUrl, ogData, onFetchOg, isLoading, usedFields = [] }: OgViewerProps) {
  const [error, setError] = useState<string | null>(null);

  const handleFetch = async () => {
    if (!productUrl) return;
    setError(null);
    try {
      await onFetchOg(productUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch OG tags');
    }
  };

  // Collect all OG fields
  const ogFields: { key: string; value: string }[] = [];
  
  if (ogData) {
    // OG tags
    Object.entries(ogData.ogTags).forEach(([key, value]) => {
      ogFields.push({ key, value });
    });
    
    // Meta fields
    if (ogData.meta.title) {
      ogFields.push({ key: 'title', value: ogData.meta.title });
    }
    if (ogData.meta.description) {
      ogFields.push({ key: 'meta:description', value: ogData.meta.description });
    }
  }

  return (
    <div className="bg-surface rounded-2xl shadow-lg p-4 border border-border">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-ink flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center text-purple-600 text-sm">
            🏷️
          </span>
          OG
        </h2>
        
        {ogData && (
          <span className="text-xs px-2 py-0.5 rounded bg-purple-100 text-purple-700 font-medium">
            {ogFields.length} tags
          </span>
        )}
      </div>

      {!productUrl ? (
        <div className="py-8 text-center">
          <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-purple-50 flex items-center justify-center">
            <svg className="w-6 h-6 text-purple-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                    d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
          </div>
          <p className="text-ink-subtle text-xs">
            En attente d'une URL...
          </p>
          <p className="text-ink-subtle/70 text-[10px] mt-1">
            Mappez le champ URL depuis le XML
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* URL display */}
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={productUrl}
              readOnly
              className="flex-1 px-2 py-1.5 rounded-lg border border-border bg-surface-raised text-ink text-xs
                         font-mono truncate"
            />
            {isLoading && (
              <span className="p-1.5 rounded-lg bg-purple-100 text-purple-700">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
              </span>
            )}
            {!isLoading && ogData && (
              <button
                onClick={handleFetch}
                className="p-1.5 rounded-lg bg-surface-raised border border-border text-ink-muted
                           hover:bg-purple-50 hover:border-purple-200 hover:text-purple-600
                           active:scale-[0.98] transition-all"
                title="Actualiser"
              >
                ↻
              </button>
            )}
          </div>

          {error && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-error text-xs">
              {error}
            </div>
          )}

          {/* Draggable OG fields */}
          {ogData && ogFields.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-xs font-medium text-ink-muted">
                  Tags disponibles
                </h3>
                <span className="text-[10px] text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded">
                  {ogFields.length}
                </span>
              </div>
              
              <div className="grid gap-1.5 max-h-[180px] overflow-y-auto overflow-x-hidden">
                {ogFields.map((field) => {
                  const isUsed = usedFields.includes(`og:${field.key}`);
                  
                  return (
                    <DraggableField
                      key={field.key}
                      fieldKey={field.key}
                      source="og"
                      sampleValue={field.value}
                      isUsed={isUsed}
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* Loading state */}
          {isLoading && (
            <div className="py-6 text-center">
              <div className="w-10 h-10 mx-auto mb-2 rounded-lg bg-purple-100 flex items-center justify-center animate-pulse">
                <span className="text-base">🏷️</span>
              </div>
              <p className="text-ink-muted text-xs">Chargement...</p>
            </div>
          )}

          {/* Empty state after load */}
          {!isLoading && ogData && ogFields.length === 0 && (
            <div className="py-4 text-center">
              <p className="text-ink-subtle text-xs">
                Aucun tag OG trouvé
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
