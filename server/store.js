/**
 * 資料存放層
 * ------------------------------------------------------------
 * 以單一 JSON 檔（data/db.json）保存全部共享資料：
 *   collections : 四大題庫內容
 *   checks      : 打勾紀錄 { [itemId]: { timestamp, by } }
 *   activity    : 最近的協作動態（新的在前）
 *
 * 所有寫入都先寫暫存檔再改名，避免寫到一半當機造成檔案損毀。
 */

import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { COLLECTIONS, describeItem } from '../shared/catalog.js';
import { SEED_COLLECTIONS } from './seed.js';

const ACTIVITY_LIMIT = 100;
const NAME_MAX = 20;

/** 帶有 HTTP 狀態碼的錯誤，路由層會直接回傳給前端 */
export class StoreError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

/** 以活動所在地（台灣）時間格式化為 YYYY/MM/DD HH:mm:ss */
export function formatTimestamp(date = new Date(), timeZone = 'Asia/Taipei') {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date).map(p => [p.type, p.value]),
  );
  return `${parts.year}/${parts.month}/${parts.day} ${parts.hour}:${parts.minute}:${parts.second}`;
}

/** 依 shared/catalog.js 的欄位定義清理並驗證一筆題庫資料 */
function sanitizeItem(collection, input) {
  const schema = COLLECTIONS[collection];
  if (!input || typeof input !== 'object') {
    throw new StoreError(400, '資料格式錯誤');
  }

  const clean = {};
  for (const field of schema.fields) {
    const raw = input[field.key];

    if (field.type === 'int') {
      const num = Number(raw);
      if (!Number.isInteger(num) || num < field.min || num > field.max) {
        throw new StoreError(400, `「${field.label}」需為 ${field.min}～${field.max} 的整數`);
      }
      clean[field.key] = num;
      continue;
    }

    const value = typeof raw === 'string' ? raw.trim() : '';
    if (field.required && !value) {
      throw new StoreError(400, `請填寫「${field.label}」`);
    }
    if (field.max && value.length > field.max) {
      throw new StoreError(400, `「${field.label}」最多 ${field.max} 字`);
    }
    if (field.type === 'select' && !field.options.includes(value)) {
      throw new StoreError(400, `「${field.label}」選項不正確`);
    }
    clean[field.key] = value;
  }
  return clean;
}

function sanitizeName(name) {
  const value = typeof name === 'string' ? name.trim().slice(0, NAME_MAX) : '';
  if (!value) throw new StoreError(400, '請先設定你的暱稱');
  return value;
}

export class Store {
  /**
   * @param {object} options
   * @param {string} options.file            JSON 資料檔路徑
   * @param {string} options.unlockPassword  取消打勾／刪除題目所需密碼
   * @param {string} [options.timeZone]      時間戳記使用的時區
   */
  constructor({ file, unlockPassword, timeZone = 'Asia/Taipei' }) {
    this.file = file;
    this.unlockPassword = unlockPassword;
    this.timeZone = timeZone;
    this.data = this.#load();
  }

  // ---------- 讀寫檔案 ----------

  #load() {
    if (fs.existsSync(this.file)) {
      const parsed = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      // 補齊之後新增的題庫，避免舊資料檔缺欄位
      for (const name of Object.keys(COLLECTIONS)) {
        parsed.collections[name] ??= structuredClone(SEED_COLLECTIONS[name]);
      }
      parsed.checks ??= {};
      parsed.activity ??= [];
      return parsed;
    }

    const fresh = {
      collections: structuredClone(SEED_COLLECTIONS),
      checks: {},
      activity: [],
    };
    this.#write(fresh);
    return fresh;
  }

  #write(data) {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    const tmp = `${this.file}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, this.file);
  }

  #commit(by, text) {
    this.data.activity.unshift({ at: formatTimestamp(new Date(), this.timeZone), by, text });
    this.data.activity.length = Math.min(this.data.activity.length, ACTIVITY_LIMIT);
    this.#write(this.data);
  }

  // ---------- 查詢 ----------

  snapshot() {
    return this.data;
  }

  #requireCollection(name) {
    if (!COLLECTIONS[name]) throw new StoreError(404, '找不到此題庫');
    return this.data.collections[name];
  }

  #findItem(itemId) {
    for (const [collection, items] of Object.entries(this.data.collections)) {
      const item = items.find(i => i.id === itemId);
      if (item) return { collection, item };
    }
    throw new StoreError(404, '找不到此項目，可能已被其他人刪除');
  }

  #requirePassword(password) {
    if (String(password ?? '').trim() !== this.unlockPassword) {
      throw new StoreError(403, '密碼錯誤');
    }
  }

  // ---------- 打勾 ----------

  check(itemId, by) {
    by = sanitizeName(by);
    const { collection, item } = this.#findItem(itemId);
    if (this.data.checks[itemId]) {
      throw new StoreError(409, `已由 ${this.data.checks[itemId].by} 打勾`);
    }
    const timestamp = formatTimestamp(new Date(), this.timeZone);
    this.data.checks[itemId] = { timestamp, by };
    this.#commit(by, `打勾 ${describeItem(collection, item)}`);
    return this.data.checks[itemId];
  }

  uncheck(itemId, by, password) {
    by = sanitizeName(by);
    this.#requirePassword(password);
    const { collection, item } = this.#findItem(itemId);
    if (!this.data.checks[itemId]) return;
    delete this.data.checks[itemId];
    this.#commit(by, `取消打勾 ${describeItem(collection, item)}`);
  }

  // ---------- 題庫編輯 ----------

  createItem(collection, input, by) {
    by = sanitizeName(by);
    const items = this.#requireCollection(collection);
    const item = {
      id: `${COLLECTIONS[collection].idPrefix}-${randomUUID().slice(0, 8)}`,
      ...sanitizeItem(collection, input),
    };
    items.push(item);
    this.#commit(by, `新增 ${describeItem(collection, item)}`);
    return item;
  }

  updateItem(collection, itemId, input, by) {
    by = sanitizeName(by);
    const items = this.#requireCollection(collection);
    const index = items.findIndex(i => i.id === itemId);
    if (index === -1) throw new StoreError(404, '找不到此項目，可能已被其他人刪除');
    items[index] = { id: itemId, ...sanitizeItem(collection, input) };
    this.#commit(by, `編輯 ${describeItem(collection, items[index])}`);
    return items[index];
  }

  deleteItem(collection, itemId, by, password) {
    by = sanitizeName(by);
    this.#requirePassword(password);
    const items = this.#requireCollection(collection);
    const index = items.findIndex(i => i.id === itemId);
    if (index === -1) throw new StoreError(404, '找不到此項目，可能已被其他人刪除');
    const [removed] = items.splice(index, 1);
    delete this.data.checks[itemId];
    this.#commit(by, `刪除 ${describeItem(collection, removed)}`);
  }
}
