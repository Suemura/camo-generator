---
name: Selvage
colors:
  ink: "#111111"
  paper: "#F1F1F1"
  success: "#126B34"
  warning: "#8A4B00"
  danger: "#B3261E"
typography:
  body:
    fontFamily: "Murecho Variable"
  headline:
    fontFamily: "Shippori Antique B1"
  sourceScale: "12/14/16/18/24/30/36/42/48"
rounded:
  sm: 0px
  md: 0px
  lg: 0px
---

# トークンの原本

`tools/gen-tokens.mjs` が上の frontmatter から `src/styles/tokens/_primitives.scss` を生成する。色・書体・文字スケール・角丸の素の値はここで変える。役割への割り当て（ライト / ダーク）は `src/styles/tokens/_semantic.scss`、使い方の規則は `.agents/skills/design-system/SKILL.md`。
