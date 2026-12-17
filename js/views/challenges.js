/** 分頁三：30 秒挑戰題庫與隨機抽題器 */

import { CHALLENGE_LEVELS } from '../catalog.js';
import { escapeHtml } from '../utils.js';
import { state, items, checkOf, findItem } from '../state.js';
import { checkButton, itemTools, filterButtons, emptyState } from '../components.js';

const COLLECTION = 'challenges';

const pointsOf = item => CHALLENGE_LEVELS[item.diff]?.points ?? 0;

/** 題號：依題庫中的排列順序，從 #01 起算 */
function numberOf(item) {
  const index = items(COLLECTION).findIndex(i => i.id === item.id);
  return String(index + 1).padStart(2, '0');
}

function renderFilters() {
  const all = items(COLLECTION);
  const options = [
    { value: 'ALL', label: `全部 (${all.length}題)` },
    ...Object.entries(CHALLENGE_LEVELS).map(([diff, level]) => ({
      value: diff,
      label: `${diff} ${level.points}分 (${all.filter(i => i.diff === diff).length}題)`,
    })),
  ];
  document.getElementById('challenges-filters').innerHTML =
    filterButtons(COLLECTION, options, state.ui.filters.challenges, 'px-3 py-1');
}

function renderCard(item) {
  const isChecked = Boolean(checkOf(item.id));
  const sealClass = CHALLENGE_LEVELS[item.diff]?.sealClass ?? 'bg-forest-700';

  return `
    <div class="journal-frame rounded-2xl bg-cream-50 p-4 flex flex-col justify-between transition ${isChecked ? 'opacity-75 bg-cream-200/60' : ''}">
      <div>
        <div class="flex items-center justify-between gap-2 mb-2.5">
          <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-cream-200 text-forest-800">
            #${numberOf(item)} ｜ ${escapeHtml(item.diff)}
          </span>
          <span class="flex items-center gap-2">
            ${itemTools(COLLECTION, item)}
            <span class="w-11 h-11 rounded-full ${sealClass} text-cream-50 font-display font-bold text-xs flex flex-col items-center justify-center shadow shrink-0">
              <span class="text-sm leading-none">${pointsOf(item)}</span>
              <span class="text-[9px] leading-none mt-0.5">PTS</span>
            </span>
          </span>
        </div>

        <h3 class="font-serifTC font-bold text-base text-forest-900 ${isChecked ? 'line-through' : ''}">
          ${escapeHtml(item.title)}
        </h3>
        <p class="text-xs sm:text-sm text-forest-700 mt-1.5 leading-relaxed">
          ${escapeHtml(item.desc)}
        </p>
      </div>

      <div class="mt-4 pt-3 border-t border-hinoki-500/20 flex items-center justify-between">
        <button data-action="load-challenge" data-id="${escapeHtml(item.id)}" class="text-xs text-hinoki-700 hover:text-berry-700 font-bold flex items-center gap-1">
          <i class="fa-solid fa-stopwatch"></i> 帶入計時器
        </button>
        ${checkButton(COLLECTION, item, { unchecked: '標記已抽用', checked: '已抽用完畢' })}
      </div>
    </div>`;
}

export function renderChallenges() {
  renderFilters();
  const filter = state.ui.filters.challenges;
  const visible = items(COLLECTION).filter(item => filter === 'ALL' || item.diff === filter);

  document.getElementById('challenges-list').innerHTML = visible.length
    ? visible.map(renderCard).join('')
    : emptyState('這個難度還沒有題目，點擊「新增挑戰題」補充題庫。');

  // 抽題框跟著重畫，打勾或選完成者後狀態會立即更新
  renderDrawnCard();
}

// ==========================================
// 隨機抽題器
// ==========================================

/** 初始化抽題難度下拉選單（只需執行一次） */
export function initDrawSelect() {
  const select = document.getElementById('draw-difficulty-select');
  select.innerHTML = [
    '<option value="ALL">不限難度隨機抽（僅未用題目）</option>',
    ...Object.entries(CHALLENGE_LEVELS).map(([diff, level]) =>
      `<option value="${diff}">${diff}（${level.points} 分）</option>`),
  ].join('');
}

/** 抽題框：顯示目前抽到的題目，並可直接勾選已抽用、選擇由誰完成 */
function renderDrawnCard() {
  const item = findItem(COLLECTION, state.ui.drawnChallenge);
  if (!item) return; // 尚未抽題（或題目已被刪除）時保留原本的提示文字
  document.getElementById('drawn-card-box').innerHTML = `
    <div class="flex items-center justify-between gap-2 mb-1">
      <span class="text-xs font-bold px-2 py-0.5 rounded bg-forest-800 text-cream-50">${escapeHtml(item.diff)}（${pointsOf(item)} 分）</span>
      <span class="text-xs font-mono text-hinoki-700">#${numberOf(item)}</span>
    </div>
    <h4 class="font-serifTC font-bold text-base sm:text-lg text-forest-900">${escapeHtml(item.title)}</h4>
    <p class="text-xs sm:text-sm text-forest-800 mt-1">${escapeHtml(item.desc)}</p>
    <div class="mt-3 pt-2.5 border-t border-hinoki-500/30 flex justify-end">
      ${checkButton(COLLECTION, item, { unchecked: '標記已抽用', checked: '已抽用完畢' })}
    </div>`;
}

/** 在抽題框顯示指定題目 */
export function showChallenge(itemId) {
  if (!findItem(COLLECTION, itemId)) return;
  state.ui.drawnChallenge = itemId;
  renderDrawnCard();
}

/**
 * 從尚未抽用的題目中隨機抽一題
 * @returns {boolean} 是否成功抽到題目
 */
export function drawRandomChallenge() {
  const diff = document.getElementById('draw-difficulty-select').value;
  const pool = items(COLLECTION).filter(item =>
    !checkOf(item.id) && (diff === 'ALL' || item.diff === diff));

  if (pool.length === 0) {
    state.ui.drawnChallenge = null;
    document.getElementById('drawn-card-box').innerHTML =
      '<p class="text-sm text-berry-700 font-bold text-center">此分類下所有題目皆已抽用完畢！請切換其他難度或於下方清單管理。</p>';
    return false;
  }
  showChallenge(pool[Math.floor(Math.random() * pool.length)].id);
  return true;
}
