/**
 * Campus photos (Unsplash, free licence). Every <img> that uses these has a
 * designed fallback, so a missing photo never breaks the layout.
 */
const PHOTO_IDS = [
  '1541339907198-e08756dedf3f',
  '1562774053-701939374585',
  '1523050854058-8df90110c9f1',
  '1498243691581-b145c3f54a5a',
  '1607237138185-eedd9c632b0b',
  '1564981797816-1043664bf78d',
  '1519452635265-7b1fbfd1e4e0',
  '1524178232363-1fb2b075b655',
  '1427504494785-3a9ca7044f45',
  '1580582932707-520aed937b7b',
  '1606761568499-6d2451b23c66',
  '1523240795612-9a054b0db644',
  '1517486808906-6ca8b3f04846',
  '1541829070764-84a7d30dd3f3',
];

export const photoFor = (index: number): string =>
  `https://images.unsplash.com/photo-${PHOTO_IDS[index % PHOTO_IDS.length]}?auto=format&fit=crop&w=1200&q=70`;

/** Smaller variant for cards. */
export const sizedPhoto = (url: string, width: number): string =>
  url.replace(/w=\d+/, `w=${width}`);

export const heroPhotos = [photoFor(0), photoFor(7), photoFor(11)];
