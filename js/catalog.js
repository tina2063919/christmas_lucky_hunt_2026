/**
 * 題庫目錄（單一真實來源）
 * ------------------------------------------------------------
 * - 分類／難度／主題等固定選項與其對應分數、樣式
 * - 四大題庫的欄位定義：用來產生編輯表單，並在儲存前驗證資料
 */

/** 道具負責攜帶人 */
export const CARRIERS = {
  主辦人: { badgeClass: 'bg-berry-700 text-cream-50' },
  小幫手: { badgeClass: 'bg-hinoki-600 text-cream-50' },
};

/** 玩家名單（打勾時選擇完成者、積分排行榜） */
export const PLAYERS = ['笨貓', '11', 'Rose', '慷', '岳', '咖咖', 'Amber'];

/**
 * Electronic Hunt 預設主題（同時是可用的主題樣式）
 * 主辦人新增或修改主題後，完整清單存在 data.themes：{ name, zh, style }[]，style 對應這裡的鍵
 */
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

/** 目前的主題清單（還沒改過主題時為預設主題） */
export function themeListOf(data) {
  return data?.themes ?? Object.entries(THEMES).map(([name, { zh }]) => ({ name, zh, style: name }));
}

/** 主題名稱與中文說明的字數上限 */
export const THEME_NAME_MAX = 30;

/** Electronic Hunt 關卡等級 → 基本分 */
export const ELECTRONIC_LEVEL_POINTS = { 1: 1, 2: 3, 3: 5 };

/** Electronic Hunt 順位加分的預設額度：第 1、2、3 位依序加分，之後不加分（每張任務卡可各自修改） */
export const DEFAULT_RANK_POINTS = [5, 3, 1];

/** 開放自訂額度之前建立的任務卡（沒有 rankPoints 欄位）沿用當時的額度，已計的分數才不會改變 */
const LEGACY_RANK_POINTS = [3, 2, 1];

/** 任務卡各順位的加分 */
export const rankPointsOf = card => card.rankPoints ?? LEGACY_RANK_POINTS;

/** 任務卡的順位加分說明文字（顯示用） */
export const rankBonusText = card => rankPointsOf(card)
  .map((points, i) => `第 ${i + 1} 位 +${points} 分`)
  .join('、');

/** 順位加分設定（任務卡的 rank 欄位；沒有這個欄位的舊任務卡視為有順位加分） */
export const RANK_ON = '依回報順序加分';
export const RANK_OFF = '不分先後，每人同分';
export const hasRankBonus = card => card.rank !== RANK_OFF;

/** 不分先後的任務卡的計分說明（基本分 0 分代表不計分） */
export const flatPointsText = card => (Number(card.points) ? `不分先後，每位完成者各得 ${card.points} 分` : '此任務不計分');

/** Lucky Dice：每輪擲 3 次，點數累加；三次同點再加分（每位玩家可記錄多輪） */
export const DICE_ROLLS = 3;

/** 分數調配：單筆加分／扣分的上限（絕對值） */
export const ADJUST_LIMIT = 999;

/** 分數調配：備註字數上限 */
export const ADJUST_REASON_MAX = 40;
export const DICE_TRIPLE_BONUS = 5;

/** 骰子成績：rolls 為 3 個 1～6 的點數 */
export function diceScore(rolls) {
  const sum = rolls.reduce((a, b) => a + b, 0);
  const isTriple = rolls.every(n => n === rolls[0]);
  return { sum, isTriple, total: sum + (isTriple ? DICE_TRIPLE_BONUS : 0) };
}

/** 玩家的擲骰紀錄；只存一組點數的舊資料（例如 [6, 6, 5]）視為一筆沒有時間的紀錄 */
export function diceEntries(saved) {
  if (!saved?.length) return [];
  return typeof saved[0] === 'number' ? [{ id: 'dice-legacy', rolls: saved, note: '', timestamp: '' }] : saved;
}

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
 * 一番賞獎等（A～F）
 * - badgeClass：獎等徽章底色
 * - textClass：揭曉時的大字顏色
 */
export const KUJI_TIERS = {
  A: { badgeClass: 'wax-seal text-cream-50', textClass: 'text-berry-700' },
  B: { badgeClass: 'bg-hinoki-600 text-cream-50', textClass: 'text-hinoki-600' },
  C: { badgeClass: 'bg-hinoki-400 text-forest-900', textClass: 'text-hinoki-500' },
  D: { badgeClass: 'bg-forest-700 text-cream-50', textClass: 'text-forest-700' },
  E: { badgeClass: 'bg-forest-900 text-cream-100', textClass: 'text-forest-900' },
  F: { badgeClass: 'bg-cream-300 text-forest-800 border border-hinoki-500/40', textClass: 'text-hinoki-700' },
};

/** 一番賞抽數：每位玩家預設 0 抽，由主辦人在「獎品分發」用下拉選單設定（最多 KUJI_MAX_DRAWS 抽） */
export const KUJI_MAX_DRAWS = 5;

/**
 * 四大題庫的欄位定義
 * type: text（單行）| textarea（多行）| select（固定選項）| int（整數）
 *       | theme（電子任務主題，可在表單中新增／修改）| rankPoints（各順位加分，選「依回報順序加分」時才有）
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
      { key: 'theme', label: '主題', type: 'theme', required: true, max: THEME_NAME_MAX },
      { key: 'level', label: '關卡等級', type: 'int', min: 1, max: 9, required: true },
      { key: 'points', label: '關卡基本分', type: 'int', min: 0, max: 99, required: true },
      { key: 'rank', label: '順位加分', type: 'select', options: [RANK_ON, RANK_OFF], required: true },
      { key: 'rankPoints', label: '各順位加分', type: 'rankPoints', min: 0, max: 99, required: true },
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
  /** 一番賞獎品（存在 data.kuji.prizes，不是一般題庫，只借用編輯表單與驗證） */
  kuji: {
    label: '一番賞獎品',
    idPrefix: 'kuji',
    titleField: 'name',
    fields: [
      { key: 'tier', label: '獎等', type: 'select', options: Object.keys(KUJI_TIERS), required: true },
      { key: 'name', label: '獎品名稱', type: 'text', required: true, max: 60 },
    ],
  },
};

/** 會計分的題庫：打勾時需選擇完成者（道具清單不計分） */
export const SCORED_COLLECTIONS = ['electronic', 'challenges', 'secrets'];

/** 需要先「發放」給玩家、再標記「完成」的題庫：完成時分數歸給拿到任務的玩家 */
export const hasIssue = collection => collection === 'secrets';

/** 發放對象為「全員」：每位玩家都拿到任務，各自完成、各自得分 */
export const ISSUE_ALL = '全員';

/** 這筆發放紀錄是否包含該玩家 */
export const isIssuedTo = (issue, player) => issue?.to === ISSUE_ALL || issue?.to === player;

/** Electronic Hunt 可依回報順序選擇多位完成者，其他題庫只有一位 */
export const isMultiCompleter = collection => collection === 'electronic';

/** 打勾紀錄中的完成者清單（依回報順序） */
export function completersOf(record) {
  if (!record?.by) return [];
  return Array.isArray(record.by) ? record.by : [record.by];
}

/**
 * 一筆打勾紀錄讓誰得到幾分
 * - Electronic Hunt：每位有效回報者得關卡基本分，前 3 位另加順位加分（任務卡設定不分先後時，每人只得基本分）
 * - 其他題庫：完成者得該題分數
 * @returns {{ name: string, points: number, note: string }[]}
 */
export function awardsOf(collection, item, record) {
  const base = pointsOf(collection, item);
  return completersOf(record).map((name, i) => {
    if (!isMultiCompleter(collection) || !hasRankBonus(item)) return { name, points: base, note: '' };
    const bonus = rankPointsOf(item)[i] ?? 0;
    return {
      name,
      points: base + bonus,
      note: `第 ${i + 1} 位回報：基本 ${base}${bonus ? ` + 順位 ${bonus}` : ''}`,
    };
  });
}

/** 完成一個項目的基本分 */
export function pointsOf(collection, item) {
  switch (collection) {
    case 'electronic':
      return Number(item.points) || 0;
    case 'challenges':
      return CHALLENGE_LEVELS[item.diff]?.points ?? 0;
    case 'secrets':
      return SECRET_LEVELS[item.diff]?.points ?? 0;
    default:
      return 0;
  }
}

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
    case 'kuji':
      return `一番賞 ${item.tier} 賞：${item.name}`;
    default:
      return item.id;
  }
}
