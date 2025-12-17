import type { CardMapping, AvailableField, FieldSource } from '../types';
import { DropZone } from './DropZone';

interface FieldMapperProps {
  availableFields: AvailableField[];
  mapping: CardMapping;
  onMappingChange: (mapping: CardMapping) => void;
}

const CARD_SLOTS = [
  { key: 'image', label: 'Image', icon: '🖼️', description: 'Glisser un champ image ici' },
  { key: 'title', label: 'Titre', icon: '📝', description: 'Glisser un champ titre ici' },
  { key: 'description', label: 'Description', icon: '📄', description: 'Glisser un champ description ici' },
  { key: 'price', label: 'Prix', icon: '💰', description: 'Glisser un champ prix ici' },
  { key: 'url', label: 'URL Produit', icon: '🔗', description: 'Glisser un champ URL ici' },
] as const;

export function FieldMapper({ availableFields, mapping, onMappingChange }: FieldMapperProps) {
  const handleDrop = (slotKey: string, fieldKey: string, source: FieldSource) => {
    const value = `${source}:${fieldKey}`;
    onMappingChange({ ...mapping, [slotKey]: value });
  };

  const handleClear = (slotKey: string) => {
    onMappingChange({ ...mapping, [slotKey]: '' });
  };

  // Parse current mapping value to get field info
  const parseMapping = (mappedValue: string): { key: string; source: FieldSource; sampleValue?: string } | undefined => {
    if (!mappedValue) return undefined;
    
    const [source, ...pathParts] = mappedValue.split(':');
    const key = pathParts.join(':');
    
    if (source !== 'xml' && source !== 'og') return undefined;
    
    const field = availableFields.find(f => f.source === source && f.key === key);
    return field ? { key: field.key, source: field.source, sampleValue: field.sampleValue } : { key, source };
  };

  return (
    <div className="bg-surface rounded-2xl shadow-lg p-6 border border-border">
      <h2 className="text-lg font-semibold text-ink mb-2 flex items-center gap-2">
        <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-100 to-orange-100 flex items-center justify-center">
          🎯
        </span>
        Mapping des Champs
      </h2>

      <p className="text-sm text-ink-muted mb-5">
        Glissez les champs XML ou OG vers les zones ci-dessous
      </p>

      <div className="space-y-4">
        {CARD_SLOTS.map((slot) => (
          <DropZone
            key={slot.key}
            slotKey={slot.key}
            label={slot.label}
            icon={slot.icon}
            description={slot.description}
            currentValue={mapping[slot.key]}
            currentFieldDisplay={parseMapping(mapping[slot.key])}
            onDrop={handleDrop}
            onClear={handleClear}
          />
        ))}
      </div>
    </div>
  );
}
