/** 分頁一：道具採購與攜帶清單 */

import { CARRIERS } from '../../shared/catalog.js';
import { escapeHtml } from '../utils.js';
import { state, items, checkOf } from '../state.js';
import { checkButton, itemTools, filterButtons, emptyState } from '../components.js';

const COLLECTION = 'props';

function renderFilters() {
  const options = [
    { value: 'ALL', label: '全部項目' },
    ...Object.keys(CARRIERS).map(carrier => ({ value: carrier, label: `${carrier}攜帶` })),
  ];
  document.getElementById('props-filters').innerHTML =
    filterButtons(COLLECTION, options, state.ui.filters.props);
}

function renderItem(item) {
  const isChecked = Boolean(checkOf(item.id));
  const carrierBadge = CARRIERS[item.carrier]?.badgeClass ?? 'bg-hinoki-600 text-cream-50';

  return `
    <div class="rounded-xl p-4 border transition ${isChecked ? 'bg-forest-800/5 border-forest-700/40' : 'bg-cream-100 border-hinoki-500/35'}">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <span class="text-[11px] font-bold px-2 py-0.5 rounded ${carrierBadge}">
              <i class="fa-solid fa-user-check mr-1"></i>${escapeHtml(item.carrier)}負責攜帶
            </span>
            <span class="text-xs font-bold text-hinoki-700 bg-cream-200 px-2 py-0.5 rounded">
              ${escapeHtml(item.game)}
            </span>
            ${item.deadline ? `
              <span class="text-xs text-berry-700 font-medium">
                <i class="fa-regular fa-calendar-check mr-1"></i>${escapeHtml(item.deadline)}
              </span>` : ''}
            <span class="ml-auto sm:ml-0">${itemTools(COLLECTION, item)}</span>
          </div>
          <h3 class="font-serifTC font-bold text-base text-forest-900 ${isChecked ? 'line-through opacity-70' : ''}">
            ${escapeHtml(item.name)}
          </h3>
          <div class="text-xs text-forest-700 flex flex-wrap gap-x-4 gap-y-1">
            ${item.qty ? `<span><strong>建議數量：</strong>${escapeHtml(item.qty)}</span>` : ''}
            ${item.note ? `<span><strong>備註：</strong>${escapeHtml(item.note)}</span>` : ''}
          </div>
        </div>

        <div class="shrink-0 self-end sm:self-center">
          ${checkButton(COLLECTION, item, { unchecked: '備妥打勾', checked: '已備妥攜帶' })}
        </div>
      </div>
    </div>`;
}

export function renderProps() {
  renderFilters();
  const filter = state.ui.filters.props;
  const visible = items(COLLECTION).filter(item => filter === 'ALL' || item.carrier === filter);

  document.getElementById('props-list').innerHTML = visible.length
    ? visible.map(renderItem).join('')
    : emptyState('目前沒有符合條件的道具，點擊「新增道具」開始建立清單。');
}
