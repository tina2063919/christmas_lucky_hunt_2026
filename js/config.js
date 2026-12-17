/**
 * 網站設定
 * ------------------------------------------------------------
 * 資料存放在 GitHub 倉庫中的 data/db.json：
 * - 一般訪客：直接讀取網站上的 data/db.json（唯讀）
 * - 主辦人：連點頁首 logo 五下並輸入主辦人密碼，解開加密的 GitHub Token，
 *          之後的修改會透過 GitHub API 提交到倉庫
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

  /** 連點 logo 幾下開啟主辦人解鎖 */
  logoTapCount: 5,

  /** 取消打勾／刪除題目時的確認密碼（僅防手滑誤按，登入後才會顯示） */
  unlockPassword: '1225',

  /** 訪客模式下自動重新讀取資料的間隔（毫秒） */
  viewerRefreshMs: 60_000,

  timeZone: 'Asia/Taipei',
};
