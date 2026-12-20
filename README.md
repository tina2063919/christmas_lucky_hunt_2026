# 🎄 Christmas Lucky Hunt 2026｜阿里山聖誕探險手札

2026/12/24 – 12/26 阿里山聖誕活動的**題庫與執行 Check List**，部署在 GitHub Pages：

**網址：<https://tina2063919.github.io/christmas_lucky_hunt_2026/>**

開啟網站時會先跳出登入視窗，登入前看不到任何內容。同一個視窗依密碼決定身分：

- **玩家（只可預覽）**：輸入玩家密碼。登入後只看得到「我的任務」（Electronic Hunt 全部任務、主辦人發給自己的秘密任務、自己的分數與排名）、「我的獎品」（主辦人分發給自己的一番賞獎品）和「積分排行榜」，看不到匯出報告與其他分頁。目前帳號：岳、笨貓、慷、咖咖、Rose、11、Amber。
  - 收到新的秘密任務時會跳出手機通知：在「我的任務」按「開啟手機通知」。網站要開著才收得到（切到背景可以），完全關掉就收不到。iPhone 需先用 Safari「分享」→「加入主畫面」，再從主畫面圖示開啟（iOS 16.4 以上）。
- **主辦人**：輸入主辦人密碼後，可以打勾、新增、編輯、刪除題目，以及登記骰子成績，也能用 30 秒計時器、隨機抽題、骰子試擲、複製任務卡文案、匯出報告。修改會直接存回這個倉庫的 `data/db.json`。

## 功能

| 分頁 | 內容 |
| --- | --- |
| PART 01 道具採購與攜帶 | 依攜帶人篩選，備妥後打勾 |
| PART 02 Electronic Hunt | 4 大主題電子任務卡，一鍵複製可直接貼到 LINE 群組的文案 |
| PART 03 30 秒挑戰 | 30 秒倒數計時器、從未用過的題目隨機抽題 |
| PART 04 秘密任務 & 骰子 | 防暴雷遮罩、Lucky Dice 試擲與玩家擲骰成績、計分與抽獎規則 |
| PART 05 積分排行榜 | 依打勾時選擇的完成者，累計每位玩家目前的分數與完成任務明細 |
| PART 06 一番賞抽獎 | 選擇輪到誰抽，點密封籤紙放大後往右滑或按「一鍵撕開」揭曉；抽數依排行榜名次（第 1 名 4 抽、第 2 名 3 抽、第 3–4 名 2 抽、其餘 1 抽） |
| PART 07 獎品分發管理 | 把抽出的獎品分發給玩家帳號（預設給抽獎人，可改發）、調整額外抽數、編輯獎品清單、洗牌與重置 |
| 我的獎品（玩家） | 主辦人分發給自己的獎品；收到新獎品時會跳出通知（同秘密任務） |

## 主辦人如何編輯

1. 打開網站，在登入視窗輸入主辦人密碼。
3. 每個區塊會出現「新增」按鈕，卡片右上角會出現 ✏️ 編輯和 🗑️ 刪除，項目也可以打勾。
   打勾 Electronic Hunt、30 秒挑戰時，會跳出完成者選單，選定的玩家會得到該題分數，並計入積分排行榜。沒人完成可以選「無人得分」。
   - Electronic Hunt 可以選多位玩家，**依有效回報的先後順序點選**：每位都得關卡基本分，第 1、2、3 位另加 3、2、1 分。
   - 打勾後，完成者旁邊的 👤 按鈕可以修改完成者（例如之後又有人回報），打勾時間不會變。
   - 秘密任務分成兩步：先按「標記發放」選擇發給哪位玩家，任務達成後再按「標記完成」，分數自動算給拿到任務的玩家。發放對象可以修改或取消。
   - Lucky Dice：在 PART 04 的「玩家擲骰成績」選好每位玩家三次的點數，按「儲存」，就會計入排行榜（三同點自動 +5 分）。
   - 一番賞：在 PART 06 選好輪到誰抽再撕籤，結果會存到 `data/db.json`。撕開後獎品還不會出現在玩家的「我的獎品」，要到 PART 07 按「分發給 ○○」（或 👤 改發給其他人）才會出現。撕錯籤可以用「退回籤池」還原。活動開始前建議按一次「洗牌未開封的籤」或「重置全部開獎紀錄」重新洗牌。
4. 用完按右上角「登出」。沒登出的話，這台裝置下次打開會直接是主辦人模式（玩家也一樣）。

運作方式：
- GitHub Token 用主辦人密碼加密後存在 `js/config.js`，程式裡沒有 Token 明文。輸入正確密碼才能在瀏覽器中解開，再用它把修改存回 `data/db.json`。
- 每次修改都會在倉庫產生一個 commit，所以 GitHub 上有完整的修改歷史，也可以還原。
- 主辦人自己的畫面會立刻更新。其他人的畫面要等 GitHub Pages 重新發布（約 1 分鐘），之後網頁會每分鐘自動重新讀取。
- 取消打勾或刪除題目前會跳出確認視窗，避免誤按。

### 更換 Token 或主辦人密碼

1. 打開網站上的 `tools/encrypt-token.html`（例如 <https://tina2063919.github.io/christmas_lucky_hunt_2026/tools/encrypt-token.html>），輸入新的 Token 和密碼。這個頁面不會載入任何外部程式碼，所有運算都在你的瀏覽器裡完成。
2. 把產生的內容貼到 `js/config.js`，取代原本的 `encryptedToken`，然後 commit 並 push。

Token 請用 [Fine-grained personal access token](https://github.com/settings/personal-access-tokens/new)：Repository access 只選這個倉庫，Permissions 只開 **Contents: Read and write**，並設定到期日。

> ⚠️ 安全提醒
> - 加密內容是公開的，安全性完全取決於主辦人密碼。短密碼（例如 4 位數字）很容易被電腦逐一試出，請使用 12 字以上的密碼。
> - 這是公開倉庫，`data/db.json` 的內容（包含秘密任務、一番賞每張籤對應的獎品）任何人都看得到。網頁上的「機密遮罩」只是避免現場有人不小心瞄到。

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
    ├── config.js       # 倉庫位置、加密 Token 等設定
    ├── crypto.js       # Token 加解密（PBKDF2 + AES-GCM）
    ├── player.js       # 玩家登入（只可預覽）
    ├── notify.js       # 新秘密任務的手機通知
    ├── catalog.js      # 主題／難度／分數對照、各題庫欄位定義
    ├── app.js          # 進入點：初始化、渲染、事件分派（data-action）
    ├── github.js       # 讀取資料、以 GitHub API 儲存修改
    ├── data.js         # 修改動作（打勾、新增、編輯、刪除）與資料驗證
    ├── state.js        # 前端狀態
    ├── components.js   # 共用元件（打勾按鈕、篩選列…）
    ├── modals.js       # 確認、編輯表單、完成者選單、主辦人解鎖視窗
    ├── tools.js        # 30 秒計時器、骰子
    ├── report.js       # 匯出報告
    └── views/          # 各分頁的畫面（scoreboard.js 積分排行榜、dice.js 擲骰成績、mytasks.js 玩家的我的任務、
                        #   kuji.js 一番賞抽獎、kujiadmin.js 獎品分發管理、myprizes.js 玩家的我的獎品）
tools/encrypt-token.html  # 產生加密 Token 的工具頁
sw.js、manifest.webmanifest、icons/  # 手機通知與「加入主畫面」
```

### 常見修改

- **修改任何 JS / CSS 之後**：把 `index.html` 裡所有的 `v=…` 版本號換成新的值（例如 `v=20261218-1`）再推送。GitHub Pages 會讓瀏覽器快取檔案 10 分鐘，沒換版本號的話，有人可能會拿到新頁面配舊程式，導致按鈕沒反應。新增 JS 檔案時，也要加進 `index.html` 的 importmap。

- **修改倉庫位置**：編輯 `js/config.js`。
- **修改玩家名單**：編輯 `js/catalog.js` 裡的 `PLAYERS`。
- **新增玩家登入帳號**：在 `js/config.js` 的 `playerAccounts` 加一筆 `{ name, passwordHash }`。`name` 要和 `PLAYERS` 裡的名字一樣，`passwordHash` 是密碼的 SHA-256，產生方式寫在 `config.js` 的註解裡。玩家密碼只是畫面上的區隔，`data/db.json` 本身仍是公開的。
- **修改一番賞抽數**：`js/catalog.js` 的 `KUJI_DRAWS_BY_RANK`（依名次）；個別玩家的額外抽數在 PART 07 用 −／＋ 調整。獎等樣式在 `KUJI_TIERS`。
- **修改計分規則**：Electronic Hunt 順位加分是 `js/catalog.js` 的 `ELECTRONIC_RANK_POINTS`，骰子三同點加分是 `DICE_TRIPLE_BONUS`。
- **新增主題或難度**：修改 `js/catalog.js` 裡的 `THEMES`、`CHALLENGE_LEVELS`、`SECRET_LEVELS`。篩選按鈕和編輯表單會自動更新。
- **新增題目欄位**：在 `js/catalog.js` 的 `COLLECTIONS` 加入欄位定義，再到 `js/views/` 對應的檔案把它顯示出來。
- **修改規則說明**（計分、抽獎分配、骰子規則）：直接編輯 `index.html`。
