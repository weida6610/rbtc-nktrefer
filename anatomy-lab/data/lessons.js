import { collateralAnatomy, collateralSources } from './collateral-lessons.js';
import { chainSources } from './lower-chain.js';
import { softAnatomy, softSources } from './knee-soft-lessons.js';

export const anatomy = {
  ...collateralAnatomy,
  ...softAnatomy,
  normal: {
    title: '膝關節',
    summary: '從 RBTC 課堂索引探索九個膝部條目，查看測試肌肉及對應的 3D 動作。',
    anatomy: '股骨與脛骨形成脛股關節。髕骨沿股骨滑車移動。半月板位於脛骨平台上，協助分配接觸負荷。',
  },
  ACL: {
    title: '前十字韌帶 ACL',
    summary: 'ACL 主要限制脛骨相對股骨過度前移，也參與旋轉與複合負荷下的穩定。',
    anatomy: '股骨端位於外髁的內側面，脛骨端位於前髁間區。由脛骨端往股骨端，走向朝後、上、外。',
    correction: [
      ['前移控制', '觀察終末伸直及承重轉換，練習可重複的髖膝協調、前後重量轉移與減速。'],
      ['肌肉協調', '檢視腿後肌群、臀大肌、臀中肌、股四頭肌與比目魚肌在同一角度和任務下的參與。'],
      ['功能整合', '比較單腳承重、負重屈伸及相對旋轉控制，依檢測結果與動作品質決定調整。'],
    ],
  },
  PCL: {
    title: '後十字韌帶 PCL',
    summary: 'PCL 主要限制脛骨相對股骨過度後移，也參與屈膝及複合負荷下的穩定。',
    anatomy: '股骨端位於內髁的外側面，脛骨端位於後髁間區及脛骨後側斜面。由脛骨端往股骨端，走向朝前、上、內。',
    correction: [
      ['後移控制', '同時檢視主動控制、屈膝深度與動作策略，調整帶來不必要後向剪力的條件。'],
      ['肌肉協調', '觀察股四頭肌、腿後肌群與臀大肌如何分擔負荷，記錄髖膝踝的整體策略。'],
      ['功能整合', '從可控制的屈伸和雙腳承重開始，依檢測結果與承重耐受度調整深度、單腳承重與負荷。'],
    ],
  },
};

export const sources = [
  ...collateralSources,
  ...softSources,
  ...chainSources,
  ['多韌帶膝關節的位移與冠狀面限制', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2953341/'],
  ['髕腱長度與髕骨高度', 'https://pubmed.ncbi.nlm.nih.gov/11830373/'],
  ['髕骨內側支持帶的外移限制研究', 'https://pubmed.ncbi.nlm.nih.gov/29611163/'],
  ['外側支持帶與髕骨內外向穩定研究', 'https://pubmed.ncbi.nlm.nih.gov/19135200/'],
  ['近端脛腓韌帶複合體生物力學', 'https://pubmed.ncbi.nlm.nih.gov/28339288/'],
  ['University of Oklahoma Health Sciences Center · Biomechanics of the Knee', 'https://www.ouhsc.edu/bserdac/dthompso/web/namics/kneeak.htm'],
  ['McGinty 等 · 脛股與髕股關節生物力學', 'https://pubmed.ncbi.nlm.nih.gov/10656977/'],
  ['Maniar 等 · 肌肉作用與 ACL 負荷回顧', 'https://doi.org/10.1007/s40279-022-01674-3'],
  ['Kew 等 · PCL 運動回歸回顧', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9789230/'],
  ['Kim 等 · 步態中的 Screw-Home 三維運動分析', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4553277/'],
  ['Sullivan 等 · 原生 ACL 附著位置系統性回顧', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4481246/'],
  ['PCL 解剖與生物力學回顧', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6105479/'],
];

export const modelNote = '動作為簡化運動學示意。實際三維運動會隨負重、角度、個體解剖與肌肉作用改變。';
export const lengthNote = '顏色以同角度正常姿勢為參照，呈現教學模型相對幾何長度。實際韌帶張力、組織損傷程度與臨床安全界線需獨立評估。';
export const professional = '如有疼痛加劇、明顯不穩、反覆腫脹、鎖住或疑似韌帶損傷，停止相關訓練並接受專業醫療評估。';
