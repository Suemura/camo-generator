import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// 共通スタイルは App より先に読む。後に読むと、同じ詳細度の指定で部品側の上書きが負ける
import "@fontsource-variable/murecho/index.css";
import "@fontsource/shippori-antique-b1/index.css";
import "./styles/global.scss";
import { App } from "./app/App";

const root = document.getElementById("root");
if (!root) throw new Error("#root not found");
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
