export const goals = {
  coronal: { label: '膝內外翻與負重控制', priority: ['RFESS', 'Squat'], supporting: ['SLRDL'], supported: true },
  anterior: { label: '前移控制', priority: ['RFESS', 'Squat'], supporting: ['SLRDL'] },
  posterior: { label: '後移控制', priority: ['RFESS', 'Squat'], supporting: ['Deadlift'] },
  hip: { label: '髖主導', priority: ['SLRDL', 'Deadlift'], supporting: ['RFESS'] },
  quadriceps: { label: '股四頭肌控制', priority: ['RFESS', 'Squat'], supporting: [] },
  rotation: { label: '負重旋轉控制', priority: ['SLRDL', 'RFESS'], supporting: ['Squat'], supported: true },
  deceleration: { label: '離心減速', priority: ['RFESS', 'Squat'], supporting: ['SLRDL'], slow: true },
};

export const training = {
  SLRDL: {
    label: '單腳羅馬尼亞硬舉',
    cues: {
      ACL: { aim: '建立單腳承重、髖主導及腿後肌協調。', motion: '維持可控制的輕屈膝與穩定旋轉。', cue: '骨盆朝向地面，站立膝留一點彎。', watch: '膝過伸、腳掌壓力偏移，或骨盆打開帶動膝旋轉。', regress: '如失去支撐腳控制，縮短髖鉸鏈幅度或恢復扶持。', retest: '同側單腳承重與髖鉸鏈，記錄膝角度及旋轉。' },
      PCL: { aim: '評估單腳髖膝協調及腿後肌耐受。', motion: '在可控制的屈膝位置維持相對排列。', cue: '髖往後，前腳主動承重。', watch: '刻意把脛骨往後拉，或過度依賴腿後肌。', regress: '如出現後沉感、不穩或症狀增加，縮短動作或改用其他變式。', retest: '比較同角度的單腳承重、後沉感與原症狀。' },
    },
    levels: [
      ['Supported SLRDL', '單腳站立，一手扶固定支架。雙髖朝前，站立膝輕彎。', '向後移髖，另一腿向後延伸，利用支架維持平衡後回正。', '雙髖及腳掌壓力可保持穩定時，試著減少手部支撐。'],
      ['Bodyweight SLRDL', '雙手離開支撐，以單腳站穩，手臂自然下垂。', '小幅髖鉸鏈，保持骨盆朝下，將身體拉回站立。', '可重複同一幅度與節奏後，再試輕負荷。'],
      ['Loaded SLRDL', '先選輕啞鈴並記錄持重側，站穩後開始。', '以相同幅度慢速下降，保持啞鈴靠近身體，穩定回正。', '重測改善且負重品質可重現，再逐次調整重量或幅度。'],
    ],
  },
  RFESS: {
    label: '後腳抬高分腿蹲',
    cues: {
      ACL: { aim: '建立前腳承重、離心減速與旋轉控制。', motion: '保留可控制的膝前移，股骨與脛骨配合。', cue: '前腳踩穩，慢慢下降，再平穩推起。', watch: '下降末段突然位移、失控旋轉或依賴後腳。', regress: '減少深度、恢復扶持或改為分腿站姿。', retest: '同高度、節奏重做 RFESS，並看前後重心轉移。' },
      PCL: { aim: '觀察前腳股四頭肌與負重屈伸。', motion: '允許自然踝背屈與脛骨前傾，觀察相對後沉。', cue: '讓前腳穩定放在地面，保持可控制的深度。', watch: '下降時失控後沉、抬腳跟或後腳代替發力。', regress: '如後沉感或症狀增加，縮短深度或降低後腳支撐高度。', retest: '重做原深度 RFESS，記錄前腳承重與症狀。' },
    },
    levels: [
      ['Supported RFESS', '後腳置於低而穩固的支撐面，雙手或單手扶架。', '以前腳承重，小幅垂直下降後推起。', '不用手主動拉起且可維持同深度時，試徒手。'],
      ['Bodyweight RFESS', '保持相同站距與後腳高度，雙手自由平衡。', '慢速下降，短暫停住後平穩起身。', '相同站距及可控深度能重複，再加入輕負荷。'],
      ['Loaded RFESS', '將啞鈴置於身側並記錄負荷與站距。', '以前腳穩定承重，在相同深度完成離心與起身。', '同條件重測改善後，只調整一項負荷或深度。'],
    ],
  },
  Squat: {
    label: '深蹲',
    cues: {
      ACL: { aim: '練習雙腳承重與離心到向心的轉換。', motion: '保留自然膝前移與股骨、脛骨旋轉控制。', cue: '全腳掌受力，順著腳尖方向下蹲和站起。', watch: '底部突然失控、站直時膝過伸或旋轉代償。', regress: '提高箱面、減輕重量或縮短動作深度。', retest: '在原深度與節奏比較下蹲及起身。' },
      PCL: { aim: '建立可耐受的雙腳負重屈膝與股四頭肌參與。', motion: '依可控制的屈膝深度觀察脛骨後移。', cue: '到可穩定轉換的深度，再用雙腳站起。', watch: '深度增加時出現後沉感、症狀或不穩。', regress: '先降低負荷或減少深度，重測同一承重條件。', retest: '回到原深度並比較疼痛、後沉感與控制。' },
    },
    levels: [
      ['Supported Box Squat', '箱面設在可控制的高度，雙腳站穩，可扶固定支架。', '臀部輕觸箱面後，以雙腳平穩站起。', '同深度無需明顯手臂拉力時，可試胸前輕負荷。'],
      ['Goblet Squat', '輕壺鈴置於胸前，腳距以穩定並能自然下蹲為準。', '下蹲至可控制深度，保持腳掌壓力再推回。', '可重複控制深度與節奏，且適合槓鈴擺位時再進階。'],
      ['Barbell Squat', '在有安全桿的架內設好槓位，以可控重量起槓。', '以一樣的深度與節奏完成下降、轉換及站起。', '依原任務重測決定加重或加深，一次調整一項。'],
    ],
  },
  Deadlift: {
    label: '硬舉',
    cues: {
      ACL: { aim: '建立髖伸與膝伸協調和主動穩定。', motion: '負重時控制前後位移，完成伸膝時保持中立。', cue: '推地站起，站穩時讓膝停在伸直。', watch: '槓離身、重心偏移或鎖定時過伸。', regress: '提高起槓位置或減輕負荷。', retest: '看原負荷起槓與終末站姿，再重做原控制測項。' },
      PCL: { aim: '評估適當膝角度的髖膝協調與腿後肌負荷。', motion: '從可控制的起始角度啟動，觀察後沉及症狀。', cue: '同步伸髖伸膝，把身體平穩帶回站姿。', watch: '用腿後肌把脛骨往後拉，或負荷增加時出現後沉感。', regress: '提高起槓位置、減輕負荷或調整為較合適的變式。', retest: '重測相同起槓高度、屈膝角度與症狀。' },
    },
    levels: [
      ['Elevated Deadlift / Block Pull', '把重量穩放在墊高的支撐面，雙腳均勻承重。', '以髖鉸鏈靠近重量，推地站起，受控放回。', '可重複穩定起槓時，再評估六角槓。'],
      ['Trap Bar Deadlift', '站在六角槓中央，選擇可穩定控制的握把高度。', '從腳掌發力並同步伸髖伸膝，停穩後受控下降。', '當較低起槓高度也能維持品質，可評估地面硬舉。'],
      ['Floor Deadlift', '以適合的站距，槓置於足中附近，由地面起槓。', '槓靠近身體，平穩站起並在可控節奏下降。', '待原始測項與動作品質皆可重現，再調整負荷。'],
    ],
  },
};

export function exerciseCues(id, focus) {
  const existing = training[id].cues[focus];
  if (existing) return existing;
  const medial = focus === 'MCL';
  const labels = {
    SLRDL: ['單腳髖鉸鏈與骨盆控制', '原幅度的單腳鉸鏈'],
    RFESS: ['前腳承重與離心控制', '原深度的 RFESS'],
    Squat: ['兩腳的承重轉換與屈伸控制', '原深度的深蹲'],
    Deadlift: ['起槓到站立時的髖膝協調', '同起槓高度的硬舉'],
  };
  return {
    aim: '觀察' + labels[id][0] + '。',
    motion: '比較股骨、脛骨的相對排列及' + (medial ? '膝外翻' : '膝內翻') + '出現的時機。',
    cue: '踩穩支撐腳，在可控制的深度內平穩移動。',
    watch: '看骨盆移位、小腿側傾或旋轉是否與膝位置改變同時出現。',
    regress: '如穩定度或動作品質下降，先降低深度或負荷，必要時加支撐。',
    retest: '重做' + labels[id][1] + '，比較原測項、膝位置與症狀。',
  };
}
