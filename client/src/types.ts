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

/**
 * Product metadata extracted from HTML page
 * Matches the crawler's ProductMetadata type
 */
export type ProductMetadata = {
  /** Product name/title */
  readonly name: string;
  /** Product description */
  readonly description: string | null;
  /** Product image URL */
  readonly imageUrl: string | null;
  /** Product price as string (e.g., "29.99") */
  readonly price: string | null;
  /** Price currency code (e.g., "EUR", "USD") */
  readonly currency: string | null;
  /** Product availability (e.g., "InStock", "OutOfStock", "PreOrder") */
  readonly availability: string | null;
  /** Original page URL */
  readonly pageUrl: string;
}

// Dummy export to ensure the module is not empty
export const __typeGuard = true;
