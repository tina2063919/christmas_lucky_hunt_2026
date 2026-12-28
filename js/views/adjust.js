/** 主辦人：分數調配（給玩家額外加分或扣分，計入積分排行榜） */

import { PLAYERS, ADJUST_LIMIT, ADJUST_REASON_MAX } from '../catalog.js';
import { escapeHtml } from '../utils.js';
import { adjustmentsOf, adjustmentTotal } from '../state.js';
import { historyDetails, openedPlayers } from '../components.js';
import { signed } from './scoreboard.js';

/** 目前累計的調整：加分綠、扣分紅、沒調整灰 */
function totalBadge(total) {
  if (total > 0) {
    return `<span class="text-xs text-forest-700">已額外加分</span>
      <span class="font-display font-bold text-2xl text-forest-800">${signed(total)}<span class="text-xs text-hinoki-700 ml-0.5">分</span></span>`;
  }
  if (total < 0) {
    return `<span class="text-xs text-berry-700">已扣分</span>
      <span class="font-display font-bold text-2xl text-berry-700">${signed(total)}<span class="text-xs text-hinoki-700 ml-0.5">分</span></span>`;
  }
  return '<span class="text-xs text-hinoki-700">尚未調整</span>';
}

function renderHistory(player, entries, open) {
  const name = escapeHtml(player);
  return historyDetails(player, entries.map(e => `
        <li class="flex items-center gap-2 border-b border-dashed border-hinoki-500/25 pb-1">
          <span class="w-12 shrink-0 font-display font-bold ${e.points < 0 ? 'text-berry-700' : 'text-forest-800'}">${signed(e.points)}</span>
          <span class="flex-1 min-w-0 truncate text-forest-700">${e.reason ? escapeHtml(e.reason) : '<span class="text-hinoki-600">（無備註）</span>'}</span>
          <span class="shrink-0 text-[10px] text-hinoki-700 font-mono">${escapeHtml(e.timestamp.slice(5, 16))}</span>
          <button data-action="adjust-delete" data-player="${name}" data-id="${escapeHtml(e.id)}" title="刪除這筆"
            class="item-tool is-danger shrink-0"><i class="fa-solid fa-trash-can"></i></button>
        </li>`), open);
}

function renderCard(player, draft, open) {
  const entries = adjustmentsOf(player);
  const total = adjustmentTotal(player);
  const name = escapeHtml(player);
  return `
    <div class="rounded-xl p-3.5 border ${total ? 'bg-cream-100 border-hinoki-500/50' : 'bg-cream-100/60 border-hinoki-500/30'}">
      <div class="flex items-center justify-between gap-2">
        <span class="font-serifTC font-bold text-lg text-forest-900">${name}</span>
        <span class="flex items-baseline gap-1.5">${totalBadge(total)}</span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 mt-2">
        <input type="number" step="1" min="-${ADJUST_LIMIT}" max="${ADJUST_LIMIT}" placeholder="分數"
          data-adjust-points="${name}" value="${escapeHtml(draft.points ?? '')}" aria-label="${name} 調整分數"
          class="field-input !w-20 !py-1 text-center font-display font-bold">
        <input type="text" maxlength="${ADJUST_REASON_MAX}" placeholder="備註（可不填）"
          data-adjust-reason="${name}" value="${escapeHtml(draft.reason ?? '')}" aria-label="${name} 備註"
          class="field-input !py-1 flex-1 min-w-[7rem] text-sm">
        <button data-action="adjust-add" data-player="${name}" data-sign="1"
          class="px-2.5 py-1 rounded-lg bg-forest-800 hover:bg-forest-700 text-cream-50 text-xs font-bold transition active:scale-95">
          <i class="fa-solid fa-plus"></i> 加分
        </button>
        <button data-action="adjust-add" data-player="${name}" data-sign="-1"
          class="px-2.5 py-1 rounded-lg bg-berry-700 hover:bg-berry-800 text-cream-50 text-xs font-bold transition active:scale-95">
          <i class="fa-solid fa-minus"></i> 扣分
        </button>
      </div>
      ${renderHistory(player, entries, open)}
    </div>`;
}

/** 重新渲染前記下輸入到一半的內容，避免每分鐘自動更新時被清掉 */
function readDrafts(list) {
  const drafts = {};
  list.querySelectorAll('[data-adjust-points]').forEach(input => {
    const player = input.dataset.adjustPoints;
    const reason = list.querySelector(`[data-adjust-reason="${CSS.escape(player)}"]`);
    drafts[player] = { points: input.value, reason: reason?.value ?? '' };
  });
  return drafts;
}

export function renderAdjust() {
  const list = document.getElementById('adjust-list');
  const drafts = readDrafts(list);
  const opened = openedPlayers(list);
  list.innerHTML = PLAYERS.map(p => renderCard(p, drafts[p] ?? {}, opened.has(p))).join('');

  const adjusted = PLAYERS.filter(p => adjustmentTotal(p) !== 0).length;
  document.querySelector('[data-badge="adjust"]').textContent = adjusted ? `${adjusted} 人` : '未調整';
}

/**
 * 讀取某位玩家輸入的分數與備註
 * @param {number} sign  1 = 加分、-1 = 扣分（以按鈕決定正負，輸入的正負號忽略）
 * @returns {{ points: number, reason: string } | null}
 */
export function readAdjustInput(player, sign) {
  const points = document.querySelector(`[data-adjust-points="${CSS.escape(player)}"]`);
  const reason = document.querySelector(`[data-adjust-reason="${CSS.escape(player)}"]`);
  const value = Math.abs(Number(points?.value));
  if (!points?.value.trim() || !Number.isInteger(value) || value === 0) return null;
  return { points: sign * value, reason: reason?.value ?? '' };
}

/** 填入（或清空）某位玩家的輸入欄：送出前先清空，儲存失敗再還原 */
export function setAdjustInput(player, { points = '', reason = '' } = {}) {
  const pointsInput = document.querySelector(`[data-adjust-points="${CSS.escape(player)}"]`);
  const reasonInput = document.querySelector(`[data-adjust-reason="${CSS.escape(player)}"]`);
  if (pointsInput) pointsInput.value = points;
  if (reasonInput) reasonInput.value = reason;
}
