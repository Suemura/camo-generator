// 2015M 風 (ハンガリー 2015、通称 HunCam)。マルチカムに影響を受けた 7 色図案。参照は Commons の HunCam-2015.jpg (CC BY-SA 4.0) と Camopedia の Hungary36.jpg (権利表記なし) なので、
// 目視比較と実測だけに使い、ソースマップにはしていない。識別点と再現:
//   - 明暗 2 つのタンとオリーブが広い面で重なり、その上に緑と銅茶の角張った塊が載る。境界はどれも硬い → 平塗り (flat)
//   - 焦げ茶は鋭く曲がった枝。端が途切れて小さい片の列になる → 尖った腕 (fang) と途切れた枝 (trail)
//   - クリームは曲がった細片と、小石を撒いたような群れ → trail の lanes
//   - 緑と銅茶の内側に、タンの細い筋と小さい抜きがある → 地色の筆と、on で内側に収めた片
export default {
  name:'2015M 風 (ハンガリー)', kind:'layered', ref:'m2015hu',
  // 実測: node tools/extract-palette.mjs refs/private/m2015hu.jpg 8 --core --max-edge=500
  // 7 色のうちタンの階調が 3 つに割れるので、明るい側と暗い側を採り、中間の #a8966b は捨てる (k=7 では焦げ茶が緑に吸収される)
  // 面積比の実測 (参照 2 枚の平均、最も近い色に分類): サンド 0.28 / ダークタン 0.15 / 銅茶 0.125 / オリーブ 0.10 / 緑 0.205 / 焦げ茶 0.085 / クリーム 0.05
  colors:[{name:'サンド', hex:'#b3a47d'}, {name:'ダークタン', hex:'#9f885c'}, {name:'カッパーブラウン', hex:'#8a6433'}, {name:'オリーブ', hex:'#877b4b'},
          {name:'グリーン', hex:'#586031'}, {name:'ダークブラウン', hex:'#5a3a2e'}, {name:'クリーム', hex:'#dbd2ab'}],
  flat:true, iso:true, plan:8, minFrag:50, round:3, oct:3,
  patches:[
    {color:1, size:[420,300], cover:.42, zone:0, rough:.5},
  ],
  // cover は後の版に覆われる分を含む
  marks:[
    {color:3, ripple:4, round:3, cover:.21, draw:[
      {ink:'fang', n:2.6, len:[240,400], r:[46,76], arms:[1,3], slope:[-.8,.8], steep:.4, body:.6, hook:1, gap:440, tries:24},
      {ink:'sweep', n:5, len:[120,260], r:[12,24], angle:[-1.2,1.2], bend:1, fork:.6, gap:280}]},
    {color:0, ripple:3, round:3, draw:[
      {ink:'sweep', n:11, len:[120,280], r:[13,30], angle:[-1.3,.5], bend:.9, wave:.3, fork:.6, gap:240}]},
    {color:2, ripple:5, round:2, cover:.155, draw:[
      {ink:'limb', n:1.4, len:[200,340], r:[46,72], bend:.8, end:.4, lobes:1, arms:2.4, gap:560, tries:30},
      {ink:'fang', n:1.6, len:[220,360], r:[34,56], arms:[2,4], slope:[-.8,.8], steep:.5, fork:.4, body:.7, hook:1, gap:460, tries:30},
      {ink:'trail', n:3, len:[160,300], r:[9,14], chip:[.8,5], cut:[10,18], gap:300}]},
    {color:4, ripple:5, round:2, cover:.25, avoid:2, draw:[
      {ink:'fang', n:4, len:[280,460], r:[46,78], arms:[2,4], slope:[-.6,.6], steep:.3, fork:.2, body:.6, hook:.8, gap:420, tries:30},
      {ink:'trail', n:3, len:[180,340], r:[10,20], head:.7, chip:[1,6], cut:[10,16], gap:300, tries:30}]},
    {color:0, ripple:3, round:2, draw:[
      {ink:'sweep', n:6, len:[160,320], r:[6,10], angle:[-1.2,1.2], bend:.8, wave:.3, fork:.4, gap:300},
      {ink:'sweep', n:4, len:[80,160], r:[16,28], angle:[-1.2,1.2], bend:.8, wave:.3, gap:300}]},
    {color:5, ripple:5, round:2, cover:.09, draw:[
      {ink:'fang', n:4, len:[160,320], r:[15,28], arms:[0,2], slope:[-.6,.6], body:.9, hook:1.6, gap:330, tries:30},
      {ink:'trail', n:5, len:[200,360], r:[11,17], bend:.7, head:.7, chip:[.8,5], cut:[10,20], gap:280, tries:30}]},
    {color:6, ripple:4, round:2, avoid:5, cover:.05, draw:[
      {ink:'fang', n:2.4, len:[90,200], r:[14,26], arms:[0,2], slope:[-.8,.8], body:.8, hook:1.4, gap:400},
      {ink:'trail', n:2.6, len:[110,220], r:[10,15], lanes:[1,3], head:.3, chip:[.3,2.6], cut:[12,26], gap:340},
      {ink:'trail', n:4, len:[16,60], r:[8,14], chip:[.4,2.4], cut:[12,24], gap:220}]},
    // on の番号は marks の並び (2: 銅茶、3: 緑)
    {color:0, on:2, ink:'trail', len:[24,90], r:[8,15], chip:[.5,3.5], cut:[10,14], cell:88, p:.6, margin:7, ripple:4, round:2},
    {color:0, on:3, ink:'trail', len:[24,90], r:[6,13], chip:[.5,3.5], cut:[10,14], cell:88, p:.45, margin:7, ripple:4, round:2},
  ],
};
