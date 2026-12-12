/**
 * Storage of sessions behind one interface. Build phase 1 stores the demo session in the browser;
 * build phase 4 adds a database implementation with the same interface.
 *
 * Only pseudonymous sessions are stored here, never a name or email (hard rule 11).
 */
import type { Session } from "@/engine";

export interface SessionStore {
  save(session: Session): Promise<void>;
  get(id: string): Promise<Session | null>;
  all(): Promise<Session[]>;
  delete(id: string): Promise<void>;
}

export class MemoryStore implements SessionStore {
  private data = new Map<string, Session>();
  async save(s: Session) { this.data.set(s.id, structuredClone(s)); }
  async get(id: string) { const s = this.data.get(id); return s ? structuredClone(s) : null; }
  async all() { return [...this.data.values()].map((s) => structuredClone(s)); }
  async delete(id: string) { this.data.delete(id); }
}

export const STORAGE_PREFIX = "lk.session.";

/**
 * Keeps sessions in localStorage. If the browser refuses storage (private window, full, blocked),
 * the session continues in page memory; the data is then lost on reload.
 */
export class BrowserStore implements SessionStore {
  private fallback = new MemoryStore();
  constructor(private storage: Storage) {}

  async save(s: Session) {
    await this.fallback.save(s);
    try { this.storage.setItem(STORAGE_PREFIX + s.id, JSON.stringify(s)); } catch { /* the fallback keeps the data */ }
  }

  async get(id: string) {
    try {
      const raw = this.storage.getItem(STORAGE_PREFIX + id);
      if (raw) return JSON.parse(raw) as Session;
    } catch { /* fall back to memory */ }
    return this.fallback.get(id);
  }

  async all() {
    const found = new Map<string, Session>();
    for (const s of await this.fallback.all()) found.set(s.id, s);
    try {
      for (let i = 0; i < this.storage.length; i++) {
        const k = this.storage.key(i);
        if (k?.startsWith(STORAGE_PREFIX)) {
          const raw = this.storage.getItem(k);
          if (raw) { const s = JSON.parse(raw) as Session; found.set(s.id, s); }
        }
      }
    } catch { /* memory only */ }
    return [...found.values()];
  }

  async delete(id: string) {
    await this.fallback.delete(id);
    try { this.storage.removeItem(STORAGE_PREFIX + id); } catch { /* nothing to delete */ }
  }
}
