/**
 * 資料修改（僅主辦人登入後使用）
 * ------------------------------------------------------------
 * 每次修改流程：
 *   1. 從 GitHub 讀取最新的 data/db.json（避免覆蓋其他裝置的修改）
 *   2. 套用變更並驗證
 *   3. 提交回倉庫（一次修改 = 一個 commit）
 * 修改依序排隊執行，連續點擊也不會互相衝突。
 */

import { COLLECTIONS, describeItem } from './catalog.js';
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

export function checkItem(collection, itemId) {
  const timestamp = formatTimestamp();
  return commit(data => {
    const item = findIn(data, collection, itemId);
    data.checks[itemId] = { timestamp };
    return `打勾：${describeItem(collection, item)}`;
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
    return `刪除：${describeItem(collection, item)}`;
  });
}
