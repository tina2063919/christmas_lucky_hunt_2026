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
    { name: '岳', passwordHash: 'b5d8a55fb763ff8e61c885c836cbfdb97f9699b2eadac509be2a9c38b62f8857' },
    { name: '慷', passwordHash: 'a6f766a88c0bb123f62b462bbd69d6b936b8649ddf6b3fa9738fe44fabe79422' },
    { name: '咖咖', passwordHash: '0af7d7158becc6d02dc41536107090e77195cf90c556cadb37866528cc94e8a9' },
    { name: '笨貓', passwordHash: '9e0e458de2e150f0b66ee59c473a578a5d51554bd0dccf15e25a89a13c628850' },
    { name: 'Rose', passwordHash: '8428b6c06c97baf6afe872c270bb5ca0fb32b0522cfcd14710d56747d375f61d' },
    { name: '11', passwordHash: '9e337f285d52d6145ee7ed9f2fea1eddd59e07309b598f06a864785265b40186' },
    { name: 'Amber', passwordHash: '36ab771eba23f49d7ae43af88c601f3de8fccb201250906a4085444ae765f2db' },
  ],

  /**
   * 玩家抽一番賞用的寫入 Token：玩家名稱 → 以該玩家登入密碼加密的 GitHub Token（格式同 encryptedToken）
   * 有設定的玩家登入後可以自己撕籤；沒有設定的玩家只能看籤紙板。
   * 用 tools/encrypt-token.html 下方的「玩家抽獎 Token」一次產生全部玩家的內容，貼上取代這一段。
   * ⚠️ 玩家密碼只有 4 碼生日，有心人可以試出密碼拿到倉庫寫入權限：請另外建立一組只授權此倉庫的 Token，
   *    並把到期日設在活動結束後，活動結束後到 GitHub 刪除這組 Token。
   */
  playerTokens: {
    '岳': { iterations: 300000, salt: 'qmBmawyYlzij1YYmwPtTHA==', iv: 'xrpgALyMFEed4c9r', data: 'IDXXUSdPc8GEeXbR8weY6yrUYGCY7wAYr6oN43JU9dtA093Yy1JJaYkMw2SVHl6Vp3I8XJihPjVPT8/nBQf/GuCnnTSZ5pPxuwSsI+tGUvbdallUNXMBH5ieFy7D7VKdkihl8R4DuSOxXA+NfA==' },
    '慷': { iterations: 300000, salt: '75xJN5dkI8VL3eaBL/0qhA==', iv: 'hykdaIPVmh5jWz1/', data: '0t89n+DETz9SAQhkAmDe/JvBNSj7H2fUuZo2eTh9a1baA6xrwL5vAmWYDrfV2fEeO0p+FqMKdm/hN5S9wbiEHyB7BKxhfdt4giCc7W75kCddRunKlFqwTKDqZ7KLbiyInMvJQtnrCBoJELUq0Q==' },
    '咖咖': { iterations: 300000, salt: 'OjM43+mkHVGiv5gheHrsSw==', iv: '9f+cNH86wWcOaFIU', data: 'lkn6/yjoUqYVpetrPEtRwzlkNLsglKpDibl2VRoTITBy7N79uhW2NPi48xSoIL0IKdPQLZaHTUjd3oxvpMXxlbMOEXueDPg+RhhL9tL24RnGXV5RFDzanuDJq59tEgTFUFE9jX04uN2YD8BIiw==' },
    '笨貓': { iterations: 300000, salt: 'MFV6E7Ihzl4Km6WuCUM5Gw==', iv: 'YXNZfA4cuQNcHOQB', data: 'P/1Qn+I7grrUzSWPD1PVhtJ5ezB/mvzVNIBdBfuugOYNEQc6+hwe0+lOjJATl4WySVv/CqYRB5T0FExOyMRlir+h0/mNkcylRMDS5dQqDQv4XkJ5N+/v9RzxlJFcHkwvK03p7XtMo8QPvUOOaQ==' },
    'Rose': { iterations: 300000, salt: 'q4BVxzod7GEEQmVqoNLk0A==', iv: 'XA70yKccGtBrO2hu', data: 'mF79nlx3/uJDmVbOO4UauzxMKfEKa96YHkbyXY+6os3k82gk7sH970skI6E++EbM8++aGJFvSXV+gw1k8s9B2OpDMOgZyPOFIRSNANuLJmxv9tfE/ueFbb+ex8GLQQLbn0lsNDkGD7+yffA2OA==' },
    '11': { iterations: 300000, salt: 'MZG+rltZSVi5sjUTlr5wog==', iv: 'IQdGh4p14NZnQArt', data: '53oFavWurvf3ge1wgNuH4uZDIEKDIfKricGjqzkxkdm3kiBfp9rVeBfsmF0W6HRbPoll4NXZgcZ4vJO1bvK2PIWTzGFD/8d8cgZ8VF+KD2OeQ9lrp5np04lDy9hXjLF3tRcG90Y2KficYImhqw==' },
    'Amber': { iterations: 300000, salt: 'Z0O+z6y2z2FOw1aWwC6pjw==', iv: 'jzXhQkw5S95NMXZl', data: 'gs4s9DN2ZPP1o2DY7YL8pp65eYN3FEZc7WyOw61UoRs/iYH2ON7Vgq3K6lofZIHrer+TNZfHTEz4a768/XPSFpUseBOWtRtspjeP3TMalJn9xxXgIW/WvIBylMWjU2qiTOBtHzu3lTSaG1ZVqA==' },
  },

  /**
   * 特殊帳號（秘密頁面）：不顯示任務與排行榜，只顯示一段像素風的打字機訊息
   * - passwordHash：密碼的 SHA-256
   * - message：以同一組密碼加密的訊息內容（格式同 encryptedToken），明文不出現在程式中
   */
  secretRoom: {
    passwordHash: 'dd745bd4519c28cc2132ecda8b8cc4b05abb98efa19aa808fad0304804c9a28c',
    message: {
      iterations: 300000,
      salt: 'cahiyTViqM0QUU7uEldkoA==',
      iv: 'NDJQDKadFMRcG/Bp',
      data: 'L0J+eIlsnl2LRg/FBsUD49AWJVHvhzJUzAwAa9hzKmG6I9iE+yKVyM1j/5tYlnaCcaoPZsqffJ8tmf4mJ2UnLh7z7leUHwdED10vBoSMNTAvD6jyRwxz1D8/+bEdKv2QAwzSlhAU5JG+B+TbrJON4tBjcv3mBudNQvUyReLFwcGI3NA3Ww+NnVZUDQljCSFScqFEuEbmd6B88d9MOUaYAmT/m2BqeKiLr9uDRTzpQINR3ZUY4puTdJGqwQQTU1d91zcBmjH8mFr/Ty10Ust5bIo/vODYmTisJ2WZnW+PW8bCPLKkxGSfXKIFod9O8xaGnLoUi481vcP2vOEz78lHXx9KbPgueB19JgWqIehpG0ifiApWaJdi1Xyf9HDGS0xusDAFU+bf7EkMz0yhKw28X3AOtdBQmoIdysZYoXXHHaqjVUbUEM/Bj2AOxMO5McIsfHYrtl/LB0DiVF5j8sjaY9QgsgzRJGWqkgz0/ip89OyD4knBn+Q5I3/Vjn08aFXCmPJvocGZMpYzyRsDaDBrZ0Tbl2e+Ug/XfyTIu5wmZkBoAL+aamMVsFPReknqz07sEpfuEcLlpb0pOcpaUUtpLTtr2kaAz8LA7Q1ggQK1HlCDekBtw8NhHLuL/OxuZHkLjzuiD/VuxKci+z2iMQ==',
    },
  },

  /** 訪客模式下自動重新讀取資料的間隔（毫秒） */
  viewerRefreshMs: 60_000,

  timeZone: 'Asia/Taipei',
};
