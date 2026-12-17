# 🎄 Christmas Lucky Hunt 2026｜阿里山聖誕探險手札

2026/12/24 – 12/26 阿里山聖誕活動的**題庫與執行 Check List**，部署在 GitHub Pages：

**網址：<https://tina2063919.github.io/christmas_lucky_hunt_2026/>**

- **所有人**：可以瀏覽題庫和完成進度，也能用 30 秒計時器、隨機抽題、骰子試擲、複製任務卡文案、匯出報告。
- **主辦人**：登入後可以打勾、新增、編輯、刪除題目。修改會直接存回這個倉庫的 `data/db.json`。

## 功能

| 分頁 | 內容 |
| --- | --- |
| PART 01 道具採購與攜帶 | 依攜帶人篩選，備妥後打勾 |
| PART 02 Electronic Hunt | 4 大主題電子任務卡，一鍵複製可直接貼到 LINE 群組的文案 |
| PART 03 30 秒挑戰 | 30 秒倒數計時器、從未用過的題目隨機抽題 |
| PART 04 秘密任務 & 骰子 | 防暴雷遮罩、Lucky Dice 試擲、計分與抽獎規則 |

## 主辦人如何編輯

1. 到 GitHub 建立 [Fine-grained personal access token](https://github.com/settings/personal-access-tokens/new)：
   - **Repository access**：Only select repositories → 選 `christmas_lucky_hunt_2026`
   - **Permissions → Contents**：Read and write
2. 打開網站，點右上角「**主辦人登入**」，貼上 Token。
3. 登入後，每個區塊會出現「新增」按鈕，卡片右上角會出現 ✏️ 編輯和 🗑️ 刪除按鈕。

注意事項：
- 每次修改都會在倉庫產生一個 commit，所以 GitHub 上有完整的修改歷史，也可以還原。
- 主辦人自己的畫面會立刻更新。其他人的畫面要等 GitHub Pages 重新發布（約 1 分鐘），之後網頁會每分鐘自動重新讀取。
- 取消打勾或刪除題目時要輸入解鎖密碼（預設 `1225`，只在登入後顯示）。這個密碼只是用來防止誤按。
- Token 只存在你自己的瀏覽器裡。換一台裝置要重新登入；按「登出」會把 Token 從這台裝置移除。

也可以不登入網站，直接在 GitHub 上編輯 `data/db.json`。

> ⚠️ 這是公開倉庫，`data/db.json` 的內容（包含秘密任務）任何人都看得到。網頁上的「機密遮罩」只是避免現場有人不小心瞄到。

## 本機預覽

這是純靜態網站，用任何靜態伺服器開啟資料夾即可，例如：

```bash
python -m http.server 8000
```

然後打開 <http://localhost:8000>。不能直接雙擊 `index.html` 開啟，因為瀏覽器不允許從檔案載入 ES Module 和 JSON。

## 專案結構

```
├── index.html          # 頁面骨架
├── data/db.json        # 題庫與打勾紀錄（主辦人修改的就是這個檔案）
├── css/style.css       # 手札風格自訂樣式（郵戳、火漆、雙線邊框…）
└── js/
    ├── config.js       # 倉庫位置、解鎖密碼等設定
    ├── catalog.js      # 主題／難度／分數對照、各題庫欄位定義
    ├── app.js          # 進入點：初始化、渲染、事件分派（data-action）
    ├── github.js       # 讀取資料、以 GitHub API 儲存修改
    ├── data.js         # 修改動作（打勾、新增、編輯、刪除）與資料驗證
    ├── state.js        # 前端狀態
    ├── components.js   # 共用元件（打勾按鈕、篩選列…）
    ├── modals.js       # 密碼、編輯表單、登入視窗
    ├── tools.js        # 30 秒計時器、骰子
    ├── report.js       # 匯出報告
    └── views/          # 四個分頁各自的畫面
```

### 常見修改

- **修改解鎖密碼或倉庫位置**：編輯 `js/config.js`。
- **新增主題或難度**：修改 `js/catalog.js` 裡的 `THEMES`、`CHALLENGE_LEVELS`、`SECRET_LEVELS`。篩選按鈕和編輯表單會自動更新。
- **新增題目欄位**：在 `js/catalog.js` 的 `COLLECTIONS` 加入欄位定義，再到 `js/views/` 對應的檔案把它顯示出來。
- **修改規則說明**（計分、抽獎分配、骰子規則）：直接編輯 `index.html`。
