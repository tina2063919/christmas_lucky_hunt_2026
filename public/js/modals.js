/**
 * 各種 Modal
 * - askPassword：密碼驗證（取消打勾、刪除題目）
 * - openEditor ：新增／編輯題目（欄位依 shared/catalog.js 自動產生）
 * - askName    ：設定暱稱
 * - openActivity：協作動態紀錄
 */

import { COLLECTIONS, ELECTRONIC_LEVEL_POINTS } from '../shared/catalog.js';
import { escapeHtml } from './utils.js';
import { state } from './state.js';

// ==========================================
// 共用開關邏輯
// ==========================================
let openModalEl = null;

function open(modal, focusEl) {
  openModalEl = modal;
  modal.classList.remove('hidden');
  if (focusEl) setTimeout(() => focusEl.focus(), 80);
}

function close(modal) {
  modal.classList.add('hidden');
  if (openModalEl === modal) openModalEl = null;
}

/** 點擊背景、[data-close] 按鈕或按 Esc 皆可關閉（暱稱 Modal 除外，必須填寫） */
export function initModals() {
  document.querySelectorAll('.modal-backdrop').forEach(modal => {
    if (modal.id === 'name-modal') return;
    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('[data-close]')) close(modal);
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openModalEl && openModalEl.id !== 'name-modal') close(openModalEl);
  });
}

function field(modal, name) {
  return modal.querySelector(`[data-field="${name}"]`);
}

function showError(modal, message) {
  const el = field(modal, 'error');
  el.querySelector('span').textContent = message;
  el.classList.remove('hidden');

  const card = modal.querySelector('.modal-card');
  card.classList.remove('animate-shake');
  void card.offsetWidth; // 重新觸發動畫
  card.classList.add('animate-shake');
}

function hideError(modal) {
  field(modal, 'error').classList.add('hidden');
}

// ==========================================
// 密碼驗證
// ==========================================

/**
 * @param {object} opts
 * @param {string} opts.subtitle
 * @param {string} opts.targetLabel
 * @param {string} opts.targetTitle
 * @param {string} [opts.targetMeta]
 * @param {string} opts.cancelLabel
 * @param {string} opts.confirmLabel
 * @param {(password: string) => Promise<void>} opts.onConfirm  密碼錯誤時應丟出 status 403 的錯誤
 */
export function askPassword({ subtitle, targetLabel, targetTitle, targetMeta = '', cancelLabel, confirmLabel, onConfirm }) {
  const modal = document.getElementById('password-modal');
  const input = document.getElementById('password-input');
  const form = modal.querySelector('form');

  field(modal, 'subtitle').textContent = subtitle;
  field(modal, 'target-label').textContent = targetLabel;
  field(modal, 'target-title').textContent = targetTitle;
  field(modal, 'target-meta').textContent = targetMeta;
  field(modal, 'cancel-label').textContent = cancelLabel;
  field(modal, 'confirm-label').textContent = confirmLabel;
  input.value = '';
  hideError(modal);

  form.onsubmit = async e => {
    e.preventDefault();
    try {
      await onConfirm(input.value.trim());
      close(modal);
    } catch (err) {
      showError(modal, err.status === 403 ? '密碼錯誤，維持原狀態！' : err.message);
      input.select();
    }
  };

  open(modal, input);
}

// ==========================================
// 新增／編輯題目
// ==========================================

function renderField(def, value) {
  const id = `editor-${def.key}`;
  const label = `<label for="${id}" class="field-label">${escapeHtml(def.label)}${def.required ? ' <span class="text-berry-700">*</span>' : ''}</label>`;
  const common = `id="${id}" name="${def.key}" class="field-input" ${def.required ? 'required' : ''}`;
  const placeholder = def.placeholder ? `placeholder="${escapeHtml(def.placeholder)}"` : '';

  switch (def.type) {
    case 'select':
      return `${label}
        <select ${common}>
          ${def.options.map(opt => `<option value="${escapeHtml(opt)}" ${opt === value ? 'selected' : ''}>${escapeHtml(opt)}</option>`).join('')}
        </select>`;
    case 'int':
      return `${label}<input type="number" ${common} min="${def.min}" max="${def.max}" step="1" value="${escapeHtml(value)}" />`;
    case 'textarea':
      return `${label}<textarea ${common} maxlength="${def.max}" ${placeholder}>${escapeHtml(value)}</textarea>`;
    default:
      return `${label}<input type="text" ${common} maxlength="${def.max}" ${placeholder} value="${escapeHtml(value)}" />`;
  }
}

/** 新增題目時的預設值 */
function defaultsFor(collection) {
  const defaults = {};
  for (const def of COLLECTIONS[collection].fields) {
    if (def.type === 'select') defaults[def.key] = def.options[0];
    else if (def.type === 'int') defaults[def.key] = def.min;
    else defaults[def.key] = '';
  }
  if (collection === 'electronic') defaults.points = ELECTRONIC_LEVEL_POINTS[1];
  if (collection === 'secrets') {
    const count = state.shared?.collections.secrets.length ?? 0;
    defaults.code = `SM-${String(count + 1).padStart(2, '0')}`;
  }
  return defaults;
}

/**
 * @param {object} opts
 * @param {string} opts.collection
 * @param {object|null} opts.item  編輯時傳入原資料，新增時為 null
 * @param {(values: object) => Promise<void>} opts.onSubmit
 */
export function openEditor({ collection, item, onSubmit }) {
  const schema = COLLECTIONS[collection];
  const modal = document.getElementById('editor-modal');
  const form = modal.querySelector('form');
  const values = item ?? defaultsFor(collection);

  field(modal, 'kicker').textContent = item ? 'EDIT ENTRY' : 'NEW ENTRY';
  field(modal, 'heading').textContent = `${item ? '編輯' : '新增'}｜${schema.label}`;
  field(modal, 'fields').innerHTML = schema.fields
    .map(def => `<div>${renderField(def, values[def.key] ?? '')}</div>`)
    .join('');
  hideError(modal);

  // 電子任務卡：切換關卡等級時自動帶入建議基本分
  if (collection === 'electronic') {
    form.elements.level.addEventListener('change', () => {
      const suggested = ELECTRONIC_LEVEL_POINTS[form.elements.level.value];
      if (suggested !== undefined) form.elements.points.value = suggested;
    });
  }

  form.onsubmit = async e => {
    e.preventDefault();
    const data = {};
    for (const def of schema.fields) {
      const raw = form.elements[def.key].value;
      data[def.key] = def.type === 'int' ? Number(raw) : raw.trim();
    }
    try {
      await onSubmit(data);
      close(modal);
    } catch (err) {
      showError(modal, err.message);
    }
  };

  open(modal, form.querySelector('.field-input'));
}

// ==========================================
// 暱稱
// ==========================================

/** @returns {Promise<string>} 使用者輸入的暱稱 */
export function askName(current = '') {
  const modal = document.getElementById('name-modal');
  const input = document.getElementById('name-input');
  const form = modal.querySelector('form');
  input.value = current;

  return new Promise(resolve => {
    form.onsubmit = e => {
      e.preventDefault();
      const name = input.value.trim();
      if (!name) {
        input.focus();
        return;
      }
      close(modal);
      resolve(name);
    };
    open(modal, input);
  });
}

// ==========================================
// 協作動態紀錄
// ==========================================

export function renderActivity() {
  const list = document.getElementById('activity-list');
  const entries = state.shared?.activity ?? [];
  list.innerHTML = entries.length
    ? entries.map(entry => `
        <li class="rounded-xl bg-cream-50 border border-hinoki-500/30 px-3 py-2">
          <div class="flex items-center justify-between gap-2 text-[11px]">
            <span class="font-bold text-hinoki-700"><i class="fa-solid fa-user-pen mr-1"></i>${escapeHtml(entry.by)}</span>
            <span class="font-mono text-forest-700">${escapeHtml(entry.at)}</span>
          </div>
          <div class="text-xs text-forest-900 mt-0.5">${escapeHtml(entry.text)}</div>
        </li>`).join('')
    : '<li class="text-center text-sm text-hinoki-700 py-8">目前還沒有任何協作紀錄</li>';
}

export function openActivity() {
  renderActivity();
  open(document.getElementById('activity-modal'));
}
