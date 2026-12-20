/**
 * 分頁七：一番賞獎品分發管理（主辦人）
 * - 分發：把抽出的獎品分發給玩家帳號，玩家會在「我的獎品」看到
 * - 抽獎資格：依名次的基本抽數＋額外抽數
 * - 獎品清單：新增／編輯／刪除獎品、洗牌、重置
 */

import { KUJI_TIERS, KUJI_DRAWS_BY_RANK } from '../catalog.js';
import { escapeHtml } from '../utils.js';
import { state, kuji, kujiDrawOf, kujiAwardOf, kujiTicketNo } from '../state.js';
import { emptyState } from '../components.js';
import { tierBadge, kujiQuotas } from './kuji.js';

const TIER_ORDER = Object.keys(KUJI_TIERS);
const RANK_STYLES = ['bg-berry-700 text-cream-50', 'bg-forest-800 text-cream-50', 'bg-hinoki-600 text-cream-50'];

function deliveryRow(prize) {
  const draw = kujiDrawOf(prize.id);
  const award = kujiAwardOf(prize.id);
  const id = escapeHtml(prize.id);

  const status = award
    ? `
      <span class="px-2.5 py-1 rounded-xl bg-forest-800 text-cream-50 text-xs font-bold flex items-center gap-1.5">
        <i class="fa-solid fa-gift text-hinoki-400"></i> 已分發給 ${escapeHtml(award.to)}
      </span>
      <span class="text-[11px] font-mono text-forest-700 bg-forest-800/10 px-2 py-0.5 rounded flex items-center gap-1">
        <i class="fa-regular fa-clock text-[10px]"></i> ${escapeHtml(award.timestamp)}
      </span>`
    : `
      <span class="px-2.5 py-1 rounded-xl bg-cream-200/70 text-hinoki-700 border border-dashed border-hinoki-500/40 text-xs font-bold flex items-center gap-1.5">
        <i class="fa-regular fa-square"></i> 待分發
      </span>`;

  const actions = award
    ? `
      <button data-action="kuji-award-pick" data-id="${id}" class="item-tool" title="改發給其他玩家"><i class="fa-solid fa-user-pen"></i></button>
      <button data-action="kuji-unaward" data-id="${id}" class="item-tool is-danger" title="取消分發"><i class="fa-solid fa-rotate-left"></i></button>`
    : `
      <button data-action="kuji-award" data-id="${id}" data-to="${escapeHtml(draw.by)}" class="px-3 py-1.5 rounded-xl bg-forest-800 hover:bg-forest-700 text-cream-50 text-xs font-bold flex items-center gap-1.5 transition shadow-sm active:scale-95">
        <i class="fa-solid fa-gift text-hinoki-400"></i> 分發給 ${escapeHtml(draw.by)}
      </button>
      <button data-action="kuji-award-pick" data-id="${id}" class="item-tool" title="分發給其他玩家"><i class="fa-solid fa-user-pen"></i></button>`;

  return `
    <div class="rounded-xl p-3.5 border border-hinoki-500/35 bg-cream-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div class="flex items-start gap-3 min-w-0">
        <span class="font-display font-bold text-sm text-hinoki-700 pt-0.5 shrink-0">#${kujiTicketNo(prize.id)}</span>
        <div class="min-w-0">
          <div class="flex items-center gap-2 flex-wrap">
            ${tierBadge(prize.tier)}
            <span class="font-serifTC font-bold text-forest-900">${escapeHtml(prize.name)}</span>
          </div>
          <div class="text-[11px] text-hinoki-700 mt-1">
            <i class="fa-solid fa-ticket"></i> ${escapeHtml(draw.by)} 抽出${draw.timestamp ? `・${escapeHtml(draw.timestamp)}` : '（記錄中…）'}
          </div>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-1.5 sm:justify-end shrink-0">
        ${status}
        ${draw.pending ? '' : actions}
        ${draw.pending ? '' : `<button data-action="kuji-undraw" data-id="${id}" class="item-tool is-danger" title="退回籤池（撕錯時使用）"><i class="fa-solid fa-box-archive"></i></button>`}
      </div>
    </div>`;
}

function renderDelivery(prizes) {
  const drawn = prizes
    .filter(p => kujiDrawOf(p.id))
    .sort((a, b) => (kujiDrawOf(b.id).timestamp || '~').localeCompare(kujiDrawOf(a.id).timestamp || '~'));
  const awarded = drawn.filter(p => kujiAwardOf(p.id)).length;
  const pending = drawn.length - awarded;

  document.querySelector('[data-badge="kujiadmin"]').textContent = pending > 0 ? `待分發 ${pending}` : `${awarded} 已分發`;
  document.getElementById('kujiadmin-summary').innerHTML = `
    <span class="px-3 py-1 rounded-full bg-forest-800 text-cream-50 text-xs font-medium">已開出 ${drawn.length}</span>
    <span class="px-3 py-1 rounded-full bg-hinoki-600 text-cream-50 text-xs font-medium">已分發 ${awarded}</span>
    <span class="px-3 py-1 rounded-full ${pending > 0 ? 'bg-berry-700 text-cream-50' : 'bg-cream-200 text-forest-800'} text-xs font-medium">待分發 ${pending}</span>`;
  document.getElementById('kujiadmin-delivery').innerHTML = drawn.length
    ? drawn.map(deliveryRow).join('')
    : emptyState('還沒有抽出的獎品。到「一番賞抽獎」撕開籤紙後，獎品會出現在這裡等你分發。');
}

/** 「第 1 名 4 抽、第 2 名 3 抽、第 3–4 名 2 抽、其餘 1 抽」 */
function quotaRuleText() {
  const parts = [];
  KUJI_DRAWS_BY_RANK.forEach((draws, i) => {
    const last = parts[parts.length - 1];
    if (last && last.draws === draws) last.to = i + 1;
    else parts.push({ from: i + 1, to: i + 1, draws });
  });
  return parts.map((p, i) => {
    if (i === parts.length - 1 && p.to === KUJI_DRAWS_BY_RANK.length && i > 0) return `其餘 ${p.draws} 抽`;
    return `第 ${p.from === p.to ? p.from : `${p.from}–${p.to}`} 名 ${p.draws} 抽`;
  }).join('、');
}

function renderQuota(prizes) {
  const quotas = kujiQuotas();
  document.getElementById('kujiadmin-quota-rule').textContent = quotaRuleText();
  const total = quotas.reduce((sum, q) => sum + q.total, 0);
  document.getElementById('kujiadmin-quota-total').textContent =
    `全員共 ${total} 抽／籤池 ${prizes.length} 份${total === prizes.length ? '' : `（差 ${total > prizes.length ? '+' : ''}${total - prizes.length}）`}`;

  document.getElementById('kujiadmin-quota').innerHTML = quotas.map(q => {
    const rankClass = RANK_STYLES[q.rank - 1] ?? 'bg-cream-200 text-forest-800 border border-hinoki-500/40';
    const name = escapeHtml(q.name);
    return `
      <div class="rounded-xl px-3 py-2.5 border border-hinoki-500/35 bg-cream-100 flex items-center gap-3">
        <span class="w-9 h-9 rounded-full ${rankClass} font-display font-bold flex items-center justify-center shrink-0 shadow-sm">${q.rank}</span>
        <div class="flex-1 min-w-0">
          <div class="font-serifTC font-bold text-forest-900 truncate">${name}</div>
          <div class="text-[11px] text-hinoki-700">基本 ${q.base} 抽${q.bonus ? `・額外 ${q.bonus > 0 ? '+' : ''}${q.bonus}` : ''}・已抽 ${q.used}</div>
        </div>
        <div class="flex items-center gap-1 shrink-0">
          <button data-action="kuji-bonus" data-player="${name}" data-delta="-1" class="item-tool" title="減 1 抽"><i class="fa-solid fa-minus"></i></button>
          <span class="font-display font-bold text-lg text-berry-700 w-12 text-center">${q.left}<span class="text-[11px] text-hinoki-700">/${q.total}</span></span>
          <button data-action="kuji-bonus" data-player="${name}" data-delta="1" class="item-tool" title="加 1 抽"><i class="fa-solid fa-plus"></i></button>
        </div>
      </div>`;
  }).join('');
}

function renderPrizes(prizes) {
  document.getElementById('kujiadmin-prize-count').textContent = prizes.length;
  document.getElementById('kujiadmin-prizes').innerHTML = prizes.length ? TIER_ORDER.flatMap(tier =>
    prizes.filter(p => p.tier === tier).map(prize => {
      const draw = kujiDrawOf(prize.id);
      const attrs = `data-id="${escapeHtml(prize.id)}"`;
      return `
        <div class="flex items-center gap-2 rounded-xl px-3 py-2 border border-hinoki-500/30 bg-cream-100">
          ${tierBadge(prize.tier)}
          <span class="flex-1 min-w-0 text-sm font-bold text-forest-900 truncate">${escapeHtml(prize.name)}</span>
          <span class="text-[11px] shrink-0 ${draw ? 'text-berry-700 font-bold' : 'text-hinoki-700'}">${draw ? `已出・${escapeHtml(draw.by)}` : '在籤池'}</span>
          <span class="inline-flex items-center gap-1 shrink-0">
            <button data-action="kuji-edit" ${attrs} class="item-tool" title="編輯"><i class="fa-solid fa-pen"></i></button>
            <button data-action="kuji-delete" ${attrs} class="item-tool is-danger" title="刪除"><i class="fa-solid fa-trash-can"></i></button>
          </span>
        </div>`;
    })).join('') : emptyState('籤池還沒有獎品。');
}

export function renderKujiAdmin() {
  if (!state.isEditor) return;
  const { prizes } = kuji();
  renderDelivery(prizes);
  renderQuota(prizes);
  renderPrizes(prizes);
}
