import { describe, expect, it } from "vitest";
import register from "../content/item-register.json";
import type { ItemRegister } from "@/content/itemRegister";
import { newSession } from "@/engine";
import { BrowserStore, MemoryStore, STORAGE_PREFIX, type SessionStore } from "@/storage";

const reg = register as unknown as ItemRegister;
const make = (id: string) => newSession(reg, { id, seed: 1, now: "2026-10-25T10:00:00.000Z" });

/** Minimal imitation of window.localStorage. */
class FakeStorage implements Storage {
  private d = new Map<string, string>();
  get length() { return this.d.size; }
  clear() { this.d.clear(); }
  getItem(k: string) { return this.d.get(k) ?? null; }
  key(i: number) { return [...this.d.keys()][i] ?? null; }
  removeItem(k: string) { this.d.delete(k); }
  setItem(k: string, v: string) { this.d.set(k, v); }
}

const variants: [string, () => SessionStore][] = [
  ["memory", () => new MemoryStore()],
  ["browser", () => new BrowserStore(new FakeStorage())],
];

describe.each(variants)("storage: %s", (_name, makeStore) => {
  it("saves and retrieves a session", async () => {
    const s = makeStore();
    await s.save(make("A-1"));
    expect((await s.get("A-1"))?.id).toBe("A-1");
  });

  it("overwrites a session with the same id", async () => {
    const s = makeStore();
    await s.save(make("A-1"));
    await s.save({ ...make("A-1"), status: "completed" });
    expect(await s.all()).toHaveLength(1);
    expect((await s.get("A-1"))?.status).toBe("completed");
  });

  it("returns null for an unknown session", async () => {
    expect(await makeStore().get("does-not-exist")).toBeNull();
  });

  it("deletes a session", async () => {
    const s = makeStore();
    await s.save(make("A-1"));
    await s.delete("A-1");
    expect(await s.get("A-1")).toBeNull();
  });
});

describe("browser storage", () => {
  it("stores under its own prefix", async () => {
    const st = new FakeStorage();
    await new BrowserStore(st).save(make("A-1"));
    expect(st.getItem(`${STORAGE_PREFIX}A-1`)).toBeTruthy();
  });

  it("does not touch keys of other applications", async () => {
    const st = new FakeStorage();
    st.setItem("something-else", "stays");
    const s = new BrowserStore(st);
    await s.save(make("A-1"));
    await s.delete("A-1");
    expect(st.getItem("something-else")).toBe("stays");
  });

  it("keeps working when browser storage refuses (private window)", async () => {
    const refuses = new FakeStorage();
    refuses.setItem = () => { throw new Error("QuotaExceededError"); };
    const s = new BrowserStore(refuses);
    await expect(s.save(make("A-1"))).resolves.toBeUndefined();
    expect((await s.get("A-1"))?.id).toBe("A-1");
  });
});
