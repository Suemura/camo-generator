// テーマと言語の初期化: 描画前に data-theme と lang を確定してフラッシュを防ぐ。
// CSP (default-src 'self') でインラインスクリプトを禁止しているため外部ファイルにしている。
// 言語は共有 URL に載せない (閲覧者の言語で表示する)。日本語版の入口 /ja だけは常に日本語。他は localStorage → ブラウザ言語 (ja 系なら ja、他は en)。
(function () {
  var t;
  try {
    t = localStorage.getItem("theme");
    if (t !== "light" && t !== "dark") {
      t = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    }
  } catch (e) {
    t = "light";
  }
  document.documentElement.dataset.theme = t;

  // 保存を読めない環境でも /ja は日本語にするので、try の外で決める
  var l = /^\/ja\/?$/.test(location.pathname) ? "ja" : null;
  try {
    l = l || localStorage.getItem("lang");
    if (l !== "ja" && l !== "en") {
      var nav = (navigator.languages && navigator.languages[0]) || navigator.language || "";
      l = /^ja(-|$)/i.test(nav) ? "ja" : "en";
    }
  } catch (e) {
    l = l || "en";
  }
  document.documentElement.lang = l;
})();
