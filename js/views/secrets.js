/** 分頁四：Secret Mission 秘密任務（只有主辦人看得到，直接顯示內容；玩家的遮罩在 mytasks.js） */

import { PLAYERS, SECRET_LEVELS, ISSUE_ALL, isIssuedTo, completersOf } from '../catalog.js';
import { escapeHtml } from '../utils.js';
import { state, items, checkOf, issueOf, isMissionDone, isMissionDoneBy } from '../state.js';
import { checkButton, itemTools, emptyState } from '../components.js';

const COLLECTION = 'secrets';

/** ① 發放：發給哪位玩家 */
function renderIssue(item) {
  const issue = issueOf(item.id);
  const id = escapeHtml(item.id);
  const attrs = `data-collection="${COLLECTION}" data-id="${id}"`;

  if (!issue) {
    return state.isEditor
      ? `<button data-action="issue-item" ${attrs}
          class="px-3 py-1.5 rounded-xl bg-cream-200 hover:bg-hinoki-500 hover:text-cream-50 text-forest-800 border border-hinoki-500/40 text-xs font-bold flex items-center gap-1.5 transition">
          <i class="fa-solid fa-paper-plane"></i> 標記發放
        </button>`
      : `<span class="text-xs text-hinoki-700">尚未發放</span>`;
  }

  return `
    <div class="flex flex-col items-end gap-1">
      <span class="flex items-center gap-1">
        <span class="px-2.5 py-1 rounded-xl bg-hinoki-600 text-cream-50 text-xs font-bold flex items-center gap-1.5">
          <i class="fa-solid fa-paper-plane"></i> 已發放給 ${escapeHtml(issue.to)}
        </span>
        ${state.isEditor ? `
          <button data-action="issue-item" ${attrs} class="item-tool" title="改發給別人"><i class="fa-solid fa-user-pen"></i></button>
          <button data-action="unissue-item" ${attrs} class="item-tool is-danger" title="取消發放"><i class="fa-solid fa-xmark"></i></button>` : ''}
      </span>
      <span class="text-[11px] font-mono text-forest-700 bg-forest-800/10 px-2 py-0.5 rounded flex items-center gap-1">
        <i class="fa-regular fa-clock text-[10px]"></i> ${escapeHtml(issue.timestamp)}
      </span>
    </div>`;
}

/** ② 完成：需先發放；完成後分數歸給拿到任務的玩家 */
function renderComplete(item) {
  if (state.isEditor && !issueOf(item.id) && !checkOf(item.id)) {
    return `
      <span class="px-3 py-1.5 rounded-xl bg-cream-200/60 text-hinoki-700/70 border border-dashed border-hinoki-500/40 text-xs font-bold flex items-center gap-1.5 cursor-not-allowed" title="請先標記發放">
        <i class="fa-regular fa-square text-sm"></i> 標記完成（請先發放）
      </span>`;
  }
  const checked = issueOf(item.id)?.to === ISSUE_ALL
    ? `已完成 ${completersOf(checkOf(item.id)).length}/${PLAYERS.length} 人`
    : '已完成';
  return checkButton(COLLECTION, item, { unchecked: '標記完成', checked });
}

function statusRow(step, label, control) {
  return `
    <div class="flex items-center justify-between gap-2">
      <span class="text-xs font-bold text-forest-800 flex items-center gap-1.5">
        <span class="w-5 h-5 rounded-full bg-forest-800 text-cream-50 text-[10px] font-display flex items-center justify-center">${step}</span>
        ${label}
      </span>
      ${control}
    </div>`;
}

function renderCard(item) {
  const level = SECRET_LEVELS[item.diff] ?? { points: 0, stars: '', badgeClass: 'bg-forest-700 text-cream-50' };

  return `
    <div class="journal-frame rounded-2xl bg-cream-100 p-4 sm:p-5 flex flex-col justify-between">
      <div>
        <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-dashed border-hinoki-500/50">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-display font-bold text-xs px-2 py-0.5 rounded bg-forest-900 text-cream-100">${escapeHtml(item.code)}</span>
            <span class="text-xs font-bold px-2.5 py-0.5 rounded-full ${level.badgeClass}">
              ${level.stars} ${escapeHtml(item.diff)}（${level.points} 分）
            </span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            ${itemTools(COLLECTION, item)}
          </div>
        </div>

        <div class="mt-3">
          <h4 class="font-serifTC font-bold text-base text-forest-900">${escapeHtml(item.title)}</h4>
          <p class="text-xs sm:text-sm text-forest-800 mt-1.5 leading-relaxed">${escapeHtml(item.desc)}</p>
        </div>
      </div>

      <div class="mt-4 pt-3 border-t border-hinoki-500/25 space-y-2.5">
        ${statusRow(1, '發放', renderIssue(item))}
        ${statusRow(2, '完成', renderComplete(item))}
      </div>
    </div>`;
}

/** 目前任務中的一筆 */
function renderCurrentTask(item) {
  const level = SECRET_LEVELS[item.diff] ?? { points: 0, stars: '', badgeClass: 'bg-forest-700 text-cream-50' };
  return `
    <div class="rounded-lg border border-dashed border-hinoki-500/50 bg-cream-50 px-3 py-2">
      <div class="flex items-center gap-2 mb-1">
        <span class="font-display font-bold text-[11px] px-2 py-0.5 rounded bg-forest-900 text-cream-100">${escapeHtml(item.code)}</span>
        <span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${level.badgeClass}">${escapeHtml(item.diff)}（${level.points} 分）</span>
      </div>
      <div class="font-serifTC font-bold text-sm text-forest-900">${escapeHtml(item.title)}</div>
      <p class="text-xs text-forest-800 mt-0.5 leading-relaxed">${escapeHtml(item.desc)}</p>
    </div>`;
}

/** 當前任務：各玩家已發放、尚未完成的任務 */
function renderCurrent(all) {
  document.getElementById('secrets-current').innerHTML = PLAYERS.map(player => {
    const tasks = all.filter(item => isIssuedTo(issueOf(item.id), player) && !isMissionDoneBy(item.id, player));
    return `
      <div class="rounded-xl p-3 border border-hinoki-500/35 bg-cream-100">
        <h4 class="font-serifTC font-bold text-base text-forest-900 mb-2 flex items-center gap-1.5">
          <i class="fa-solid fa-user text-hinoki-600 text-xs"></i> ${escapeHtml(player)}
        </h4>
        <div class="space-y-2">${tasks.length
          ? tasks.map(renderCurrentTask).join('')
          : '<p class="text-xs text-hinoki-700">目前沒有進行中的任務</p>'}</div>
      </div>`;
  }).join('');
}

/** 已完成的任務：收合在清單最下方，點擊展開 */
function renderDone(done, open) {
  return `
    <details id="secrets-done" class="col-span-full rounded-xl border border-hinoki-500/35 bg-cream-100 p-4" ${open ? 'open' : ''}>
      <summary class="text-sm text-forest-800 font-bold cursor-pointer select-none hover:text-berry-700">
        已完成的任務 ${done.length} 題（點擊展開／收合）
      </summary>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">${done.map(renderCard).join('')}</div>
    </details>`;
}

export function renderSecrets() {
  const all = items(COLLECTION);
  const pending = all.filter(item => !isMissionDone(item.id));
  const done = all.filter(item => isMissionDone(item.id));
  // 重新渲染時保留展開狀態
  const doneOpen = document.getElementById('secrets-done')?.open ?? false;

  renderCurrent(all);
  document.getElementById('secrets-list').innerHTML = all.length
    ? pending.map(renderCard).join('') + (done.length ? renderDone(done, doneOpen) : '')
    : emptyState('還沒有秘密任務，點擊「新增秘密任務」建立第一份密令。');
}
