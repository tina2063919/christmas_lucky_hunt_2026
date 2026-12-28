/** 主辦人：Lucky Dice 玩家擲骰成績登記（可記錄多筆，計入積分排行榜） */

import { PLAYERS, DICE_ROLLS, DICE_TRIPLE_BONUS, ADJUST_REASON_MAX, diceScore } from '../catalog.js';
import { escapeHtml } from '../utils.js';
import { state, diceOf } from '../state.js';
import { historyDetails, openedPlayers } from '../components.js';

const emptyDraft = () => ({ rolls: Array(DICE_ROLLS).fill(''), note: '' });
const draftOf = player => state.ui.diceDraft[player] ?? emptyDraft();
const isComplete = draft => draft.rolls.every(Boolean);

function renderEntry(player, entry) {
  const { isTriple, total } = diceScore(entry.rolls);
  return `
    <li class="flex items-center gap-2 border-b border-dashed border-hinoki-500/25 pb-1">
      <span class="w-10 shrink-0 font-display font-bold text-forest-800">+${total}</span>
      <span class="flex-1 min-w-0 text-forest-700">${entry.rolls.join('-')}${isTriple ? ` <strong class="text-berry-700">三同點 +${DICE_TRIPLE_BONUS}</strong>` : ''}${entry.note ? `<span class="text-hinoki-700 ml-1.5 break-words">${escapeHtml(entry.note)}</span>` : ''}</span>
      <span class="shrink-0 text-[10px] text-hinoki-700 font-mono">${escapeHtml(entry.timestamp.slice(5, 16))}</span>
      <button data-action="dice-delete" data-player="${escapeHtml(player)}" data-id="${escapeHtml(entry.id)}" title="刪除這筆"
        class="item-tool is-danger shrink-0"><i class="fa-solid fa-trash-can"></i></button>
    </li>`;
}

function renderCard(player, opened) {
  const draft = draftOf(player);
  const entries = diceOf(player);
  const total = entries.reduce((sum, e) => sum + diceScore(e.rolls).total, 0);
  const name = escapeHtml(player);
  const selects = draft.rolls.map((value, i) => `
    <select data-dice-player="${name}" data-roll="${i}" aria-label="${name} 第 ${i + 1} 次"
      class="bg-cream-50 border-2 border-hinoki-500/50 rounded-lg px-1.5 py-1 text-sm font-display font-bold text-forest-900 focus:outline-none focus:border-forest-800">
      <option value="">–</option>
      ${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}" ${value === String(n) ? 'selected' : ''}>${n}</option>`).join('')}
    </select>`).join('');

  return `
    <div class="rounded-xl p-3.5 border bg-cream-100 border-hinoki-500/30">
      <div class="flex items-center justify-between gap-2">
        <span class="font-serifTC font-bold text-lg text-forest-900">${name}</span>
        ${entries.length
          ? `<span class="font-display font-bold text-2xl text-berry-700">${total}<span class="text-xs text-hinoki-700 ml-0.5">分</span></span>`
          : '<span class="text-hinoki-700 text-xs">尚未擲骰</span>'}
      </div>
      <div class="flex flex-wrap items-center gap-1.5 mt-2">
        ${selects}
        <input type="text" maxlength="${ADJUST_REASON_MAX}" placeholder="備註（可不填）"
          data-dice-note="${name}" value="${escapeHtml(draft.note)}" aria-label="${name} 備註"
          class="field-input !py-1 flex-1 min-w-[7rem] !w-auto text-sm">
        <button data-action="dice-add" data-player="${name}"
          class="px-2.5 py-1 rounded-lg bg-forest-800 hover:bg-forest-700 text-cream-50 text-xs font-bold transition active:scale-95">
          <i class="fa-solid fa-plus"></i> 記錄${isComplete(draft) ? ` +${diceScore(draft.rolls.map(Number)).total} 分` : ''}
        </button>
      </div>
      ${historyDetails(player, entries.map(e => renderEntry(player, e)), opened.has(player))}
    </div>`;
}

export function renderDiceScores() {
  const list = document.getElementById('dice-scores');
  const opened = openedPlayers(list);
  list.innerHTML = PLAYERS.map(player => renderCard(player, opened)).join('');
  // 分頁按鈕：已登記成績的玩家數
  document.querySelector('[data-badge="dice"]').textContent =
    `${PLAYERS.filter(player => diceOf(player).length).length}/${PLAYERS.length}`;
}

/** 更新草稿：某一次的點數，或備註 */
export function updateDiceDraft(player, { roll, value, note }) {
  const draft = draftOf(player);
  if (roll !== undefined) draft.rolls[roll] = value;
  if (note !== undefined) draft.note = note;
  state.ui.diceDraft[player] = draft;
}

/** 讀取要記錄的點數與備註；點數未選滿時回傳 null */
export function readDiceDraft(player) {
  const draft = draftOf(player);
  return isComplete(draft) ? { rolls: draft.rolls.map(Number), note: draft.note } : null;
}

/** 還原草稿，null 代表清空 */
export function setDiceDraft(player, draft) {
  if (draft) state.ui.diceDraft[player] = draft;
  else delete state.ui.diceDraft[player];
}
