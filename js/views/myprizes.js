/** 玩家模式：我的獎品（主辦人分發給我的一番賞獎品） */

import { escapeHtml } from '../utils.js';
import { state, kuji, kujiAwardOf, kujiTicketNo } from '../state.js';
import { emptyState } from '../components.js';
import { tierOf, tierBadge, quotaOf } from './kuji.js';

/** 分發給這位玩家的獎品（依分發時間） */
export function prizesOf(player) {
  return kuji().prizes
    .filter(p => kujiAwardOf(p.id)?.to === player)
    .sort((a, b) => kujiAwardOf(a.id).timestamp.localeCompare(kujiAwardOf(b.id).timestamp));
}

function prizeCard(prize) {
  const award = kujiAwardOf(prize.id);
  return `
    <article class="journal-frame rounded-2xl bg-cream-100 p-4 sm:p-5 flex flex-col justify-between">
      <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-dashed border-hinoki-500/50">
        <span class="font-display font-bold text-[11px] tracking-widest text-forest-700 uppercase">Alishan 2026 • Prize</span>
        <span class="font-display font-bold text-xs text-hinoki-700">#${kujiTicketNo(prize.id)}</span>
      </div>
      <div class="relative text-center py-4">
        <div class="font-display font-bold text-5xl leading-none ${tierOf(prize).textClass}">${escapeHtml(prize.tier)} 賞</div>
        <div class="font-serifTC font-bold text-base text-forest-900 mt-2.5 leading-snug">${escapeHtml(prize.name)}</div>
        <span class="postmark-stamp absolute right-0 bottom-1 font-serifTC font-bold text-[11px] px-1.5 py-0.5 rounded bg-cream-50/80">當選確定</span>
      </div>
      <div class="pt-2.5 border-t border-dashed border-hinoki-500/50 text-[11px] text-hinoki-700 flex items-center gap-1">
        <i class="fa-regular fa-clock text-[10px]"></i> 分發時間：${escapeHtml(award.timestamp)}
      </div>
    </article>`;
}

export function renderMyPrizes() {
  const player = state.player;
  if (!player) return;

  const prizes = prizesOf(player);
  const quota = quotaOf(player);
  document.querySelector('[data-badge="myprizes"]').textContent = `${prizes.length} 份`;

  document.getElementById('myprizes-summary').innerHTML = `
    <div class="flex items-center justify-between gap-4">
      <div>
        <div class="text-xs font-display tracking-widest text-hinoki-400 uppercase">MY PRIZES</div>
        <div class="font-serifTC font-bold text-2xl text-cream-50 mt-0.5">${escapeHtml(player)}</div>
        <div class="text-xs text-cream-300 mt-1">
          一番賞抽獎資格：<strong class="text-cream-50">${quota?.total ?? 0}</strong> 抽（目前第 ${quota?.rank ?? '—'} 名）・已抽 <strong class="text-cream-50">${quota?.used ?? 0}</strong> 抽
        </div>
      </div>
      <div class="text-right">
        <div class="text-xs text-cream-300">已收到獎品</div>
        <div class="font-display font-bold text-5xl text-cream-50 leading-none mt-1">${prizes.length}<span class="text-base text-cream-300 ml-1">份</span></div>
      </div>
    </div>
    ${prizes.length ? `<div class="mt-4 pt-3 border-t border-cream-100/15 flex flex-wrap gap-1.5">${prizes.map(p => tierBadge(p.tier, 'text-xs px-2 py-0.5')).join('')}</div>` : ''}`;

  document.getElementById('myprizes-list').innerHTML = prizes.length
    ? prizes.map(prizeCard).join('')
    : emptyState('目前還沒有獎品。抽完一番賞後，主辦人分發給你的獎品會出現在這裡！');
}
