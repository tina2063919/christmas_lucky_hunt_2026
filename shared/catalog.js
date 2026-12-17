/**
 * 共用目錄（伺服器與瀏覽器共用的單一真實來源）
 * ------------------------------------------------------------
 * - 分類／難度／主題等固定選項與其對應分數、樣式
 * - 四大題庫的欄位定義：伺服器用來驗證資料，前端用來產生編輯表單
 *
 * 此檔為純 ES Module，不可引用任何 Node 或瀏覽器專屬 API。
 */

/** 道具負責攜帶人 */
export const CARRIERS = {
  主辦人: { badgeClass: 'bg-berry-700 text-cream-50' },
  小幫手: { badgeClass: 'bg-hinoki-600 text-cream-50' },
};

/** Electronic Hunt 四大主題 */
export const THEMES = {
  'Color Hunt': {
    zh: '顏色搜集戰',
    short: 'Color',
    icon: 'fa-palette',
    accentClass: 'bg-hinoki-600',
  },
  'Christmas Hunt': {
    zh: '聖誕主題搜查戰',
    short: 'Christmas',
    icon: 'fa-holly-berry',
    accentClass: 'bg-berry-700',
  },
  'Creature Hunt': {
    zh: '生物與奇景搜查戰',
    short: 'Creature',
    icon: 'fa-binoculars',
    accentClass: 'bg-forest-700',
  },
  'Object Hunt': {
    zh: '物件搜尋戰',
    short: 'Object',
    icon: 'fa-compass',
    accentClass: 'bg-forest-800',
  },
};

/** Electronic Hunt 關卡等級 → 基本分 */
export const ELECTRONIC_LEVEL_POINTS = { 1: 1, 2: 3, 3: 5 };

/** Electronic Hunt 有效回報順位加分（顯示用） */
export const ELECTRONIC_RANK_BONUS = '第 1 位 +3 分、第 2 位 +2 分、第 3 位 +1 分';

/** 30 秒挑戰難度 */
export const CHALLENGE_LEVELS = {
  基本要求: { points: 3, sealClass: 'bg-forest-700' },
  進階要求: { points: 5, sealClass: 'bg-hinoki-600' },
  特殊挑戰: { points: 7, sealClass: 'wax-seal' },
};

/** 秘密任務難度 */
export const SECRET_LEVELS = {
  簡單任務: { points: 2, stars: '★', badgeClass: 'bg-forest-700 text-cream-50' },
  一般任務: { points: 4, stars: '★★', badgeClass: 'bg-hinoki-600 text-cream-50' },
  困難任務: { points: 6, stars: '★★★', badgeClass: 'bg-berry-700 text-cream-50' },
};

/**
 * 四大題庫的欄位定義
 * type: text（單行）| textarea（多行）| select（固定選項）| int（整數）
 */
export const COLLECTIONS = {
  props: {
    label: '道具採購與攜帶',
    idPrefix: 'prop',
    titleField: 'name',
    fields: [
      { key: 'name', label: '道具名稱', type: 'text', required: true, max: 80 },
      { key: 'game', label: '所屬遊戲 / 用途', type: 'text', required: true, max: 40 },
      { key: 'carrier', label: '負責攜帶人', type: 'select', options: Object.keys(CARRIERS), required: true },
      { key: 'qty', label: '建議數量', type: 'text', max: 40 },
      { key: 'deadline', label: '備妥期限', type: 'text', max: 40, placeholder: '例：2026/12/20 前網購' },
      { key: 'note', label: '備註', type: 'textarea', max: 200 },
    ],
  },
  electronic: {
    label: 'Electronic Hunt 電子任務卡',
    idPrefix: 'elec',
    titleField: 'title',
    fields: [
      { key: 'theme', label: '主題', type: 'select', options: Object.keys(THEMES), required: true },
      { key: 'level', label: '關卡等級', type: 'int', min: 1, max: 9, required: true },
      { key: 'points', label: '關卡基本分', type: 'int', min: 0, max: 99, required: true },
      { key: 'title', label: '任務題目', type: 'text', required: true, max: 40 },
      { key: 'task', label: '任務內容', type: 'textarea', required: true, max: 300 },
      { key: 'hint', label: '核定提示', type: 'textarea', max: 200 },
    ],
  },
  challenges: {
    label: '30 秒挑戰題庫',
    idPrefix: 'sec',
    titleField: 'title',
    fields: [
      { key: 'diff', label: '難度', type: 'select', options: Object.keys(CHALLENGE_LEVELS), required: true },
      { key: 'title', label: '挑戰名稱', type: 'text', required: true, max: 40 },
      { key: 'desc', label: '挑戰內容', type: 'textarea', required: true, max: 300 },
    ],
  },
  secrets: {
    label: 'Secret Mission 秘密任務',
    idPrefix: 'sm',
    titleField: 'title',
    fields: [
      { key: 'diff', label: '難度', type: 'select', options: Object.keys(SECRET_LEVELS), required: true },
      { key: 'code', label: '任務代號', type: 'text', required: true, max: 12, placeholder: '例：SM-15' },
      { key: 'title', label: '任務名稱', type: 'text', required: true, max: 40 },
      { key: 'desc', label: '任務內容', type: 'textarea', required: true, max: 300 },
    ],
  },
};

/** 各題庫項目的顯示標籤（用於打勾紀錄、動態紀錄與匯出報告） */
export function describeItem(collection, item) {
  switch (collection) {
    case 'props':
      return `(${item.carrier}) ${item.name}`;
    case 'electronic':
      return `${item.theme} Lv.${item.level}《${item.title}》`;
    case 'challenges':
      return `30秒挑戰：${item.title}`;
    case 'secrets':
      return `秘密任務 ${item.code}：${item.title}`;
    default:
      return item.id;
  }
}
