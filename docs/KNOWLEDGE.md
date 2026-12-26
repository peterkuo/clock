# clock 專案知識庫

> 最後壓縮日期：2026-12-25（R2 升級為四層結構）
> 本檔只記錄 `clock` 專案專屬知識（壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- `tools/migration/`（本機遷移實驗 #265/#275/#284）已以 `.gitignore` 隔離保留於本機；待日後決定獨立 HTTPS 測試來源。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 手機、平板優先且桌面可用的極簡桌鐘：像一件安靜的實體物件，易懂而安定，打開 1 秒就能讀時，無需帳號、不連網也能用。

### 🏛️ 不可動憲法原則
- 只顯示裝置當地時間，不顯示日期、鐘面下方不另放重複讀數、不提供鬧鐘或網路校時。
- 九款鐘面與啟動畫面固定純黑背景（`#000000`）；第一款「極簡」為無既有偏好時的預設（`#B8B8B8` 系統字型數字、直向上下排、橫向單行、固定不顯示秒數，不模仿實體機身）。
- 正式網址固定 `https://peterkuo.github.io/clock/`（`peterkuo/clock`，`main` 根目錄）；保留原有 `webClock.*` 儲存鍵以相容既有使用者偏好，不因更名重置。
- 翻頁鐘卡片繞固定鉸鏈轉動且鐘體與按鈕不抖動；減少動態模式改採短程平面翻折。
- 保留「？」歷史版本按需讀取與隔離機制，封存版不載入統計、外連（除單一 `#moreApps` 白名單）或自動更新。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-18`：為手機與平板做像實物的簡約時鐘，去掉日期，保留指針與數字經典造型並指定紅色 LED；瀏覽器與主畫面版盡量滿版、避開 iPhone 頂端模糊區；支援 `Ctrl+S`／`⌘S` 另存離線 HTML。
- `2026-12-20`：第一款與縮圖改以 iPhone 鎖定畫面為設計參考（系統數字、黑底中性灰白），縮圖固定 `10:09`；橫放拇指從圓鐘外留白起滑也要能換款；翻頁鐘桌面翻頁感要更明顯；拒絕在 iPhone 安裝區網自簽根憑證（#284）。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 用白話記錄平台限制、隱藏假設、技術取捨代價與未來可選方案，供使用者隨時據以下決定。

- `2026-12-20`｜極簡鐘系統字型差異｜為了零外部字型載入與離線秒開，改用 `system-ui` 600 字重，不同裝置（iPhone／Android／Windows）字形會略有不同，靠固定 SVG 數字中心防止換字跳動｜未來若追求完全一致字形，需評估內嵌授權字型與檔案體積。
- `2026-12-20`｜常亮與背景限制｜Wake Lock 視裝置與瀏覽器支援，鎖屏或切換 App 仍會暫停畫面，切回時直接讀當下 `Date` 顯示｜不模擬背景計時，僅在操作當下提示系統自動鎖定設定。
- `2026-12-20`｜雙快取與更新差異｜一般分頁與主畫面安裝版在同網域共用儲存，但 Service Worker 分成 `browser` 與 `manual` 兩套快取；瀏覽器每次重開自動查版，主畫面只在按「檢查更新並安裝」時更新｜單檔 `offline.html` 永不自動更新，需重新下載。
- `2026-12-20`｜儲存鍵保留與歷史封存限制｜為相容舊用戶保留 `webClock.*` 鍵名，且 `tools/history.mjs` 會以正則將 `localStorage.getItem/setItem/removeItem(` 轉為 `archive:webClock:vXXX:` 隔離；因此程式內**不可**使用 `localStorage.clear()` 或其他儲存 API／別名｜重設設定改採逐鍵 `removeItem`。
- `2026-12-20`｜iPhone 區網 HTTPS 測試｜Service Worker 與主畫面更新需裝置信任的 HTTPS；使用者不安裝自簽根憑證，因此本機遷移實驗僅留於 `.gitignore` 的 `tools/migration/`｜後續若續做需獨立受信任 HTTPS 測試網域。
- `2026-12-25`｜`style.css` 禁止 `url(` 與 `verify.mjs` 靜態契約｜`verify.mjs` 明確禁止 `style.css` 含 `@import`／`url(`、保留 `--wall:#000000`，且檢查 `#share` 按鈕與 `data-text="share"` 同標籤｜圖示維持內聯 SVG，分享按鈕採純文字高質感按鈕。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-20`｜九款縮圖與滑動順序（v005/v010）｜交替排列指針與數字，縮圖固定 `10:09`，鐘面與橫放直列縮圖皆支援左右滑動循環換款。
- `2026-12-20`｜歷史版本 B 方案（v012）｜展開才讀取 `history/index.json`，舊版以 `archive:webClock:vXXX:` 隔離偏好；`tools/publish.mjs` 發布前自動封存前次正式版。
- `2026-12-20`｜GoatCounter 統計（v008）｜僅在正式站 `/clock/`（與 `index.html`）頂層可見時送出固定路徑與標題，排除參數、預覽與離線單檔。
- `2026-12-21`｜專案更名為 `clock`（v017/v018）｜搬移至 `/clock/` 並保留 `webClock.*` 儲存鍵；`v018` 補回 `/webApps/` 連結。
- `2026-12-25`｜R042／R053／R034／R037 整合收齊（v019）｜頂部 `.version-meta` 並排 `#version` 與純文字 `by TaiOne`；說明底部 18 語系 `#moreApps` 精準白名單放行；「？」頂端 `#share` 分享鍵（純個人工具不加主頁按鈕）；18 語系 `usage` 改 3 段粗體；支援 `from=webApps` 優先走 `browser` 快取。
- `2026-12-25`｜R2 規範升級、UI 打磨與 CI（v020）｜補齊共用 CSS Design Tokens、全主要按鈕與縮圖 ≥ 44×44px、`@media (prefers-reduced-motion: reduce)`、Open Graph（`og:url`/`og:image` 置於 `web:head` 避免污染單檔）、`schemaVersion = '1'`、全域錯誤逃生列 `#errorBanner`、`popover="manual"` 非擠動 1.8s `#toast`、`?` 開說明快捷鍵、以及 `tools/smoke.mjs` + `.github/workflows/verify.yml`。

### 踩坑與解法（防重踩）
- `2026-12-20`｜iPhone 設定開關圓點偏下（v014）｜改以獨立 `.switch` 繪製 46×28px 底條與 22px 圓點，原生 input 透明覆蓋保留觸控與焦點。
- `2026-12-20`｜Chrome 快甩後短按無 click（v013）｜在 `main.onpointerup` 對觸控短按啟用一次並設 `suppressTap` 阻擋重複原生 click。
- `2026-12-20`｜同版快取漏存 `versions.js`（v016）｜`sw.js` `fetchHistoryScript()` 按需補回 HTTP 200 JS 至當前模式快取。
- `2026-12-20`｜減少動態模式停用翻頁（v005）｜改由 `requestAnimationFrame` 控制單片卡角度與陰影，保留 400ms 平面翻折（不受 CSS `prefers-reduced-motion` 影響）。
- `2026-12-25`｜`<dialog>` Top Layer 遮住 `position:fixed` Toast（v020）｜複製成功提示改用 `popover="manual"` 的 `#toast`，確保在開啟的說明視窗上仍可見且零擠動版面（僅失敗回退才展開 `#shareStatus` 供手動選取）。
- `2026-12-25`｜`?` 快捷鍵被 `e.shiftKey` 誤擋（v020）｜美式鍵盤輸入 `?` 需按 `Shift+/`，故 `?` 判斷須置於 `if (e.shiftKey) return;` 之前，並排除輸入框焦點。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

- `2026-12-26`｜v021 REVIEW.md Top 3 修繕｜夜間模式連同 `header` 與 `#faces` 一併調暗（hover/focus 恢復）並為亮底鐘面加微暖濾鏡；`#share` 非 `minimal` 時改帶 `?face=<active>`；不支援全螢幕時自動隱藏 `#expand`；Wake Lock 失效改以 Top Layer `showToast` 即時提醒一次；`minimal` 下 `#seconds` 改為 disabled 而非隱藏；補 `N`/`F` 快捷鍵。
