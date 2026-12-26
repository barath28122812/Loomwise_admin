// Options for the Products pages (list filter and the create / view / edit / clone form).
// Settings > Data Setup has no "Products - Category", "Products - Fit Types" or
// "Products - Sleeve Type" records yet. When it does, read them here.
export const CATEGORY_OPTIONS = ['Test', '1/4 Zipper', 'Polo', 'Hoodie', 'Others'];
export const FIT_TYPE_OPTIONS = ['Test', 'Tailored Fit', 'Regular Fit'];
export const SLEEVE_TYPE_OPTIONS = ['Short Sleeve', 'Long Sleeve', 'Sleeveless'];

// Keeps values already saved on a product selectable, even if they are no longer in the list.
export function toProductOptions(values, ...savedValues) {
  return [...new Set([...values, ...savedValues.filter(Boolean)])].map((value) => ({ value, label: value }));
}
