import { structures, scenarios } from './kinematics.js';
import { chainDemos, chainStructures } from './lower-chain.js';

const part = (id, name, children) => ({ id, name, children });
const movement = (id, name, plane, description, setup) => ({
  id, name, tag: plane, description, action: setup ? { type: 'movement', ...setup } : undefined,
});
const loaded = id => {
  const demo = chainDemos[id];
  return movement(id, demo.title, '承重', demo.description, { demo: id });
};
const fromScenario = (topic, id, name, plane) => {
  const scenario = scenarios[topic].find(item => item.id === id);
  return movement(id, name, plane, scenario.description, { topic, scenario: id });
};
const model = (id, description, name, english) => {
  const spec = structures[id] ?? chainStructures[id];
  return { id, name: name ?? spec.name, english: english ?? spec.en, description, action: { type: 'structure', id } };
};
const pending = (id, name, english, description) => ({ id, name, english, description });

export const kneeMovements = [
  part('tibiofemoral', '脛股關節', [
    part('tibio-flexion', '屈伸與終末旋轉', [
      movement('okc-flexion', '開放鏈屈膝', '矢狀', '股骨作為參照，脛骨屈曲並依教學軌跡後滑。伸直末段開始屈膝時可看見相對內旋解鎖。', {
        chain: 'OKC', angle: 5, direction: 'flexion',
      }),
      movement('okc-extension', '開放鏈伸膝', '矢狀', '股骨作為參照，脛骨伸展並前滑。終末伸直時，脛骨相對股骨向外旋。', {
        chain: 'OKC', angle: 70, direction: 'extension',
      }),
      movement('ckc-flexion', '閉鎖鏈屈膝', '矢狀', '在膝近景以脛骨為參照，股骨向後滾、向前滑。可切到下肢連動觀察右足固定時的小腿前傾。', {
        chain: 'CKC', angle: 5, direction: 'flexion',
      }),
      movement('ckc-extension', '閉鎖鏈伸膝', '矢狀', '以脛骨為參照，股骨向前滾、向後滑，終末伸直時股骨相對脛骨內旋。', {
        chain: 'CKC', angle: 70, direction: 'extension',
      }),
      movement('screw-home', '終末鎖定與解鎖', '旋轉', '從 18° 的示意起點播放伸膝，觀察終末相對旋轉。切換屈曲方向可看解鎖。', {
        chain: 'OKC', angle: 18, direction: 'extension',
      }),
    ]),
    part('tibio-translation', '前後位移與控制', [
      fromScenario('ACL', 'ACL-01', '脛骨前移', '矢狀'),
      fromScenario('ACL', 'ACL-02', '前移出現時機', '矢狀'),
      fromScenario('PCL', 'PCL-01', '脛骨後移', '矢狀'),
      fromScenario('PCL', 'PCL-02', '後移出現時機', '矢狀'),
      fromScenario('PCL', 'PCL-03', '屈膝位後沉', '矢狀'),
    ]),
    part('tibio-frontal', '內外翻與側向滑移', [
      fromScenario('MCL', 'MCL-01', '膝外翻', '冠狀'),
      fromScenario('LCL', 'LCL-01', '膝內翻', '冠狀'),
      movement('tibio-side-glide', '脛骨向內／外側平移', '冠狀', '此動作比較脛骨相對股骨的側向平移，需獨立定義方向與接觸面。模型目前可操作的冠狀面動作是內翻／外翻角度。'),
    ]),
    part('tibio-spin', '旋轉與負重情境', [
      fromScenario('ACL', 'ACL-03', '脛骨相對旋轉控制', '旋轉'),
      fromScenario('LCL', 'LCL-02', '內翻合併旋轉', '複合'),
      fromScenario('ACL', 'ACL-04', '終末伸直控制', '複合'),
      fromScenario('PCL', 'PCL-04', '負重屈膝的後移控制', '複合'),
      fromScenario('MCL', 'MCL-02', '承重時的膝內移', '複合'),
    ]),
  ]),
  part('patellofemoral', '髕股關節', [
    movement('patella-flexion', '屈膝時髕骨向下滑', '矢狀', '觀察髕骨相對股骨向遠端滑行，以及髕腱和脛骨粗隆的關係。', {
      topic: 'patellarTendon', direction: 'flexion', angle: 12,
    }),
    movement('patella-extension', '伸膝時髕骨向上滑', '矢狀', '觀察髕骨相對股骨向近端滑行。可切換側面看伸膝裝置的路徑。', {
      topic: 'patellarTendon', direction: 'extension', angle: 62,
    }),
    fromScenario('patellarTendon', 'PAT-01', '髕骨外移與髕腱走向', '冠狀'),
    fromScenario('medialRetinaculum', 'MPR-01', '髕骨外移與 MPFL', '冠狀'),
    fromScenario('lateralRetinaculum', 'LPR-02', '髕骨內移', '冠狀'),
    fromScenario('lateralRetinaculum', 'LPR-01', '髕骨外傾', '旋轉'),
  ]),
  part('tibiofibular', '近端脛腓關節', [
    fromScenario('anteriorTibFib', 'PTF-A1', '腓骨頭後滑', '微動'),
    fromScenario('posteriorTibFib', 'PTF-P1', '腓骨頭前滑', '微動'),
    movement('fibular-spin', '腓骨頭局部旋轉', '微動', '在放大的教學視圖比較腓骨頭內旋與外旋。可獨立調整滑移和旋轉。', {
      topic: 'posteriorTibFib', scenario: 'PTF-P1', fibulaGlide: 0, fibulaTurn: 0.65,
    }),
  ]),
  part('loaded-motion', '下肢連動', ['reference', 'lowDorsi', 'inward'].map(loaded)),
];

export const kneeStructures = [
  part('bones', '骨骼與半月板', [
    part('knee-bones', '四塊膝部骨骼', [
      model('femur', '骨模型包含股骨髁與滑車的骨性表面。'),
      model('tibia', '骨模型包含脛骨平台與脛骨粗隆。'),
      model('fibula', '看腓骨頭與近端脛腓關節，以及 LCL 的外側附著。'),
      model('patella', '觀察髕骨屈伸時相對股骨滑車的簡化路徑。'),
    ]),
    part('joint-surfaces', '半月板與軟骨', [
      model('medialMeniscus', '內側半月板使用簡化網格並隨脛骨移動。'),
      model('lateralMeniscus', '外側半月板使用簡化網格並隨脛骨移動。'),
      pending('articular-cartilage', '關節軟骨', 'Articular cartilage', '可補作股骨髁、脛骨平台與髕骨關節面的獨立軟骨圖層。'),
      pending('meniscus-roots', '半月板前後根部', 'Meniscal roots', '可補上內外側半月板的前後根部及各自在脛骨平台的附著。'),
      pending('meniscus-tibial', '半月板脛骨韌帶', 'Meniscotibial ligaments', '可與半月板外緣及關節囊一起呈現。'),
      pending('meniscus-femoral', '半月板股骨韌帶', 'Meniscofemoral ligaments', '可在 PCL 的前後兩側呈現其與外側半月板後角的關係及個體差異。'),
    ]),
  ]),
  part('ligament-branches', '韌帶、支持帶與髕腱', [
    part('cruciates-collaterals', '十字與副韌帶', [
      model('ACL', '連接股骨外髁內側面與脛骨前髁間區，可比較脛骨前移。'),
      model('PCL', '連接股骨內髁外側面與脛骨後髁間區，可比較脛骨後移。'),
      model('MCL', '現有圖層以淺層 MCL 示意，遠端附著在脛骨內側。'),
      model('LCL', '也稱 FCL，連接股骨外側與腓骨頭，可比較內翻。'),
      pending('deep-mcl', '深層 MCL', 'Deep medial collateral ligament', '可分出半月板股骨束與半月板脛骨束，展示與內側半月板的連結。'),
    ]),
    part('patella-supports', '伸膝與髕骨穩定', [
      model('patellarTendon', '由髕骨下極至脛骨粗隆，可觀察伸膝裝置的下段。'),
      model('medialRetinaculum', '以代表纖維呈現內側支持帶的方向。'),
      model('MPFL', '有獨立的模型圖層，可在早期屈膝外移時觀察。'),
      model('lateralRetinaculum', '以代表纖維呈現髕骨外緣與周邊筋膜的關係。'),
      pending('quadriceps-tendon', '股四頭肌腱', 'Quadriceps tendon', '接到髕骨上方的伸膝裝置，可和已完成的髕腱接成一個場景。'),
      pending('lateral-patellofemoral', '外側髕股韌帶', 'LPFL', '可補作外側關節囊與髕骨穩定結構的細部圖層。'),
    ]),
    part('tibfib-supports', '近端脛腓穩定', [
      model('anteriorTibFib', '可觀察腓骨頭後滑時前側韌帶的幾何變化。'),
      model('posteriorTibFib', '可與前側韌帶並看，也可旋轉到後外側視角。'),
    ]),
    part('corner-supports', '內外側關節角與後方結構', [
      pending('posterior-oblique', '後斜韌帶', 'POL', '可與深層 MCL、半膜肌及後內側關節囊一起示意。'),
      pending('popliteofibular', '膕腓韌帶', 'PFL', '屬膝後外側複合體，可與 LCL、膕肌腱一併展示。'),
      pending('arcuate-popliteal', '弓狀膕韌帶', 'Arcuate popliteal ligament', '可依解剖來源及個體差異呈現後外側關節囊的加強結構。'),
      pending('oblique-popliteal', '斜膕韌帶', 'Oblique popliteal ligament', '可呈現與半膜肌及後關節囊的連續關係。'),
      pending('anterolateral', '前外側韌帶', 'ALL', '可放入前外側複合體，並標註附著及形態變異。'),
    ]),
  ]),
  part('capsule', '關節囊、滑膜與周邊組織', [
    pending('fibrous-capsule', '關節囊', 'Joint capsule', '可用半透明圖層呈現其與韌帶、半月板外緣的連接。'),
    pending('synovium', '滑膜與髕上囊', 'Synovium and suprapatellar recess', '可呈現滑膜及膝關節腔向髕上延伸的空間。'),
    pending('fat-pad', '髕下脂肪墊', 'Infrapatellar fat pad', '位於髕腱深面，可納入髕股剖面。'),
    pending('bursae', '髕前／髕下滑囊', 'Prepatellar / infrapatellar bursae', '可在前膝剖面呈現其與髕骨、髕腱及皮下組織的相對位置。'),
  ]),
  part('muscles-nerves', '肌肉、肌腱與神經血管', [
    part('muscle-groups', '肌肉與肌腱', [
      pending('quadriceps', '股四頭肌群', 'Quadriceps femoris', '可沿股四頭肌腱到髕骨與髕腱展示伸膝裝置。'),
      pending('hamstrings', '腿後肌群', 'Hamstrings', '可區分股二頭肌腱近腓骨頭、半腱肌及半膜肌在膝內側的附著。'),
      pending('popliteus', '膕肌與膕肌腱', 'Popliteus', '可與膕腓韌帶和 LCL 一起呈現膝後外側。'),
      pending('pes-anserinus', '鵝足肌腱', 'Pes anserinus', '可呈現縫匠肌、股薄肌及半腱肌在脛骨前內側的相鄰附著。'),
      pending('iliotibial', '髂脛束', 'Iliotibial band', '可補作外側支持帶及膝前外側的空間關係。'),
      pending('gastrocnemius', '腓腸肌', 'Gastrocnemius', '可呈現內外側頭跨越膝後方的路徑。'),
    ]),
    part('neurovascular', '膝後方神經血管', [
      pending('fibular-nerve', '腓總神經', 'Common fibular nerve', '可標示神經接近腓骨頭並繞行腓骨頸的位置。'),
      pending('tibial-nerve', '脛神經', 'Tibial nerve', '可標示其在膕窩內與血管的關係。'),
      pending('popliteal-vessels', '膕動脈與膕靜脈', 'Popliteal vessels', '可加入後膝的剖面或透明視角。'),
    ]),
  ]),
  part('linked-bones', '下肢連動的關聯骨骼', [
    model('pelvis', '承重視圖可觀察骨盆側傾、轉向及與股骨的相對姿勢。', '骨盆', 'Pelvis'),
    model('talus', '承重視圖以踝部與距骨作為觀察路標。', '距骨', 'Talus'),
    model('calcaneus', '跟骨和右足在承重示範中作為參照。', '跟骨', 'Calcaneus'),
    model('foot', '可一起查看右側中足、蹠骨與趾骨。', '足部骨骼', 'Foot'),
  ]),
];
