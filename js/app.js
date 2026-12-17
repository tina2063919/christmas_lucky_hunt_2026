/**
 * 進入點：初始化、整體渲染、事件分派
 *
 * 兩種模式：
 * - 訪客模式（預設）：讀取網站上的 data/db.json，只能瀏覽與使用計時器、骰子等小工具
 * - 主辦人模式：連點頁首 logo 五下並輸入主辦人密碼，解開加密的 GitHub Token，
 *   即可打勾與新增／編輯／刪除題目，修改直接提交到倉庫
 *
 * 所有按鈕以 data-action 標示行為，由底部的 ACTIONS 表統一處理（事件委派），
 * 因此重新渲染清單後不需要重新綁定事件。
 */

import { COLLECTIONS, describeItem } from './catalog.js';
import { SITE_CONFIG } from './config.js';
import { getToken, clearToken, login, loadPublicData, loadRepoData } from './github.js';
import * as dataOps from './data.js';
import { state, items, checkOf, findItem } from './state.js';
import { copyText, showToast } from './utils.js';
import { initModals, askPassword, openEditor, openUnlock } from './modals.js';
import { decryptToken } from './crypto.js';
import { startTimer, pauseTimer, resetTimer, rollDice } from './tools.js';
import { buildReport, downloadReport } from './report.js';
import { renderProps } from './views/props.js';
import { renderElectronic, buildLineCopy } from './views/electronic.js';
import { renderChallenges, initDrawSelect, showChallenge, drawRandomChallenge } from './views/challenges.js';
import { renderSecrets, toggleSecret, toggleAllSecrets } from './views/secrets.js';

const TAB_IDS = ['props', 'electronic', 'challenges', 'secrets'];

// ==========================================
// 渲染
// ==========================================

function renderProgress() {
  let totalDone = 0;
  let totalAll = 0;

  for (const collection of TAB_IDS) {
    const list = items(collection);
    const done = list.filter(item => checkOf(item.id)).length;
    totalDone += done;
    totalAll += list.length;
    document.querySelector(`[data-badge="${collection}"]`).textContent = `${done}/${list.length}`;
    document.querySelectorAll(`[data-count="${collection}"]`).forEach(el => {
      el.textContent = list.length;
    });
  }

  const pct = totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0;
  document.getElementById('global-progress-text').textContent = `${totalDone} / ${totalAll} (${pct}%)`;
  document.getElementById('global-progress-bar').style.width = `${pct}%`;
  document.getElementById('updated-at').textContent = state.shared?.updatedAt || '—';
}

function renderTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    const active = btn.dataset.tab === state.ui.activeTab;
    btn.classList.toggle('bg-forest-800', active);
    btn.classList.toggle('text-cream-50', active);
    btn.classList.toggle('bg-cream-100', !active);
    btn.classList.toggle('text-forest-800', !active);
    btn.classList.toggle('hover:bg-cream-200', !active);
    btn.setAttribute('aria-selected', String(active));

    const badge = btn.querySelector('.tab-badge');
    badge.classList.toggle('bg-cream-100/20', active);
    badge.classList.toggle('bg-forest-800/10', !active);
  });

  for (const id of TAB_IDS) {
    document.getElementById(`tab-${id}`).classList.toggle('hidden', id !== state.ui.activeTab);
  }
}

function renderAll() {
  if (!state.shared) return;
  renderProps();
  renderElectronic();
  renderChallenges();
  renderSecrets();
  renderProgress();
}

/** 切換訪客／主辦人模式的顯示（[data-edit-only] 由 CSS 控制） */
function renderMode() {
  document.body.classList.toggle('is-editor', state.isEditor);
  document.querySelectorAll('[data-password]').forEach(el => {
    el.textContent = SITE_CONFIG.unlockPassword;
  });
}

function setSaving(saving) {
  document.getElementById('saving-indicator').classList.toggle('hidden', !saving);
}

// ==========================================
// 讀取資料
// ==========================================

async function loadData() {
  state.shared = state.isEditor ? (await loadRepoData()).data : await loadPublicData();
  renderAll();
}

/** 訪客模式下定期重新讀取，主辦人修改後其他人不用手動重新整理 */
function startViewerRefresh() {
  setInterval(() => {
    if (!state.isEditor && document.visibilityState === 'visible') {
      loadData().catch(() => {});
    }
  }, SITE_CONFIG.viewerRefreshMs);
}

// ==========================================
// 主辦人修改
// ==========================================

/** 執行修改：顯示儲存中狀態，成功後以最新資料重新渲染 */
async function save(operation, successMessage, successType = 'success') {
  setSaving(true);
  try {
    state.shared = await operation();
    renderAll();
    showToast(successMessage, successType);
  } finally {
    setSaving(false);
  }
}

/** 給不經過 Modal 的操作使用：錯誤以 Toast 顯示 */
async function saveWithToast(operation, successMessage) {
  try {
    await save(operation, successMessage);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function requirePassword(password) {
  if (password !== SITE_CONFIG.unlockPassword) throw new Error('密碼錯誤，維持原狀態！');
}

function toggleCheck(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  const record = checkOf(itemId);

  if (!record) {
    saveWithToast(() => dataOps.checkItem(collection, itemId), '已打勾並儲存！');
    return;
  }

  askPassword({
    subtitle: '取消已打勾的紀錄需輸入解鎖密碼',
    targetLabel: '欲取消勾選項目：',
    targetTitle: describeItem(collection, item),
    targetMeta: `原打勾時間：${record.timestamp}`,
    cancelLabel: '保留勾選',
    confirmLabel: '確認取消打勾',
    onConfirm: password => {
      requirePassword(password);
      return save(() => dataOps.uncheckItem(collection, itemId), '已取消打勾並清除時間紀錄。', 'info');
    },
  });
}

function createItem(collection) {
  openEditor({
    collection,
    item: null,
    onSubmit: values => save(
      () => dataOps.createItem(collection, values),
      `已新增至「${COLLECTIONS[collection].label}」`,
    ),
  });
}

function editItem(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  openEditor({
    collection,
    item,
    onSubmit: values => save(() => dataOps.updateItem(collection, itemId, values), '已儲存修改'),
  });
}

function deleteItem(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  askPassword({
    subtitle: '刪除題目需輸入解鎖密碼',
    targetLabel: '欲刪除項目（打勾紀錄將一併清除）：',
    targetTitle: describeItem(collection, item),
    cancelLabel: '保留題目',
    confirmLabel: '確認刪除',
    onConfirm: password => {
      requirePassword(password);
      return save(() => dataOps.deleteItem(collection, itemId), '已刪除項目', 'info');
    },
  });
}

// ==========================================
// 主辦人解鎖／登出
// ==========================================

function startUnlock() {
  openUnlock(async password => {
    const token = await decryptToken(SITE_CONFIG.encryptedToken, password);
    if (!token) throw new Error('密碼錯誤');
    await login(token); // 確認 Token 仍有效且可寫入倉庫
    state.isEditor = true;
    renderMode();
    await loadData();
    showToast('已切換為主辦人模式，修改會直接儲存到 GitHub', 'success');
  });
}

/** 連點 logo：在間隔時間內累計點擊次數，達到設定次數即開啟解鎖 */
function initLogoTrigger() {
  const TAP_WINDOW_MS = 1500;
  let taps = 0;
  let resetTimer = null;

  document.getElementById('logo-trigger').addEventListener('click', () => {
    taps += 1;
    clearTimeout(resetTimer);
    resetTimer = setTimeout(() => { taps = 0; }, TAP_WINDOW_MS);
    if (taps < SITE_CONFIG.logoTapCount) return;

    taps = 0;
    if (state.isEditor) showToast('目前已是主辦人模式', 'info');
    else startUnlock();
  });
}

function logout() {
  clearToken();
  state.isEditor = false;
  renderMode();
  renderAll();
  showToast('已登出，回到瀏覽模式', 'info');
}

// ==========================================
// 事件分派表：data-action → 處理函式
// ==========================================

const ACTIONS = {
  'switch-tab': ({ tab }) => {
    state.ui.activeTab = tab;
    renderTabs();
  },
  filter: ({ collection, value }) => {
    state.ui.filters[collection] = value;
    renderAll();
  },

  'toggle-check': ({ collection, id }) => toggleCheck(collection, id),
  'create-item': ({ collection }) => createItem(collection),
  'edit-item': ({ collection, id }) => editItem(collection, id),
  'delete-item': ({ collection, id }) => deleteItem(collection, id),

  'toggle-secret': ({ id }) => {
    toggleSecret(id);
    renderSecrets();
  },
  'toggle-all-secrets': () => {
    toggleAllSecrets();
    renderSecrets();
  },

  'timer-start': startTimer,
  'timer-pause': pauseTimer,
  'timer-reset': resetTimer,
  'draw-challenge': () => {
    if (drawRandomChallenge()) resetTimer();
  },
  'load-challenge': ({ id }) => {
    showChallenge(id);
    resetTimer();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  'roll-dice': rollDice,

  'copy-electronic': async ({ id }) => {
    const card = findItem('electronic', id);
    if (card && await copyText(buildLineCopy(card))) {
      showToast('已複製電子任務卡文案，可直接貼上 LINE 群組！', 'success');
    }
  },
  'copy-password': async () => {
    if (await copyText(SITE_CONFIG.unlockPassword)) {
      showToast(`已複製解鎖密碼：${SITE_CONFIG.unlockPassword}`, 'success');
    }
  },
  'export-report': async () => {
    const report = buildReport();
    downloadReport(report);
    await copyText(report);
    showToast('已下載報告，並複製完整 Check List 與時間紀錄至剪貼簿！', 'success');
  },
  logout,
};

document.addEventListener('click', e => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const handler = ACTIONS[target.dataset.action];
  if (handler) handler(target.dataset);
});

// ==========================================
// 啟動
// ==========================================

async function init() {
  initModals();
  initDrawSelect();
  initLogoTrigger();
  renderTabs();

  // 之前登入過的主辦人：沿用瀏覽器中保存的 Token
  state.isEditor = Boolean(getToken());
  renderMode();

  try {
    await loadData();
  } catch (err) {
    if (state.isEditor && [401, 403, 404].includes(err.status)) {
      showToast(`${err.message}，已切換為瀏覽模式`, 'error');
      clearToken();
      state.isEditor = false;
      renderMode();
      await loadData().catch(e => showToast(e.message, 'error'));
    } else {
      showToast(err.message, 'error');
    }
  }

  startViewerRefresh();
}

init();
