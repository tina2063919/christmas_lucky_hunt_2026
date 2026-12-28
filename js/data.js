/**
 * 資料修改（僅主辦人登入後使用）
 * ------------------------------------------------------------
 * 每次修改流程：
 *   1. 從 GitHub 讀取最新的 data/db.json（避免覆蓋其他裝置的修改）
 *   2. 套用變更並驗證
 *   3. 提交回倉庫（一次修改 = 一個 commit）
 * 修改依序排隊執行，連續點擊也不會互相衝突。
 */

import { COLLECTIONS, PLAYERS, ISSUE_ALL, DICE_ROLLS, KUJI_MAX_DRAWS, ADJUST_LIMIT, ADJUST_REASON_MAX, describeItem, isMultiCompleter, completersOf, hasRankBonus, THEMES, THEME_NAME_MAX, DEFAULT_RANK_POINTS, themeListOf, diceEntries } from './catalog.js';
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

    if (field.type === 'rankPoints') {
      if (!hasRankBonus(input)) continue; // 不分先後的任務卡不存順位加分
      const valid = Array.isArray(raw) && raw.length === DEFAULT_RANK_POINTS.length
        && raw.every(n => Number.isInteger(n) && n >= field.min && n <= field.max);
      if (!valid) throw new ValidationError(`「${field.label}」需為 ${field.min}～${field.max} 的整數`);
      clean[field.key] = [...raw];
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
    // 其他裝置（例如同時撕籤的玩家）剛好也在存檔時，GitHub 回 409：重新讀取最新資料再套用一次
    for (let attempt = 1; ; attempt++) {
      const { data, sha } = await loadRepoData();
      const message = apply(data);
      data.updatedAt = formatTimestamp();
      try {
        await saveRepoData(data, sha, message);
        return data;
      } catch (err) {
        if (err.status !== 409 || attempt >= 4) throw err;
        await new Promise(resolve => setTimeout(resolve, 300 + Math.random() * 700));
      }
    }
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

/**
 * 發放任務給玩家或全員（或改發給別人）；若已完成，分數一併改歸新玩家
 * （全員 → 單一玩家時，只保留該玩家自己的完成紀錄）
 */
export function issueItem(collection, itemId, to) {
  if (to !== ISSUE_ALL && !PLAYERS.includes(to)) throw new ValidationError('請選擇要發放的玩家');
  const timestamp = formatTimestamp();
  return commit(data => {
    const item = findIn(data, collection, itemId);
    data.issues ??= {};
    const previous = data.issues[itemId];
    data.issues[itemId] = { timestamp: previous?.timestamp ?? timestamp, to };
    const record = data.checks[itemId];
    if (record) {
      if (to === ISSUE_ALL) record.by = completersOf(record);
      else if (previous?.to !== ISSUE_ALL || completersOf(record).includes(to)) record.by = to;
      else delete data.checks[itemId];
    }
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
    if (issue.to === ISSUE_ALL) throw new ValidationError('這個任務已在其他裝置改為發放給全員，請重新整理後選擇完成者');
    data.checks[itemId] = { timestamp, by: issue.to };
    return `完成：${describeItem(collection, item)}（${issue.to}）`;
  });
}

/** 發放給全員的任務：登記有哪些玩家完成，每位各得該題分數（可重複修改，保留第一次的完成時間） */
export function setIssuedCompleters(collection, itemId, names) {
  if (names.length === 0) throw new ValidationError('請至少選擇一位玩家');
  if (names.some(name => !PLAYERS.includes(name))) throw new ValidationError('完成者不在玩家名單中');
  const timestamp = formatTimestamp();
  return commit(data => {
    const item = findIn(data, collection, itemId);
    if (data.issues?.[itemId]?.to !== ISSUE_ALL) throw new ValidationError('這個任務已在其他裝置改變發放對象，請重新整理');
    data.checks[itemId] = { timestamp: data.checks[itemId]?.timestamp ?? timestamp, by: [...new Set(names)] };
    return `完成：${describeItem(collection, item)}${completerNote(names)}`;
  });
}

/**
 * 新增一筆玩家的 Lucky Dice 紀錄
 * @param {string} player
 * @param {number[]} rolls  3 個 1～6 的點數
 * @param {string} [note]  備註（可空白）
 */
export function addDice(player, rolls, note = '') {
  if (!PLAYERS.includes(player)) throw new ValidationError('玩家不在名單中');
  if (rolls.length !== DICE_ROLLS || !rolls.every(n => Number.isInteger(n) && n >= 1 && n <= 6)) {
    throw new ValidationError(`請選好 ${DICE_ROLLS} 次擲骰的點數（1～6）`);
  }
  const text = String(note).trim();
  if (text.length > ADJUST_REASON_MAX) throw new ValidationError(`備註最多 ${ADJUST_REASON_MAX} 字`);
  const entry = { id: `dice-${crypto.randomUUID().slice(0, 8)}`, rolls, note: text, timestamp: formatTimestamp() };
  return commit(data => {
    data.dice ??= {};
    data.dice[player] = [...diceEntries(data.dice[player]), entry];
    return `骰子成績：${player} ${rolls.join('-')}${text ? `（${text}）` : ''}`;
  });
}

/** 刪除一筆擲骰紀錄 */
export function deleteDice(player, entryId) {
  return commit(data => {
    const list = diceEntries(data.dice?.[player]);
    const entry = list.find(e => e.id === entryId);
    if (!entry) throw new ValidationError('找不到這筆紀錄，可能已在其他裝置刪除');
    data.dice[player] = list.filter(e => e.id !== entryId);
    if (!data.dice[player].length) delete data.dice[player];
    return `刪除骰子成績：${player} ${entry.rolls.join('-')}`;
  });
}

/**
 * 分數調配：給玩家額外加分（正數）或扣分（負數）
 * @param {string} player
 * @param {number} points  非 0 的整數
 * @param {string} [reason]  備註（可空白）
 */
export function addAdjustment(player, points, reason = '') {
  if (!PLAYERS.includes(player)) throw new ValidationError('玩家不在名單中');
  if (!Number.isInteger(points) || points === 0 || Math.abs(points) > ADJUST_LIMIT) {
    throw new ValidationError(`請輸入 1～${ADJUST_LIMIT} 的整數分數`);
  }
  const note = String(reason).trim();
  if (note.length > ADJUST_REASON_MAX) throw new ValidationError(`備註最多 ${ADJUST_REASON_MAX} 字`);
  const entry = { id: `adj-${crypto.randomUUID().slice(0, 8)}`, points, reason: note, timestamp: formatTimestamp() };
  return commit(data => {
    data.adjustments ??= {};
    (data.adjustments[player] ??= []).push(entry);
    return `分數調配：${player} ${points > 0 ? '+' : ''}${points} 分${note ? `（${note}）` : ''}`;
  });
}

/** 刪除一筆分數調配紀錄 */
export function deleteAdjustment(player, entryId) {
  return commit(data => {
    const list = data.adjustments?.[player] ?? [];
    const entry = list.find(e => e.id === entryId);
    if (!entry) throw new ValidationError('找不到這筆紀錄，可能已在其他裝置刪除');
    data.adjustments[player] = list.filter(e => e.id !== entryId);
    if (!data.adjustments[player].length) delete data.adjustments[player];
    return `刪除分數調配：${player} ${entry.points > 0 ? '+' : ''}${entry.points} 分`;
  });
}

export function uncheckItem(collection, itemId) {
  return commit(data => {
    const item = findIn(data, collection, itemId);
    delete data.checks[itemId];
    return `取消打勾：${describeItem(collection, item)}`;
  });
}

/**
 * 套用編輯表單中的主題新增／修改（與任務卡同一次提交）；修改會套用到同主題的所有任務卡
 * @param {object} data
 * @param {{ original: string|null, name: string, zh: string }} [change]  original 為 null 代表新增
 */
function applyThemeChange(data, change) {
  if (!change) return;
  const { original, name, zh } = change;
  if (zh.length > THEME_NAME_MAX) throw new ValidationError(`「主題中文說明」最多 ${THEME_NAME_MAX} 字`);
  const list = themeListOf(data);
  if (name !== original && list.some(t => t.name === name)) throw new ValidationError(`主題「${name}」已經存在`);
  if (original === null) {
    const styles = Object.keys(THEMES);
    list.push({ name, zh, style: styles[list.length % styles.length] });
  } else {
    const theme = list.find(t => t.name === original);
    if (!theme) throw new ValidationError('找不到這個主題，可能已在其他裝置修改，請重新整理');
    theme.name = name;
    theme.zh = zh;
    for (const card of data.collections.electronic) if (card.theme === original) card.theme = name;
  }
  data.themes = list;
}

/** 任務卡的主題必須在清單中（可能剛在其他裝置改名） */
function checkTheme(data, collection, item) {
  if (collection === 'electronic' && !themeListOf(data).some(t => t.name === item.theme)) {
    throw new ValidationError('找不到這個主題，可能已在其他裝置修改，請重新整理');
  }
}

/** 移除已沒有任務卡使用的自訂主題（預設主題保留） */
function pruneThemes(data) {
  if (!data.themes) return;
  const used = new Set(data.collections.electronic.map(card => card.theme));
  data.themes = data.themes.filter(t => used.has(t.name) || Object.hasOwn(THEMES, t.name));
}

export function createItem(collection, input) {
  const item = { id: newId(collection), ...validateItem(collection, input) };
  return commit(data => {
    applyThemeChange(data, input.themeChange);
    checkTheme(data, collection, item);
    data.collections[collection].push(item);
    return `新增：${describeItem(collection, item)}`;
  });
}

export function updateItem(collection, itemId, input) {
  const values = validateItem(collection, input);
  return commit(data => {
    const list = data.collections[collection];
    const index = list.indexOf(findIn(data, collection, itemId));
    applyThemeChange(data, input.themeChange);
    checkTheme(data, collection, values);
    list[index] = { id: itemId, ...values };
    pruneThemes(data);
    return `編輯：${describeItem(collection, list[index])}`;
  });
}

export function deleteItem(collection, itemId) {
  return commit(data => {
    const list = data.collections[collection];
    const item = findIn(data, collection, itemId);
    list.splice(list.indexOf(item), 1);
    pruneThemes(data);
    delete data.checks[itemId];
    if (data.issues) delete data.issues[itemId];
    return `刪除：${describeItem(collection, item)}`;
  });
}

// ==========================================
// 一番賞（data.kuji）
// ==========================================

function ensureKuji(data) {
  data.kuji ??= {};
  const k = data.kuji;
  k.prizes ??= [];
  k.tickets ??= [];
  k.draws ??= {};
  k.awards ??= {};
  k.quota ??= {};
  return k;
}

function findPrize(k, prizeId) {
  const prize = k.prizes.find(p => p.id === prizeId);
  if (!prize) throw new ValidationError('找不到這個獎品，可能已在其他裝置刪除');
  return prize;
}

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** 洗牌還沒撕開的籤（已開出的籤留在原位），並補上沒有籤紙的獎品、移除找不到獎品的籤 */
function reshuffleSealed(k) {
  const ids = new Set(k.prizes.map(p => p.id));
  const tickets = k.tickets.filter(id => ids.has(id));
  for (const id of ids) if (!tickets.includes(id)) tickets.push(id);
  const sealedSlots = tickets.map((id, i) => (k.draws[id] ? -1 : i)).filter(i => i >= 0);
  const shuffled = shuffle(sealedSlots.map(i => tickets[i]));
  sealedSlots.forEach((slot, n) => { tickets[slot] = shuffled[n]; });
  k.tickets = tickets;
}

const ticketLabel = (k, prizeId) => `#${String(k.tickets.indexOf(prizeId) + 1).padStart(2, '0')}`;
const prizeLabel = prize => `${prize.tier} 賞：${prize.name}`;

/** 撕開一張籤：記錄由誰抽出（分發另外由主辦人處理） */
export function drawKuji(prizeId, by) {
  if (!PLAYERS.includes(by)) throw new ValidationError('請先選擇輪到哪位玩家抽');
  const timestamp = formatTimestamp();
  return commit(data => {
    const k = ensureKuji(data);
    const prize = findPrize(k, prizeId);
    if (!k.tickets.includes(prizeId)) throw new ValidationError('這張籤不在籤池中');
    if (k.draws[prizeId]) throw new ValidationError(`這張籤已經被 ${k.draws[prizeId].by} 撕開了，換一張吧`);
    const quota = Number(k.quota[by]) || 0;
    const used = Object.values(k.draws).filter(d => d.by === by).length;
    if (quota === 0) throw new ValidationError(`主辦人還沒有分配 ${by} 的抽數`);
    if (used >= quota) throw new ValidationError(`${by} 的抽數已經用完了`);
    k.draws[prizeId] = { timestamp, by };
    return `一番賞開獎：${ticketLabel(k, prizeId)} ${prizeLabel(prize)}（${by}）`;
  });
}

/** 退回籤池（開獎紀錄與分發一併清除，籤紙留在原位、重新封上） */
export function undrawKuji(prizeId) {
  return commit(data => {
    const k = ensureKuji(data);
    const prize = findPrize(k, prizeId);
    delete k.draws[prizeId];
    delete k.awards[prizeId];
    return `一番賞退回籤池：${ticketLabel(k, prizeId)} ${prizeLabel(prize)}`;
  });
}

/** 把開出的獎品分發給玩家（或改發給別人） */
export function awardKuji(prizeId, to) {
  if (!PLAYERS.includes(to)) throw new ValidationError('請選擇要分發的玩家');
  const timestamp = formatTimestamp();
  return commit(data => {
    const k = ensureKuji(data);
    const prize = findPrize(k, prizeId);
    if (!k.draws[prizeId]) throw new ValidationError('這個獎品還沒被抽出，不能分發');
    const previous = k.awards[prizeId];
    k.awards[prizeId] = { timestamp, to };
    return `${previous ? '一番賞改發' : '一番賞分發'}：${prizeLabel(prize)}（給 ${to}）`;
  });
}

export function unawardKuji(prizeId) {
  return commit(data => {
    const k = ensureKuji(data);
    const prize = findPrize(k, prizeId);
    delete k.awards[prizeId];
    return `一番賞取消分發：${prizeLabel(prize)}`;
  });
}

/** 設定玩家的一番賞抽數（0～KUJI_MAX_DRAWS，0 代表未分配） */
export function setKujiQuota(player, draws) {
  if (!PLAYERS.includes(player)) throw new ValidationError('玩家不在名單中');
  if (!Number.isInteger(draws) || draws < 0 || draws > KUJI_MAX_DRAWS) {
    throw new ValidationError(`抽數需為 0～${KUJI_MAX_DRAWS} 的整數`);
  }
  return commit(data => {
    const k = ensureKuji(data);
    delete k.bonus; // 舊版的「依名次＋額外抽數」已不使用
    if (draws === 0) delete k.quota[player];
    else k.quota[player] = draws;
    return `一番賞抽數：${player} ${draws} 抽`;
  });
}

/** 新增獎品：放進籤池後重新洗牌還沒撕開的籤，看不出新獎品在哪一張 */
export function createKujiPrize(input) {
  const prize = { id: newId('kuji'), ...validateItem('kuji', input) };
  return commit(data => {
    const k = ensureKuji(data);
    k.prizes.push(prize);
    reshuffleSealed(k);
    return `一番賞新增獎品：${prizeLabel(prize)}`;
  });
}

export function updateKujiPrize(prizeId, input) {
  const values = validateItem('kuji', input);
  return commit(data => {
    const k = ensureKuji(data);
    const prize = findPrize(k, prizeId);
    Object.assign(prize, values);
    return `一番賞編輯獎品：${prizeLabel(prize)}`;
  });
}

export function deleteKujiPrize(prizeId) {
  return commit(data => {
    const k = ensureKuji(data);
    const prize = findPrize(k, prizeId);
    k.prizes.splice(k.prizes.indexOf(prize), 1);
    k.tickets = k.tickets.filter(id => id !== prizeId);
    delete k.draws[prizeId];
    delete k.awards[prizeId];
    return `一番賞刪除獎品：${prizeLabel(prize)}`;
  });
}

/** 重新洗牌還沒撕開的籤 */
export function shuffleKuji() {
  return commit(data => {
    const k = ensureKuji(data);
    reshuffleSealed(k);
    return '一番賞：重新洗牌未開封籤紙';
  });
}

/** 重置：清除全部開獎與分發紀錄，所有籤重新洗牌（獎品清單與抽數設定保留） */
export function resetKuji() {
  return commit(data => {
    const k = ensureKuji(data);
    k.draws = {};
    k.awards = {};
    k.tickets = shuffle(k.prizes.map(p => p.id));
    return '一番賞：重置開獎紀錄並重新洗牌';
  });
}
