/** 分頁四：Lucky Dice 玩家擲骰成績登記（計入積分排行榜） */

import { PLAYERS, DICE_ROLLS, DICE_TRIPLE_BONUS, diceScore } from '../catalog.js';
import { escapeHtml } from '../utils.js';
import { state, diceOf } from '../state.js';

/** 下拉選單目前的點數（尚未儲存的草稿優先） */
function draftOf(player) {
  return state.ui.diceDraft[player] ?? (diceOf(player) ?? []).map(String);
}

/** 草稿與已儲存的點數不同時，提示尚未儲存 */
function isDirty(player) {
  const saved = (diceOf(player) ?? []).map(String);
  const draft = state.ui.diceDraft[player];
  return Boolean(draft) && draft.join() !== saved.join();
}

function scoreText(rolls) {
  if (!rolls) return '<span class="text-hinoki-700 text-xs">尚未擲骰</span>';
  const { sum, isTriple, total } = diceScore(rolls);
  return `
    <span class="text-xs text-forest-700">${rolls.join(' + ')}${isTriple ? ` ＝ ${sum} <strong class="text-berry-700">+${DICE_TRIPLE_BONUS} 三同點</strong>` : ''}</span>
    <span class="font-display font-bold text-lg text-berry-700">${total}<span class="text-[11px] text-hinoki-700 ml-0.5">分</span></span>`;
}

function renderViewerRow(player) {
  return `
    <div class="flex items-center justify-between gap-2 rounded-xl px-3 py-2 bg-cream-100 border border-hinoki-500/30">
      <span class="font-serifTC font-bold text-forest-900">${escapeHtml(player)}</span>
      <span class="flex items-center gap-2">${scoreText(diceOf(player))}</span>
    </div>`;
}

function renderEditorRow(player) {
  const draft = draftOf(player);
  const saved = diceOf(player);
  const name = escapeHtml(player);
  const selects = Array.from({ length: DICE_ROLLS }, (_, i) => `
    <select data-dice-player="${name}" data-roll="${i}" aria-label="${name} 第 ${i + 1} 次"
      class="bg-cream-50 border-2 border-hinoki-500/50 rounded-lg px-1.5 py-1 text-sm font-display font-bold text-forest-900 focus:outline-none focus:border-forest-800">
      <option value="">–</option>
      ${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${draft[i] === String(n) ? 'selected' : ''}>${n}</option>`).join('')}
    </select>`).join('');

  const preview = draft.length === DICE_ROLLS && draft.every(Boolean)
    ? diceScore(draft.map(Number)).total
    : null;

  return `
    <div class="rounded-xl px-3 py-2 border ${isDirty(player) ? 'bg-hinoki-500/10 border-hinoki-600' : 'bg-cream-100 border-hinoki-500/30'}">
      <div class="flex items-center justify-between gap-2">
        <span class="font-serifTC font-bold text-forest-900">${name}</span>
        <span class="text-xs text-hinoki-700">
          ${preview !== null ? `<strong class="font-display text-base text-berry-700">${preview}</strong> 分` : ''}
          ${isDirty(player) ? '<span class="text-berry-700 font-bold ml-1">未儲存</span>' : ''}
        </span>
      </div>
      <div class="flex items-center gap-1.5 mt-1.5">
        ${selects}
        <button data-action="save-dice" data-player="${name}"
          class="ml-auto px-2.5 py-1 rounded-lg bg-forest-800 hover:bg-forest-700 text-cream-50 text-xs font-bold transition active:scale-95">
          儲存
        </button>
        ${saved ? `
          <button data-action="clear-dice" data-player="${name}" title="清除成績"
            class="item-tool is-danger"><i class="fa-solid fa-eraser"></i></button>` : ''}
      </div>
    </div>`;
}

export function renderDiceScores() {
  const render = state.isEditor ? renderEditorRow : renderViewerRow;
  document.getElementById('dice-scores').innerHTML = PLAYERS.map(render).join('');
  // 分頁按鈕：已登記成績的玩家數
  document.querySelector('[data-badge="dice"]').textContent =
    `${PLAYERS.filter(player => diceOf(player)).length}/${PLAYERS.length}`;
}

/** 下拉選單變更：更新草稿 */
export function updateDiceDraft(select) {
  const player = select.dataset.dicePlayer;
  const draft = [...draftOf(player)];
  while (draft.length < DICE_ROLLS) draft.push('');
  draft[Number(select.dataset.roll)] = select.value;
  state.ui.diceDraft[player] = draft;
}

/** 讀取要儲存的點數；未選滿時回傳 null */
export function readDiceDraft(player) {
  const draft = draftOf(player);
  if (draft.length !== DICE_ROLLS || !draft.every(Boolean)) return null;
  return draft.map(Number);
}

export function clearDiceDraft(player) {
  delete state.ui.diceDraft[player];
}
