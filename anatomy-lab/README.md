# RBTC Dynamic Anatomy Lab · 右膝與下肢連動

涵蓋現有 NKT 索引的九個右膝條目、獨立 MPFL 圖層，以及骨盆至右足的承重連動。由原始 GitHub Pages 專案新增 `/anatomy-lab/`。從 Git 根目錄執行 `python3 -m http.server 8765`，然後開啟 [本機預覽](http://localhost:8765/anatomy-lab/)。

## 架構與資料

- `index.html`、`styles.css`、`app.js` 管理靜態頁面、可及性控制及 Anatomy → Kinematics → Dysfunction → NKT → Correction → Training 教學流程。
- `viewer.js` 使用 Three.js 0.187.0、OrbitControls 與 GLTFLoader。兩個視窗共用一個 WebGL renderer、一組鏡頭與輸入，由各自的場景套用同一時間、屈曲角度與比例。原站是無框架靜態網站，直接使用 Three.js 可沿用 GitHub Pages 部署。React Three Fiber 會額外引入 React 和建置流程。
- `data/kinematics.js` 儲存座標、附著點、示意位移尺度與十八個韌帶情境。股骨座標系用正 X 定義屈膝軸，以脛股相對變換呈現 OKC。CKC 對相對變換取反，用固定脛骨作參照。腓骨和半月板跟隨脛骨。
- `data/lessons.js` 管理解剖內容、各韌帶的 NKT 功能假設、修正方針與參考文獻。`data/training.js` 定義四種動作、三個 Level、不同韌帶的觀察提示，以及依功能缺失排列的候選清單。
- `data/nkt-index.json` 為原有 `ligament-reference.html` 嵌入資料中的九個膝部條目。更新韌帶索引後執行 `node scripts/update-knee-index.mjs`。整合頁上的連結帶入韌帶搜尋，獨立私有預覽連到現行正式索引。
- [模型授權與改造記錄](./model-credits.md) 列出官方 IS-A BodyParts3D 4.0 檔案。優先選擇官方 CC BY 4.0 網格。Z-Anatomy 提供另一組 CC BY-SA 4.0 可用資料，Phase 01 使用原始 BodyParts3D 骨骼並依同一幾何建立軟組織示意，授權與轉換可追溯。

## 膝部分類樹

- 可按動作或構造瀏覽。動作樹共有 30 個條目，29 個可以載入 3D 模型的姿勢或比較情境。脛股內外側平移在目前版本列為待建模。
- 構造樹列出 45 個教學條目，其中 20 個能在膝或右下肢模型高亮。原 NKT 索引的九項與獨立 MPFL 圖層都可進入，半月板仍為示意幾何。軟骨、深層 MCL、後內／後外側複合體及其他周邊組織以查閱節點呈現。
- `data/knee-tree.js` 提供階層、說明及模型動作對應。`knee-tree-view.js` 負責呈現收合分支與搜尋。模型操作沿用教學場景、相機及 3D 控制項。參考頁提供關節、部位與動作的導航方式。 [NKT 關節 FMR 參考頁](https://claude.ai/artifact/5DTBJCTgh6MECLCDc1puz3)

## 膝副韌帶與承重連動

- MCL 和 LCL 可個別顯示、隱藏與高亮。MCL 的遠端附著在脛骨，LCL 在腓骨頭。兩者以單條可變形中心路徑示意，MCL 主要展示淺層。用冠狀面控制將內翻或外翻加到同一屈膝角度，可搭配脛股旋轉、位移與原有 Normal／Dysfunction／Correction 模式。
- 切換「下肢連動」仍保留當下膝屈曲、脛股相對位移、冠狀面與旋轉設定。全長骨架使用相同膝中心與相對變換。足部固定在場景；踝以距骨上方的點為轉動中心，帶動小腿與股骨。骨盆位置跟隨股骨頭，並可獨立示意側傾及水平轉向。股骨相對骨盆讀值來自模型姿勢。
- 承重預設包含屈膝承重、較少踝背屈及單腳承重膝內移。小腿側傾、脛骨相對足部的轉向、骨盆側傾及水平轉向可獨立控制。膝內移描述整體位置，膝外翻描述股骨與脛骨的相對角度。角度與偏差為教學模型設定。
- 「正常」是同角度的參照姿勢。調整單一控制項可觀察模型中其他骨段的位置變化。人體實際動作受關節面接觸、足底支撐、軀幹和肌力策略影響，需獨立觀察。

## 髕股與近端脛腓關節

- 上方選單可選擇髕腱、髕骨內外側支持帶及前後側近端脛腓韌帶。解剖圖層可同時顯示九項索引結構及 MPFL，也可切回依主題顯示。
- 髕腱的兩端分別隨髕骨與脛骨運動。內外側支持帶以代表束示意，MPFL 有獨立網格和附著點。側移與傾斜以股骨為局部參照。模型屈膝加深時會降低此偏差的顯示幅度。
- 近端脛腓韌帶兩端分別隨脛骨及腓骨。腓骨頭以局部轉軸顯示前後滑移與旋轉。放大後的微動用於教學，肌肉、關節面的滑移及遠端脛腓耦合需另行評估。
- `data/knee-soft-tissues.js` 定義上述網格附著、獨立控制項與情境。`data/knee-soft-lessons.js` 定義教材與參考來源。圖層的長度欄以各組織代表束的中心線表示。

### 更新資產

執行 `python3 scripts/build-knee-mesh.py /path/to/isa_BP3D_4.0_obj_99.zip anatomy-lab/assets/right-knee.glb` 可重建膝近景骨骼。執行 `python3 scripts/build-knee-mesh.py /path/to/isa_BP3D_4.0_obj_99.zip anatomy-lab/assets/right-chain.glb --chain` 可重建全下肢。

Three.js 靜態套件由 `scripts/knee-three-entry.js` 打包。依賴為 `three@0.187.0`、`esbuild@0.28.2`。在可解析這兩個依賴的環境執行 `esbuild scripts/knee-three-entry.js --bundle --format=esm --minify --legal-comments=eof --target=safari15 --outfile=anatomy-lab/lib/three.js`。日常編輯教材與運動參數時直接使用靜態伺服器。

## 運動模型的解讀

- 股骨與脛骨共享解剖座標方向。局部旋轉、向前／向後的偏差及韌帶中心線皆使用 3D 空間。OKC 與 CKC 的關節面 Roll／Glide／Spin 方向分別說明，並以對應的滑動箭頭示意。平移和旋轉偏差使用無單位滑桿。Screw-Home 的終末區間、髕骨軌跡、位移尺度與示意角度皆為教學參數。
- 附著中心由股骨髁間區和脛骨前／後髁間區網格表面選取。韌帶長度為示意中心曲線的幾何長度，相對於同一屈曲角度的正常模型正規化。綠／黃／紅依 1.04、1.12 的示意比值分色。這些分級只用於畫面辨識。實際張力、受傷程度及臨床決策需另行評估。
- 修正比較使用相同名目屈曲角度與鏡頭，將情境偏差減至四分之一。ACL-04 的過伸切換可單獨觀察附加角度。未模擬足部接觸、外力、肌肉力值、骨面接觸、髕股壓力及個別解剖差異。
- NKT 資料承接 RBTC 課堂筆記的測試肌肉及配對。各情境是獨立教學假設。訓練選擇依檢測結果、動作品質及負重耐受度調整。

## Victor 校核

1. 在前、後、內與外側視角比對四個附著中心、股骨髁間旋轉軸與脛骨旋轉方向。
2. 觀察伸直、終末解鎖、30°、60°、90° 及屈曲末端的骨面距離、髕骨滑車路徑、韌帶走向及半月板示意形狀。
3. 確認十八個膝情境的幅度、時間與展示角度，以及各韌帶的 NKT 角色案例、修正提示與進退階。
4. 取得任務書提到的 3D 參考錄影後，核對互動與教學節奏。此聊天附上的 6.8 秒影片為健身房實拍。
5. 以 iPhone、iPad 實機驗證雙指縮放、平移、全螢幕與連續播放效能。

6. 核對淺層 MCL、LCL 的附著中心，及內外翻方向。核對踝軸、骨盆跟隨髖中心的定位，以及三個承重示範的骨段排列。
7. 校核髕腱、MPFL 與脛腓韌帶兩端的位置，支持帶代表纖維，及髕骨傾斜與腓骨頭微動方向。
