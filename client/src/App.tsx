import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { XmlInput } from './components/XmlInput';
import { XmlViewer } from './components/XmlViewer';
import { OgViewer } from './components/OgViewer';
import { FieldMapper } from './components/FieldMapper';
import { CardPreview } from './components/CardPreview';
import type { ParsedXmlData, XmlItem, OgData, CardMapping, AvailableField } from './types';

// Parse XML string into structured data
function parseXml(xmlString: string): ParsedXmlData {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlString, 'text/xml');
  
  // Check for parse errors
  const parseError = doc.querySelector('parsererror');
  if (parseError) {
    throw new Error('Invalid XML: ' + parseError.textContent);
  }

  // Find all potential item containers (common patterns)
  const rootElement = doc.documentElement.tagName;
  // Added 'url' for sitemaps
  const itemPatterns = ['item', 'product', 'entry', 'record', 'row', 'url'];
  
  let itemElements: Element[] = [];
  let itemElement = '';

  // Try common patterns first (use getElementsByTagName for namespace support)
  for (const pattern of itemPatterns) {
    const found = doc.getElementsByTagName(pattern);
    if (found.length > 0) {
      itemElements = Array.from(found);
      itemElement = pattern;
      break;
    }
  }

  // If no common pattern found, use children of root's first child or root itself
  if (itemElements.length === 0) {
    const firstChild = doc.documentElement.firstElementChild;
    if (firstChild && firstChild.children.length > 1) {
      itemElements = Array.from(firstChild.children);
      itemElement = itemElements[0]?.tagName || 'item';
    } else {
      itemElements = Array.from(doc.documentElement.children);
      itemElement = itemElements[0]?.tagName || 'item';
    }
  }

  // Parse each item element
  const items: XmlItem[] = itemElements.map(el => parseElement(el));

  // Collect all available fields from first item
  const availableFields = items.length > 0 
    ? collectFields(items[0], '')
    : [];

  return {
    items,
    availableFields,
    rootElement,
    itemElement,
  };
}

function parseElement(element: Element): XmlItem {
  const result: XmlItem = {};

  // Add attributes
  Array.from(element.attributes).forEach(attr => {
    result[`@${attr.name}`] = attr.value;
  });

  // Add child elements
  Array.from(element.children).forEach(child => {
    const childName = child.tagName;
    
    if (child.children.length === 0) {
      // Leaf node - get text content
      result[childName] = child.textContent?.trim() || '';
    } else {
      // Nested element
      const parsed = parseElement(child);
      
      // Handle multiple children with same name
      if (result[childName]) {
        if (Array.isArray(result[childName])) {
          (result[childName] as XmlItem[]).push(parsed);
        } else {
          result[childName] = [result[childName] as XmlItem, parsed];
        }
      } else {
        result[childName] = parsed;
      }
    }
  });

  // If element has no children but has text content
  if (element.children.length === 0 && Object.keys(result).length === 0) {
    return { _text: element.textContent?.trim() || '' } as XmlItem;
  }

  return result;
}

function collectFields(item: XmlItem, prefix: string): string[] {
  const fields: string[] = [];

  Object.entries(item).forEach(([key, value]) => {
    const fieldPath = prefix ? `${prefix}.${key}` : key;
    
    if (typeof value === 'string') {
      fields.push(fieldPath);
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      fields.push(...collectFields(value as XmlItem, fieldPath));
    }
  });

  return fields;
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

const initialMapping: CardMapping = {
  image: '',
  title: '',
  description: '',
  price: '',
  url: '',
};

export default function App() {
  const [xmlData, setXmlData] = useState<ParsedXmlData | null>(null);
  const [selectedItemIndex, setSelectedItemIndex] = useState(0);
  const [ogData, setOgData] = useState<OgData | null>(null);
  const [mapping, setMapping] = useState<CardMapping>(initialMapping);
  const [isLoadingXml, setIsLoadingXml] = useState(false);
  const [isLoadingOg, setIsLoadingOg] = useState(false);

  const handleXmlLoaded = useCallback((xml: string) => {
    setIsLoadingXml(true);
    try {
      const parsed = parseXml(xml);
      setXmlData(parsed);
      setSelectedItemIndex(0);
      setOgData(null);
      
      // Auto-detect URL field from common patterns
      const urlPatterns = ['loc', 'url', 'link', 'href', 'permalink'];
      let autoMappedUrl = '';
      
      for (const pattern of urlPatterns) {
        const matchedField = parsed.availableFields.find(
          field => field.toLowerCase() === pattern || field.toLowerCase().endsWith(`.${pattern}`)
        );
        if (matchedField) {
          autoMappedUrl = `xml:${matchedField}`;
          break;
        }
      }
      
      // Auto-detect image field
      const imagePatterns = ['image', 'img', 'thumbnail', 'picture', 'photo', 'image:loc', 'image:image.image:loc'];
      let autoMappedImage = '';
      
      for (const pattern of imagePatterns) {
        const matchedField = parsed.availableFields.find(
          field => field.toLowerCase().includes(pattern)
        );
        if (matchedField) {
          autoMappedImage = `xml:${matchedField}`;
          break;
        }
      }
      
      // Auto-detect title field
      const titlePatterns = ['title', 'name', 'headline', 'image:title', 'image:image.image:title'];
      let autoMappedTitle = '';
      
      for (const pattern of titlePatterns) {
        const matchedField = parsed.availableFields.find(
          field => field.toLowerCase().includes(pattern)
        );
        if (matchedField) {
          autoMappedTitle = `xml:${matchedField}`;
          break;
        }
      }
      
      setMapping({
        ...initialMapping,
        url: autoMappedUrl,
        image: autoMappedImage,
        title: autoMappedTitle,
      });
    } catch (error) {
      console.error('Failed to parse XML:', error);
      alert(error instanceof Error ? error.message : 'Failed to parse XML');
    } finally {
      setIsLoadingXml(false);
    }
  }, []);

  // Track the last fetched URL to avoid duplicate fetches
  const lastFetchedUrlRef = useRef<string | null>(null);

  const handleFetchOg = useCallback(async (url: string) => {
    setIsLoadingOg(true);
    try {
      const response = await fetch(`/api/fetch-og?url=${encodeURIComponent(url)}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || 'Failed to fetch OG tags');
      }
      const data = await response.json();
      setOgData(data);
      lastFetchedUrlRef.current = url;
      
      // Auto-map og:description if description is not already mapped
      setMapping(prev => {
        if (prev.description) return prev; // Already mapped
        
        // Check for og:description first, then meta:description
        if (data.ogTags?.['og:description']) {
          return { ...prev, description: 'og:og:description' };
        }
        if (data.meta?.description) {
          return { ...prev, description: 'og:meta:description' };
        }
        return prev;
      });
    } finally {
      setIsLoadingOg(false);
    }
  }, []);

  // Build available fields list from XML + OG
  const availableFields = useMemo((): AvailableField[] => {
    const fields: AvailableField[] = [];
    const currentItem = xmlData?.items[selectedItemIndex];

    // XML fields
    if (xmlData?.availableFields) {
      xmlData.availableFields.forEach(field => {
        const sampleValue = currentItem ? getNestedValue(currentItem, field) : undefined;
        fields.push({
          key: field,
          source: 'xml',
          sampleValue,
        });
      });
    }

    // OG fields
    if (ogData?.ogTags) {
      Object.entries(ogData.ogTags).forEach(([key, value]) => {
        fields.push({
          key,
          source: 'og',
          sampleValue: value,
        });
      });
    }

    // Meta fields from OG
    if (ogData?.meta.title) {
      fields.push({ key: 'title', source: 'og', sampleValue: ogData.meta.title });
    }
    if (ogData?.meta.description) {
      fields.push({ key: 'meta:description', source: 'og', sampleValue: ogData.meta.description });
    }

    return fields;
  }, [xmlData, ogData, selectedItemIndex]);

  // Get the product URL from current item based on mapping
  const productUrl = useMemo(() => {
    if (!xmlData?.items[selectedItemIndex] || !mapping.url) return null;
    
    const [source, ...pathParts] = mapping.url.split(':');
    const path = pathParts.join(':');
    
    if (source === 'xml') {
      return getNestedValue(xmlData.items[selectedItemIndex], path) || null;
    }
    return null;
  }, [xmlData, selectedItemIndex, mapping.url]);

  // Auto-fetch OG tags when productUrl changes
  useEffect(() => {
    if (productUrl && productUrl !== lastFetchedUrlRef.current && !isLoadingOg) {
      // Reset OG data when URL changes to show loading state
      setOgData(null);
      handleFetchOg(productUrl);
    }
  }, [productUrl, handleFetchOg, isLoadingOg]);

  // Resolve mapped values for preview
  const previewData = useMemo(() => {
    const currentItem = xmlData?.items[selectedItemIndex];
    
    const resolveField = (mappedValue: string): string | undefined => {
      if (!mappedValue) return undefined;
      
      const [source, ...pathParts] = mappedValue.split(':');
      const path = pathParts.join(':');
      
      if (source === 'xml' && currentItem) {
        return getNestedValue(currentItem, path);
      }
      if (source === 'og' && ogData) {
        if (path === 'title') return ogData.meta.title;
        if (path === 'meta:description') return ogData.meta.description;
        return ogData.ogTags[path];
      }
      return undefined;
    };

    return {
      image: resolveField(mapping.image),
      title: resolveField(mapping.title),
      description: resolveField(mapping.description),
      price: resolveField(mapping.price),
      url: resolveField(mapping.url),
    };
  }, [xmlData, selectedItemIndex, mapping, ogData]);

  // Collect used field values for visual feedback
  const usedFields = useMemo(() => {
    return Object.values(mapping).filter(Boolean);
  }, [mapping]);

  return (
    <div className="min-h-screen p-6">
      {/* Header */}
      <header className="max-w-7xl mx-auto mb-8">
        <h1 className="text-3xl font-bold text-ink flex items-center gap-3">
          <span className="w-12 h-12 rounded-2xl bg-gradient-to-br from-accent to-purple-600 
                          flex items-center justify-center text-white text-2xl shadow-lg">
            🎴
          </span>
          Card Checker
        </h1>
        <p className="text-ink-muted mt-2 ml-15">
          Glissez-déposez les champs XML et OG pour créer votre carte
        </p>
      </header>

      {/* Input Section */}
      <div className="max-w-7xl mx-auto mb-6">
        <XmlInput onXmlLoaded={handleXmlLoaded} isLoading={isLoadingXml} />
      </div>

      {/* Main Drag-and-Drop Layout */}
      <main className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sidebar - Sources (XML + OG) */}
          <div className="lg:col-span-3 space-y-4">
            <XmlViewer 
              data={xmlData} 
              selectedItemIndex={selectedItemIndex}
              onSelectItem={setSelectedItemIndex}
              usedFields={usedFields}
            />
            <OgViewer 
              productUrl={productUrl}
              ogData={ogData}
              onFetchOg={handleFetchOg}
              isLoading={isLoadingOg}
              usedFields={usedFields}
            />
          </div>

          {/* Center - Drop Zones */}
          <div className="lg:col-span-5">
            <FieldMapper 
              availableFields={availableFields}
              mapping={mapping}
              onMappingChange={setMapping}
            />
          </div>

          {/* Right - Preview */}
          <div className="lg:col-span-4">
            <div className="sticky top-6">
              <CardPreview {...previewData} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
