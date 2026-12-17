# 🎄 Christmas Lucky Hunt 2026｜阿里山聖誕探險手札

2026/12/24 – 12/26 阿里山聖誕活動的**題庫與執行 Check List**。主辦人和小幫手共用同一個網站，任何人打勾或修改題目，其他人的畫面都會立刻同步更新。

## 功能

| 分頁 | 內容 |
| --- | --- |
| PART 01 道具採購與攜帶 | 依攜帶人篩選，備妥後打勾 |
| PART 02 Electronic Hunt | 4 大主題電子任務卡，一鍵複製可直接貼到 LINE 群組的文案 |
| PART 03 30 秒挑戰 | 30 秒倒數計時器、從未用過的題目隨機抽題 |
| PART 04 秘密任務 & 骰子 | 防暴雷遮罩、Lucky Dice 試擲、計分與抽獎規則 |

**多人協作**
- **即時同步**：打勾、新增、編輯、刪除都會立刻推送給所有在線的人，頁首會顯示在線人數。
- **署名紀錄**：第一次開啟時要輸入暱稱；每個打勾都會記下時間（台灣時間）和勾選人。
- **題庫編輯**：每個區塊都有「新增」按鈕，每張卡片右上角有 ✏️ 編輯和 🗑️ 刪除。
- **密碼保護**：取消打勾和刪除題目需要輸入解鎖密碼（預設 `1225`，頁首有顯示，用來防止誤按）。
- **協作動態**：可查看最近 100 筆「誰在什麼時候改了什麼」。
- **匯出報告**：下載 `.txt` 進度報告，同時複製到剪貼簿。

## 本機啟動

需要 [Node.js](https://nodejs.org/) 18 以上版本。

```bash
npm install
npm start
```

開啟 <http://localhost:3000>。同一個 Wi‑Fi 下的其他人可以用 `http://<你的電腦 IP>:3000` 一起編輯。

## 設定（環境變數）

| 變數 | 預設值 | 說明 |
| --- | --- | --- |
| `PORT` | `3000` | 伺服器埠號 |
| `UNLOCK_PASSWORD` | `1225` | 取消打勾／刪除題目時要輸入的密碼 |
| `DATA_FILE` | `data/db.json` | 共享資料存放位置 |
| `TIME_ZONE` | `Asia/Taipei` | 打勾時間使用的時區 |

## 部署到網路上

這個網站是一般的 Node.js 服務，可以部署到 Render、Railway、Fly.io 或任何 VPS：

- **Build command**：`npm install`
- **Start command**：`npm start`

> ⚠️ 資料存在 `DATA_FILE` 指定的 JSON 檔。請替這個路徑掛上**持久化磁碟**（例如 Render 的 Persistent Disk、Railway 的 Volume），並把 `DATA_FILE` 設到磁碟內，否則服務重新部署或重啟後，打勾與編輯紀錄會被清空。

第一次啟動、還沒有資料檔時，會自動寫入 `server/seed.js` 裡的原始題庫。

## 專案結構

```
├── server/
│   ├── index.js        # Express 伺服器：REST API + Server-Sent Events 即時推送
│   ├── store.js        # JSON 檔資料存放、驗證、打勾與動態紀錄
│   └── seed.js         # 初始題庫內容
├── shared/
│   └── catalog.js      # 前後端共用：主題／難度／分數對照、各題庫欄位定義
├── public/
│   ├── index.html      # 頁面骨架
│   ├── css/style.css   # 手札風格自訂樣式（郵戳、火漆、雙線邊框…）
│   └── js/
│       ├── app.js      # 進入點：初始化、渲染、事件分派（data-action）
│       ├── api.js      # 呼叫 API、訂閱即時更新
│       ├── state.js    # 前端狀態
│       ├── components.js # 共用元件（打勾按鈕、篩選列…）
│       ├── modals.js   # 密碼、編輯表單、暱稱、動態紀錄視窗
│       ├── tools.js    # 30 秒計時器、骰子
│       ├── report.js   # 匯出報告
│       └── views/      # 四個分頁各自的畫面
└── data/               # 執行時產生的 db.json（不進版控）
```

### 常見修改

- **新增主題或難度**：修改 `shared/catalog.js` 裡的 `THEMES`、`CHALLENGE_LEVELS`、`SECRET_LEVELS`，前端篩選按鈕和編輯表單會自動更新。
- **新增題目欄位**：在 `shared/catalog.js` 的 `COLLECTIONS` 加入欄位定義（伺服器驗證與編輯表單共用），再到 `public/js/views/` 對應檔案把它顯示出來。
- **修改規則說明文字**（計分、抽獎分配、骰子規則）：直接編輯 `public/index.html`。

## API

| 方法 | 路徑 | 說明 |
| --- | --- | --- |
| `GET` | `/api/state` | 取得全部資料 |
| `GET` | `/api/events` | SSE 即時更新（`state`、`presence` 事件） |
| `POST` | `/api/checks/:id` | 打勾 `{ by }` |
| `DELETE` | `/api/checks/:id` | 取消打勾 `{ by, password }` |
| `POST` | `/api/collections/:collection` | 新增 `{ by, item }` |
| `PUT` | `/api/collections/:collection/:id` | 編輯 `{ by, item }` |
| `DELETE` | `/api/collections/:collection/:id` | 刪除 `{ by, password }` |

`collection` 可用的值：`props`、`electronic`、`challenges`、`secrets`。
