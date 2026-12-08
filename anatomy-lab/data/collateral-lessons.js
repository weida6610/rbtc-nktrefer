export const collateralAnatomy = {
  MCL: {
    title: '膝內側副韌帶 MCL',
    summary: '觀察膝外翻時脛股關節的內側間隙，再從全下肢視圖看承重時的膝位置。',
    anatomy: 'MCL 複合體位於膝內側。模型以淺層 MCL 為主，近端在股骨內上髁附近，遠端在脛骨內側。深層 MCL 與內側關節囊和半月板相連。',
    correction: [
      ['觀察角度', '以相同膝屈曲角度比較膝位置、脛骨旋轉與骨盆側傾。'],
      ['動作策略', '可調整支撐、深度或速度，分別重測前腳承重和單腳控制。'],
      ['回到任務', '以原測項與同條件 Retest 決定要維持、進階或更換動作。'],
    ],
  },
  LCL: {
    title: '膝外側副韌帶 LCL',
    summary: '比較膝內翻時外側間隙與腓骨頭端的位置，再觀察合併脛骨旋轉的差異。',
    anatomy: 'LCL 也稱腓側副韌帶 FCL。它由股骨外上髁附近連到腓骨頭，主要抵抗膝內翻。後外側旋轉控制也有膕肌腱等結構參與。',
    correction: [
      ['觀察角度', '分開觀察外側負重、膝內翻與轉向，記錄出現偏差的時機。'],
      ['動作策略', '可調整支撐與深度，重測單腳承重或髖膝踝協調。'],
      ['回到任務', '依原測項與 Retest 的反應選擇訓練層級。'],
    ],
  },
};

export const collateralAssessments = {
  MCL: {
    compensator: {
      result: '記錄原 NKT 測項、側別及接觸條件是否改變結果。',
      hypothesis: '教學假設為待測任務的膝內側穩定需求較高。',
      observation: '分開記錄脛股外翻、股骨和脛骨旋轉，及骨盆側傾。',
      muscles: '依原索引觀察髖內收肌群、膕肌、半腱肌、半膜肌、縫匠肌及股薄肌。',
      correction: '從有支撐的前腳承重開始，比較可控制的膝、髖和骨盆位置。',
      training: '可評估 Supported RFESS 或 Supported Box Squat。',
      retest: '重做原測項，並以相同站距、深度和速度比較單腳承重。',
      focus: 'coronal',
    },
    compensated: {
      result: '記錄候選配對、接觸前後的反應和重測條件。',
      hypothesis: '教學假設為內側穩定策略在部分姿勢出現變化。',
      observation: '由正面與側面比較前腳負重，並記錄旋轉和落膝方向。',
      muscles: '髖內收肌群、腿後肌內側、股四頭肌與臀肌。',
      correction: '分別調整動作深度、支撐與速度，依實際重測選擇。',
      training: '可評估 Supported RFESS 或 Supported SLRDL。',
      retest: '重做原測項與原深度 RFESS，記錄同一階段的膝和骨盆位置。',
      focus: 'coronal',
    },
  },
  LCL: {
    compensator: {
      result: '記錄原 NKT 測項、側別及接觸條件是否改變結果。',
      hypothesis: '教學假設為待測任務的膝外側穩定需求較高。',
      observation: '分開記錄膝內翻、下肢旋轉及足底壓力方向。',
      muscles: '依原索引觀察同側股四頭肌與股二頭肌。',
      correction: '在可控制的支撐與幅度下，重測重心轉移及膝的相對排列。',
      training: '可評估 Supported Box Squat 或 Supported RFESS。',
      retest: '重做原測項及同速度負重轉移，記錄外側症狀與動作品質。',
      focus: 'coronal',
    },
    compensated: {
      result: '記錄候選配對、接觸前後的反應和重測條件。',
      hypothesis: '教學假設為外側穩定策略在單腳承重或轉向時出現變化。',
      observation: '分別比較膝內翻、股骨與脛骨相對旋轉、及小腿整體側傾。',
      muscles: '股二頭肌、股四頭肌、臀肌與踝周肌群。',
      correction: '先以有支撐的姿勢比較，再用原任務重測調整效果。',
      training: '可評估 Supported SLRDL 或 Supported RFESS。',
      retest: '重做原測項，並以相同膝角與支撐比較單腳承重。',
      focus: 'rotation',
    },
  },
};

export const collateralSources = [
  ['膝多韌帶運動學回顧', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9235428/'],
  ['內側副韌帶與後斜韌帶骨性附著研究', 'https://pubmed.ncbi.nlm.nih.gov/32737529/'],
  ['LaPrade 等 · 腓側副韌帶與後外側骨性附著研究', 'https://pubmed.ncbi.nlm.nih.gov/14623649/'],
];
