/** Widths every cover photo is stored in (WebP, file name ends in -<width>.webp). */
export const PHOTO_WIDTHS = [640, 1280, 1920, 2560] as const;
/** Narrower photos would look blurry as a full-width cover. */
export const MIN_COVER_WIDTH = 1600;

const SIZED = /-(\d+)\.webp$/;

/** Largest stored width of a photo, or null for photos without sizes. */
export function photoWidth(url?: string | null): number | null {
  const m = url ? SIZED.exec(url) : null;
  return m ? Number(m[1]) : null;
}

/** Only sharp photos are used; others get the gradient header instead. */
export function coverPhoto(url?: string | null): string | undefined {
  const w = photoWidth(url);
  return url && w && w >= MIN_COVER_WIDTH ? url : undefined;
}

/** srcset with every stored width up to the largest one. */
export function photoSrcSet(url?: string): string | undefined {
  const max = photoWidth(url);
  if (!url || !max) return undefined;
  const widths = [...PHOTO_WIDTHS.filter((w) => w < max), max];
  return widths.map((w) => `${url.replace(SIZED, `-${w}.webp`)} ${w}w`).join(', ');
}
