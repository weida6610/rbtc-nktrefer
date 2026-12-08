# 右膝模型授權及修改記錄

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
