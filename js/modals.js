/**
 * 各種 Modal
 * - askPassword：密碼驗證（取消打勾、刪除題目）
 * - openEditor ：新增／編輯題目（欄位依 shared/catalog.js 自動產生）
 * - openUnlock ：主辦人密碼解鎖（連點 logo 五下開啟）
 */

import { COLLECTIONS, ELECTRONIC_LEVEL_POINTS } from './catalog.js';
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

/** 點擊背景、[data-close] 按鈕或按 Esc 皆可關閉 */
export function initModals() {
  document.querySelectorAll('.modal-backdrop').forEach(modal => {
    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('[data-close]')) close(modal);
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openModalEl) close(openModalEl);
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
 * @param {(password: string) => Promise<void>} opts.onConfirm  密碼錯誤或儲存失敗時應丟出帶訊息的錯誤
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

  const submit = form.querySelector('button[type=submit]');
  form.onsubmit = async e => {
    e.preventDefault();
    submit.disabled = true;
    try {
      await onConfirm(input.value.trim());
      close(modal);
    } catch (err) {
      showError(modal, err.message);
      input.select();
    } finally {
      submit.disabled = false;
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

  const submit = form.querySelector('button[type=submit]');
  form.onsubmit = async e => {
    e.preventDefault();
    const data = {};
    for (const def of schema.fields) {
      const raw = form.elements[def.key].value;
      data[def.key] = def.type === 'int' ? Number(raw) : raw.trim();
    }
    submit.disabled = true;
    try {
      await onSubmit(data);
      close(modal);
    } catch (err) {
      showError(modal, err.message);
    } finally {
      submit.disabled = false;
    }
  };

  open(modal, form.querySelector('.field-input'));
}

// ==========================================
// 主辦人解鎖
// ==========================================

/**
 * @param {(password: string) => Promise<void>} onSubmit  密碼錯誤或驗證失敗時應丟出錯誤
 */
export function openUnlock(onSubmit) {
  const modal = document.getElementById('unlock-modal');
  const input = document.getElementById('unlock-input');
  const form = modal.querySelector('form');
  const submit = form.querySelector('button[type=submit]');
  input.value = '';
  hideError(modal);

  form.onsubmit = async e => {
    e.preventDefault();
    if (!input.value) return input.focus();
    submit.disabled = true;
    try {
      await onSubmit(input.value);
      close(modal);
    } catch (err) {
      showError(modal, err.message);
      input.select();
    } finally {
      submit.disabled = false;
    }
  };

  open(modal, input);
}
