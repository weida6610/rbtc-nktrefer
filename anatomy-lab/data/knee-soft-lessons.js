import { kneeTopics } from './knee-soft-tissues.js';

const content = {
  patellarTendon: {
    summary: '看髕骨沿股骨滑車移動時，髕腱的上下端如何跟著髕骨與脛骨改變位置。',
    anatomy: '髕骨韌帶也稱髕腱，從髕骨下極至脛骨粗隆，與股四頭肌及股四頭肌腱共同構成伸膝裝置。',
    observation: '由側面觀察伸膝裝置與膝屈曲深度，再由前面比較髕骨位置和髕腱走向。',
    muscles: '依原索引觀察同側股四頭肌，尤其股直肌。',
    correction: '以可控制的屈膝深度及速度觀察股四頭肌參與，逐步調整負重。',
  },
  medialRetinaculum: {
    summary: '比較早期屈膝時的髕骨外移。可分別查看內側支持帶與內側髕股韌帶 MPFL。',
    anatomy: '內側支持帶與髕骨內側緣、內側伸膝裝置、關節囊及筋膜相連。MPFL 是內側穩定結構之一，由股骨內上髁及內收肌結節附近延伸到髕骨上內側，在屈曲初段協助限制髕骨外移。',
    observation: '固定屈膝角度，比較髕骨相對滑車的外移及傾斜。觀察整個下肢承重排列。',
    muscles: '原索引列出股內側肌、股薄肌及縫匠肌。',
    correction: '調整承重深度與外部支撐，觀察可控制的股骨、脛骨與髕骨相對姿勢。',
  },
  lateralRetinaculum: {
    summary: '用髕骨內外移、內外傾觀察外側支持帶的纖維方向。',
    anatomy: '外側支持帶連接髕骨外側緣、股外側肌腱膜、髂脛束與關節囊。模型以不同纖維走向示意髕骨與周邊筋膜的連結。',
    observation: '由前側看位移，從外側與斜前側檢視傾斜。在同一膝屈曲角度比較。',
    muscles: '依原索引觀察股外側肌與闊筋膜張肌。',
    correction: '分開觀察髕骨位置及股骨旋轉。可調整站距、膝屈曲深度或速度來比較動作品質。',
  },
  anteriorTibFib: {
    summary: '從前外側看脛骨外側髁與腓骨頭之間的微動，以及前側纖維方向。',
    anatomy: '近端前側脛腓韌帶位於腓骨頭前方與脛骨外側髁前外側之間，協助限制近端脛腓關節的相對滑移。模型放大局部微動方向。',
    observation: '同一屈膝角度下，分開觀察腓骨頭前後滑移及局部旋轉，再比較整段小腿的方向。',
    muscles: '原索引列出脛前肌、腓骨長短肌及趾伸肌。',
    correction: '調整支撐、步幅與屈膝深度，觀察踝活動和小腿方向可否平穩控制。',
  },
  posteriorTibFib: {
    summary: '從後外側比較腓骨頭移動與後側纖維走向。',
    anatomy: '近端後側脛腓韌帶位於腓骨頭後方與脛骨外側髁後外側之間。鄰近腓骨頭的股二頭肌腱、腓總神經可作為解剖觀察重點。',
    observation: '從後外側辨認腓骨頭與脛骨外側髁。用前後滑移與旋轉控制觀察位置的改變。',
    muscles: '原索引列出股二頭肌、腓腸肌、脛後肌與趾屈肌。',
    correction: '觀察各角度的整體動作及耐受度。若側膝不穩、疼痛或伴隨麻木，應接受專業評估。',
  },
};

export const softAnatomy = Object.fromEntries(Object.entries(content).map(([id, lesson]) => [
  id, {
    title: kneeTopics[id].label, summary: lesson.summary, anatomy: lesson.anatomy,
    correction: [['動態觀察', lesson.observation], ['動作策略', lesson.correction]],
  },
]));

export const softAssessments = Object.fromEntries(Object.entries(content).map(([id, lesson]) => {
  const patellar = kneeTopics[id].group === 'patellofemoral';
  const shared = {
    observation: lesson.observation, muscles: lesson.muscles, correction: lesson.correction,
    training: patellar ? '可從扶持式深蹲或分腿蹲觀察屈伸與承重。' : '可從前腳有支撐的分腿站姿觀察踝與小腿的承重方向。',
    focus: patellar ? 'patellar' : 'tibiofibular',
  };
  return [id, {
    compensator: {
      ...shared,
      result: '記錄原測項、側別與接觸條件，並記下反應變化。',
      hypothesis: patellar ? '課堂案例可觀察髕股區在該任務中的穩定需求。' : '課堂案例可觀察近端脛腓區在該任務中的穩定需求。',
    },
    compensated: {
      ...shared,
      result: '記錄候選配對與相關測項的反應。',
      hypothesis: patellar ? '課堂案例可觀察髕股區是否伴隨不同的屈伸或承重策略。' : '課堂案例可觀察小腿與踝部協調是否隨任務而改變。',
    },
  }];
}));

export const softSources = [
  ['髕腱解剖研究', 'https://pubmed.ncbi.nlm.nih.gov/11269580/'],
  ['內側髕骨支持帶解剖研究', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9676305/'],
  ['MPFL 附著位置系統性回顧', 'https://pubmed.ncbi.nlm.nih.gov/27631645/'],
  ['髕骨外側支持帶解剖研究', 'https://pubmed.ncbi.nlm.nih.gov/7449213/'],
  ['近端脛腓關節前後韌帶附著定位', 'https://pubmed.ncbi.nlm.nih.gov/28326444/'],
  ['近端脛腓關節及韌帶的 3D CT 研究', 'https://www.sciencedirect.com/science/article/pii/S0968016023001916'],
];
