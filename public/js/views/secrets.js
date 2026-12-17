/** 分頁四：Secret Mission 秘密任務（預設機密遮罩，防止現場暴雷） */

import { SECRET_LEVELS } from '../../shared/catalog.js';
import { escapeHtml } from '../utils.js';
import { state, items } from '../state.js';
import { checkButton, itemTools, emptyState } from '../components.js';

const COLLECTION = 'secrets';

function isRevealed(id) {
  return state.ui.allSecretsRevealed || state.ui.revealedSecrets.has(id);
}

export function toggleSecret(id) {
  const revealed = state.ui.revealedSecrets;
  if (revealed.has(id)) revealed.delete(id);
  else revealed.add(id);
}

export function toggleAllSecrets() {
  state.ui.allSecretsRevealed = !state.ui.allSecretsRevealed;
  state.ui.revealedSecrets.clear();
}

function renderCard(item) {
  const level = SECRET_LEVELS[item.diff] ?? { points: 0, stars: '', badgeClass: 'bg-forest-700 text-cream-50' };
  const revealed = isRevealed(item.id);
  const id = escapeHtml(item.id);

  const body = revealed
    ? `
      <h4 class="font-serifTC font-bold text-base text-forest-900">${escapeHtml(item.title)}</h4>
      <p class="text-xs sm:text-sm text-forest-800 mt-1.5 leading-relaxed">${escapeHtml(item.desc)}</p>`
    : `
      <button type="button" data-action="toggle-secret" data-id="${id}" class="w-full cursor-pointer py-5 px-3 rounded-xl bg-hinoki-600/15 border border-dashed border-hinoki-600/50 text-center hover:bg-hinoki-600/20 transition">
        <i class="fa-solid fa-envelope text-hinoki-600 text-xl mb-1"></i>
        <div class="font-serifTC font-bold text-sm text-forest-800">機密林業檔案已封蠟（防暴雷遮罩）</div>
        <div class="text-[11px] text-hinoki-700 mt-0.5">點擊此處拆封檢視任務內容</div>
      </button>`;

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
            <button data-action="toggle-secret" data-id="${id}" class="text-xs font-bold text-berry-700 hover:underline flex items-center gap-1">
              <i class="fa-solid ${revealed ? 'fa-eye-slash' : 'fa-eye'}"></i>
              <span>${revealed ? '隱藏密令' : '拆封查看'}</span>
            </button>
            ${itemTools(COLLECTION, item)}
          </div>
        </div>

        <div class="mt-3">${body}</div>
      </div>

      <div class="mt-4 pt-3 border-t border-hinoki-500/25 flex items-center justify-between">
        <span class="text-[11px] text-hinoki-700">發放給玩家或完成核定後打勾</span>
        ${checkButton(COLLECTION, item, { unchecked: '標記已發放/完成', checked: '已發放/核定' })}
      </div>
    </div>`;
}

export function renderSecrets() {
  const all = items(COLLECTION);
  document.getElementById('secrets-list').innerHTML = all.length
    ? all.map(renderCard).join('')
    : emptyState('還沒有秘密任務，點擊「新增秘密任務」建立第一份密令。');
}
