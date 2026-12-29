# clock 專案規則

使用繁體中文（台灣）溝通。這是獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀[完整規則快照](docs/WEBAPP-RULES.md)並告知版本可能落後。

- 查閱 README.md、docs/HANDOFF.md、docs/KNOWLEDGE.md（**必先完整讀完第一層「願景／憲法／真人原話」與第二層「給人看的技術真相」，絕不擅改真人原話與憲法**）、docs/RIGHTS.md 和 Git 工作區。保留既有修改。說「`收尾`」時依共用庫標準收尾 SOP 一次完成交接、知識更新、未提交盤點、釋鎖與共通規範建議。新偏好依共用流程維護。
- 使用者要手機、平板都適用的極簡時鐘，像實體物件，易懂而安定。第一款「極簡」為無既有偏好時的預設，採純黑底與中性灰白（#B8B8B8）系統數字，數字置於固定等寬位置，直向上下排、橫向單行，固定不顯示秒數，不模仿實體機身。只顯示裝置當地時間，不顯示日期，鐘面下方不另放讀數。保留指針與數字的經典造型、橫直向、點一下收起控制項與直覺切換。全九款及啟動畫面固定純黑背景，鐘面兩側留白與橫放時的直列縮圖也能左右滑動循環換款，夜間模式仍可調暗鐘面。功能取捨以讀時優先。
- 鐘面與縮圖由 faces.js 管理，翻頁鐘以 requestAnimationFrame 控制卡片角度與陰影，減少動態模式採短程平面翻折。時間由當下的 Date 換算。預覽前先依 origin/main 準備下一版 version.js，發布沿用該版。修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs`，用 `node tools/preview.mjs 4404` 預覽。離線成品 offline.html 要一起提交。按階段本機存檔。
- 保留「？」歷史版本。依共用規範核對前次正式發布、固定單檔、版本隔離與排除清單。發布後驗證 history/index.json 及開啟和下載，勿將舊版各自登錄目錄。
- 收到明確「存檔並發布」才依共用流程發布。已確認公開發布到 peterkuo/clock，由 main 根目錄提供 https://peterkuo.github.io/clock/ 。每次核對目的地、授權與 Pages 設定，乾淨的 main 使用 `node tools/publish.mjs`，不可跳過版本更新。另行等待 Pages 部署並核對線上版號及離線檔。


維護「九款鐘面與切換」前、送驗與交付前，先讀 [知識庫第一層](docs/KNOWLEDGE.md) 的 `keep-clock` 及原決議。依 [驗收索引](tools/test-profile.json) 與前版獨立封存比對。缺件、衝突或改變真人取捨時，暫停相關自動改寫及放行，保留原始證據。 執行 `node --test tests/constitution.test.mjs`。指紋異動須核對前一份獨立封存與取代授權，不得為使測試通過而重建。
