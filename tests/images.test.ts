import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import register from "../content/item-register.json";
import type { ItemRegister } from "@/content/itemRegister";
import { IMAGE_NAMES } from "@/content/images";
import { CARD_PHOTOS } from "@/content/cardPhotos";

const reg = register as unknown as ItemRegister;

describe("images for the reflex measurement", () => {
  it("every image an item refers to exists", () => {
    const needed = reg.items.filter((i) => i.format === "image_choice").flatMap((i) => [i.image_agentic!, i.image_communal!]);
    needed.forEach((n) => expect(IMAGE_NAMES).toContain(n));
  });

  it("the practice round has its own neutral images", () => {
    expect(IMAGE_NAMES).toContain("circle");
    expect(IMAGE_NAMES).toContain("square");
  });

  it("every card of the card exercise has its own image: a photo that exists, or a line drawing", () => {
    const cards = reg.items.flatMap((i) => i.cards ?? []);
    expect(cards.length).toBeGreaterThan(0);
    expect(new Set(cards.map((c) => c.image)).size).toBe(cards.length);
    for (const c of cards) {
      const path = CARD_PHOTOS[c.image];
      if (path) expect(existsSync(`public${path}`), path).toBe(true);
      else expect(IMAGE_NAMES as string[], c.id).toContain(c.image);
      expect(c.description.en && c.description.nl, c.id).toBeTruthy();
    }
  });
});
