// Types for XML parsing
export type XmlItem = {
  [key: string]: string | XmlItem | XmlItem[];
}

export type ParsedXmlData = {
  items: XmlItem[];
  availableFields: string[];
  rootElement: string;
  itemElement: string;
}

export type OgData = {
  url: string;
  ogTags: Record<string, string>;
  meta: {
    title?: string;
    description?: string;
  };
}

export type CardMapping = {
  image: string;
  title: string;
  description: string;
  price: string;
  url: string;
}

export type FieldSource = 'xml' | 'og';

export type AvailableField = {
  key: string;
  source: FieldSource;
  sampleValue?: string;
}

// Dummy export to ensure the module is not empty
export const __typeGuard = true;
