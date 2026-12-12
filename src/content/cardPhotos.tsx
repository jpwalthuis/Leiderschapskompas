/**
 * Images for the card exercise (phase 5).
 * A card shows a photo if one is registered here, otherwise the line drawing with the same name from images.tsx.
 * Since 2026-12-12 every card uses a line drawing: the heritage cards have no commissioned images yet.
 * Photo files go in public/cards. The paths are literal strings, so the standalone demo can replace them
 * with embedded images at build time (scripts/demo/build.mjs).
 */
import { AbstractImage } from "./images";

export const CARD_PHOTOS: Record<string, string> = {};

/** Image of a card: the photo if there is one, otherwise the line drawing. */
export function CardImage({ image, description }: { image: string; description?: string }) {
  const src = CARD_PHOTOS[image];
  // eslint-disable-next-line @next/next/no-img-element -- also used in the standalone demo without the Next.js image server
  if (src) return <img src={src} alt={description ?? ""} decoding="async" />;
  return (
    <span role="img" aria-label={description ?? ""} className="card-drawing">
      <AbstractImage name={image} />
    </span>
  );
}
