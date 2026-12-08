# RBTC Dynamic Anatomy Lab · Phase 01

右膝、ACL 與 PCL 教學模組。由原始 GitHub Pages 專案新增 `/anatomy-lab/`。從 Git 根目錄執行 `python3 -m http.server 8765`，然後開啟 [本機預覽](http://localhost:8765/anatomy-lab/)。

## 架構與資料

- `index.html`、`styles.css`、`app.js` 管理靜態頁面、可及性控制、教學流程與 Retest。紀錄存於目前瀏覽器及站點的 LocalStorage。
- `viewer.js` 使用 Three.js 0.187.0、OrbitControls 與 GLTFLoader。兩個視窗共用一個 WebGL renderer、一組鏡頭與輸入，由各自的場景套用同一時間、屈曲角度與比例。原站是無框架靜態網站，直接使用 Three.js 可沿用 GitHub Pages 部署。React Three Fiber 會額外引入 React 和建置流程。
- `data/kinematics.js` 儲存座標、附著點、示意位移尺度與八個情境。股骨座標系用正 X 定義屈膝軸，以脛股相對變換呈現 OKC。CKC 對相對變換取反，用固定脛骨作參照。腓骨和半月板跟隨脛骨。
- `data/lessons.js` 管理解剖內容、四種 NKT 功能假設、修正方針與參考文獻。`data/training.js` 定義四種動作、三個 Level、ACL／PCL 提示，以及依功能缺失排列的候選清單。
- `data/nkt-index.json` 為原有 `ligament-reference.html` 嵌入資料中的 ACL／PCL 子集。更新韌帶索引後執行 `node scripts/update-knee-index.mjs`。整合頁上的連結帶入 ACL／PCL 搜尋，獨立私有預覽連到現行正式索引。
- [模型授權與改造記錄](./model-credits.md) 列出官方 IS-A BodyParts3D 4.0 檔案。優先選擇官方 CC BY 4.0 網格。Z-Anatomy 提供另一組 CC BY-SA 4.0 可用資料，Phase 01 使用原始 BodyParts3D 骨骼並依同一幾何建立軟組織示意，授權與轉換可追溯。

### 更新資產

執行 `python3 scripts/build-knee-mesh.py /path/to/isa_BP3D_4.0_obj_99.zip anatomy-lab/assets/right-knee.glb` 可重建骨骼。

Three.js 靜態套件由 `scripts/knee-three-entry.js` 打包。依賴為 `three@0.187.0`、`esbuild@0.28.2`。在可解析這兩個依賴的環境執行 `esbuild scripts/knee-three-entry.js --bundle --format=esm --minify --legal-comments=eof --target=safari15 --outfile=anatomy-lab/lib/three.js`。日常編輯教材與運動參數時直接使用靜態伺服器。

## 運動模型的解讀

- 股骨與脛骨共享解剖座標方向。局部旋轉、向前／向後的偏差及韌帶中心線皆使用 3D 空間。OKC 與 CKC 的關節面 Roll／Glide／Spin 方向分別說明，並以對應的滑動箭頭示意。平移和旋轉偏差使用無單位滑桿。Screw-Home 的終末區間、髕骨軌跡、位移尺度與示意角度皆為教學參數。
- 附著中心由股骨髁間區和脛骨前／後髁間區網格表面選取。韌帶長度為示意中心曲線的幾何長度，相對於同一屈曲角度的正常模型正規化。綠／黃／紅依 1.04、1.12 的示意比值分色。這些分級只用於畫面辨識。實際張力、受傷程度及臨床決策需另行評估。
- 修正比較使用相同名目屈曲角度與鏡頭，將情境偏差減至四分之一。ACL-04 的過伸切換可單獨觀察附加角度。未模擬足部接觸、外力、肌肉力值、骨面接觸、髕股壓力及個別解剖差異。
- NKT 資料承接 RBTC 課堂筆記的測試肌肉及配對。四種情境是獨立教學假設。訓練選擇由原始測項、功能缺失及同條件 Retest 決定。

## Victor 校核

1. 在前、後、內與外側視角比對四個附著中心、股骨髁間旋轉軸與脛骨旋轉方向。
2. 觀察伸直、終末解鎖、30°、60°、90° 及屈曲末端的骨面距離、髕骨滑車路徑、韌帶走向及半月板示意形狀。
3. 確認八個動畫的幅度、時間與展示角度，以及四則 NKT 角色案例、修正提示、進退階及重測用語。
4. 取得任務書提到的 3D 參考錄影後，核對互動與教學節奏。此聊天附上的 6.8 秒影片為健身房實拍。
5. 以 iPhone、iPad 實機重測雙指縮放、平移、全螢幕與連續播放效能。
