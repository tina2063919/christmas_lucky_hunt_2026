/** 分頁二：Electronic Hunt 電子任務卡 */

import { THEMES, ELECTRONIC_RANK_BONUS, hasRankBonus, flatPointsText } from '../catalog.js';
import { escapeHtml } from '../utils.js';
import { state, items, checkOf } from '../state.js';
import { checkButton, itemTools, filterButtons, emptyState } from '../components.js';

const COLLECTION = 'electronic';
const FALLBACK_THEME = { zh: '', icon: 'fa-star', accentClass: 'bg-forest-800' };

/** 可直接貼到 LINE 群組的任務卡文案 */
export function buildLineCopy(card) {
  const theme = THEMES[card.theme] ?? FALLBACK_THEME;
  return [
    '【CHRISTMAS LUCKY HUNT 2026｜電子任務卡】',
    `主題：${card.theme}（${theme.zh}）`,
    `關卡：LEVEL ${card.level}（基本 ${card.points} 分）`,
    `任務題目：《${card.title}》`,
    `內容：${card.task}`,
    card.hint ? `提示：${card.hint}` : null,
    hasRankBonus(card)
      ? `※ 有效回報順位加分：${ELECTRONIC_RANK_BONUS}！`
      : `※ ${flatPointsText(card)}`,
  ].filter(Boolean).join('\n');
}

function renderFilters() {
  const all = items(COLLECTION);
  const options = [
    { value: 'ALL', label: `全部 (${all.length})` },
    ...Object.entries(THEMES).map(([name, theme]) => ({ value: name, label: theme.short })),
  ];
  document.getElementById('electronic-filters').innerHTML =
    filterButtons(COLLECTION, options, state.ui.filters.electronic);
}

function renderCard(card) {
  const isChecked = Boolean(checkOf(card.id));
  const theme = THEMES[card.theme] ?? FALLBACK_THEME;

  return `
    <article class="journal-frame rounded-2xl bg-cream-50 p-5 flex flex-col justify-between transition ${isChecked ? 'ring-2 ring-forest-700/40' : ''}">
      <div>
        <!-- 頂部郵戳與主題 -->
        <div class="flex items-center justify-between gap-2 pb-3 border-b border-hinoki-500/30">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${theme.accentClass} text-cream-50 text-xs font-bold">
            <i class="fa-solid ${theme.icon}"></i> ${escapeHtml(card.theme)}
          </span>
          <span class="font-display font-bold text-sm px-2.5 py-0.5 rounded-full bg-cream-200 text-forest-900 border border-hinoki-500/40">
            LEVEL ${card.level} ｜ ${card.points} PTS
          </span>
        </div>

        <!-- 題目標題與內文 -->
        <div class="mt-3.5">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="text-[11px] text-hinoki-700 font-bold mb-0.5">${escapeHtml(theme.zh)}</div>
              <h3 class="font-serifTC text-lg font-bold text-forest-900">${escapeHtml(card.title)}</h3>
            </div>
            ${itemTools(COLLECTION, card)}
          </div>
          <p class="text-sm text-forest-800 mt-2 leading-relaxed">${escapeHtml(card.task)}</p>
          ${hasRankBonus(card) ? '' : `<p class="text-xs text-berry-700 font-bold mt-1.5">${flatPointsText(card)}</p>`}
          ${card.hint ? `
            <div class="mt-3 p-2.5 rounded-xl bg-cream-200/70 text-xs text-forest-700 border border-hinoki-500/25">
              <i class="fa-solid fa-lightbulb text-hinoki-600 mr-1"></i><strong>核定提示：</strong>${escapeHtml(card.hint)}
            </div>` : ''}
        </div>
      </div>

      <!-- 底部操作：複製文案 & 發布打勾 -->
      <div class="mt-4 pt-3 border-t border-hinoki-500/25 flex items-end justify-between gap-2">
        <button data-action="copy-electronic" data-id="${escapeHtml(card.id)}"
          class="shrink-0 whitespace-nowrap px-3 py-1.5 rounded-xl bg-cream-200 hover:bg-cream-300 text-forest-800 text-xs font-bold flex items-center gap-1.5 transition active:scale-95">
          <i class="fa-regular fa-copy text-hinoki-600"></i> 複製題目文案
        </button>
        ${checkButton(COLLECTION, card, { unchecked: '已發布/核定', checked: '已發布完成' })}
      </div>
    </article>`;
}

export function renderElectronic() {
  renderFilters();
  document.querySelectorAll('[data-rank-bonus]').forEach(el => { el.textContent = ELECTRONIC_RANK_BONUS; });

  const filter = state.ui.filters.electronic;
  const visible = items(COLLECTION).filter(card => filter === 'ALL' || card.theme === filter);

  document.getElementById('electronic-list').innerHTML = visible.length
    ? visible.map(renderCard).join('')
    : emptyState('這個主題還沒有任務卡，點擊「新增任務卡」建立第一關。');
}
