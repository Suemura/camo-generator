/* ベトナム人民軍の K17 (2017〜)。資料 (Camopedia) は全配色を同じ原図とするので、海軍型と沿岸警備隊型で図案を共有する。
   ただし 2 枚の布地写真を重ねても一致する位置は見つからず、版と色の対応は面積比と明るさで決めた。
   実物の特徴 (海軍型の布の実測面積比: タン 34 / 青 33 / 黒 13 / 淡い水色 21%):
     - どの色の塊も縦に長く、うねりながら噛み合う → 縦向きの sweep を主にし、短い limb でつなぐ
     - 淡い水色は、先の尖った縦の筋と、黒や青に載る丸い島の 2 種類 → 縦の腕だけを持つ fang と、短い limb。最後に刷る
     - 輪郭は丸いが、直線的な部分が少ない → ripple を強くし、rippleSize を塊の幅と同じくらいにする
   寸法は海軍型の布の一辺を 1024 du とみなした。沿岸警備隊型の写真は同じ柄を約 2 倍の大きさで写している */
export const K17_PATTERN = {
  flat:true, iso:true, plan:8, minFrag:220, rippleSize:[64,74], patches:[],
  marks:[
    {color:1, ripple:13, round:6, cover:.54, draw:[
      {ink:'sweep', n:13, len:[240,420], r:[30,50], angle:[1.25,1.9], bend:.8, wave:.5, fork:1.4, spread:.9, gap:230, tries:30},
      {ink:'limb', n:9, len:[70,170], r:[24,38], bend:.8, end:.9, lobes:1.2, arms:.6, armR:[.6,.9], gap:200, tries:30}]},
    {color:2, ripple:13, round:6, cover:.185, draw:[
      {ink:'sweep', n:6, len:[240,430], r:[28,44], angle:[1.2,1.95], bend:.8, wave:.5, fork:1.1, spread:.9, gap:300, tries:30},
      {ink:'limb', n:4, len:[50,120], r:[24,36], bend:.8, end:.9, lobes:1, gap:260, tries:30}]},
    {color:0, ripple:12, round:5, cover:.09, draw:[
      {ink:'limb', n:10, len:[70,170], r:[17,32], bend:.8, end:.8, lobes:1.2, arms:.6, armR:[.5,.9], gap:210, tries:30}]},
    {color:3, ripple:13, round:4, cover:.21, draw:[
      {ink:'fang', n:7, len:[230,380], r:[26,42], arms:[1,2], slope:[-1.2,1.2], steep:.95, body:.3, gap:240, tries:30},
      {ink:'sweep', n:5, len:[130,300], r:[18,32], angle:[1.2,1.95], bend:.9, wave:.6, fork:1.1, spread:.9, gap:230, tries:30},
      {ink:'limb', n:9, len:[30,90], r:[19,32], bend:.8, end:.9, lobes:1, gap:180, tries:30}]},
  ],
};
