import express from 'express';
import cors from 'cors';
import * as cheerio from 'cheerio';
import { JSDOM } from 'jsdom';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Extract product metadata using JSON-LD schema with OG fallback
app.get('/api/extract-product', async (req, res) => {
  const { url } = req.query;
  
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL parameter is required' });
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CardChecker/1.0)',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const html = await response.text();
    const dom = new JSDOM(html);
    const document = dom.window.document;
    
    // Extract from JSON-LD first
    const jsonLdData = extractProductFromJsonLd(document);
    
    // Extract from OG tags as fallback
    const ogTitle = getOgMetaContent(document, 'title');
    const ogDescription = getOgMetaContent(document, 'description');
    const ogImage = getOgMetaContent(document, 'image');
    const documentTitle = document.title?.trim() || null;
    const metaDescription = document.querySelector('meta[name="description"]')?.getAttribute('content') || null;
    
    // Extract price from meta tags
    const { price: ogPrice, currency: ogCurrency } = extractPriceFromMeta(document);
    
    // Combine with fallbacks
    const name = jsonLdData.name || ogTitle || documentTitle;
    
    if (!name) {
      return res.status(404).json({ error: 'No product data found' });
    }
    
    const productData = {
      name,
      description: jsonLdData.description || ogDescription || metaDescription,
      imageUrl: jsonLdData.imageUrl || ogImage,
      price: jsonLdData.price || ogPrice,
      currency: jsonLdData.currency || ogCurrency,
      availability: jsonLdData.availability,
      pageUrl: url,
    };
    
    res.json(productData);
  } catch (error) {
    console.error('Error extracting product:', error);
    res.status(500).json({ 
      error: 'Failed to extract product metadata',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Helper: Extract OG meta content
function getOgMetaContent(document: Document, property: string): string | null {
  const ogMeta = document.querySelector(
    `meta[property="og:${property}"], meta[name="og:${property}"]`
  );
  if (ogMeta?.getAttribute('content')) {
    return ogMeta.getAttribute('content');
  }
  
  const productMeta = document.querySelector(
    `meta[property="product:${property}"], meta[name="product:${property}"]`
  );
  if (productMeta?.getAttribute('content')) {
    return productMeta.getAttribute('content');
  }
  
  return null;
}

// Helper: Extract product from JSON-LD
function extractProductFromJsonLd(document: Document) {
  try {
    const scripts = Array.from(
      document.querySelectorAll('script[type="application/ld+json"]')
    );
    
    for (const script of scripts) {
      const content = script.textContent?.trim();
      if (!content) continue;
      
      try {
        const data = JSON.parse(content);
        const items = Array.isArray(data) ? data : [data];
        
        const product = items.find(
          (item: any) =>
            typeof item === 'object' &&
            item !== null &&
            item['@type'] === 'Product' &&
            typeof item.name === 'string'
        );
        
        if (product) {
          const imageUrl = extractImageFromProduct(product);
          const { price, currency, availability } = extractOffersFromProduct(product);
          
          return {
            name: typeof product.name === 'string' ? product.name : null,
            description: typeof product.description === 'string' ? product.description : null,
            imageUrl,
            price,
            currency,
            availability,
          };
        }
      } catch {
        continue;
      }
    }
    
    return {
      name: null,
      description: null,
      imageUrl: null,
      price: null,
      currency: null,
      availability: null,
    };
  } catch (error) {
    return {
      name: null,
      description: null,
      imageUrl: null,
      price: null,
      currency: null,
      availability: null,
    };
  }
}

// Helper: Extract image from product
function extractImageFromProduct(product: any): string | null {
  if (typeof product.image === 'string') {
    return product.image;
  }
  
  if (Array.isArray(product.image) && product.image.length > 0) {
    const firstImage = product.image[0];
    return typeof firstImage === 'string' ? firstImage : null;
  }
  
  return null;
}

// Helper: Normalize availability
function normalizeAvailability(availabilityStr: string): string | null {
  const parts = availabilityStr.split('/');
  return parts[parts.length - 1] || null;
}

// Helper: Normalize price value
function normalizePriceValue(priceValue: any): string | null {
  if (typeof priceValue === 'string') {
    return priceValue;
  }
  if (typeof priceValue === 'number') {
    return String(priceValue);
  }
  return null;
}

// Helper: Extract offers from product
function extractOffersFromProduct(product: any) {
  const offers = product.offers;
  
  if (typeof offers !== 'object' || offers === null) {
    return { price: null, currency: null, availability: null };
  }
  
  const price = normalizePriceValue(offers.price);
  const currency = typeof offers.priceCurrency === 'string' ? offers.priceCurrency : null;
  const availabilityValue = offers.availability;
  const availability = typeof availabilityValue === 'string' 
    ? normalizeAvailability(availabilityValue) 
    : null;
  
  return { price, currency, availability };
}

// Helper: Extract price from meta tags
function extractPriceFromMeta(document: Document) {
  const priceSelectors = [
    'meta[property="og:price:amount"]',
    'meta[property="product:price:amount"]',
    'meta[property="product:price"]',
    'meta[property="og:product:price:amount"]',
    'meta[name="price"]',
    'meta[name="product:price:amount"]',
    'meta[itemprop="price"]',
  ];
  
  const currencySelectors = [
    'meta[property="og:price:currency"]',
    'meta[property="product:price:currency"]',
    'meta[property="og:product:price:currency"]',
    'meta[name="currency"]',
    'meta[name="product:price:currency"]',
    'meta[itemprop="priceCurrency"]',
  ];
  
  const findFirstMetaContent = (selectors: string[]): string | null => {
    for (const selector of selectors) {
      const meta = document.querySelector(selector);
      const content = meta?.getAttribute('content');
      if (content) return content;
    }
    return null;
  };
  
  return {
    price: findFirstMetaContent(priceSelectors),
    currency: findFirstMetaContent(currencySelectors),
  };
}

// Fetch and parse OG tags from a URL
app.get('/api/fetch-og', async (req, res) => {
  const { url } = req.query;
  
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL parameter is required' });
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CardChecker/1.0)',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    const ogTags: Record<string, string> = {};
    
    // Extract all OG meta tags
    $('meta[property^="og:"]').each((_, el) => {
      const property = $(el).attr('property');
      const content = $(el).attr('content');
      if (property && content) {
        ogTags[property] = content;
      }
    });
    
    // Also extract some standard meta tags that might be useful
    const title = $('title').text();
    const description = $('meta[name="description"]').attr('content');
    
    res.json({
      url,
      ogTags,
      meta: {
        title,
        description,
      },
    });
  } catch (error) {
    console.error('Error fetching URL:', error);
    res.status(500).json({ 
      error: 'Failed to fetch URL',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Fetch all metadata tags from a URL (greedy fetch)
app.get('/api/fetch-all-metadata', async (req, res) => {
  const { url } = req.query;
  
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL parameter is required' });
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CardChecker/1.0)',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const html = await response.text();
    const $ = cheerio.load(html);
    
    const metadata: Record<string, string> = {};
    
    // Extract ALL meta tags (name, property, http-equiv, etc.)
    // BUT exclude OG tags since they have their own viewer
    $('meta').each((_, el) => {
      const $el = $(el);
      const content = $el.attr('content');
      
      if (!content) return;
      
      // Check various meta tag attributes
      const name = $el.attr('name');
      const property = $el.attr('property');
      const httpEquiv = $el.attr('http-equiv');
      const itemProp = $el.attr('itemprop');
      
      // Skip OG tags (property starting with "og:")
      if (property && property.startsWith('og:')) {
        return;
      }
      
      if (name) {
        metadata[`meta[name="${name}"]`] = content;
      }
      if (property) {
        metadata[`meta[property="${property}"]`] = content;
      }
      if (httpEquiv) {
        metadata[`meta[http-equiv="${httpEquiv}"]`] = content;
      }
      if (itemProp) {
        metadata[`meta[itemprop="${itemProp}"]`] = content;
      }
    });
    
    // Extract title
    const title = $('title').text().trim();
    if (title) {
      metadata['title'] = title;
    }
    
    // Extract link tags (canonical, alternate, etc.)
    $('link[rel]').each((_, el) => {
      const $el = $(el);
      const rel = $el.attr('rel');
      const href = $el.attr('href');
      
      if (rel && href) {
        const key = `link[rel="${rel}"]`;
        // If multiple links with same rel, append with index
        if (metadata[key]) {
          let i = 2;
          while (metadata[`${key}[${i}]`]) i++;
          metadata[`${key}[${i}]`] = href;
        } else {
          metadata[key] = href;
        }
      }
    });
    
    // Extract schema.org structured data (JSON-LD)
    $('script[type="application/ld+json"]').each((index, el) => {
      const jsonText = $(el).html();
      if (jsonText) {
        try {
          const jsonData = JSON.parse(jsonText);
          // Flatten JSON-LD data
          const flattened = flattenObject(jsonData, `schema[${index}]`);
          Object.assign(metadata, flattened);
        } catch (e) {
          // Ignore invalid JSON
        }
      }
    });
    
    res.json({
      url,
      metadata,
      count: Object.keys(metadata).length,
    });
  } catch (error) {
    console.error('Error fetching metadata:', error);
    res.status(500).json({ 
      error: 'Failed to fetch metadata',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// Helper function to flatten nested objects for metadata
function flattenObject(obj: any, prefix: string = '', maxDepth: number = 3): Record<string, string> {
  const result: Record<string, string> = {};
  
  if (maxDepth === 0) return result;
  
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      const value = obj[key];
      const newKey = prefix ? `${prefix}.${key}` : key;
      
      if (value === null || value === undefined) {
        continue;
      } else if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        result[newKey] = String(value);
      } else if (Array.isArray(value)) {
        value.forEach((item, index) => {
          if (typeof item === 'object') {
            Object.assign(result, flattenObject(item, `${newKey}[${index}]`, maxDepth - 1));
          } else {
            result[`${newKey}[${index}]`] = String(item);
          }
        });
      } else if (typeof value === 'object') {
        Object.assign(result, flattenObject(value, newKey, maxDepth - 1));
      }
    }
  }
  
  return result;
}

// Fetch XML content (proxy to avoid CORS)
app.get('/api/fetch-xml', async (req, res) => {
  const { url } = req.query;
  
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'URL parameter is required' });
  }

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; CardChecker/1.0)',
        'Accept': 'application/xml, text/xml, */*',
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    
    const xml = await response.text();
    res.set('Content-Type', 'application/xml');
    res.send(xml);
  } catch (error) {
    console.error('Error fetching XML:', error);
    res.status(500).json({ 
      error: 'Failed to fetch XML',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});

