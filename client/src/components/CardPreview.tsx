interface CardPreviewProps {
  image?: string;
  title?: string;
  description?: string;
  price?: string;
  url?: string;
}

export function CardPreview({ image, title, description, price, url }: CardPreviewProps) {
  const hasAnyData = image || title || description || price;

  return (
    <div className="bg-surface rounded-2xl shadow-lg p-6 border border-border">
      <h2 className="text-lg font-semibold text-ink mb-4 flex items-center gap-2">
        <span className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
          👁️
        </span>
        Card Preview
      </h2>

      {/* Card Container - mimics carousel card style */}
      <div className="flex justify-center">
        <div 
          className="w-[280px] bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100
                     transition-all duration-300 hover:shadow-2xl hover:-translate-y-1"
        >
          {/* Image Area */}
          <div className="aspect-[4/3] bg-gradient-to-br from-gray-100 to-gray-200 relative overflow-hidden">
            {image ? (
              <img 
                src={image} 
                alt={title || 'Product'} 
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center text-gray-400">
                <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} 
                        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
            )}
          </div>

          {/* Content Area */}
          <div className="p-4 space-y-2">
            {/* Title */}
            <h3 className="font-semibold text-gray-900 text-base leading-tight line-clamp-2">
              {title || <span className="text-gray-300">Product Title</span>}
            </h3>

            {/* Price */}
            {price && (
              <p className="text-accent font-bold text-lg">
                {price}
              </p>
            )}

            {/* Description */}
            <p className="text-gray-500 text-sm leading-relaxed line-clamp-3">
              {description || <span className="text-gray-300 italic">Product description will appear here</span>}
            </p>

            {/* CTA Button */}
            <a
              href={url || '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 w-full flex items-center justify-center gap-2 px-4 py-2.5 
                         rounded-xl border-2 border-gray-200 text-gray-700 font-medium text-sm
                         hover:border-accent hover:text-accent
                         transition-all duration-200"
            >
              Voir
              <span>→</span>
            </a>
          </div>
        </div>
      </div>

      {/* Empty state hint */}
      {!hasAnyData && (
        <p className="text-center text-ink-subtle text-sm mt-4">
          Map fields above to preview the card
        </p>
      )}
    </div>
  );
}

