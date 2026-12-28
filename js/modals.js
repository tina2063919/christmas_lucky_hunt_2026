/**
 * 各種 Modal
 * - askConfirm ：確認視窗（取消打勾、刪除題目）
 * - openEditor ：新增／編輯題目（欄位依 shared/catalog.js 自動產生）
 * - openCompleter：打勾計分任務時選擇完成者，或修改完成者
 * - openLogin  ：登入（玩家或主辦人，開啟網站時直接顯示）
 */

import { COLLECTIONS, ELECTRONIC_LEVEL_POINTS, PLAYERS, DEFAULT_RANK_POINTS, THEME_NAME_MAX, hasRankBonus, rankPointsOf } from './catalog.js';
import { escapeHtml } from './utils.js';
import { state, items, themes, themeOf } from './state.js';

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

/** 給各分頁自己的 Modal 使用（例如一番賞撕籤視窗），一樣支援點背景、[data-close]、Esc 關閉 */
export { open as openModal, close as closeModal };

/** 點擊背景、[data-close] 按鈕或按 Esc 皆可關閉（[data-persistent] 的視窗除外，例如登入） */
export function initModals() {
  document.querySelectorAll('.modal-backdrop:not([data-persistent])').forEach(modal => {
    modal.addEventListener('click', e => {
      if (e.target === modal || e.target.closest('[data-close]')) close(modal);
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && openModalEl && !openModalEl.hasAttribute('data-persistent')) close(openModalEl);
  });
}

/** 只有一句話和確認按鈕的提示視窗（彩蛋用） */
function openNotice(id) {
  const modal = document.getElementById(id);
  open(modal, modal.querySelector('[data-close]'));
}

/** 彩蛋：玩家連點 Logo 兩下 */
export const openLogoEgg = () => openNotice('logo-egg-modal');

/** 點擊頁尾小字 */
export const openFooterHint = () => openNotice('footer-hint-modal');

/** 彩蛋：玩家慷頁面右上角的「01」 */
export const openKangEgg = () => openNotice('kang-egg-modal');

/** 彩蛋：玩家岳「我的秘密任務」右上角的小鑽石 */
export const openYueEgg = () => openNotice('yue-egg-modal');

/** 彩蛋：玩家 Rose 我的任務中，隨機一張電子任務卡的蘋果圖示 */
export const openRoseEgg = () => openNotice('rose-egg-modal');

/** 彩蛋：玩家笨貓「我的任務」分頁按鈕上的魔術師圖示 */
export const openCatEgg = () => openNotice('cat-egg-modal');

/** 彩蛋：玩家咖咖「開啟手機通知」按鈕上的小蜜蜂 */
export const openBeeEgg = () => openNotice('bee-egg-modal');

/** 彩蛋：玩家 11 我的任務中，隨機一張咖底電子任務卡的皇冠圖示 */
export const openEmperorEgg = () => openNotice('emperor-egg-modal');

/** 彩蛋：玩家 Amber 電子任務標題分隔線上的小破洞 */
export const openAmberEgg = () => openNotice('amber-egg-modal');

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
// 確認視窗（取消打勾、刪除題目）
// ==========================================

/**
 * @param {object} opts
 * @param {string} opts.heading
 * @param {string} opts.targetLabel
 * @param {string} opts.targetTitle
 * @param {string} [opts.targetMeta]
 * @param {string} opts.cancelLabel
 * @param {string} opts.confirmLabel
 * @param {() => Promise<void>} opts.onConfirm  儲存失敗時應丟出帶訊息的錯誤
 */
export function askConfirm({ heading, targetLabel, targetTitle, targetMeta = '', cancelLabel, confirmLabel, onConfirm }) {
  const modal = document.getElementById('confirm-modal');
  const form = modal.querySelector('form');

  field(modal, 'heading').textContent = heading;
  field(modal, 'target-label').textContent = targetLabel;
  field(modal, 'target-title').textContent = targetTitle;
  field(modal, 'target-meta').textContent = targetMeta;
  field(modal, 'cancel-label').textContent = cancelLabel;
  field(modal, 'confirm-label').textContent = confirmLabel;
  hideError(modal);

  const submit = form.querySelector('button[type=submit]');
  form.onsubmit = async e => {
    e.preventDefault();
    submit.disabled = true;
    try {
      await onConfirm();
      close(modal);
    } catch (err) {
      showError(modal, err.message);
    } finally {
      submit.disabled = false;
    }
  };

  // 預設聚焦在「取消」，避免按 Enter 誤確認
  open(modal, form.querySelector('[data-close]'));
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
    case 'theme':
      return `${label}
        <div class="flex items-center gap-2">
          <select id="${id}" name="${def.key}" class="field-input min-w-0">
            ${themes().map(({ name }) => `<option value="${escapeHtml(name)}" ${name === value ? 'selected' : ''}>${escapeHtml(name)}</option>`).join('')}
            <option value="">＋ 新增主題…</option>
          </select>
          <button type="button" data-theme-edit class="item-tool shrink-0" title="修改這個主題" aria-label="修改這個主題"><i class="fa-solid fa-pen"></i></button>
        </div>
        <fieldset data-theme-panel disabled class="hidden mt-2 p-3 rounded-xl bg-cream-200/70 border border-hinoki-500/25">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label for="editor-themeName" class="field-label">主題名稱 <span class="text-berry-700">*</span></label>
              <input type="text" id="editor-themeName" name="themeName" class="field-input" required maxlength="${THEME_NAME_MAX}" />
            </div>
            <div>
              <label for="editor-themeZh" class="field-label">主題中文說明</label>
              <input type="text" id="editor-themeZh" name="themeZh" class="field-input" maxlength="${THEME_NAME_MAX}" />
            </div>
          </div>
          <p data-theme-hint class="text-[11px] text-hinoki-700 mt-2"></p>
        </fieldset>`;
    case 'rankPoints':
      return `
        <fieldset data-rank-panel>
          <legend class="field-label">${escapeHtml(def.label)} <span class="text-berry-700">*</span></legend>
          <div class="grid grid-cols-3 gap-2">
            ${value.map((points, i) => `
              <label class="text-xs text-forest-700">第 ${i + 1} 位
                <input type="number" name="${def.key}" class="field-input mt-1" required min="${def.min}" max="${def.max}" step="1" value="${points}" />
              </label>`).join('')}
          </div>
        </fieldset>`;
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
    else if (def.type === 'theme') defaults[def.key] = themes()[0]?.name ?? '';
    else if (def.type === 'rankPoints') defaults[def.key] = DEFAULT_RANK_POINTS;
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

/** 編輯時帶入的值：任務卡沒有自訂順位加分時，補上目前適用的額度 */
function valuesOf(collection, item) {
  if (collection !== 'electronic') return item;
  return { ...item, rankPoints: hasRankBonus(item) ? rankPointsOf(item) : DEFAULT_RANK_POINTS };
}

/**
 * 主題欄位：選「＋ 新增主題…」或按鉛筆時展開輸入欄
 * @returns {() => { original: string|null, name: string, zh: string } | null}  取得要新增／修改的主題，沒有則為 null
 */
function setupThemeField(form) {
  const select = form.elements.theme;
  const panel = form.querySelector('[data-theme-panel]');
  const editBtn = form.querySelector('[data-theme-edit]');
  const { themeName, themeZh } = form.elements;

  function toggle(show) {
    const isNew = !select.value;
    panel.classList.toggle('hidden', !show);
    panel.disabled = !show; // 收合時不驗證、不送出
    editBtn.classList.toggle('hidden', isNew);
    editBtn.setAttribute('aria-expanded', String(show));
    if (!show) return;
    themeName.value = select.value;
    themeZh.value = isNew ? '' : themeOf(select.value).zh;
    const count = items('electronic').filter(card => card.theme === select.value).length;
    panel.querySelector('[data-theme-hint]').textContent = isNew
      ? '儲存任務卡時會一併建立這個主題。'
      : `儲存後會套用到這個主題的所有任務卡（目前 ${count} 張）。`;
  }

  select.addEventListener('change', () => {
    toggle(!select.value);
    if (!select.value) themeName.focus();
  });
  editBtn.addEventListener('click', () => {
    toggle(panel.disabled);
    if (!panel.disabled) themeName.focus();
  });
  toggle(!select.value);

  return () => (panel.disabled ? null : {
    original: select.value || null,
    name: themeName.value.trim(),
    zh: themeZh.value.trim(),
  });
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
  const values = item ? valuesOf(collection, item) : defaultsFor(collection);

  field(modal, 'kicker').textContent = item ? 'EDIT ENTRY' : 'NEW ENTRY';
  field(modal, 'heading').textContent = `${item ? '編輯' : '新增'}｜${schema.label}`;
  field(modal, 'fields').innerHTML = schema.fields
    .map(def => `<div>${renderField(def, values[def.key] ?? '')}</div>`)
    .join('');
  hideError(modal);

  let readThemeChange = () => null;
  if (collection === 'electronic') {
    readThemeChange = setupThemeField(form);

    // 選「依回報順序加分」時才顯示各順位加分
    const rankPanel = form.querySelector('[data-rank-panel]');
    const syncRank = () => {
      const on = hasRankBonus({ rank: form.elements.rank.value });
      rankPanel.parentElement.classList.toggle('hidden', !on);
      rankPanel.disabled = !on;
    };
    form.elements.rank.addEventListener('change', syncRank);
    syncRank();

    // 切換關卡等級時自動帶入建議基本分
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
      if (def.type === 'rankPoints') {
        data[def.key] = [...form.querySelectorAll(`[name="${def.key}"]`)].map(input => Number(input.value));
        continue;
      }
      const raw = form.elements[def.key].value;
      data[def.key] = def.type === 'int' ? Number(raw) : raw.trim();
    }
    const themeChange = readThemeChange();
    if (themeChange) {
      data.theme = themeChange.name;
      data.themeChange = themeChange;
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
// 選擇完成者（打勾計分任務時）
// ==========================================

/**
 * @param {object} opts
 * @param {string} opts.heading       視窗標題
 * @param {string} opts.targetTitle   項目名稱
 * @param {string} opts.pointsText    計分說明
 * @param {boolean} opts.multiple     是否可依回報順序選擇多位完成者
 * @param {string[]} [opts.selected]  目前的完成者（修改時帶入）
 * @param {string} opts.confirmLabel
 * @param {boolean} [opts.allowNone]  是否提供「無人得分」選項
 * @param {string} [opts.allOption]   額外提供一個代表所有玩家的選項（例如「全員」），選取後回傳 [allOption]
 * @param {boolean} [opts.ordered]    多選時先後順序是否影響計分（預設是）
 * @param {'complete'|'issue'|'prize'} [opts.mode]  完成者（預設）、秘密任務發放對象或一番賞分發對象，影響視窗用語
 * @param {(names: string[]) => Promise<void>} opts.onConfirm  空陣列代表無人得分
 */
export function openCompleter({ heading, targetTitle, pointsText, multiple, selected = [], confirmLabel, allowNone = true, mode = 'complete', allOption = '', ordered = true, onConfirm }) {
  const modal = document.getElementById('completer-modal');
  const form = modal.querySelector('form');
  const submit = form.querySelector('button[type=submit]');
  const options = field(modal, 'options');

  let picked = [...selected];
  let noneChosen = false; // 是否明確選了「無人得分」

  const wording = {
    complete: { kicker: 'MISSION COMPLETE', target: '完成項目：', legend: '完成者' },
    issue: { kicker: 'SECRET DELIVERY', target: '發放項目：', legend: '發放給' },
    prize: { kicker: 'PRIZE DELIVERY', target: '分發獎品：', legend: '分發給' },
  }[mode];
  field(modal, 'kicker').textContent = wording.kicker;
  field(modal, 'target-label').textContent = wording.target;
  field(modal, 'legend').textContent = wording.legend;
  field(modal, 'heading').textContent = heading;
  field(modal, 'target-title').textContent = targetTitle;
  field(modal, 'points').textContent = pointsText;
  const multiHint = ordered ? '請依有效回報的先後順序點選玩家，再點一次可取消。' : '可選多位玩家，再點一次可取消。';
  field(modal, 'hint').textContent = multiple ? multiHint : '';
  field(modal, 'confirm-label').textContent = confirmLabel;
  hideError(modal);

  function render() {
    options.innerHTML = [
      ...PLAYERS.map(name => {
        const order = picked.indexOf(name);
        return `
          <button type="button" data-player="${escapeHtml(name)}" aria-pressed="${order >= 0}" class="completer-option">
            ${multiple && ordered && order >= 0 ? `<span class="completer-order">${order + 1}</span>` : ''}
            <span>${escapeHtml(name)}</span>
          </button>`;
      }),
      allOption
        ? `<button type="button" data-player="${escapeHtml(allOption)}" aria-pressed="${picked.includes(allOption)}" class="completer-option col-span-full"><i class="fa-solid fa-users"></i><span>${escapeHtml(allOption)}</span></button>`
        : '',
      allowNone
        ? `<button type="button" data-player="" aria-pressed="${noneChosen && picked.length === 0}" class="completer-option col-span-full is-muted">無人得分</button>`
        : '',
    ].join('');
  }

  options.onclick = e => {
    const btn = e.target.closest('[data-player]');
    if (!btn) return;
    const name = btn.dataset.player;
    hideError(modal);
    if (!name) {
      picked = [];
      noneChosen = true;
    } else if (picked.includes(name)) {
      picked = picked.filter(n => n !== name);
    } else {
      picked = multiple ? [...picked, name] : [name];
      noneChosen = false;
    }
    render();
  };

  form.onsubmit = async e => {
    e.preventDefault();
    if (picked.length === 0 && (!allowNone || (!noneChosen && selected.length === 0))) {
      showError(modal, allowNone ? '請選擇完成者，或選「無人得分」' : multiple ? '請至少選擇一位玩家' : '請選擇一位玩家');
      return;
    }
    submit.disabled = true;
    try {
      await onConfirm(picked);
      close(modal);
    } catch (err) {
      showError(modal, err.message);
    } finally {
      submit.disabled = false;
    }
  };

  render();
  open(modal, options.querySelector('button'));
}

// ==========================================
// 主辦人解鎖
// ==========================================

/**
 * 登入視窗：開啟網站時直接顯示，登入成功前無法關閉
 * @param {(password: string) => Promise<void>} onSubmit  密碼錯誤或驗證失敗時應丟出錯誤
 */
export function openLogin(onSubmit) {
  const modal = document.getElementById('login-modal');
  const input = document.getElementById('login-input');
  const form = modal.querySelector('form');
  const submit = form.querySelector('button[type=submit]');
  const label = field(modal, 'submit-label');
  input.value = '';
  hideError(modal);

  form.onsubmit = async e => {
    e.preventDefault();
    if (!input.value) return input.focus();
    submit.disabled = true;
    label.textContent = '登入中…';
    try {
      await onSubmit(input.value);
      close(modal);
    } catch (err) {
      showError(modal, err.message);
      input.select();
    } finally {
      submit.disabled = false;
      label.textContent = '登入';
    }
  };

  open(modal, input);
}
