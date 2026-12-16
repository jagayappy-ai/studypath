/** Uzbekistan's regions, with a rough grid position for the schematic map (col, row). */
export const REGIONS: { name: string; col: number; row: number }[] = [
  { name: 'Qoraqalpogʻiston Respublikasi', col: 1, row: 1 },
  { name: 'Xorazm viloyati', col: 1, row: 2 },
  { name: 'Navoiy viloyati', col: 2, row: 1 },
  { name: 'Buxoro viloyati', col: 2, row: 2 },
  { name: 'Samarqand viloyati', col: 3, row: 2 },
  { name: 'Qashqadaryo viloyati', col: 3, row: 3 },
  { name: 'Surxondaryo viloyati', col: 4, row: 3 },
  { name: 'Jizzax viloyati', col: 4, row: 2 },
  { name: 'Sirdaryo viloyati', col: 5, row: 2 },
  { name: 'Toshkent viloyati', col: 5, row: 1 },
  { name: 'Toshkent shahri', col: 6, row: 1 },
  { name: 'Namangan viloyati', col: 6, row: 2 },
  { name: 'Andijon viloyati', col: 7, row: 2 },
  { name: 'Fargʻona viloyati', col: 6, row: 3 },
];
export const REGION_NAMES = REGIONS.map((r) => r.name);
