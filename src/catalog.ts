export type Product = {
  id: string;
  name: string;
  brand: string;
  category: string;
  color: string;
  caption: string;
  description: string;
  image: string;
  specs: [string, string][];
};

// No invented assortment. Populated cards use the same schema and local image paths.
export const products: Product[] = [];
export const categories = ['Все', ...new Set(products.map(product => product.category))];
