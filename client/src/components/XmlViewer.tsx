import type { ParsedXmlData } from '../types';

interface XmlViewerProps {
  data: ParsedXmlData | null;
  selectedItemIndex: number;
  onSelectItem: (index: number) => void;
  productUrl: string | null;
  onFetchProduct: (url: string) => void;
  isLoading: boolean;
}

export function XmlViewer({ 
  data, 
  selectedItemIndex, 
  onSelectItem, 
  productUrl,
  onFetchProduct,
  isLoading 
}: XmlViewerProps) {
  if (!data) {
    return (
      <div className="bg-surface rounded-2xl shadow-lg p-6 border border-border">
        <h2 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
            📄
          </span>
          XML Sitemap
        </h2>
        <div className="py-12 text-center">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-emerald-50 flex items-center justify-center">
            <svg className="w-8 h-8 text-emerald-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <p className="text-ink-subtle text-sm">
            Chargez un XML pour commencer
          </p>
        </div>
      </div>
    );
  }

  const handleFetch = () => {
    if (productUrl && !isLoading) {
      onFetchProduct(productUrl);
    }
  };

  return (
    <div className="bg-surface rounded-2xl shadow-lg p-4 border border-border">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-semibold text-ink flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 text-sm">
            📄
          </span>
          XML Sitemap
        </h2>
        
        <span className="text-xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 font-medium">
          {data.items.length} URLs
        </span>
      </div>

      {/* Item selector */}
      <div className="mb-3">
        <label className="text-xs font-medium text-ink-muted block mb-1.5">
          Sélectionner une URL
        </label>
        <select
          value={selectedItemIndex}
          onChange={(e) => onSelectItem(Number(e.target.value))}
          className="w-full px-3 py-2 rounded-lg border border-border bg-surface-raised text-ink text-sm
                     focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500"
        >
          {data.items.map((_, index) => (
            <option key={index} value={index}>
              URL {index + 1}
            </option>
          ))}
        </select>
      </div>

      {/* Current URL display */}
      {productUrl && (
        <div className="space-y-3">
          <div>
            <label className="text-xs font-medium text-ink-muted block mb-1.5">
              URL détectée
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={productUrl}
                readOnly
                className="flex-1 px-2 py-1.5 rounded-lg border border-border bg-surface-raised text-ink text-xs
                           font-mono truncate"
              />
              {isLoading && (
                <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                  </svg>
                </span>
              )}
            </div>
          </div>

          {/* Fetch button */}
          <button
            onClick={handleFetch}
            disabled={isLoading}
            className={`
              w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm
              transition-all duration-200
              ${isLoading
                ? 'bg-surface-raised text-ink-subtle cursor-not-allowed'
                : 'bg-emerald-600 text-white hover:bg-emerald-700 hover:shadow-md active:scale-[0.98]'
              }
            `}
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"/>
                </svg>
                Extraction en cours...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                Extraire les métadonnées
              </>
            )}
          </button>

          {/* Info text */}
          <p className="text-xs text-ink-subtle text-center">
            JSON-LD avec fallback OG
          </p>
        </div>
      )}

      {!productUrl && (
        <div className="py-6 text-center">
          <p className="text-ink-subtle text-xs">
            Aucune URL détectée dans cet item
          </p>
        </div>
      )}
    </div>
  );
}
