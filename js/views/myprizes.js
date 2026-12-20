/**
 * 玩家模式：我的獎品
 * - 我還有幾抽＋籤紙抽獎區（自己撕籤）
 * - 主辦人分發給我的獎品；自己抽出、還沒分發的獎品顯示「等待主辦人分發」
 */

import { escapeHtml } from '../utils.js';
import { state, kuji, kujiDrawOf, kujiAwardOf, kujiTicketNo } from '../state.js';
import { emptyState } from '../components.js';
import { tierOf, tierChips, quotaOf, renderKujiBoard } from './kuji.js';

/** 分發給這位玩家的獎品（依分發時間） */
export function prizesOf(player) {
  return kuji().prizes
    .filter(p => kujiAwardOf(p.id)?.to === player)
    .sort((a, b) => kujiAwardOf(a.id).timestamp.localeCompare(kujiAwardOf(b.id).timestamp));
}

/** 自己抽出、還沒分發的獎品 */
function waitingOf(player) {
  return kuji().prizes.filter(p => kujiDrawOf(p.id)?.by === player && !kujiAwardOf(p.id));
}

function prizeCard(prize, waiting = false) {
  const award = kujiAwardOf(prize.id);
  const draw = kujiDrawOf(prize.id);
  return `
    <article class="journal-frame rounded-2xl ${waiting ? 'bg-cream-200/60 opacity-80' : 'bg-cream-100'} p-4 sm:p-5 flex flex-col justify-between">
      <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-dashed border-hinoki-500/50">
        <span class="font-display font-bold text-[11px] tracking-widest text-forest-700 uppercase">Alishan 2026 • Prize</span>
        <span class="font-display font-bold text-xs text-hinoki-700">#${kujiTicketNo(prize.id)}</span>
      </div>
      <div class="relative text-center py-4">
        <div class="font-display font-bold text-5xl leading-none ${tierOf(prize).textClass}">${escapeHtml(prize.tier)} 賞</div>
        <div class="font-serifTC font-bold text-base text-forest-900 mt-2.5 leading-snug">${escapeHtml(prize.name)}</div>
        ${waiting ? '' : '<span class="postmark-stamp absolute right-0 bottom-1 font-serifTC font-bold text-[11px] px-1.5 py-0.5 rounded bg-cream-50/80">當選確定</span>'}
      </div>
      <div class="pt-2.5 border-t border-dashed border-hinoki-500/50 text-[11px] text-hinoki-700 flex items-center gap-1">
        ${waiting
          ? `<i class="fa-solid ${draw?.pending ? 'fa-spinner fa-spin' : 'fa-hourglass-half'} text-[10px]"></i> ${draw?.pending ? '記錄中…' : '已抽出，等待主辦人分發'}`
          : `<i class="fa-regular fa-clock text-[10px]"></i> 分發時間：${escapeHtml(award.timestamp)}`}
      </div>
    </article>`;
}

export function renderMyPrizes() {
  const player = state.player;
  if (!player) return;

  const prizes = prizesOf(player);
  const waiting = waitingOf(player);
  const quota = quotaOf(player);
  const left = quota?.left ?? 0;
  document.querySelector('[data-badge="myprizes"]').textContent = left > 0 ? `剩 ${left} 抽` : `${prizes.length} 份`;

  document.getElementById('myprizes-summary').innerHTML = `
    <div class="flex items-center justify-between gap-4">
      <div>
        <div class="text-xs font-display tracking-widest text-hinoki-400 uppercase">ICHIBAN KUJI ｜ MY DRAWS</div>
        <div class="font-serifTC font-bold text-2xl text-cream-50 mt-0.5">${escapeHtml(player)}</div>
        <div class="text-xs text-cream-300 mt-1">
          一番賞抽數 <strong class="text-cream-50">${quota?.total ?? 0}</strong> 抽・已抽 <strong class="text-cream-50">${quota?.used ?? 0}</strong> 抽・已收到 <strong class="text-cream-50">${prizes.length}</strong> 份獎品
        </div>
      </div>
      <div class="text-right shrink-0">
        <div class="text-xs text-cream-300">還可以抽</div>
        <div class="font-display font-bold text-5xl text-cream-50 leading-none mt-1">${left}<span class="text-base text-cream-300 ml-1">抽</span></div>
      </div>
    </div>
    <div class="mt-4 pt-3 border-t border-cream-100/15 flex flex-wrap gap-1.5">${tierChips(kuji().prizes, { dark: true })}</div>`;

  renderKujiBoard();

  document.getElementById('myprizes-list').innerHTML = prizes.length || waiting.length
    ? [...prizes.map(p => prizeCard(p)), ...waiting.map(p => prizeCard(p, true))].join('')
    : emptyState('目前還沒有獎品。撕開籤紙、主辦人分發後，獎品會出現在這裡！');
}
