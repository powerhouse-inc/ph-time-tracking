import type { Profile } from "./renown.js";

const BATCH = 100;
const GATHER_MS = 30;
const FRESH_MS = 5 * 60_000;
const RETRY_MS = 30_000;

function loadImage(url: string, signal: AbortSignal): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const finish = (loaded: boolean) => {
      clearTimeout(timer);
      signal.removeEventListener("abort", fail);
      image.onload = image.onerror = null;
      if (loaded) resolve(image);
      else {
        image.removeAttribute("src");
        reject(new Error("No picture."));
      }
    };
    const fail = () => finish(false);
    const timer = setTimeout(fail, 10_000);
    signal.addEventListener("abort", fail, { once: true });
    image.referrerPolicy = "no-referrer";
    image.onload = () => finish(true);
    image.onerror = fail;
    image.src = url;
  });
}

/** One lookup per wallet for the whole app. Names needn't wait for pictures. */
export class Profiles {
  names: ReadonlyMap<string, string | null> = new Map();
  private pictures = new Map<string, { url: string; image: unknown }>();
  private watchers = new Map<string, Set<() => void>>();
  private due = new Map<string, number>();
  private timer?: ReturnType<typeof setTimeout>;
  private active?: AbortController;
  private next = Infinity;

  constructor(
    private read: (
      addresses: string[],
      signal: AbortSignal,
    ) => Promise<Map<string, Profile>>,
    private load = loadImage,
  ) {}

  url(address: string) {
    return this.pictures.get(address)?.url;
  }

  setVisible(visible: boolean) {
    this.active?.abort();
    this.active = visible ? new AbortController() : undefined;
    this.due.clear();
    this.schedule();
  }

  watch(addresses: string[], changed: () => void) {
    for (const address of addresses) {
      const listeners = this.watchers.get(address) ?? new Set();
      this.watchers.set(address, listeners.add(changed));
    }
    this.schedule();
    return () => {
      for (const address of addresses) {
        const listeners = this.watchers.get(address);
        listeners?.delete(changed);
        if (!listeners?.size) this.watchers.delete(address);
      }
      this.schedule();
    };
  }

  private schedule(delay = GATHER_MS) {
    if (!this.active || !this.watchers.size) {
      clearTimeout(this.timer);
      this.next = Infinity;
      return;
    }
    const next = Date.now() + delay;
    if (this.next <= next) return;
    clearTimeout(this.timer);
    this.next = next;
    this.timer = setTimeout(() => {
      this.next = Infinity;
      if (!this.active) return;
      const all = [];
      const now = Date.now();
      for (const address of this.watchers.keys()) {
        const due = this.due.get(address) ?? 0;
        if (due <= now) {
          this.due.set(address, Infinity);
          all.push(address);
        } else if (due !== Infinity) this.schedule(due - now);
      }
      for (let i = 0; i < all.length; i += BATCH)
        void this.ask(all.slice(i, i + BATCH), this.active.signal);
    }, delay);
  }

  private async ask(addresses: string[], signal: AbortSignal) {
    const found = await this.read(addresses, signal).catch(() => undefined);
    if (signal.aborted) return;
    const names = new Map(this.names);
    const changed = new Set<() => void>();
    for (const address of addresses) {
      const profile = found?.get(address);
      if (!profile || names.get(address) === profile.name) continue;
      names.set(address, profile.name);
      for (const fn of this.watchers.get(address) ?? []) changed.add(fn);
    }
    if (changed.size) {
      this.names = names;
      for (const fn of changed) fn();
    }
    for (const address of addresses) {
      if (!this.watchers.has(address)) this.due.delete(address);
      else void this.picture(address, found?.get(address)?.pictures, signal);
    }
  }

  private async picture(
    address: string,
    urls: string[] | undefined,
    signal: AbortSignal,
  ) {
    const before = this.url(address);
    if (urls?.length === 0) this.pictures.delete(address);
    for (const url of urls ?? []) {
      if (signal.aborted || url === before) break;
      const image = await this.load(url, signal).catch(() => undefined);
      if (signal.aborted) return;
      if (image) {
        this.pictures.set(address, { url, image });
        break;
      }
    }
    const current = this.url(address);
    const ok = urls && (!urls.length || (current && urls.includes(current)));
    const delay = ok ? FRESH_MS : RETRY_MS;
    this.due.set(address, Date.now() + delay);
    this.schedule(delay);
    if (before !== current)
      for (const fn of this.watchers.get(address) ?? []) fn();
  }
}
