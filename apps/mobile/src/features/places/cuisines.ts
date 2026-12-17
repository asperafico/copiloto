/** Canonical cuisine keys (SPEC §6.2) and the prototype's matching patterns. */
export const CUISINES: readonly (readonly [key: string, label: string, pattern: RegExp])[] = [
  ['italiana', '🍝 Italiana', /ital|pizz|pasta|massa/],
  ['japonesa', '🍣 Japonesa', /jap|sushi|ramen|izakaya/],
  ['mexicana', '🌮 Mexicana', /mexic|taco|burrito/],
  ['brasileira', '🇧🇷 Brasileira', /brazil|brasil/],
  ['frutos_do_mar', '🦐 Frutos do mar', /sea ?food|fish|peixe|frutos do mar|oyster|ostra/],
  ['churrasco', '🥩 Carnes / churrasco', /steak|bbq|barbecue|churras|grill|carne/],
  ['coreana', '🇰🇷 Coreana', /korea|corean/],
  ['chinesa', '🥟 Chinesa', /chinese|chines|dim ?sum|cantonese|szechuan/],
  ['francesa', '🥐 Francesa', /french|frances|bistr/],
  [
    'mediterranea',
    '🫒 Árabe / Mediterrânea',
    /leban|arab|árabe|mediterr|greek|grega|turk|turca|kebab|falafel/,
  ],
  ['indiana', '🍛 Indiana', /indian|indiana/],
  ['tailandesa', '🍜 Tailandesa / Vietnamita', /thai|tailand|vietn|pho/],
  ['vegetariana', '🥗 Vegetariana / vegana', /vegetar|vegan/],
  [
    'street_food',
    '🍔 Hambúrguer / lanches',
    /burger|hamb|hot ?dog|cachorro|sandwich|sandu|deli|fast|american|lanche/,
  ],
  [
    'cafe_padaria',
    '☕ Café / padaria',
    /coffee|café|cafe|bakery|padaria|donut|bagel|breakfast|brunch|p[ãa]o/,
  ],
  ['doces', '🍦 Doces / sorvete', /ice ?cream|sorvet|dessert|doce|pastry|bolo|cake/],
];

export function cuisineKeys(text: string): string[] {
  const s = text.toLowerCase();
  if (!s.trim()) return [];
  return CUISINES.filter(([, , pattern]) => pattern.test(s)).map(([key]) => key);
}
