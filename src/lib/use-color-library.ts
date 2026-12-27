// カラーライブラリと色のパネルを後から読む。全迷彩の実測色を含んで大きく、色を触るまで要らないため、
// 初期バンドルに入れない。静的に import すると分割が効かなくなるので、型以外はここを通す。
import { useEffect, useState } from "react";

const load = async () => {
  const [library, { ColorPanel }] = await Promise.all([
    import("@/data/palette"),
    import("@/components/ColorPanel"),
  ]);
  return { library, ColorPanel };
};
let loaded: Awaited<ReturnType<typeof load>> | null = null;

/**
 * want: 読み始めてよいか。open: 色のパネルが開いているか。
 * 先読みに失敗しても (オフラインなど)、パネルを開いたときにもう一度試す。失敗した動的 import を覚えて
 * 再試行しないブラウザもあるので、それでも failed なら呼び出し側でページの再読み込みを促す
 */
export function useColorLibrary(want: boolean, open: boolean) {
  const [value, setValue] = useState(loaded);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!want) return;
    // 前の画面で始めた読み込みが、この画面を開いた後に終わっていることがある
    if (loaded) {
      setValue(loaded);
      return;
    }
    let alive = true;
    setFailed(false);
    load().then(
      (v) => {
        loaded = v;
        if (alive) setValue(v);
      },
      (e) => {
        console.error(e);
        if (alive) setFailed(true);
      },
    );
    return () => {
      alive = false;
    };
  }, [want, open]);
  return { value, failed };
}
