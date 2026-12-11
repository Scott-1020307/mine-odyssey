# 深境礦脈 Mine Odyssey — Prototype 0.8

## 本版升級
- 新增共用 CrystalGeometry：六角柱晶體＋尖端終端面，採用獨立平面法線呈現晶面。
- 紫水晶礦脈改為不同高度、粗細、角度的多晶柱群，不再是圓柱造型。
- 增加深紫、淺紫與乳白石英的視覺變化。
- 樣本觀察室與礦區使用同一套晶體幾何。
- 新增 Web Audio 合成音效：敲擊、晶體裂響、採集提示音。音訊只在使用者互動後啟動，符合瀏覽器播放限制。
- 碎片增加下落速度變化，並清理已銷毀碎片的更新清單。

## 執行
Node.js 18+：
```bash
npm install
npm run dev
```
平板與電腦連接同一 Wi-Fi，使用 Vite 顯示的 Network URL 開啟。

## 操作
桌機：WASD 移動、滑鼠轉向、左鍵敲擊、E 拾取、F 頭燈。
Android：左側虛擬搖桿、右側滑動轉向，點擊敲擊／拾取／頭燈。

## 重要限制
- 晶體目前是程序化低多邊形幾何，屬於視覺品質提升，不是掃描級真實標本。
- 裂痕仍以階段式縮放與發光回饋呈現，並非完整物理斷裂或真實裂紋貼圖。
- 音效為即時合成提示音，尚未使用正式錄製的採礦音效。
- 尚未完成實際桌機瀏覽器與 Android 平板效能驗收。


## PWA 部署（Android）
此專案已加入 Web App Manifest、Service Worker、安裝按鈕與 192/512 圖示。
部署到 HTTPS 網址後，以 Android Chrome 開啟；Chrome 符合安裝條件時會出現「安裝遊戲」按鈕，也可用 Chrome 選單的「安裝應用程式／加到主畫面」。

### 建置與部署
```bash
npm install
npm run build
```
將 `dist/` 資料夾內容部署到支援 HTTPS 的靜態網站主機（例如 Vercel）。Vercel 專案設定：
- Framework Preset: Vite
- Build Command: `npm run build`
- Output Directory: `dist`

### 目前離線限制
Service Worker 會快取已成功載入的同網域資源；第一次開啟仍需網路。若要支援真正離線，後續需確認所有 Babylon.js 與其他資產都已打包進 dist，並加入完整預快取與離線測試。
