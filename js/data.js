/**
 * 資料修改（僅主辦人登入後使用）
 * ------------------------------------------------------------
 * 每次修改流程：
 *   1. 從 GitHub 讀取最新的 data/db.json（避免覆蓋其他裝置的修改）
 *   2. 套用變更並驗證
 *   3. 提交回倉庫（一次修改 = 一個 commit）
 * 修改依序排隊執行，連續點擊也不會互相衝突。
 */

import { COLLECTIONS, PLAYERS, DICE_ROLLS, describeItem, isMultiCompleter } from './catalog.js';
import { SITE_CONFIG } from './config.js';
import { loadRepoData, saveRepoData } from './github.js';

/** 驗證錯誤（訊息直接顯示給使用者） */
export class ValidationError extends Error {}

/** 以活動所在地時間格式化為 YYYY/MM/DD HH:mm:ss */
export function formatTimestamp(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: SITE_CONFIG.timeZone,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date).map(p => [p.type, p.value]),
  );
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

/** 依 catalog.js 的欄位定義清理並驗證一筆題庫資料 */
export function validateItem(collection, input) {
  const clean = {};
  for (const field of COLLECTIONS[collection].fields) {
    const raw = input[field.key];

    if (field.type === 'int') {
      const num = Number(raw);
      if (!Number.isInteger(num) || num < field.min || num > field.max) {
        throw new ValidationError(`「${field.label}」需為 ${field.min}～${field.max} 的整數`);
      }
      clean[field.key] = num;
      continue;
    }

    const value = typeof raw === 'string' ? raw.trim() : '';
    if (field.required && !value) throw new ValidationError(`請填寫「${field.label}」`);
    if (field.max && value.length > field.max) throw new ValidationError(`「${field.label}」最多 ${field.max} 字`);
    if (field.type === 'select' && !field.options.includes(value)) {
      throw new ValidationError(`「${field.label}」選項不正確`);
    }
    clean[field.key] = value;
  }
  return clean;
}

function findIn(data, collection, itemId) {
  const item = data.collections[collection]?.find(i => i.id === itemId);
  if (!item) throw new ValidationError('找不到此項目，可能已在其他裝置刪除');
  return item;
}

function newId(collection) {
  return `${COLLECTIONS[collection].idPrefix}-${crypto.randomUUID().slice(0, 8)}`;
}

// ==========================================
// 提交佇列
// ==========================================
let queue = Promise.resolve();

/**
 * @param {(data: object) => string} apply  修改傳入的資料，並回傳 commit 訊息
 * @returns {Promise<object>} 提交後的最新資料
 */
function commit(apply) {
  const task = queue.then(async () => {
    const { data, sha } = await loadRepoData();
    const message = apply(data);
    data.updatedAt = formatTimestamp();
    await saveRepoData(data, sha, message);
    return data;
  });
  queue = task.catch(() => {}); // 失敗不影響後續排隊的修改
  return task;
}

// ==========================================
// 修改動作
// ==========================================

/**
 * 驗證完成者清單（依回報順序），回傳要存進打勾紀錄的值
 * - Electronic Hunt：可多人，存成陣列
 * - 其他題庫：最多一人，存成字串
 * - 沒有完成者（無人得分）：回傳 undefined
 */
function cleanCompleters(collection, names) {
  if (names.some(name => !PLAYERS.includes(name))) throw new ValidationError('完成者不在玩家名單中');
  if (new Set(names).size !== names.length) throw new ValidationError('同一位玩家不能重複選擇');
  if (names.length === 0) return undefined;
  if (isMultiCompleter(collection)) return [...names];
  if (names.length > 1) throw new ValidationError('這個項目只能選一位完成者');
  return names[0];
}

const completerNote = names => (names.length ? `（完成者：${names.join('、')}）` : '');

/**
 * @param {string[]} [names]  完成者（依回報順序；空陣列代表無人得分）
 */
export function checkItem(collection, itemId, names = []) {
  const by = cleanCompleters(collection, names);
  const timestamp = formatTimestamp();
  return commit(data => {
    const item = findIn(data, collection, itemId);
    data.checks[itemId] = by === undefined ? { timestamp } : { timestamp, by };
    return `打勾：${describeItem(collection, item)}${completerNote(names)}`;
  });
}

/** 修改已打勾項目的完成者（保留原打勾時間） */
export function setCompleters(collection, itemId, names) {
  const by = cleanCompleters(collection, names);
  return commit(data => {
    const item = findIn(data, collection, itemId);
    const record = data.checks[itemId];
    if (!record) throw new ValidationError('此項目已在其他裝置取消打勾');
    if (by === undefined) delete record.by;
    else record.by = by;
    return `修改完成者：${describeItem(collection, item)}${completerNote(names) || '（無人得分）'}`;
  });
}

/** 發放任務給玩家（或改發給別人）；若已完成，分數一併改歸新玩家 */
export function issueItem(collection, itemId, to) {
  if (!PLAYERS.includes(to)) throw new ValidationError('請選擇要發放的玩家');
  const timestamp = formatTimestamp();
  return commit(data => {
    const item = findIn(data, collection, itemId);
    data.issues ??= {};
    const previous = data.issues[itemId];
    data.issues[itemId] = { timestamp: previous?.timestamp ?? timestamp, to };
    if (data.checks[itemId]) data.checks[itemId].by = to;
    return `${previous ? '改為發放' : '發放'}：${describeItem(collection, item)}（給 ${to}）`;
  });
}

/** 取消發放（完成紀錄一併清除） */
export function unissueItem(collection, itemId) {
  return commit(data => {
    const item = findIn(data, collection, itemId);
    if (data.issues) delete data.issues[itemId];
    delete data.checks[itemId];
    return `取消發放：${describeItem(collection, item)}`;
  });
}

/** 標記已發放的任務為完成，分數歸給拿到任務的玩家 */
export function completeIssued(collection, itemId) {
  const timestamp = formatTimestamp();
  return commit(data => {
    const item = findIn(data, collection, itemId);
    const issue = data.issues?.[itemId];
    if (!issue) throw new ValidationError('請先標記發放給哪位玩家');
    data.checks[itemId] = { timestamp, by: issue.to };
    return `完成：${describeItem(collection, item)}（${issue.to}）`;
  });
}

/**
 * 登記玩家的 Lucky Dice 點數
 * @param {string} player
 * @param {number[]|null} rolls  3 個 1～6 的點數；null 代表清除
 */
export function setDice(player, rolls) {
  if (!PLAYERS.includes(player)) throw new ValidationError('玩家不在名單中');
  if (rolls !== null && (rolls.length !== DICE_ROLLS || !rolls.every(n => Number.isInteger(n) && n >= 1 && n <= 6))) {
    throw new ValidationError(`請選好 ${DICE_ROLLS} 次擲骰的點數（1～6）`);
  }
  return commit(data => {
    data.dice ??= {};
    if (rolls === null) {
      delete data.dice[player];
      return `清除骰子成績：${player}`;
    }
    data.dice[player] = rolls;
    return `骰子成績：${player} ${rolls.join('-')}`;
  });
}

export function uncheckItem(collection, itemId) {
  return commit(data => {
    const item = findIn(data, collection, itemId);
    delete data.checks[itemId];
    return `取消打勾：${describeItem(collection, item)}`;
  });
}

export function createItem(collection, input) {
  const item = { id: newId(collection), ...validateItem(collection, input) };
  return commit(data => {
    data.collections[collection].push(item);
    return `新增：${describeItem(collection, item)}`;
  });
}

export function updateItem(collection, itemId, input) {
  const values = validateItem(collection, input);
  return commit(data => {
    const list = data.collections[collection];
    const index = list.indexOf(findIn(data, collection, itemId));
    list[index] = { id: itemId, ...values };
    return `編輯：${describeItem(collection, list[index])}`;
  });
}

export function deleteItem(collection, itemId) {
  return commit(data => {
    const list = data.collections[collection];
    const item = findIn(data, collection, itemId);
    list.splice(list.indexOf(item), 1);
    delete data.checks[itemId];
    if (data.issues) delete data.issues[itemId];
    return `刪除：${describeItem(collection, item)}`;
  });
}
