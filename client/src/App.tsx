import { useState, useCallback, useMemo } from 'react';
import { XmlInput } from './components/XmlInput';
import { XmlViewer } from './components/XmlViewer';
import { CardPreview } from './components/CardPreview';
import type { ParsedXmlData, XmlItem, ProductMetadata } from './types';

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
  const itemPatterns = ['item', 'product', 'entry', 'record', 'row', 'url'];
  
  let itemElements: Element[] = [];
  let itemElement = '';

  // Try common patterns first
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

export default function App() {
  const [xmlData, setXmlData] = useState<ParsedXmlData | null>(null);
  const [selectedItemIndex, setSelectedItemIndex] = useState(0);
  const [productData, setProductData] = useState<ProductMetadata | null>(null);
  const [isLoadingXml, setIsLoadingXml] = useState(false);
  const [isLoadingProduct, setIsLoadingProduct] = useState(false);

  const handleXmlLoaded = useCallback((xml: string) => {
    setIsLoadingXml(true);
    try {
      const parsed = parseXml(xml);
      setXmlData(parsed);
      setSelectedItemIndex(0);
      setProductData(null);
    } catch (error) {
      console.error('Failed to parse XML:', error);
      alert(error instanceof Error ? error.message : 'Failed to parse XML');
    } finally {
      setIsLoadingXml(false);
    }
  }, []);

  const handleFetchProduct = useCallback(async (url: string) => {
    setIsLoadingProduct(true);
    try {
      const response = await fetch(`/api/extract-product?url=${encodeURIComponent(url)}`);
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.details || 'Failed to extract product metadata');
      }
      const data = await response.json();
      setProductData(data);
    } catch (error) {
      console.error('Failed to fetch product:', error);
      alert(error instanceof Error ? error.message : 'Failed to fetch product');
      setProductData(null);
    } finally {
      setIsLoadingProduct(false);
    }
  }, []);

  // Get the product URL from current item (look for common URL field patterns)
  const productUrl = useMemo(() => {
    if (!xmlData?.items[selectedItemIndex]) return null;
    
    const urlPatterns = ['loc', 'url', 'link', 'href', 'permalink'];
    const currentItem = xmlData.items[selectedItemIndex];
    
    for (const pattern of urlPatterns) {
      const matchedField = xmlData.availableFields.find(
        field => field.toLowerCase() === pattern || field.toLowerCase().endsWith(`.${pattern}`)
      );
      if (matchedField) {
        const value = getNestedValue(currentItem, matchedField);
        if (value) return value;
      }
    }
    
    return null;
  }, [xmlData, selectedItemIndex]);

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
          Sélectionnez une URL depuis le XML pour extraire les métadonnées produit
        </p>
      </header>

      {/* Input Section */}
      <div className="max-w-7xl mx-auto mb-6">
        <XmlInput onXmlLoaded={handleXmlLoaded} isLoading={isLoadingXml} />
      </div>

      {/* Main Layout */}
      <main className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Sidebar - XML URL Selector */}
          <div className="lg:col-span-4">
            <XmlViewer 
              data={xmlData} 
              selectedItemIndex={selectedItemIndex}
              onSelectItem={setSelectedItemIndex}
              productUrl={productUrl}
              onFetchProduct={handleFetchProduct}
              isLoading={isLoadingProduct}
            />
          </div>

          {/* Right - Preview */}
          <div className="lg:col-span-8">
            <div className="sticky top-6">
              <CardPreview 
                image={productData?.imageUrl || undefined}
                title={productData?.name}
                description={productData?.description || undefined}
                price={productData?.price || undefined}
                currency={productData?.currency || undefined}
                availability={productData?.availability || undefined}
                url={productData?.pageUrl}
              />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
