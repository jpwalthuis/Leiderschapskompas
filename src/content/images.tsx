/**
 * Abstract images for the reflex measurement (phase 1) and the practice round. Own design, no licence needed.
 * The card exercise (phase 5) uses line drawings of objects from the heritage of the Arabian Peninsula, named card-*:
 * no people are drawn. They too are placeholders until images are commissioned.
 * Placeholders until the final images are designed and tested in the pilot (see build plan, "Outside the code").
 */
import type { ReactElement } from "react";

const line = { stroke: "currentColor", fill: "none", strokeWidth: 2 } as const;

const IMAGES = {
  wall: (
    <g {...line}>
      <rect x="15" y="20" width="90" height="56" />
      <path d="M15 34h90M15 48h90M15 62h90M45 20v14M75 20v14M30 34v14M60 34v14M90 34v14M45 48v14M75 48v14M30 62v14M60 62v14M90 62v14" />
    </g>
  ),
  knot: (
    <g {...line} strokeWidth={3} strokeLinecap="round">
      <path d="M8 48 C30 48 38 30 54 30 C70 30 72 56 58 60 C44 64 40 40 60 36 C78 32 84 48 112 48" />
    </g>
  ),
  flag: (
    <g {...line} strokeLinejoin="round">
      <path d="M10 80 L52 26 L72 52 L84 40 L112 80 Z" />
      <path d="M52 26 V6" />
      <path d="M52 6 L70 11 L52 16" fill="currentColor" />
    </g>
  ),
  gears: (
    <g {...line}>
      <circle cx="44" cy="46" r="18" /><circle cx="44" cy="46" r="6" />
      <circle cx="78" cy="38" r="12" /><circle cx="78" cy="38" r="4" />
      <circle cx="80" cy="68" r="10" /><circle cx="80" cy="68" r="3" />
      <path d="M44 22v6M44 64v6M20 46h6M62 46h6M27 29l4 4M57 59l4 4M27 63l4-4M57 33l4-4M78 22v4M78 50v4M94 38h-4M62 38h4M80 54v4M80 78v4M66 68h4M90 68h4" />
    </g>
  ),
  arrow: (
    <g {...line} strokeWidth={2.5} strokeLinecap="round">
      <path d="M14 70 H50 M14 56 H44 M14 42 H96" />
      <path d="M86 34 L98 42 L86 50" />
    </g>
  ),
  ring: (
    <g {...line}>
      <circle cx="60" cy="46" r="28" strokeDasharray="3 4" />
      {[[60, 18], [88, 46], [60, 74], [32, 46], [80, 26], [40, 66]].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="6" fill="currentColor" />
      ))}
    </g>
  ),
  stairs: (
    <g {...line} strokeWidth={2.5} strokeLinejoin="round">
      <path d="M12 80 H32 V64 H52 V48 H72 V32 H92 V16 H108" />
      <path d="M98 10 L108 16 L98 22" />
    </g>
  ),
  roots: (
    <g {...line} strokeLinecap="round">
      <path d="M60 8 V44" />
      <path d="M60 44 C60 60 40 62 28 80 M60 44 C60 62 80 62 92 80 M60 44 V82 M48 60 C42 64 36 66 22 66 M72 60 C78 64 84 66 98 66" />
      <path d="M60 22 C52 18 46 20 42 14 M60 30 C68 26 74 28 78 22" />
    </g>
  ),
  miss: (
    <g {...line}>
      <circle cx="54" cy="46" r="30" /><circle cx="54" cy="46" r="18" /><circle cx="54" cy="46" r="6" />
      <path d="M108 14 L92 22" strokeWidth={3} />
      <path d="M92 22 L88 16 M92 22 L86 26" />
    </g>
  ),
  broken: (
    <g {...line}>
      <circle cx="26" cy="46" r="12" fill="currentColor" />
      <circle cx="94" cy="46" r="12" fill="currentColor" />
      <path d="M38 46 H54 M66 46 H82" strokeWidth={3} />
      <path d="M54 38 L58 46 L54 54 M66 38 L62 46 L66 54" />
    </g>
  ),
  spike: (
    <g {...line} strokeWidth={2.5} strokeLinejoin="round">
      <path d="M8 70 H40 L52 16 L64 80 L74 50 H112" />
    </g>
  ),
  overlap: (
    <g {...line}>
      <circle cx="48" cy="46" r="26" /><circle cx="72" cy="46" r="26" />
    </g>
  ),
  "card-falconer": (
    <g {...line} strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 80 H56 C64 80 68 74 68 68 V62 H38 C28 62 18 68 18 80 Z" />
      <path d="M50 62 C44 48 46 30 56 20 C62 14 72 14 76 22 C82 34 78 50 66 62" />
      <path d="M76 24 C82 24 86 28 84 34 L78 30" />
      <circle cx="68" cy="24" r="2" fill="currentColor" />
      <path d="M54 34 C58 44 58 52 54 60 M62 38 C66 46 66 52 62 60" />
      <path d="M56 20 C54 12 60 8 66 12" />
    </g>
  ),
  "card-caravan-leader": (
    <g {...line} strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 74 C30 60 46 76 70 64 C90 54 104 62 114 58" />
      <path d="M70 56 V44 C70 38 76 38 78 44 C80 36 88 36 90 44 V56 M90 44 L96 34 L100 36" />
      <path d="M36 62 V52 C36 48 40 48 42 52 C43 47 48 47 50 52 V62 M50 52 L54 46" />
      <path d="M14 68 V61 C14 58 17 58 18 61 C19 58 22 58 23 61 V68" />
      <circle cx="100" cy="16" r="7" />
    </g>
  ),
  "card-guide": (
    <g {...line} strokeLinecap="round" strokeLinejoin="round">
      <path d="M60 8 L63 18 L73 21 L63 24 L60 34 L57 24 L47 21 L57 18 Z" />
      <path d="M6 70 C28 52 44 72 66 58 C86 46 100 56 114 50" />
      <path d="M6 84 C40 76 80 84 114 74" />
      <path d="M30 80 l3 -2 M42 76 l3 -2 M54 73 l3 -2 M66 69 l3 -2 M78 66 l3 -2" strokeWidth={3} />
    </g>
  ),
  "card-diver": (
    <g {...line} strokeLinecap="round" strokeLinejoin="round">
      <path d="M60 4 V40" strokeDasharray="4 4" />
      <path d="M24 60 C24 44 42 38 60 38 C78 38 96 44 96 60 Z" />
      <path d="M24 60 C28 76 44 84 60 84 C76 84 92 76 96 60" />
      <path d="M40 60 V44 M50 60 V40 M60 60 V39 M70 60 V40 M80 60 V44" />
      <circle cx="60" cy="68" r="7" />
      <path d="M6 20 C14 16 22 24 30 20 M90 20 C98 16 106 24 114 20" />
    </g>
  ),
  "card-host": (
    <g {...line} strokeLinecap="round" strokeLinejoin="round">
      <path d="M40 78 C30 62 34 46 44 40 H60 C70 46 74 62 64 78 Z" />
      <path d="M44 40 C46 30 50 26 52 18 C54 26 58 30 60 40 M52 18 V12" />
      <path d="M36 52 C20 46 14 36 12 28 C22 32 30 38 38 44" />
      <path d="M66 50 C78 48 80 66 68 68" />
      <path d="M82 66 h12 l-2 12 h-8 Z M98 66 h12 l-2 12 h-8 Z" />
    </g>
  ),
  "card-elder": (
    <g {...line} strokeLinecap="round" strokeLinejoin="round">
      <path d="M14 84 V40 C14 18 34 8 60 8 C86 8 106 18 106 40 V84" />
      <path d="M22 84 V66 H98 V84" />
      <path d="M22 66 V56 H40 V66 M40 66 V56 H60 V66 M60 66 V56 H80 V66 M80 66 V56 H98 V66" />
      <path d="M48 84 V78 H72 V84" />
      <path d="M60 30 l5 6 l-5 6 l-5 -6 Z" />
    </g>
  ),
  "card-builder": (
    <g {...line} strokeLinecap="round" strokeLinejoin="round">
      <path d="M30 84 L34 26 H66 L70 84 Z" />
      <path d="M34 26 V18 H40 V26 M47 26 V18 H53 V26 M60 26 V18 H66 V26" />
      <path d="M44 44 l6 -9 l6 9 Z M44 62 l6 -9 l6 9 Z" />
      <path d="M45 84 V74 H55 V84" />
      <path d="M94 84 V46 M94 46 C86 40 80 42 76 48 M94 46 C102 40 108 42 112 48 M94 46 C90 36 84 34 80 36 M94 46 C98 36 104 34 108 36" />
      <path d="M6 84 H114" />
    </g>
  ),
  "card-poet": (
    <g {...line} strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 24 H62 M18 38 H54 M18 52 H62 M18 66 H46" />
      <path d="M104 10 L70 70 L66 82 L76 74 L110 14 Z" />
      <path d="M70 70 L76 74" />
      <path d="M40 82 C52 78 58 84 66 82" />
    </g>
  ),
  circle: <circle cx="60" cy="46" r="28" {...line} strokeWidth={2.5} />,
  square: <rect x="34" y="20" width="52" height="52" {...line} strokeWidth={2.5} />,
} satisfies Record<string, ReactElement>;

export type ImageName = keyof typeof IMAGES;
export const IMAGE_NAMES = Object.keys(IMAGES) as ImageName[];

export function AbstractImage({ name }: { name: string }) {
  const content = (IMAGES as Record<string, ReactElement>)[name];
  return (
    <svg viewBox="0 0 120 92" aria-hidden="true" focusable="false">
      {content}
    </svg>
  );
}
