/* 英軍 DPM (Disruptive Pattern Material、1960 年代〜2010 年頃) とデザート DPM が共有する筆致 (genLayered の平塗り)。
   実物の特徴と、それを担う部品:
     - 太い筆を弓なりに払った大きな面。頭は丸く、尾は 2〜3 本の指に分かれる。同じ形の小さい筆がまわりに添う → paw
     - 黒は節くれだった枝で、Y 字に割れて茶と緑の面を横切る → branch
     - 輪郭の片側だけが、細かい鋸歯と離れた粒に崩れる → dry
   図案はソース図案を持たず、すべて計算で描く。参照は権利表記の無い布の写真 (Camopedia の Uk18〜Uk30.jpg) なので、目視比較にだけ使い、
   輪郭や配置は写していない。寸法は、参照の一辺が 1 画面 (512px・scale 1.0) に入る見え方に合わせた */
export const DPM_BASE = {flat:true, iso:true, plan:8, minFrag:1.5, rippleSize:[120,100], patches:[]};
export const DPM_GREEN = [
  {ink:'paw', n:4.5, len:[240,430], r:[80,130], angle:[-1,.6], bend:[.5,1.4], fingers:[2,3], reach:[.4,.8], fan:.12, split:.4, gap:420, tries:24},
  {ink:'paw', n:4, len:[90,230], r:[26,50], angle:[-1.2,.6], bend:[.3,1.2], fingers:[1,2], reach:[.5,1], fan:.12, split:.5, gap:300}];
export const DPM_BROWN = [
  {ink:'paw', n:3.4, len:[230,420], r:[78,128], angle:[-1,.6], bend:[.5,1.4], fingers:[2,3], reach:[.35,.9], fan:.12, split:.5, gap:420, tries:24},
  {ink:'paw', n:6, len:[90,230], r:[26,50], angle:[-1.2,.6], bend:[.3,1.2], fingers:[1,3], reach:[.5,1], fan:.14, split:.5, gap:300}];
export const DPM_BLACK = [
  {ink:'branch', n:7.5, len:[100,220], r:[17,28], arms:[2,4], angle:[-1.2,1], gap:330, tries:24},
  {ink:'branch', n:5, len:[60,140], r:[10,16], arms:[1,2], angle:[-1,.6], gap:280}];
