export default {
  name:'ソルジャー 2000 風 (南アフリカ)', kind:'layered', ref:'soldier2000',
  // 実測: node tools/extract-palette.mjs refs/private/soldier2000.jpg 5 --core=2 --max-edge=500 --flatten=250 --median=5 --chroma=3
  // 参照には塊が数個しか写らず、実物の 1 リピート (資料では約 101 × 150 cm) に遠く及ばないためソース図案にしない。
  // 面積比 (参照 2 枚の平均): 茶 0.59 / 緑 0.17 / チャコール 0.05 / 淡緑 0.14 / 暗緑 0.05 (小斑を含む)
  colors:[{name:'ブラウン', hex:'#776a64'}, {name:'グリーン', hex:'#4a7b72'}, {name:'チャコールグレー', hex:'#545b5a'},
          {name:'ペールグリーン', hex:'#9caaa1'}, {name:'ダークグリーン', hex:'#3e5d58'}],
  flat:true, iso:true, plan:8, minFrag:260,
  patches:[],
  // 刷り順は 緑 → チャコール → 淡緑 → 暗緑 → 小斑。後の版が前の版に掛かって並ぶ (beside) ことで、
  // 塊どうしが縁を接して群れ、その間に茶の広い面が残る
  marks:[
    // 最も大きい緑の塊。端が細い指に裂ける (comb) のはこの版だけで見られる
    {color:1, ripple:4, round:6, cover:.25, draw:[
      {ink:'limb', n:3.4, len:[320,500], r:[52,82], bend:.65, lobes:1.3, arms:1.2, comb:.85, teeth:1, gap:460, tries:24}]},
    // チャコールは曲がりの少ない帯で、縁の片側に短い歯が並ぶ
    {color:2, ripple:4, round:6, cover:.065, draw:[
      {ink:'limb', n:2, len:[220,360], r:[28,42], bend:.45, lobes:1.3, arms:.4, teeth:1.5, gap:560, beside:0, tries:40}]},
    // 淡緑は曲がりが強く先細り。緑に掛かる大きい塊と、離れた小さい島
    {color:3, ripple:4, round:5, cover:.165, draw:[
      {ink:'limb', n:3.2, len:[280,460], r:[32,52], bend:.85, end:.3, lobes:1.1, arms:1.3, teeth:1.4, gap:420, beside:0, tries:40},
      {ink:'limb', n:1.8, len:[70,170], r:[13,24], bend:.8, lobes:1, gap:260, tries:24}]},
    {color:4, ripple:4, round:6, cover:.04, draw:[
      {ink:'limb', n:1.3, len:[220,400], r:[24,38], bend:.4, lobes:1.3, arms:.6, teeth:1.5, gap:520, beside:0, tries:40}]},
    // 小斑: 淡緑の中の暗い楕円・鉤・輪、暗緑の中の淡い粒、茶の地に固まって散る暗い粒
    {color:4, on:2, ink:'fleck', r:[7,16], oval:.6, hook:.22, cell:60, p:.65, margin:5, ripple:1.5, round:2},
    {color:3, on:3, ink:'fleck', r:[6,13], oval:.9, hook:.08, cell:54, p:.7, margin:4, ripple:1.5, round:2},
    {color:4, on:-1, ink:'fleck', r:[9,16], oval:1, cell:62, jitter:.48, p:.3, zone:.2, margin:9, ripple:1.5, round:2},
  ],
};
