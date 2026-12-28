/** 各分頁共用的小元件（回傳 HTML 字串） */

import { escapeHtml } from './utils.js';
import { state, checkOf, issueOf } from './state.js';
import { SCORED_COLLECTIONS, completersOf, isMultiCompleter, hasIssue, ISSUE_ALL, hasRankBonus } from './catalog.js';

const ACTIVE_FILTER = 'bg-forest-800 text-cream-50';
const INACTIVE_FILTER = 'bg-cream-200 text-forest-800 hover:bg-cream-300';

/**
 * 打勾狀態
 * - 主辦人：可點擊打勾／取消打勾（取消前會確認），計分任務可修改完成者
 * - 訪客：僅顯示完成狀態
 * @param {string} collection
 * @param {object} item
 * @param {{ unchecked: string, checked: string }} labels
 */
export function checkButton(collection, item, labels) {
  const record = checkOf(item.id);
  const names = completersOf(record);
  const nameText = isMultiCompleter(collection) && hasRankBonus(item)
    ? names.map((name, i) => `${i + 1}.${name}`).join('、')
    : names.join('、');
  // 秘密任務的得分者由「發放」決定，不在這裡顯示或修改；發放給全員時才需要選有誰完成
  const showCompleters = !hasIssue(collection) || issueOf(item.id)?.to === ISSUE_ALL;
  const canEditCompleters = showCompleters && state.isEditor && record && SCORED_COLLECTIONS.includes(collection);
  const completerChip = showCompleters && names.length ? `
    <span class="text-[11px] font-bold text-cream-50 bg-hinoki-600 px-2 py-0.5 rounded flex items-start gap-1 max-w-[12rem] leading-snug">
      <i class="fa-solid fa-user-check text-[10px] mt-[3px] shrink-0"></i><span>${escapeHtml(nameText)}</span>
    </span>` : (canEditCompleters ? '<span class="text-[11px] text-hinoki-700">無人得分</span>' : '');
  const completer = canEditCompleters ? `
    <span class="flex items-center gap-1">
      ${completerChip}
      <button data-action="edit-completers" data-collection="${collection}" data-id="${escapeHtml(item.id)}" class="item-tool !w-6 !h-6 !text-[10px]" title="修改完成者">
        <i class="fa-solid fa-user-pen"></i>
      </button>
    </span>` : completerChip;
  const timestamp = record ? `
    ${completer}
    <span class="text-[11px] font-mono text-forest-700 bg-forest-800/10 px-2 py-0.5 rounded flex items-center gap-1">
      <i class="fa-regular fa-clock text-[10px]"></i> ${escapeHtml(record.timestamp)}
    </span>` : '';

  if (!state.isEditor) {
    return record
      ? `
        <div class="flex flex-col items-end gap-1">
          <span class="px-3 py-1.5 rounded-xl bg-forest-800 text-cream-50 text-xs font-bold flex items-center gap-1.5">
            <i class="fa-solid fa-square-check text-hinoki-400 text-sm"></i><span>${labels.checked}</span>
          </span>
          ${timestamp}
        </div>`
      : `
        <span class="px-3 py-1.5 rounded-xl bg-cream-200/70 text-hinoki-700 border border-dashed border-hinoki-500/40 text-xs font-bold flex items-center gap-1.5">
          <i class="fa-regular fa-square text-sm"></i><span>尚未完成</span>
        </span>`;
  }

  const dataAttrs = `data-action="toggle-check" data-collection="${collection}" data-id="${escapeHtml(item.id)}"`;

  if (!record) {
    return `
      <button ${dataAttrs}
        class="px-3 py-1.5 rounded-xl bg-cream-200 hover:bg-hinoki-500 hover:text-cream-50 text-forest-800 border border-hinoki-500/40 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer">
        <i class="fa-regular fa-square text-sm"></i>
        <span>${labels.unchecked}</span>
      </button>`;
  }

  return `
    <div class="flex flex-col items-end gap-1">
      <button ${dataAttrs}
        class="px-3 py-1.5 rounded-xl bg-forest-800 hover:bg-forest-700 text-cream-50 text-xs font-bold flex items-center gap-1.5 transition shadow-xs cursor-pointer">
        <i class="fa-solid fa-square-check text-hinoki-400 text-sm"></i>
        <span>${labels.checked}</span>
      </button>
      ${timestamp}
    </div>`;
}

/** 卡片上的「編輯／刪除」小圖示 */
export function itemTools(collection, item) {
  if (!state.isEditor) return '';
  const attrs = `data-collection="${collection}" data-id="${escapeHtml(item.id)}"`;
  return `
    <span class="inline-flex items-center gap-1 shrink-0">
      <button data-action="edit-item" ${attrs} class="item-tool" title="編輯"><i class="fa-solid fa-pen"></i></button>
      <button data-action="delete-item" ${attrs} class="item-tool is-danger" title="刪除"><i class="fa-solid fa-trash-can"></i></button>
    </span>`;
}

/**
 * 篩選按鈕列
 * @param {string} collection  對應 state.ui.filters 的鍵
 * @param {{ value: string, label: string }[]} options
 * @param {string} active
 * @param {string} sizeClass   按鈕尺寸（沿用原設計的 py-1 / py-1.5 差異）
 */
export function filterButtons(collection, options, active, sizeClass = 'px-3 py-1.5') {
  return options.map(({ value, label }) => `
    <button data-action="filter" data-collection="${collection}" data-value="${escapeHtml(value)}"
      class="${sizeClass} rounded-lg text-xs font-medium transition ${value === active ? ACTIVE_FILTER : INACTIVE_FILTER}">
      ${escapeHtml(label)}
    </button>`).join('');
}

/** 清單為空時的提示 */
export function emptyState(message) {
  return `
    <div class="col-span-full text-center text-sm text-hinoki-700 py-10 rounded-xl border-2 border-dashed border-hinoki-500/40 bg-cream-50">
      <i class="fa-regular fa-folder-open text-xl mb-1 block"></i>${escapeHtml(message)}
    </div>`;
}

/** 某位玩家的紀錄明細：預設收合，點擊展開（分數調配、骰子成績） */
export function historyDetails(player, rows, open) {
  if (!rows.length) return '';
  return `
    <details class="mt-2.5" data-player="${escapeHtml(player)}" ${open ? 'open' : ''}>
      <summary class="text-xs text-hinoki-700 font-bold cursor-pointer select-none hover:text-berry-700">
        明細 ${rows.length} 筆（點擊展開／收合）
      </summary>
      <ul class="mt-1.5 space-y-1 text-xs">${rows.join('')}</ul>
    </details>`;
}

/** 目前展開明細的玩家：重新渲染前記下，渲染後保持展開 */
export const openedPlayers = list =>
  new Set([...list.querySelectorAll('details[open]')].map(d => d.dataset.player));
