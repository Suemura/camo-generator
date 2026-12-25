// Service Worker を登録する時機 (src/lib/pwa.ts)。ブラウザの API は最小限の差し替え
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { watchUpdate } from "../src/lib/pwa";

class FakeWorker extends EventTarget {
  state = "installing";
  become(state: string) {
    this.state = state;
    this.dispatchEvent(new Event("statechange"));
  }
}

function env({ installed = false, saveData = false, build = "b1" } = {}) {
  const worker = new FakeWorker();
  const reg = Object.assign(new EventTarget(), { installing: worker, waiting: null, active: null });
  const register = vi.fn(async () => reg);
  vi.stubGlobal("window", new EventTarget());
  vi.stubGlobal(
    "document",
    Object.assign(new EventTarget(), {
      readyState: "complete",
      querySelector: () => (build ? { content: build } : null),
    }),
  );
  vi.stubGlobal("navigator", {
    connection: { saveData },
    serviceWorker: Object.assign(new EventTarget(), {
      controller: null,
      ready: new Promise(() => {}),
      getRegistration: async () => (installed ? reg : undefined),
      register,
    }),
  });
  return { register, worker };
}
const settle = () => vi.advanceTimersByTimeAsync(0);

describe("watchUpdate", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("初回は最初の画面が出そろってから登録する", async () => {
    const { register } = env();
    let done = () => {};
    watchUpdate(() => {}, new Promise<void>((r) => (done = r)));
    await vi.advanceTimersByTimeAsync(5000);
    expect(register).not.toHaveBeenCalled();
    done();
    await settle();
    expect(register).toHaveBeenCalledTimes(1);
  });

  it("最初の生成が終わらなくても、上限時間で登録する", async () => {
    const { register } = env();
    watchUpdate(() => {}, new Promise(() => {}));
    await vi.advanceTimersByTimeAsync(30_000);
    expect(register).toHaveBeenCalledTimes(1);
  });

  it("待つものが無い画面 (/about) ではすぐ登録する", async () => {
    const { register } = env();
    watchUpdate(() => {});
    await settle();
    expect(register).toHaveBeenCalledTimes(1);
  });

  it("Save-Data では新しく登録しない。導入済みなら待たずに更新を確かめる", async () => {
    const first = env({ saveData: true });
    watchUpdate(() => {});
    await vi.advanceTimersByTimeAsync(60_000);
    expect(first.register).not.toHaveBeenCalled();

    const again = env({ saveData: true, installed: true });
    watchUpdate(() => {}, new Promise(() => {}));
    await settle();
    expect(again.register).toHaveBeenCalledTimes(1);
  });

  it("build-id が無ければ (開発サーバー・停止用ビルド) 登録しない", async () => {
    const { register } = env({ build: "", installed: true });
    watchUpdate(() => {});
    await settle();
    expect(register).not.toHaveBeenCalled();
  });

  it("導入に失敗したときだけコンソールに警告する", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const failed = env();
    watchUpdate(() => {});
    await settle();
    failed.worker.become("redundant");
    expect(warn).toHaveBeenCalledTimes(1);

    const replaced = env(); // 導入後に次の版と入れ替わった
    watchUpdate(() => {});
    await settle();
    for (const s of ["installed", "activated", "redundant"]) replaced.worker.become(s);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
