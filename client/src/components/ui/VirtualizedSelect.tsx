import * as React from 'react';
import { useVirtualizer } from '@tanstack/react-virtual';
import { ChevronDown, Check } from 'lucide-react';

interface VirtualizedSelectProps {
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}

export function VirtualizedSelect({ 
  value, 
  onValueChange, 
  options, 
  placeholder = 'Select...' 
}: VirtualizedSelectProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const listRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);

  const selectedOption = options.find(opt => opt.value === value);
  const selectedIndex = options.findIndex(opt => opt.value === value);

  const virtualizer = useVirtualizer({
    count: options.length,
    getScrollElement: () => listRef.current,
    estimateSize: () => 36,
    overscan: 10,
  });

  // Close on click outside
  React.useEffect(() => {
    if (!isOpen) return;
    
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Close on escape
  React.useEffect(() => {
    if (!isOpen) return;
    
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  // Scroll to selected item when opening
  React.useEffect(() => {
    if (isOpen && selectedIndex >= 0) {
      // Small delay to ensure the list is rendered
      requestAnimationFrame(() => {
        virtualizer.scrollToIndex(selectedIndex, { align: 'center' });
      });
    }
  }, [isOpen, selectedIndex, virtualizer]);

  const handleSelect = (optionValue: string) => {
    onValueChange(optionValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Trigger */}
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex h-10 w-full items-center justify-between gap-2
          rounded-lg border border-border bg-surface-raised
          px-3 py-2 text-sm text-ink
          focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent
          hover:bg-surface transition-colors
        `}
      >
        <span className="flex-1 text-left truncate">
          {selectedOption?.label || placeholder}
        </span>
        <ChevronDown 
          className={`h-4 w-4 shrink-0 opacity-50 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
        />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div 
          className="absolute z-50 mt-1 w-full rounded-lg border border-border bg-surface shadow-lg overflow-hidden animate-in fade-in-0 zoom-in-95 duration-100"
        >
          <div
            ref={listRef}
            className="max-h-[300px] overflow-auto"
          >
            <div
              style={{
                height: `${virtualizer.getTotalSize()}px`,
                width: '100%',
                position: 'relative',
              }}
            >
              {virtualizer.getVirtualItems().map((virtualItem) => {
                const option = options[virtualItem.index];
                const isSelected = option.value === value;
                
                return (
                  <div
                    key={virtualItem.key}
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      width: '100%',
                      height: `${virtualItem.size}px`,
                      transform: `translateY(${virtualItem.start}px)`,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(option.value)}
                      className={`
                        flex w-full items-center gap-2 px-3 py-2 text-sm text-left
                        transition-colors
                        ${isSelected 
                          ? 'bg-emerald-50 text-emerald-900' 
                          : 'hover:bg-surface-raised text-ink'
                        }
                      `}
                    >
                      <span className="w-4 h-4 flex items-center justify-center shrink-0">
                        {isSelected && <Check className="h-4 w-4 text-emerald-600" />}
                      </span>
                      <span className="truncate">{option.label}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

