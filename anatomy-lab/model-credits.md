# 右膝與下肢模型授權及修改記錄

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

- 來源為 NBDC / LSDB Archive 的 [BodyParts3D 4.0 IS-A OBJ 99% 官方下載](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html)，檔名 `isa_BP3D_4.0_obj_99.zip`。於 2026-12-09（台北時間）取得。檔案 SHA-256 為 `ac7d9ab0b3d75b4c75445f0f39e3782f309bbb321d2191f449773107ae504793`。
- 此下載版本適用 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)。授權以 [NBDC 資料庫授權頁](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html)與 [2026-11-26 更新公告](https://dbarchive.biosciencedbc.jp/update_histories/180)為準。骨骼物件名採用 [官方 IS-A 元件索引](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_element_parts.txt)。
- Three.js 0.187.0 與 GLTFLoader、OrbitControls 依 MIT 授權使用。隨站分發的套件授權見 [THREE-LICENSE.txt](./lib/THREE-LICENSE.txt)。

| 結構 | FMA | 原始 OBJ | GLB 名稱 |
| --- | --- | --- | --- |
| 右股骨 | FMA24474 | FJ3365.obj | femur |
| 右脛骨 | FMA24477 | FJ3387.obj | tibia |
| 右腓骨 | FMA24480 | FJ3366.obj | fibula |
| 右髕骨 | FMA24486 | FJ3381.obj | patella |

RBTC 保留關節附近的原始表面與髕骨，裁切股骨、脛骨與腓骨的骨幹並補上裁切面。模型共同移原點至股骨髁間區，重新定向為 +X 內側、+Y 近端、+Z 前側，縮放後以四組獨立 GLB 網格載入。瀏覽器重建頂點法線並套用示意材質。

RBTC 依骨性標誌建立 ACL、PCL 的單束中心路徑、附著中心與半月板外形。附著位置參考 [ACL 原生解剖回顧](https://pmc.ncbi.nlm.nih.gov/articles/PMC4481246/)及 [PCL 解剖和生物力學回顧](https://pmc.ncbi.nlm.nih.gov/articles/PMC6105479/)，並在原始骨網格表面校對。Victor 仍須確認附著中心、旋轉軸心、髕骨滑行和半月板形態。

## 骨盆至右足

使用同一官方資料包與同一膝部原點，另輸出 `right-chain.glb`。保留全長股骨、脛骨、腓骨、髕骨，以及左右髖骨、薦骨、右距骨、右跟骨、右中足、五根蹠骨與十四根趾骨。資產載入後保留骨骼間的原始配準，髕骨、股骨、脛骨與骨盆由相對變換帶動，足部在承重場景中固定。輸出中未裁切骨幹。

| 額外結構 | 官方 IS-A 物件 |
| --- | --- |
| 右髖骨、左髖骨、薦骨 | FJ3152、FJ3288、FJ3393 |
| 右距骨、右跟骨、右舟狀骨、右骰骨 | FJ3385、FJ3360、FJ3308、FJ3364 |
| 右內側、中間、外側楔骨 | FJ3377、FJ3370、FJ3373 |
| 五根右蹠骨 | FJ3351、FJ3353、FJ3355、FJ3357、FJ3359 |
| 十四根右趾骨 | FJ3310、FJ3192、FJ3319、FJ3300、FJ3189、FJ3320、FJ3301、FJ3190、FJ3321、FJ3302、FJ3191、FJ3324、FJ3305、FJ3195 |

淺層 MCL 與 LCL 為新增的可變形教學網格。附著中心依解剖文獻的骨性標誌在此骨網格上定位，層次、附著範圍、軸心及承重軌跡有待 Victor 校核。 [MCL 骨性附著研究](https://pubmed.ncbi.nlm.nih.gov/32737529/) · [LCL 骨性附著研究](https://pubmed.ncbi.nlm.nih.gov/14623649/)

## 髕股與近端脛腓軟組織

- 髕腱將髕骨下極與脛骨粗隆的骨性標誌作為模型兩端。MPFL 使用股骨內側的骨性標誌與髕骨上內側端。 [髕腱解剖研究](https://pubmed.ncbi.nlm.nih.gov/11269580/) · [MPFL 附著回顧](https://pubmed.ncbi.nlm.nih.gov/27631645/)
- 內側與外側髕骨支持帶使用少數代表纖維。外側部分纖維以接近髂脛束及股外側肌筋膜的標誌示意，相關筋膜隨所在骨段定位。 [內側支持帶解剖](https://pmc.ncbi.nlm.nih.gov/articles/PMC9676305/) · [外側支持帶解剖](https://pubmed.ncbi.nlm.nih.gov/7449213/)
- 近端脛腓關節分別標示前、後側韌帶。代表束依脛骨與腓骨頭相應表面定位。模型目前放大顯示腓骨頭微動。 [近端脛腓韌帶 3D CT 研究](https://www.sciencedirect.com/science/article/pii/S0968016023001916)

## 骨盆與髖部

`pelvis.glb` 沿用同一 BodyParts3D 骨架的左右髖骨、薦骨及右股骨，另外加入 L5（FMA13076，`FJ3168.obj`）。股骨保留近端並補上裁切面。左股骨取自右股骨鏡像。使用 `scripts/build-knee-mesh.py /path/to/isa_BP3D_4.0_obj_99.zip anatomy-lab/assets/pelvis.glb --pelvis` 重建。

髖前和髖後韌帶以骨性標誌上的代表束呈現。SI 模型呈現長、短後薦髂代表束，恥骨聯合以中央色帶標示。髖、腰薦及骨盆環的運動幅度採課堂示意值。 [髖關節囊韌帶研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC4491667/) · [薦髂、薦結節與薦棘韌帶研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC7041664/)

## 肩、肘與腕

`upper.glb` 使用同一 BodyParts3D 骨架的胸骨、胸椎、第一至第七肋骨、鎖骨、肩胛骨、肱骨、橈骨、尺骨及手部骨骼。原始 OBJ 與 GLB 名稱的對照見 `scripts/build-knee-mesh.py` 的 `UPPER_BONES`。RBTC 重新定位與縮放網格，並鏡像右上肢及右側肋骨以形成左側。使用 `scripts/build-knee-mesh.py /path/to/isa_BP3D_4.0_obj_99.zip anatomy-lab/assets/upper.glb --upper` 重建。

肩、肘的附著點及代表束依課堂索引與骨性標誌建立。運動學模型將固定槓的握點作為上肢末端約束，以共用胸廓和左右肩帶求得肘與腕的位置。各限制狀態的位移及角度使用示意值。課堂欄位取自 [RBTC nkt-refer 韌帶檢測索引](https://nkt-refer.rbtctw.com/ligament-reference.html)。

## 踝、脊椎與腕部補充

`ankle.glb` 保留身段模型同一座標系。脛骨、腓骨截取遠端，保留距骨、跟骨與足骨。用 `python3 scripts/build-knee-mesh.py /path/to/isa_BP3D_4.0_obj_99.zip anatomy-lab/assets/ankle.glb --ankle` 重建。

`spine.glb` 保留同座標系的薦骨、L1–L5 與 T12，依骨性標誌建立節段旋轉中心與代表束。用 `python3 scripts/build-knee-mesh.py /path/to/isa_BP3D_4.0_obj_99.zip anatomy-lab/assets/spine.glb --spine` 重建。

腕部以 `upper.glb` 內的遠端橈尺骨與原始腕骨網格建立附著標誌。TFCC 顯示掌、背側橈尺韌帶代表束。腕、踝與腰椎的幾何位移為教學示意。 [腕韌帶解剖](https://pubmed.ncbi.nlm.nih.gov/34374066/) · [踝韌帶功能解剖](https://pmc.ncbi.nlm.nih.gov/articles/PMC164367/) · [腰椎韌帶力學](https://pubmed.ncbi.nlm.nih.gov/1400536/)
