/**
 * 進入點：初始化、整體渲染、事件分派
 *
 * 所有按鈕以 data-action 標示行為，由底部的 ACTIONS 表統一處理（事件委派），
 * 因此重新渲染清單後不需要重新綁定事件。
 */

import { COLLECTIONS, describeItem } from '../shared/catalog.js';
import { api, connect } from './api.js';
import { state, setUserName, items, checkOf, findItem } from './state.js';
import { copyText, showToast } from './utils.js';
import { initModals, askPassword, openEditor, askName, openActivity, renderActivity } from './modals.js';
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
  if (!document.getElementById('activity-modal').classList.contains('hidden')) renderActivity();
}

function renderUser() {
  document.getElementById('current-user-name').textContent = state.userName || '未設定';
}

function renderPassword() {
  document.querySelectorAll('[data-password]').forEach(el => {
    el.textContent = state.unlockPassword;
  });
}

function renderConnection(connected) {
  const dot = document.getElementById('connection-dot');
  dot.className = `w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-berry-600'}`;
  dot.title = connected ? '已連線，資料即時同步中' : '連線中斷，重新連線中…';
  document.getElementById('offline-banner').classList.toggle('hidden', connected);
}

// ==========================================
// 需要登入暱稱的操作
// ==========================================

async function ensureName() {
  if (!state.userName) {
    setUserName(await askName());
    renderUser();
  }
  return state.userName;
}

/** 執行 API 操作並以 Toast 回報錯誤 */
async function run(task) {
  try {
    await task();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// ==========================================
// 打勾與題庫編輯
// ==========================================

async function toggleCheck(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  const by = await ensureName();
  const record = checkOf(itemId);

  if (!record) {
    await run(async () => {
      const { result } = await api.check(itemId, by);
      showToast(`已打勾紀錄！時間：${result.timestamp}`, 'success');
    });
    return;
  }

  askPassword({
    subtitle: '取消已打勾的紀錄需輸入解鎖密碼',
    targetLabel: '欲取消勾選項目：',
    targetTitle: describeItem(collection, item),
    targetMeta: `原打勾時間：${record.timestamp}（${record.by}）`,
    cancelLabel: '保留勾選',
    confirmLabel: '確認取消打勾',
    onConfirm: async password => {
      await api.uncheck(itemId, by, password);
      showToast('密碼正確，已取消打勾並清除時間紀錄。', 'info');
    },
  });
}

async function createItem(collection) {
  const by = await ensureName();
  openEditor({
    collection,
    item: null,
    onSubmit: async values => {
      await api.createItem(collection, values, by);
      showToast(`已新增至「${COLLECTIONS[collection].label}」`, 'success');
    },
  });
}

async function editItem(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  const by = await ensureName();
  openEditor({
    collection,
    item,
    onSubmit: async values => {
      await api.updateItem(collection, itemId, values, by);
      showToast('已儲存修改，所有人畫面同步更新', 'success');
    },
  });
}

async function deleteItem(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  const by = await ensureName();
  askPassword({
    subtitle: '刪除題目需輸入解鎖密碼',
    targetLabel: '欲刪除項目（打勾紀錄將一併清除）：',
    targetTitle: describeItem(collection, item),
    cancelLabel: '保留題目',
    confirmLabel: '確認刪除',
    onConfirm: async password => {
      await api.deleteItem(collection, itemId, by, password);
      showToast('已刪除項目', 'info');
    },
  });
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
    if (await copyText(state.unlockPassword)) {
      showToast(`已複製解鎖密碼：${state.unlockPassword}`, 'success');
    }
  },
  'export-report': async () => {
    const report = buildReport();
    downloadReport(report);
    await copyText(report);
    showToast('已下載報告，並複製完整 Check List 與時間紀錄至剪貼簿！', 'success');
  },
  'open-activity': openActivity,
  'change-name': async () => {
    setUserName(await askName(state.userName));
    renderUser();
    showToast(`之後的紀錄將以「${state.userName}」署名`, 'success');
  },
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
  renderTabs();
  renderUser();

  try {
    state.unlockPassword = (await api.getConfig()).unlockPassword;
    renderPassword();
  } catch (err) {
    showToast(err.message, 'error');
  }

  connect({
    onState: shared => {
      state.shared = shared;
      renderAll();
    },
    onPresence: online => {
      document.getElementById('online-count').textContent = online;
    },
    onConnection: renderConnection,
  });

  if (!state.userName) await ensureName();
}

init();
