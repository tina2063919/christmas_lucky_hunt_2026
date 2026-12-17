/**
 * 網站設定
 * ------------------------------------------------------------
 * 資料存放在 GitHub 倉庫中的 data/db.json：
 * - 一般訪客：直接讀取網站上的 data/db.json（唯讀）
 * - 主辦人：以 GitHub Token 登入後，修改會透過 GitHub API 提交到倉庫
 *
 * 若倉庫改名或搬到其他帳號，修改 owner / repo 即可。
 */
export const SITE_CONFIG = {
  owner: 'tina2063919',
  repo: 'christmas_lucky_hunt_2026',
  branch: 'main',
  dataPath: 'data/db.json',

  /** 取消打勾／刪除題目時的確認密碼（僅防手滑誤按，登入後才會顯示） */
  unlockPassword: '1225',

  /** 訪客模式下自動重新讀取資料的間隔（毫秒） */
  viewerRefreshMs: 60_000,

  timeZone: 'Asia/Taipei',
};
