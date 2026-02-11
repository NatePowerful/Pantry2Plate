import type { ProductDetails, NutritionInfo, FoodCategory } from './types';

const BASE_URL = 'https://world.openfoodfacts.org/api/v2/product';

export interface OpenFoodFactsProduct {
  code: string;
  product: {
    product_name?: string;
    brands?: string;
    categories?: string;
    ingredients_text?: string;
    allergens_tags?: string[];
    allergens?: string;
    image_url?: string;
    image_front_url?: string;
    nutriments?: {
      'energy-kcal_100g'?: number;
      fat_100g?: number;
      'saturated-fat_100g'?: number;
      cholesterol_100g?: number;
      sodium_100g?: number;
      carbohydrates_100g?: number;
      fiber_100g?: number;
      sugars_100g?: number;
      proteins_100g?: number;
      'serving-size'?: string;
    };
    serving_size?: string;
    quantity?: string;
  };
  status: number; // 1 = found, 0 = not found
  status_verbose: string;
}

function mapCategory(categories: string | undefined): FoodCategory {
  if (!categories) return 'other';
  const lower = categories.toLowerCase();

  if (lower.includes('dairy') || lower.includes('milk') || lower.includes('cheese') || lower.includes('yogurt')) return 'dairy';
  if (lower.includes('meat') || lower.includes('chicken') || lower.includes('beef') || lower.includes('pork') || lower.includes('fish')) return 'meat';
  if (lower.includes('fruit') || lower.includes('vegetable') || lower.includes('produce') || lower.includes('fresh')) return 'produce';
  if (lower.includes('canned') || lower.includes('can ')) return 'canned';
  if (lower.includes('frozen')) return 'frozen';
  if (lower.includes('bread') || lower.includes('bakery') || lower.includes('pastry') || lower.includes('cake')) return 'bakery';
  if (lower.includes('beverage') || lower.includes('drink') || lower.includes('juice') || lower.includes('water') || lower.includes('soda')) return 'beverages';
  if (lower.includes('cereal') || lower.includes('grain') || lower.includes('rice') || lower.includes('pasta') || lower.includes('flour') || lower.includes('dry')) return 'dry_goods';
  if (lower.includes('prepared') || lower.includes('meal') || lower.includes('ready')) return 'prepared';

  return 'other';
}

function parseAllergens(product: OpenFoodFactsProduct['product']): string[] {
  const allergens: string[] = [];

  if (product.allergens_tags && product.allergens_tags.length > 0) {
    product.allergens_tags.forEach(tag => {
      // Tags come in format "en:milk", "en:gluten", etc.
      const cleaned = tag.replace(/^[a-z]{2}:/, '').replace(/-/g, ' ');
      if (cleaned) allergens.push(cleaned);
    });
  } else if (product.allergens) {
    product.allergens
      .split(',')
      .map(a => a.replace(/^[a-z]{2}:/, '').trim())
      .filter(Boolean)
      .forEach(a => allergens.push(a));
  }

  return allergens;
}

function parseIngredients(ingredientsText: string | undefined): string[] {
  if (!ingredientsText) return [];
  return ingredientsText
    .split(',')
    .map(i => i.replace(/\s*\(.*?\)\s*/g, '').trim())
    .filter(Boolean);
}

function parseNutrition(product: OpenFoodFactsProduct['product']): NutritionInfo {
  const n = product.nutriments || {};
  const servingSize = product.serving_size || n['serving-size'] || 'per 100g';

  return {
    servingSize,
    calories: Math.round(n['energy-kcal_100g'] ?? 0),
    totalFat: `${(n.fat_100g ?? 0).toFixed(1)}g`,
    saturatedFat: `${(n['saturated-fat_100g'] ?? 0).toFixed(1)}g`,
    cholesterol: `${(n.cholesterol_100g ?? 0).toFixed(1)}mg`,
    sodium: `${(n.sodium_100g ?? 0).toFixed(1)}mg`,
    totalCarbs: `${(n.carbohydrates_100g ?? 0).toFixed(1)}g`,
    dietaryFiber: `${(n.fiber_100g ?? 0).toFixed(1)}g`,
    sugars: `${(n.sugars_100g ?? 0).toFixed(1)}g`,
    protein: `${(n.proteins_100g ?? 0).toFixed(1)}g`,
  };
}

export async function lookupBarcode(barcode: string): Promise<{
  found: boolean;
  product: ProductDetails | null;
  error?: string;
}> {
  try {
    const response = await fetch(`${BASE_URL}/${encodeURIComponent(barcode)}.json`, {
      headers: { 'User-Agent': 'Pantry2Plate/1.0' },
    });

    if (!response.ok) {
      return { found: false, product: null, error: 'Failed to reach Open Food Facts API.' };
    }

    const data: OpenFoodFactsProduct = await response.json();

    if (data.status !== 1 || !data.product?.product_name) {
      return { found: false, product: null };
    }

    const p = data.product;

    const productDetails: ProductDetails = {
      barcode: data.code || barcode,
      brand: p.brands || '',
      name: p.product_name || 'Unknown Product',
      description: p.quantity || undefined,
      imageUrl: p.image_front_url || p.image_url || undefined,
      ingredients: parseIngredients(p.ingredients_text),
      allergens: parseAllergens(p),
      nutrition: parseNutrition(p),
      category: mapCategory(p.categories),
      storageInstructions: undefined,
    };

    return { found: true, product: productDetails };
  } catch (error) {
    console.error('Open Food Facts API error:', error);
    return {
      found: false,
      product: null,
      error: 'Network error. Please check your connection and try again.',
    };
  }
}
