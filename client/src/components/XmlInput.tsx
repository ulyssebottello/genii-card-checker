import { useState } from 'react';

interface XmlInputProps {
  onXmlLoaded: (xml: string) => void;
  isLoading: boolean;
}

export function XmlInput({ onXmlLoaded, isLoading }: XmlInputProps) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!url.trim()) {
      setError('Please enter a URL');
      return;
    }

    try {
      const response = await fetch(`/api/fetch-xml?url=${encodeURIComponent(url)}`);
      const contentType = response.headers.get('content-type') || '';
      
      if (!response.ok) {
        if (contentType.includes('application/json')) {
          const errorData = await response.json();
          throw new Error(errorData.details || 'Failed to fetch XML');
        }
        throw new Error(`Failed to fetch XML (${response.status})`);
      }

      const xml = await response.text();
      
      // Basic check for XML content
      if (!xml.trim().startsWith('<?xml') && !xml.trim().startsWith('<')) {
        throw new Error('The response does not appear to be valid XML');
      }
      
      onXmlLoaded(xml);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    }
  };

  return (
    <div className="bg-surface rounded-2xl shadow-lg p-6 border border-border">
      <h2 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
        <span className="w-8 h-8 rounded-lg bg-accent-subtle flex items-center justify-center text-accent">
          📄
        </span>
        XML Feed Input
      </h2>
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="xml-url" className="block text-sm font-medium text-ink-muted mb-2">
            Feed URL
          </label>
          <input
            id="xml-url"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/products.xml"
            className="w-full px-4 py-3 rounded-xl border border-border bg-surface-raised 
                       text-ink placeholder:text-ink-subtle
                       focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent
                       transition-all duration-200"
          />
        </div>

        {error && (
          <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-error text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full px-4 py-3 rounded-xl bg-accent text-white font-medium
                     hover:bg-accent-hover active:scale-[0.98]
                     disabled:opacity-50 disabled:cursor-not-allowed
                     transition-all duration-200 flex items-center justify-center gap-2"
        >
          {isLoading ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Loading...
            </>
          ) : (
            <>
              Fetch & Parse XML
              <span>→</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
}

