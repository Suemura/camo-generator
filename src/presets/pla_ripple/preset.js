// ブルーリップル (中国海軍、1990 年代初め)。実物の特徴 (参照の面積比: 淡い灰 5 割台 / 青灰 3 割弱 / 暗緑 1 割台):
//   - 青灰は横に流れる不揃いな波で、先が細く尖り、同じ向きの細い筋へ分かれる → 枝の多い sweep と、胴を短くして横の腕だけにした fang
//     (胴が長いと縦の塊になり、鳥が飛んでいるように見える)
//   - 暗緑は少数の長い筆跡で、片端が太く反対の端が細い → 長い sweep と fang。最後に刷る
//   - 縞が途切れて地が広く残る。黒い縞は無い
export default {
  name:'ブルーリップル (中国海軍)', kind:'layered', ref:'pla_ripple',
  // 実測: node tools/extract-palette.mjs refs/private/pla_ripple.jpg 4 --core=2 --max-edge=600 --median=5 --chroma=2
  // (青灰は 2 つに割れるので、内部画素の多いほうを採る)
  colors:[{name:'ライトグレー', hex:'#b4ada0'}, {name:'ブルーグレー', hex:'#636b7b'}, {name:'ダークグリーン', hex:'#4a5147'}],
  flat:true, iso:true, plan:8, minFrag:60, rippleSize:[120,40], patches:[],
  marks:[
    {color:1, ripple:4, round:2, cover:.36, draw:[
      {ink:'sweep', n:13, len:[220,420], r:[16,28], angle:[-.12,.12], bend:.5, wave:.35, fork:2.2, spread:.55, gap:220, tries:30},
      {ink:'fang', n:15, len:[230,400], r:[16,27], arms:[2,3], slope:[-.14,.14], steep:0, body:.05, fork:.35, gap:170, tries:30}]},
    {color:2, ripple:4, round:2, cover:.15, draw:[
      {ink:'sweep', n:4, len:[380,620], r:[22,31], angle:[-.1,.1], bend:.5, wave:.3, fork:.5, spread:.4, gap:280, tries:40},
      {ink:'fang', n:3, len:[420,640], r:[20,28], arms:[1,2], slope:[-.12,.12], steep:0, body:.05, gap:280, tries:40}]},
  ],
};
