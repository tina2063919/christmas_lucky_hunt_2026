# 🎄 Christmas Lucky Hunt 2026｜阿里山聖誕探險手札

2026/12/24 – 12/26 阿里山聖誕活動的任務、計分與抽獎網站。

**網址：<https://tina2063919.github.io/christmas_lucky_hunt_2026/>**

## 使用身分

登入後才看得到內容，依密碼區分身分：

- **玩家**：查看自己的任務、獎品與積分排行榜，並用手機撕一番賞籤紙。
- **主辦人**：管理題目、發放任務、登記成績、調配分數與分發獎品。

## 主要功能

- **任務**：電子狩獵、30 秒挑戰、秘密任務
- **計分**：幸運骰子、分數調配、積分排行榜
- **獎品**：一番賞抽獎與獎品分發
- **其他**：道具清單、匯出報告、新任務與新獎品通知

## 技術

以 HTML、CSS、JavaScript 寫成的純靜態網站，部署在 GitHub Pages。資料存在 `data/db.json`，網站透過 GitHub API 寫入，每次修改都會留下 commit 紀錄。

| 路徑 | 內容 |
| --- | --- |
| `index.html` | 頁面骨架與規則說明 |
| `js/` | 程式；設定在 `config.js`，玩家名單與計分常數在 `catalog.js` |
| `css/` | 樣式 |
| `data/db.json` | 題庫與活動紀錄 |
| `tools/encrypt-token.html` | 產生加密 Token 的工具頁 |

## 維護注意

- 修改 JS 或 CSS 後，要更新 `index.html` 裡所有的 `v=…` 版本號，避免瀏覽器使用舊快取。
- 這是公開倉庫，`data/db.json` 的內容任何人都看得到，請勿放入敏感資料。
- 更換 Token 時，用工具頁重新加密，再貼到 `js/config.js`。Token 只開放這個倉庫的 Contents 讀寫權限，並設定到期日；活動結束後請到 GitHub 刪除玩家抽獎 Token。
