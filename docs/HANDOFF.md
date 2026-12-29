# webClock 接手紀錄

## v023 · 九款鐘面與切換（定案追溯）

沿用已驗預覽版號，經使用者核准發布。窄螢幕九款均分，保留 44px 高度和橫向操作。見 [知識庫第一層](KNOWLEDGE.md) 的 `keep-clock` 與 [驗收範圍](../tools/test-profile.json)。相關修改先對照原例、邊界和恢復步驟。裝置能力另驗，索引不代表實機通過。


## v022 · R114 儲存鍵遷移（基準 v021 `70d9643`）

- **本輪重點（`v022`）**：`app.js` 儲存鍵前綴由 `webClock.*` 遷至 `clock.*`（同步更新 `tools/smoke.mjs` 斷言）；升版 `v022` 並重建 `offline.html`；`stability-lint` 達 0 error。`history/v*.html` 與 `tools/history.mjs` 既有封存前綴保留以通過 `tools/verify.mjs`。

## v021 · 評審團 REVIEW.md Top 3 與關鍵 Bug 修繕（2026-12-26）

- 基準與進度：自 `v020` 升級至 `v021`，依 `docs/REVIEW.md`（原評分 82）完成 Top 3 高槓桿修繕並重建 `offline.html`。
- 已完成修繕：
  1. **分享帶出當前鐘面（`app.js` `#share`）**：非預設 `minimal` 款式時分享 `https://peterkuo.github.io/clock/?face=<active>`，善用既有 `remember=false` 單次試看機制，不覆蓋對方本機偏好。
  2. **夜間模式全域調暗與白底鐘面色溫（`style.css` / `app.js`）**：`.dark` 模式下同步壓暗 `header` 與 `#faces`（`opacity: .35`，hover / `:focus-within` 回升至 `.85`），並將 `.dark #clock` 調為 `brightness(.52) contrast(1.06)`、高亮度白底鐘面（`oak`、`station`、`sunburst`、`lcd`）另套溫暖調暗 `brightness(.48) sepia(.16) contrast(1.05)`；同時微調 `minimal` `AM/PM` 字級至 `13px` 提升夜間可讀性。
  3. **主頁與狀態回饋收斂（`app.js` / `style.css`）**：若 `!document.fullscreenEnabled` 自動隱藏與點鐘面重複的 `#expand` 按鈕以釋放手機橫放頂欄空間；Wake Lock 遭系統拒絕或意外釋放時，除 `#options` 內 `#warning` 外同步以 `popover="manual"` 的 `showToast(t.warning)` 即時輕提醒一次；`minimal` 下的 `#seconds` 改為禁用呈現（`disabled` + `.disabled` 樣式）而非蒸發消失；並補齊桌面單鍵快捷鍵 `N`（夜間模式）與 `F`（全螢幕／專注）。
- 驗證結果：
  - `node tools/offline.mjs` 重建 `offline.html` 通過。
  - `node --test tools/verify.mjs`：**34/34 通過**（新增 `v021` 靜態契約測試）。
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs clock`：**PASS（0 error, 0 warn）**。
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs clock`：**PASS（5/5 gates）**。

## v020 · R2 規範升級、UI 打磨、CI 與封存 v019（2026-12-25）

- 基準與進度：自 `origin/main` `96a59d2`（`v019`）升級至 `v020`，並以 `node tools/history.mjs 96a59d232cf20b53c6c763050e2dee844a68e70f` 封存上一版 `history/v019.html` 與更新 `history/index.json`（保留 `v001–v019` 完整隔離歷史）。
- 已完成升級與 UI 打磨：
  1. **四層知識庫與收尾規則**：`docs/KNOWLEDGE.md` 升級為四層結構（保留願景、憲法與真人原話 → 給人看的技術真相與決策依據 → 核心決策與踩坑 → 近期收件區，壓縮 ≤ 150 行）；`AGENTS.md` 補齊第一／二層必讀與標準收尾 SOP 提醒。
  2. **防禦性前端（穩健性底線）**：`app.js` 保留既有 `webClock.*` 鍵名並新增 `schemaVersion = '1'` 與 `readJsonPref` 安全解析（嚴格僅接受合法 boolean／face／language，損毀值安全降級不白屏，且嚴禁 `localStorage.clear()` 以維持 `history.mjs` 隔離正則相容）；新增全域 `error` / `unhandledrejection` 逃生出口 `#errorBanner`（含 18 語系 `errorNotice`、`resetSettings`、`reloadPage`，逐鍵清除偏好並以 `location.replace(location.href)` 自救重載，相容 `verify.mjs` 不在 `offline.html` 混入更新重載邏輯）。
  3. **系列一致性與 UI/UX 打磨**：`style.css` 補齊共用 CSS Design Tokens（`--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`，保留 `--wall`/`--panel`）、補齊 `@media (prefers-reduced-motion: reduce)`（不影響翻頁鐘 JS `requestAnimationFrame` 400ms 平面翻折）、將窄螢幕與橫放手機 `#faces button` 最小觸控目標自 `40px`/`36px` 升至 `44px`、強化對話框頂邊高光與分隔層次、Hover/Active 微回饋、`select`/`#update`/`#offline` 細邊框與 `#offline small` 層次。
  4. **微互動契約、R053 分享打磨、Open Graph 與快捷鍵**：複製／分享成功改用 `popover="manual"` 浮動 `#toast`（約 1.8 秒自動淡出、Top Layer 不被 `<dialog>` 遮住、完全零擠動版面，失敗回退才展開 `#shareStatus` 供手動選取）；補齊 `?` 快捷鍵開關說明（置於 `e.shiftKey` 判斷之前並避開輸入框焦點）與 `#help` 提示 ` (?)`；`index.html` 補齊 `og:type`、`og:title`、`og:description`（`og:url`/`og:image` 置於 `<!-- web:head -->` 內以免污染 `offline.html`）。
  5. **GitHub Actions CI 與煙霧測試**：`tools/preview.mjs` 匯出 `isAllowedPreviewFile`；新增 `tools/smoke.mjs`（Silent-on-Pass，支援本機多視窗／觸控／儲存／R053／Toast／離線單檔與 `--url` 線上巡檢）與 `.github/workflows/verify.yml`。
- 驗證結果：
  - `node tools/offline.mjs` 重建 `offline.html` 通過；`node --check tools/smoke.mjs` 通過。
  - `node --test tools/verify.mjs`：**33/33 通過**（新增 R2 基準守衛測試）。
  - 無頭 Edge CDP 暫存煙霧測試（測完已刪）：`1280×800`、`390×844`、`320×568`、`844×390`、`667×375` 全數 0 水平溢位與全主要按鈕／縮圖 ≥ 44×44px；損毀 `localStorage` 降級與 `schemaVersion='1'` 寫入、切換鐘面與夜間模式重整還原、`?` 開說明與 `#share` 複製成功浮動 Toast 零擠動＋1.8s 自動淡出、`Esc` 關彈窗、18 語系 `320px` 說明視窗無溢位、`history/v019.html` 載入、`#errorBanner` 自救按鈕、`offline.html` `file://` 斷網、`?from=webApps&lang=zh-TW` 參數清理全數 PASS，0 `console.error` / 0 `pageerror` / 0 HTTP ≥ 400。
- 備註與待辦：
  - 本輪環境對 `https://peterkuo.github.io/clock/` 連線逾時（`curl` exit 28），發布後由 GitHub Actions `Post-deploy Pages smoke check` 與後續人工確認線上 `v020` 部署與實機驗收（iPhone／iPad Safari 與主畫面、Android Chrome、macOS 實鍵 `⌘S`）。
  - `webApps` 公開清單未在本對話修改（交由協調者統一批次同步）。
  - 本機 `tools/migration/` 仍由 `.gitignore` 隔離保留。

## v019 · 48h 規範檢查與修補（R042 / R053 / R034 / R037，2026-12-25）

- 基準與進度：遠端 `origin/main` 原為 `a7fa9ca`（`v018`）。本輪同版 `v019` 補齊 R042、R053、R034、R037 與 `320×568` 溢位修正，並將本機遷移實驗目錄 `tools/migration/` 加入 `.gitignore`（檔案仍完整留於本機，絕不隨 Pages 發布）且還原 `README.md` 指向未追蹤實驗頁的 2 行連結，使 `main` 工作區乾淨可供正式發布。
- 已完成修補並測試：
  1. **R042 頂部署名與說明底部連結**：`index.html` 將 `#version` 包入 `<span class="version-meta" dir="ltr"><small id="version"></small> <span class="author-credit">by TaiOne</span></span>`（`user-select: text`、不可點擊、無 `tabindex`）；`dialog#instructions footer` 新增 18 語系 `#moreApps` 連結指向 `https://peterkuo.github.io/webApps/`（另開分頁、`aria-label`、44px 觸控高）；`tools/history.mjs` 與 `tools/verify.mjs` 精準白名單放行單一 `#moreApps` 連結。
  2. **R053 分享按鈕**：`clock` 屬純個人即時桌鐘，依動機二分置於「？」說明頁頂端顯眼處（`#share`），不增加主頁按鈕；優先呼叫 `navigator.share` 分享乾淨正式網址 `https://peterkuo.github.io/clock/`，不支援時回退剪貼簿複製或可選取網址提示（18 語系）。
  3. **R034 使用說明分段與粗體**：將 18 語系 `usage` 改為 3 段主題短文搭配關鍵動作 `<strong>` 粗體（純 DOM 節點產生，無 `innerHTML`）。
  4. **R037 `from=webApps` 清單入口優先**：`sw.js` 與 `site.js` 辨識 `from=webApps` 強制走 `browser` 快取與瀏覽器更新說明、處理後移除內部參數，絕不覆寫個別安裝版 `manual` 快取。
  5. **窄螢幕水平溢位與文案／文件**：修補 `320×568` 5px 溢位（`main` 補 `grid-template-columns: minmax(0,1fr)` 及 `≤373px` 頁首微調）；更新 `docs/RIGHTS.md` 歷史版本範圍至 `v001–v017`；建立 [docs/KNOWLEDGE.md](KNOWLEDGE.md)。
- 驗證結果：
  - `node tools/offline.mjs` 重建 `offline.html` 通過。
  - `node --test tools/verify.mjs`：**32/32 通過**（涵蓋 R042、R053、R034、R037 與單一白名單拒絕異常連結）。
  - 無頭 Edge（Playwright 暫存腳本測完已刪）：`1280×800`、`390×844`、`320×568`、`844×390`、`667×375` 全數 0 水平溢位；`?from=webApps&lang=zh-TW` 正確移除 `from` 並保留 `lang`；18 語系 `?` 分享鍵／3 段粗體／`#moreApps` 均無溢位；`file://` 斷網單檔正常；0 `console.error`／`pageerror`／失敗請求。
- 共通規範提案：已立案 **R081**（id `2753`，低 Token 自動化驗收補列 `320×568` 防 R042 撐寬溢位）與 **R082**（id `2754`，跨對話派工回報檔路徑邊界），另實證支援 `note-paper` 的 **R045**（id `2717`）。
- 實機待測與後續：
  - 待實機驗收：iPhone／iPad Safari 與主畫面、Android 手機／平板 Chrome（頂端清晰度、安全區、真實觸控滑動、原生分享表單、常亮、更新與 `from=webApps` 行為）、macOS 實鍵 ⌘S、18 語系母語校對。
  - 本機 `tools/migration/`（下方 `#265`/`#275`/`#284` 紀錄）已由 `.gitignore` 隔離保留，待後續決定獨立 HTTPS 測試來源。

## D · iPhone 區網測試 #284

- 使用者已確認手機與電腦在同一私人區網。電腦端已核對 HTTPS、v016、舊入口、worker 與實驗檔隔離。尚未切換實驗版本，未取得 iPhone 離線啟動或更新證據。
- 使用者不在 iPhone 安裝根憑證。已停止此測試站並核對埠已關閉，清除本輪實驗身分及 QR。後續要用裝置既有信任的獨立 HTTPS 來源，保留同來源的兩條路徑。未修改系統信任、防火牆、DNS 或正式網站，未開公開隧道。

## 僅本機 B、C · 直接委託 #275

- 延續 #265 與回條 #267，所有實作保留在 [tools/migration](../tools/migration/README.md)。產品、一般預覽及歷史仍是 0412af4 的 v016，無封存或發布。實驗版號僅供模擬。
- B 在 Chrome、Windows WebKit 測試舊視窗與下載保護、回收、逐出後回退、缺少完整副本、同時更新、隱藏狀態及不完整部署。Chrome 另試 1 byte 配額與下載中整個程序關閉，復網後可重試。無完整副本且離線時只能提示重新連線，網站資料全清後偏好無法保證。R009 r2 核對本機 15 版，正式站待驗。
- C 見 [HTTPS 測試與清理](../tools/migration/HTTPS.md)。重啟後 Node 驗證信任鏈，Chrome 用單一測試公鑰驗證兩個 scope 和手動遷移。首次重啟遇到 Windows 暫存金鑰無法交給 Node，已修正並重測。Windows 將現有網路列為公用，已驗證拒絕區網模式，沒有手機連線或 QR。未更動任何信任、防火牆或 DNS。
- 主畫面、Safari、背景中斷、飛航及長期閒置仍待實機驗證，請依上方 D 紀錄選擇測試來源。

## 僅本機實驗 · 過渡版遷移（直接委託 #265）

- 產品與一般預覽仍為 v016（0412af4）。[實驗步驟與限制](../tools/migration/README.md) 僅適用獨立 loopback 來源。實驗版號不供發布，未變更產品入口、版本、快取、遠端、清單或歷史檔案。
- Chrome 與 Windows WebKit 以實際舊 worker 和乾淨環境模擬主畫面。按一次可從 v016 經 v017 到 v018 或 v050，凍結舊站後可更新到 v051。第一段中斷保留 v016，第二段失敗保留 v017，恢復後可手動重試。過渡 worker 先接管時能直接從 v016 升級。Chrome 另驗完整程序離線重啟。
- 尚待 iPhone 真機確認舊圖示、儲存隔離、長期未啟動和中斷。保留原路徑靜態服務、新站資產清單、快取容量及淘汰策略是正式遷移前的決策。未授權上線。

## v016 發布 · R005（批次 #230）

- 修正同版快取漏存 versions.js。載入時僅補回缺少的歷史腳本，離線缺檔顯示在地化提示，恢復連線後收合再展開即可重試。歷史索引與單檔仍按需連線取得。
- 瀏覽器與主畫面各自補回。Edge 隔離模擬一般分頁升級後，安裝模式仍維持 v016，手動更新才升級。29 項測試通過。另驗缺檔後斷網、重連及再次離線。
- 批次 #240 依使用者確認，沿用上述預覽版號提交、封存上一版並發布到 GitHub Pages。手機與平板實機待驗。

## v015 更新與下載說明

- 依開啟方式切換「？」內容。瀏覽器說明自動查版，主畫面版在更新按鈕後顯示手動操作說明和狀態。下載入口下方說明另存當前版本，不會更新主畫面。沒有 Service Worker 的頁面不提示手動按鈕，單檔只說明版本固定和如何取得新版。沿用原有快取和更新行為。
- 18 語系已在 Windows WebKit、Chrome 以 320 × 568 和 844 × 390 模擬檢查更新與下載分組、按鈕、語言切換和水平溢出，涵蓋瀏覽器、模擬主畫面、沒有 Service Worker 和離線單檔。手機實機仍待驗證。
- 以前一正式版 v014（6ad060c）封存歷史單檔。發布後同步 webApps 並刷新 Local，公開清單本身另有獨立的更新說明預覽，須與本次時鐘發布分開處理。

## v014 設定開關對齊

- iPhone 截圖顯示三個圓點偏下。原本依賴原生 checkbox 的自動高度，桌面 WebKit 無法重現。現在由獨立的裝飾元素繪製 46 × 28 px 底條，22 px 圓點上下留 3 px。原生 input 負責狀態、觸控和鍵盤，保留整列點按、焦點框及左右書寫方向。
- Node 28 項通過。Windows WebKit 和 Chrome 模擬手機與平板直橫向共八組尺寸，以截圖像素驗證三個開關開、關的圓心和直徑，測試點按、鍵盤及阿拉伯文方向。另驗證 Ctrl+S、18 語系開關尺寸、離線單檔，以及從 d3d9c9c 產生的 v013 歷史檔開啟、下載與偏好隔離。待 iPhone Safari 與主畫面實機確認。
- 僅發布開關修正。更新與下載說明另保留為本機預覽。已刷新本機清單，正式部署後核對公開目錄與本機各自的版本。

## v013 純黑背景與橫向切換

- 九款共用純黑背景和深色控制項，18 份安裝資訊的背景與主題色也使用黑色。極簡主鐘、冒號與縮圖改為 #B8B8B8，沿用系統字型、尺寸及日夜設定。未以 iPhone 實機校準亮度。
- 橫放時拇指常從圓鐘外起滑。app.js 從 main 接收手勢，排除工具列與橫排縮圖。鐘面及留白水平距離至少 24 CSS px，允許斜向。直列縮圖保留上下捲動，偏水平時才換款。放開只切換一次，左右皆循環。拖動超過 10 px 不觸發點選。Chrome 快甩後可能略過原生 click，觸控短按在 pointerup 啟用一次，阻擋後續重複點擊。
- Node 27 項通過。Windows WebKit、Chrome 模擬手機和平板四種尺寸直橫向，九款日夜模式共 144 組，驗證背景、亮度、顯示邊界、縮圖、18 語系、點按和方向鍵。Chrome 觸控模擬左右各九次循環、斜滑、從側欄起滑、連滑後短按、收合、直橫列原生捲動均通過。另驗證 Chrome Ctrl+S 內容一致、Chrome 斷網及 WebKit 阻擋 HTTP(S) 後開啟 v013、v012 本機單檔。iPhone 實機右拇指、螢幕邊緣系統手勢、與鎖定畫面的感知亮度仍待確認。
- 前一正式版為 v012（51e1102），已核對 GitHub Pages 部署，從該提交封存含原始授權、隔離偏好的單檔。Local 已登記，發布後執行共用 tools/public-directory.mjs，同步公開目錄再刷新 Local。未新增第三方素材或變更共用偏好。

## v012 歷史版本（B 方案）

- 「？」→「歷史版本」按需讀取 history/index.json。先列最近三個較舊版本，可展開全部。開啟另分頁並只傳語言，下載相同的固定 HTML。各版本儲存鍵分開，不替換目前頁面或安裝版本，不快取整套歷史檔。
- 發布前確認前次遠端提交對應成功發布的版本。tools/publish.mjs 在加版前以 tools/history.mjs 擷取該提交的 offline.html、版號與原始授權。首版空清單，往後只補缺版。回補前逐版核對推送或部署紀錄、授權及儲存方式。重大風險版列入 tools/blocked-versions.json，移除索引項目和對應檔案並驗證。
- 依 origin/main 的九筆推送紀錄核對版號與日期。v001 採實際發布的 ec8d600，略過較早的範本示範。以已部署的 v011（ade2ef0）為基礎，保留原生字型、配色、縮圖和 v009、v010 封存。補齊 v008 至 v001，發布工具自動保存 v011。v012 先列 v011、v010、v009，展開共十一版。
- Node 25 項通過。Edge 在 v011 本機驗證十個舊版 HTTP 路徑與斷網 file 單檔、18 語系 320px 清單、空清單與錯誤重試、v008、v009 和 v010 設定分離、清單和問號下載、Ctrl+S、一般瀏覽器離線快取。已模擬主畫面與一般瀏覽器快取，尚待 iPhone、iPad、Android 實機和 macOS ⌘S。共用規範與範本見 webapp-kit 2b2cc69。發布後核對 Pages、歷史選單、公開目錄與 Local 清單。新增歷史檔後刷新 Local 才能從區網清單開啟。

## v011 極簡鐘系統字型

- 依使用者指定，第一款與縮圖改以 iPhone 鎖定畫面為設計參考。使用 system-ui 系統數字、600 字重及黑底白字，未嵌入 Apple 字型。字重和配色是對黑底的視覺近似，各裝置顯示自己的系統字形。夜間沿用亮度調整。保持原本單行、上下兩行切換與 10:09 縮圖。
- SVG 文字依每個數字的固定中心放置，即使系統沒有等寬數字，也能在換字時保持位置不變。冒號為兩個圓點，避免系統字型的符號形狀和高度不同。
- Node 22 項通過。Windows 上 WebKit 模擬 iPhone、iPad，Chrome 模擬 Android 手機、平板，檢查日夜、直橫向、固定字位、12 小時制、縮圖與偏好保留。桌面 Chrome 測 18 語系、方向鍵、滑動與 Ctrl+S。兩引擎斷網測 file://，另核對 v010 封存版下載及偏好隔離。仍待 iPhone 實機核對系統字形和實際觀感。歷史選單於 v012 發布。

## v010 鐘面縮圖

- 九款縮圖共用 app.js 的 thumbnailTime，固定為 10:09，保留原有指針秒位。極簡縮圖與主鐘共用方向判斷。直向上排 10、下排 09，橫向單行 10:09，未選取時也隨方向改變。主鐘繼續讀取裝置時間。
- 22 項 Node 測試通過。WebKit 模擬 iPhone、iPad，Chrome 模擬 Android 手機、平板及桌面，檢查九款縮圖、旋轉往返及在其他鐘面旋轉。主鐘從 12:34 到 12:35 時縮圖維持 10:09。另測離線單檔與 Chrome Ctrl+S。實機觸控與頂端清晰度仍待驗證。
- 發布前從正式提交 89b0d51 產生 v009 的隔離歷史單檔，核對下載、儲存隔離和離線開啟。此次未納入其他開發中的版本選單。

## v009 極簡數字鐘

- 新使用者預設第一款「極簡」，保留既有 webClock.face 選擇。可用 ?face=minimal 直接試看，不改既有偏好。手機、平板為主，電腦視窗也依直橫向切換。固定純黑底，數字亮度以 v013 為準，直向上時下分，橫向固定冒號。點一下收起或顯示工具，左右滑動換款。調整九款縮圖間距，小尺寸仍可捲動。
- 極簡鐘不擬物。faces.js 的 makeMinimal 與 minimalLayout 使用原創 SVG 等寬字形及固定座標，避免字型下載與換字跳動。12 小時制保留 AM／PM。這款每分鐘更新，隱藏秒數選項，其他鐘面沿用原本秒數偏好。
- Node 22 項通過。WebKit 模擬 iPhone、iPad，Chrome 模擬 Android 手機、平板，逐一測試旋轉、穩定性、日夜、點選、12 小時制與九款切換。桌面 Chrome 驗證全寬、半寬、窄視窗、滑動、方向鍵、18 語系、Ctrl+S 下載一致。兩引擎測 file:// 阻擋網路、模擬安全區與直橫向。實機頂部清晰度、主畫面安裝和真實觸控仍待驗證。
- 發布時以 v008 已快取的瀏覽器及模擬獨立視窗檢查升級，再同步兩份清單。正式站的測試瀏覽須攔截統計，避免製造假流量。

## v008 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 /webClock/ 及其 index.html。線上頂層頁面可見時只計一次，僅傳固定路徑、固定標題及隨機防快取值。不載入第三方統計腳本。此設定取代先前統計相關紀錄，搜尋驗證維持原狀。
- 執行 node --test tools/verify.mjs 檢查私人參數隔離及離線、預覽、其他路徑不計數。發布時另核對正式請求，後台收件須獨立確認。

## 瀏覽器與獨立安裝版分開更新（v007）

- 前一版為 v006。共用範本與本專案先行試作，首次連網建立快取，受控導覽先判斷開啟方式，再向相應快取取用整版。暫時的啟動參數在讀取使用者偏好前移除，保留語言、鐘面及原啟動網址。啟用新 Worker 前開啟的老分頁可能仍需再開啟一次。
- 一般分頁每次開啟或重載自動查版。安裝版沿用 manual 快取，只從問號按鈕更新。單檔不連網。Node 20 項通過。Edge 隔離環境以歷史 v001 與記憶體模擬版本，驗證瀏覽器升級而安裝版保留舊版、手動更新、下載中斷、斷網重開、復線與語言及鐘面參數。模擬版號僅供本機測試。
- 實機待測 iPhone Safari 與主畫面交替啟動、安裝及斷網，再依序測 iPad、Android 手機和平板。模擬無法證實實機主畫面行為。

## v006 翻頁紀錄

- 已發布 v006，分支 main。使用者希望桌面 Chrome 的翻頁感更明顯。調慢起翻，保留加速落下及一次輕微回彈。以同一角度帶動卡片和外緣，在卡面接近水平時仍能看到厚度。各對卡片的透視中心朝內側，依四位、六位與秒卡大小調整景深，減少相互遮擋。翻頁鐘數字由左到右排列，確保每對卡片的位置一致。只改變動數字，沒有新增設定。
- Node 測試 19 項通過。桌面 Chrome 159 獨立環境在 1440 × 900 逐幀量測，秒卡傾角至少 60 度的可見區間從約 117～133 毫秒延長至約 217 毫秒，鐘體與鉸鏈固定。核對同一進位畫面、關秒後 12 小時制中午進位、減少動態及 Ctrl+S 下載內容。WebKit、Edge 手機和平板模擬確認午夜六位進位、直橫向、切換中斷和關秒。Chrome、WebKit、Edge 阻擋網路後可從離線 HTML 翻頁。尚待實機觀察流暢度及操作手感。發布時驗證正式站、手動更新及共用目錄。

## v005 翻頁紀錄

- v005，分支 main。v004 的程式和 CSS 在系統偏好減少動態時都會停用翻頁，WebKit 與 Edge 均可重現。改為只在翻動時用 requestAnimationFrame 控制同一片卡的角度、正反面與陰影，同秒重繪保留進度。縮圖及滑動順序對調翻頁與羅馬，八款交替排列指針與數字。
- Node 測試 19 項通過。WebKit 26.5、Edge 159 手機模擬逐幀驗證一般及減少動態模式均有上、下兩段，鐘體、數字格與鉸鏈固定。驗證午夜六卡、關秒單分鐘進位、切換中斷、手機與平板直橫向點選、阻擋網路後 file:// 翻頁。WebKit 初始模擬螢幕與視窗方向不一致時曾出現錯位，兩者對齊後重測通過。尚待 iPhone Safari 實機確認兩種動態偏好及旋轉畫面。v005 已驗證正式站手動更新與共用目錄。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v004，沿用 https://peterkuo.github.io/webClock/ 的 main 根目錄部署。

## 舊版手動更新與頂端檢查

本次列入 [webApps](https://peterkuo.github.io/webApps/) 公開目錄，README 加入回程連結。自 v007 起，一般瀏覽器於開啟時查版，安裝版則從問號內按「檢查更新並安裝」。

Edge 模擬手機、平板直橫向與安全區，測過重開、復線不換版、更新失敗保留原版，以及安裝後斷網重開。仍需在 iPhone、iPad 的 Safari 和主畫面實測頂端清晰度及工具列伸縮，Android 手機和平板 Chrome 亦待實機確認。

2026-12-19。獨立 Git，main，首次發布版本 v001。先讀 AGENTS.md、README.md、docs/RIGHTS.md，核對 git status -sb 與 git log -5 --oneline。

## 共用測試清單

webClock 已登記在 webapp-kit 的 webApps.html，和其他 App 共用一份清單。公開版另列在 https://peterkuo.github.io/webApps/ 。測試或發布後在共用庫執行 `node tools/catalog.mjs --refresh`。手機掃清單的 QR Code 後點 webClock 的 Local 或 GitHub 連結，區網位址只留在本機。

## 使用情境與決策

- 使用者指定沿用 webapp-kit，為手機和平板做像實物的簡約時鐘，提供多款經典造型。以共用庫 new.mjs 建立，安裝版沿用手動更新規範。
- 2026-12-18 已將跨專案偏好寫入 webapp-kit 並同步本專案的規則快照。瀏覽器和主畫面版都要盡量滿版，鐘面保留原比例，版本號與操作按鈕須避開 iPhone 頂端可能模糊的區域。直接按 Ctrl+S 或 ⌘S 可另存離線 HTML 單檔，問號內也要有下載入口。另已納入實物感與操作穩定性，讓動作可預測、使用時有安全感。驗收翻頁鐘時要觀察進位全程，卡片繞固定支點翻動，鐘體與操作按鈕應保持穩定，避免畫面抖動。
- TaiOne 商標已查核過，沿用 docs/RIGHTS.md 既有紀錄，後續不再重複查核。本次 v002 依文件及快照基準更新遞增版本，鐘面與操作未改。發布前重建單檔，16 項測試通過。網站和主畫面使用者可在說明內手動更新。
- 使用者要求極簡、去掉日期、增加代表款並指定紅色 LED。現有極簡、木框、紅色七段 LED、放射鐘、輝光管、車站、翻頁、羅馬及液晶。預設極簡、24 小時，其他款式預設顯示秒數或秒針。移除日期設定、重複讀數及縮圖文字，保留 18 語系的無障礙名稱。舊的 calendar 偏好不再使用。點縮圖或橫滑換款，輕點時鐘收起或叫回控制項。常亮預設關，月亮切換明暗。全螢幕 API 不可用時保留收起控制項的模式。
- 九款日夜均使用純黑背景，applyTheme 只負責夜間調暗與按鈕狀態。
- 用 ?face=led、?face=sunburst、?face=nixie 可直接試看新款，手動換款時移除參數並記憶新款。關閉秒數時輝光管會從六管改成四管。
- 只顯示裝置當地時間。沒有鬧鐘或網路校時。翻頁款以中央鉸鏈分成上下兩片。時分翻落約 900 毫秒，秒卡約 800 毫秒。關閉秒數只保留時分。減少動態時用 400 毫秒平面翻折，省略透視、動態遮光與回彈。切回頁面或跳時直接顯示目前時間。

## 結構與操作

- index.html、style.css 管理版面與原生對話框。faces.js 以 Canvas 分層畫固定外殼和讀數。翻頁款用 makeFlipBoard 管理常駐數字與變動中的葉片，style.css 以透視和陰影表現正反兩面，縮圖仍為靜態。輝光管用玻璃封口、支架、疊放電極、橘色放電光與前方蜂巢網，較小的畫布省略密網以免干擾。紅色 LED 用同一批筆段分層畫紅暈及亮芯。app.js 按裝置時間對齊秒或分鐘，分頁恢復時重新讀取。設定存在 webClock.*，儲存失敗仍可使用。locales.js 有 18 語系。網址、手動選擇、首選語言、英文依序決定顯示語言。
- version.js 供畫面及查版使用。sw.js 以網站範圍區分 browser 與 manual 快取。新增資源時同步核對 sw.js、tools/preview.mjs 與單檔建置。主畫面圖示由 node tools/icons.mjs 重建。
- 在根目錄執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`、`node tools/preview.mjs 4404`。單獨預覽用 http://127.0.0.1:4404/ ，共用清單的 Local 連結由清單服務直接提供。同版本反覆開發可改用新連接埠避免舊快取。download.js 的快捷鍵與問號連結下載 offline.html 為 webClock.html。保留單檔與 MIT 全文，勿手改成品。

## 驗證

- Node 24.20.0，16 項測試通過，包含 19 個入口的網址、網站地圖、語言、單檔一致性、快捷鍵、快取資源、換日、指針角度、八款翻譯、七段顯示與輝光管佈局、無日期及快取升級範圍模擬。
- Windows 無頭 Edge 159.0.4402.55，使用 Playwright 臨時驗收。模擬 320×568、360×800、390×844、768×1024、800×1280、1024×1366 等尺寸及橫向。檢查控制項範圍、重疊與溢出，另於 320×568 和 568×320 切換 18 語系和對話框。另驗證小螢幕八款皆可點選、縮圖捲動、網址直達與回復原偏好。測了觸控模擬點擊、拖曳、方向鍵、全螢幕、收起與恢復、夜間偏好、常亮 API 缺失警告、自動語言不支援、網址覆寫、手動選擇、重載、切回自動與阿拉伯文方向。
- 模擬跨年午夜、中午及跳時。重做翻頁後驗證實際 CSS 旋轉、進位時六卡同翻、關秒只翻變動的分鐘卡、換款中斷與減少動態。三款更新鐘面分別於六種尺寸及其橫向做 36 組範圍檢查。檢視了輝光管及 LED 的日夜、四位與六位畫面。Ctrl+S、Meta+S 模擬及點選下載位元組一致。將下載檔單獨置於空目錄，在新瀏覽器環境斷網以 file:// 開啟，確認無外部請求，換款、切換語言、重載與授權正常。另測 Service Worker 離線重開與恢復連線。
- 純黑背景更新後，Edge 在 360×800、390×844、768×1024、800×1280 與橫向檢查三款日夜背景及亮度共 48 組，另五款切回日夜背景 10 組，均通過。已查驗直達、收起控制項、重載和下載單檔後斷網開啟的背景。
- 在獨立 Edge 測試環境模擬 v001 → v002，驗證無新版、重開及離線復線不換版、下載中斷保留原版、手動更新成功和翻頁鐘背景。離開說明時延後重載以 Node 測試驗證。這項模擬只在本機執行。
- 尚待實機驗收 iPhone、iPad 的 Safari 和 Android 手機、平板的 Chrome，分別查瀏覽器與主畫面啟動、直橫向安全區、iPhone 頂部模糊與工具列伸縮、真實觸控、螢幕常亮、鎖定與恢復、離線冷啟動與版本升級。另待 macOS 實鍵 ⌘S 及各語系母語校對。

## 發布

使用者已確認公開建立 [peterkuo/webClock](https://github.com/peterkuo/webClock)，從 main 根目錄發布到 [webClock](https://peterkuo.github.io/webClock/)。英文 About、Website 和 README 已設定。用乾淨的 main 執行 `node tools/publish.mjs`，以 GitHub Pages 部署紀錄核對提交、畫面版號及 offline.html。發布後以正式網址提供 QR Code。

自動入口及 18 語系共 19 個網址，見 sitemap.xml 與 index.html。統計沿用 v008 的設定，未查驗 Search Console 或索引狀態。名稱與授權查核見 [RIGHTS.md](RIGHTS.md)。

## v017 · 直接更名

- webClock 移至 [clock](https://peterkuo.github.io/clock/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。
