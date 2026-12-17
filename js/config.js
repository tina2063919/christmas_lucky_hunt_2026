/**
 * 網站設定
 * ------------------------------------------------------------
 * 開啟網站時會先要求登入，同一個登入視窗依密碼判斷身分：
 * - 玩家：密碼符合 playerAccounts → 只可預覽（我的任務、積分排行榜）
 * - 主辦人：密碼能解開加密的 GitHub Token → 可編輯，修改透過 GitHub API 提交到倉庫
 *
 * 若倉庫改名或搬到其他帳號，修改 owner / repo 即可。
 */
export const SITE_CONFIG = {
  owner: 'tina2063919',
  repo: 'christmas_lucky_hunt_2026',
  branch: 'main',
  dataPath: 'data/db.json',

  /**
   * 以主辦人密碼加密的 GitHub Token（明文不會出現在程式中）
   * 更換 Token 或密碼：用 tools/encrypt-token.html 產生新內容後貼上取代
   */
  encryptedToken: {
    iterations: 1000000,
    salt: 'rtYVTYqpH/bya0TvgBI0Qg==',
    iv: 'zlB2hxIfMabq6VOb',
    data: 'f0zTSB0OQFxYlRcmd5per2LHocV6EWuZBhKf6SIQVLmpW1+Rsvb69EphDIl2fTaLGmJoRJvJbHKiczIIB1KIadE8I8CGk9oe/X2mEo/2Tl+Z59/kSG4Jz3vFVYCNs3sQov94kQU2MUw+JUiROg==',
  },

  /**
   * 玩家帳號（只可預覽）：登入後只看得到「我的任務」與「積分排行榜」
   * - name：顯示名稱，需與 catalog.js 的 PLAYERS 名單一致
   * - passwordHash：密碼的 SHA-256（不存明文），可在瀏覽器 Console 執行下列指令產生：
   *   crypto.subtle.digest('SHA-256', new TextEncoder().encode('密碼'))
   *     .then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('')))
   */
  playerAccounts: [
    { name: '萊姆', passwordHash: 'dd745bd4519c28cc2132ecda8b8cc4b05abb98efa19aa808fad0304804c9a28c' },
    { name: '岳', passwordHash: 'b5d8a55fb763ff8e61c885c836cbfdb97f9699b2eadac509be2a9c38b62f8857' },
    { name: '慷', passwordHash: 'a6f766a88c0bb123f62b462bbd69d6b936b8649ddf6b3fa9738fe44fabe79422' },
    { name: '咖咖', passwordHash: '0af7d7158becc6d02dc41536107090e77195cf90c556cadb37866528cc94e8a9' },
    { name: '笨貓', passwordHash: '9e0e458de2e150f0b66ee59c473a578a5d51554bd0dccf15e25a89a13c628850' },
    { name: 'Rose', passwordHash: '8428b6c06c97baf6afe872c270bb5ca0fb32b0522cfcd14710d56747d375f61d' },
    { name: '11', passwordHash: '9e337f285d52d6145ee7ed9f2fea1eddd59e07309b598f06a864785265b40186' },
  ],

  /** 訪客模式下自動重新讀取資料的間隔（毫秒） */
  viewerRefreshMs: 60_000,

  timeZone: 'Asia/Taipei',
};
