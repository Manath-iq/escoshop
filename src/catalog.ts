export type Product = {
  revision?: number;
  id: string;
  name: string;
  brand: string;
  category: string;
  color: string;
  caption: string;
  description: string;
  image: string;
  specs: [string, string][];
  /** false = нет в наличии; отсутствие поля считается «в наличии» */
  inStock?: boolean;
};

// The temporary electronics selection was removed at the owner's request.
// Catalog content now comes exclusively from saved records, without invented stock.
export const products: Product[] = [];
export const categories = ['Все'];
