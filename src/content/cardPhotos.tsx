/**
 * Photos for the card exercise (phase 4), supplied by the owner (2026-10-26).
 * The files live in public/cards. The paths are literal strings, so the standalone demo can replace them
 * with embedded images at build time (scripts/demo/build.mjs).
 */
import { AbstractImage } from "./images";

export const CARD_PHOTOS: Record<string, string> = {
  "photo-warrior": "/cards/warrior.jpg",
  "photo-ruler": "/cards/ruler.jpg",
  "photo-explorer": "/cards/explorer.jpg",
  "photo-creator": "/cards/creator.jpg",
  "photo-caregiver": "/cards/caregiver.jpg",
  "photo-rebel": "/cards/rebel.jpg",
  "photo-sage": "/cards/sage.jpg",
  "photo-jester": "/cards/jester.jpg",
};

/** Image of a card: the photo if there is one, otherwise an abstract image. */
export function CardImage({ image, description }: { image: string; description?: string }) {
  const src = CARD_PHOTOS[image];
  // eslint-disable-next-line @next/next/no-img-element -- also used in the standalone demo without the Next.js image server
  if (src) return <img src={src} alt={description ?? ""} decoding="async" />;
  return <AbstractImage name={image} />;
}
