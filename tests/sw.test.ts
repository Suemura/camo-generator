// Service Worker (src/sw/sw.js) の失敗時の動き。CacheStorage と配信側を差し替えて、壊れた配信・保存領域でも画面が出ることを見る
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SOURCE = fs.readFileSync(path.resolve(import.meta.dirname, "../src/sw/sw.js"), "utf8");
const ORIGIN = "https://example.test";
const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const HTML = '<meta name="build-id" content="b1">';

class FakeCache {
  store = new Map<string, Response>();
  key = (r: string | { url: string }) =>
    new URL(typeof r === "string" ? r : r.url, ORIGIN).pathname;
  match = async (r: string | { url: string }) => this.store.get(this.key(r))?.clone();
  put = async (r: string, res: Response) => void this.store.set(this.key(r), res);
  delete = async (r: string | { url: string }) => this.store.delete(this.key(r));
  keys = async () => [...this.store.keys()].map((p) => ({ url: ORIGIN + p }));
}

function setup(served: Record<string, string>) {
  const stores = new Map<string, FakeCache>();
  const caches = {
    has: async (n: string) => stores.has(n),
    keys: async () => [...stores.keys()],
    delete: async (n: string) => stores.delete(n),
    open: async (n: string) => {
      if (!stores.has(n)) stores.set(n, new FakeCache());
      return stores.get(n) as FakeCache;
    },
    match: async (p: string, o?: { cacheName?: string }) => {
      for (const [n, c] of stores) {
        if (o?.cacheName && o.cacheName !== n) continue;
        const hit = await c.match(p);
        if (hit) return hit;
      }
    },
  };
  const requested: string[] = [];
  const fetchStub = async (r: string | { url: string }) => {
    const p = new URL(typeof r === "string" ? r : r.url, ORIGIN).pathname;
    requested.push(p);
    // 配信側は無いファイルにも 200 で index.html を返す
    return new Response(served[p] ?? served["/"]);
  };
  const handlers: Record<string, (e: unknown) => void> = {};
  const self = {
    addEventListener: (type: string, fn: (e: unknown) => void) => (handlers[type] = fn),
    location: { origin: ORIGIN },
    registration: { installing: null, waiting: null },
    clients: { claim: async () => {} },
    skipWaiting: async () => {},
  };
  const code = SOURCE.replace("__BUILD__", "b1")
    .replace(
      "__PRECACHE__",
      JSON.stringify([
        ["/", sha(HTML)],
        ["/a.js", sha("a")],
      ]),
    )
    .replace("__LAZY__", JSON.stringify([["/3d/m.glb", sha("model")]]));
  new Function("self", "caches", "fetch", "navigator", code)(self, caches, fetchStub, {
    locks: { query: async () => ({ held: [] }) },
  });

  const dispatch = async (type: string, extra: object = {}) => {
    const waits: Promise<unknown>[] = [];
    let response: Promise<Response> | undefined;
    handlers[type]({
      waitUntil: (p: Promise<unknown>) => waits.push(p),
      respondWith: (p: Promise<Response>) => (response = p),
      ...extra,
    });
    const res = await response;
    await Promise.all(waits);
    return res;
  };
  const get = async (p: string, mode = "cors") =>
    (await dispatch("fetch", { request: { method: "GET", url: ORIGIN + p, mode } }))?.text();
  return { stores, caches, requested, dispatch, get, served };
}

describe("Service Worker", () => {
  it("導入後は取得せずに返す。クエリつき URL と /about も index.html を返す", async () => {
    const sw = setup({ "/": HTML, "/a.js": "a" });
    await sw.dispatch("install");
    sw.requested.length = 0;
    expect(await sw.get("/?p=aor1", "navigate")).toBe(HTML);
    expect(await sw.get("/about", "navigate")).toBe(HTML);
    expect(await sw.get("/a.js")).toBe("a");
    expect(sw.requested).toEqual([]);
  });

  it("中身が合わないファイルがあれば導入せず、作りかけのキャッシュを残さない", async () => {
    const sw = setup({ "/": HTML }); // /a.js の代わりに HTML が返る
    await expect(sw.dispatch("install")).rejects.toThrow("precache mismatch: /a.js");
    expect([...sw.stores.keys()]).toEqual([]);
  });

  it("導入に失敗しても、開いているタブのために残してある同じ版のキャッシュは消さない", async () => {
    const sw = setup({ "/": HTML });
    await (await sw.caches.open("camo-app-b1")).put("/a.js", new Response("a"));
    await expect(sw.dispatch("install")).rejects.toThrow("precache mismatch");
    expect(await sw.get("/a.js")).toBe("a");
  });

  it("3D の素材はこの版の中身だけ保存する。違う中身は返すだけにして、次は取り直す", async () => {
    const sw = setup({ "/": HTML, "/3d/m.glb": "other build" });
    expect(await sw.get("/3d/m.glb")).toBe("other build");
    sw.served["/3d/m.glb"] = "model";
    expect(await sw.get("/3d/m.glb")).toBe("model");
    sw.served["/3d/m.glb"] = "gone";
    expect(await sw.get("/3d/m.glb")).toBe("model"); // 保存済み
  });

  it("保存領域の読み出しが例外になっても、ネットワークから返す", async () => {
    const sw = setup({ "/": HTML, "/a.js": "a", "/3d/m.glb": "model" });
    const broken = async () => {
      throw new Error("CacheStorage is broken");
    };
    sw.caches.match = broken;
    sw.caches.open = broken;
    expect(await sw.get("/", "navigate")).toBe(HTML);
    expect(await sw.get("/a.js")).toBe("a");
    expect(await sw.get("/3d/m.glb")).toBe("model");
  });

  it("有効化で、読み出せない 3D の素材と中身が変わった素材を捨てる", async () => {
    const sw = setup({ "/": HTML });
    const lazy = await sw.caches.open("camo-lazy");
    await lazy.put("/3d/m.glb", new Response("model"));
    await lazy.put("/3d/old.glb", new Response("old"));
    await sw.dispatch("activate");
    expect([...lazy.store.keys()]).toEqual(["/3d/m.glb"]);
    lazy.match = async () => {
      throw new Error("read failed");
    };
    await sw.dispatch("activate");
    expect([...lazy.store.keys()]).toEqual([]);
  });
});
