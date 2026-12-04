// Prix et stock réels de la boutique de démonstration NeuraWeb (gestion : /admin/).
import { createRdv } from './rdv';
import { staticProducts } from '../data/products';

export const shop = createRdv('minimal-store');
export const stock = new Map<string, number>();

export async function syncCatalog(): Promise<void> {
  const items: { slug: string; price: number; stock: number }[] = await shop.products('en');
  for (const i of items) {
    stock.set(i.slug, i.stock);
    const p = staticProducts.find((x) => x.id === i.slug);
    if (p) { p.price = i.price; p.inStock = i.stock > 0; }
  }
}
export const livePrice = (id: string, fallback: number) => staticProducts.find((p) => p.id === id)?.price ?? fallback;
