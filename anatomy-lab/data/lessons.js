import { collateralAnatomy, collateralAssessments, collateralSources } from './collateral-lessons.js';
import { chainSources } from './lower-chain.js';
import { softAnatomy, softAssessments, softSources } from './knee-soft-lessons.js';

export const anatomy = {
  ...collateralAnatomy,
  ...softAnatomy,
  normal: {
    title: '右膝關節',
    summary: '探索脛股關節、髕股關節與近端脛腓關節。選擇韌帶或支持帶，觀察附著位置與關節動作。',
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

export const assessments = {
  ...collateralAssessments,
  ...softAssessments,
  ACL: {
    compensator: {
      result: '教學案例中，原始測試在 ACL 相關 TL／Stim 條件下改變，可記錄 IM 的候選配對。',
      hypothesis: '此動作可能需要比原本更多的前向與旋轉穩定需求。',
      observation: '依序觀察脛骨前移、終末伸直、髖膝踝協調與負重旋轉。留意腿後肌能否在受測角度參與。',
      muscles: '腿後肌群、股四頭肌、臀大肌、臀中肌、比目魚肌。',
      correction: '調整出現前移偏差的動作時機，練習主動減速及承重轉換。',
      training: '有前移偏差先評估 RFESS 或 Squat。單腳旋轉控制不足時可試 Supported SLRDL。',
      focus: 'anterior',
    },
    compensated: {
      result: '教學案例中，原始測試在候選代償組織的 TL／Stim 條件下改變，ACL 是課堂流程中的候選配對。',
      hypothesis: '可能存在與 ACL 相關的感覺動作控制或穩定策略改變。',
      observation: '比較同一屈曲角度的前移控制、主動伸直末段與負重轉換。',
      muscles: '股四頭肌、腿後肌群、臀中肌、比目魚肌。',
      correction: '建立可重複的主動伸直及前移控制，逐步加回負重。',
      training: '依缺失評估 Supported RFESS、Supported Box Squat 或 Supported SLRDL。',
      focus: 'deceleration',
    },
  },
  PCL: {
    compensator: {
      result: '教學案例中，PCL 相關 TL／Stim 使原始測試改變，可記錄 IM 的候選配對。',
      hypothesis: '此動作可能需要比原本更多的後向穩定需求。',
      observation: '留意屈膝時的脛骨後移、後沉、腿後肌參與及股四頭肌控制，比較不同承重深度。',
      muscles: '股四頭肌、腿後肌群、臀大肌。',
      correction: '依動作品質與耐受度調整屈膝深度與負重，檢視股四頭肌和髖伸肌群的協調。',
      training: '先評估 Supported RFESS 或 Supported Box Squat，依實際表現再考慮其他變式。',
      focus: 'posterior',
    },
    compensated: {
      result: '教學案例中，候選組織的 TL／Stim 改變原始測試，PCL 是課堂流程中的候選配對。',
      hypothesis: '可能存在與 PCL 相關的感覺動作控制或承重策略改變。',
      observation: '比較主動屈伸、屈膝承重和重心轉移時的相對後移。',
      muscles: '股四頭肌、腿後肌群、臀大肌與髖膝踝相關肌群。',
      correction: '練習屈膝承重的主動控制，依動作控制與耐受度調整承重。',
      training: '股四頭肌控制不足時，評估 Supported RFESS 或 Supported Box Squat。',
      focus: 'quadriceps',
    },
  },
};

export const sources = [
  ['NCBI Bookshelf · 膝關節解剖', 'https://www.ncbi.nlm.nih.gov/books/NBK500017/'],
  ['後內側膝結構的屍體解剖研究', 'https://pubmed.ncbi.nlm.nih.gov/15274262/'],
  ['後外側複合體韌帶解剖回顧', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12661223/'],
  ...collateralSources,
  ...softSources,
  ...chainSources,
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
