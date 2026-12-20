/**
 * 分頁六：一番賞抽獎（主辦人）
 * ------------------------------------------------------------
 * 主辦人先選「輪到誰抽」，再點一張密封籤紙放大，沿虛線往右滑或按「一鍵撕開」揭曉獎品。
 * 開獎結果存回 data/db.json；抽出的獎品由主辦人在「獎品分發」分發給玩家帳號。
 */

import { PLAYERS, KUJI_TIERS } from '../catalog.js';
import { escapeHtml, showToast } from '../utils.js';
import { state, kuji, kujiPrize, kujiDrawOf, kujiAwardOf, kujiTicketNo } from '../state.js';
import { openModal, closeModal } from '../modals.js';
import { computeScores } from './scoreboard.js';

const TIER_ORDER = Object.keys(KUJI_TIERS);
const FALLBACK_TIER = KUJI_TIERS.F;

export const tierOf = prize => KUJI_TIERS[prize?.tier] ?? FALLBACK_TIER;

/** 獎等徽章 */
export function tierBadge(tier, sizeClass = 'text-[11px] px-2 py-0.5') {
  const meta = KUJI_TIERS[tier] ?? FALLBACK_TIER;
  return `<span class="font-display font-bold rounded ${sizeClass} ${meta.badgeClass} shrink-0">${escapeHtml(tier)} 賞</span>`;
}

// ==========================================
// 抽獎資格
// ==========================================

/**
 * 每位玩家的抽獎資格：主辦人設定的抽數（預設 0），依積分排行榜名次排序方便參考
 * @returns {{ name: string, rank: number, total: number, used: number, left: number }[]}
 */
export function kujiQuotas() {
  const ranks = new Map(computeScores().players.map(p => [p.name, p.rank]));
  const { prizes, quota } = kuji();
  const used = new Map();
  for (const prize of prizes) {
    const draw = kujiDrawOf(prize.id);
    if (draw) used.set(draw.by, (used.get(draw.by) ?? 0) + 1);
  }
  return PLAYERS.map(name => {
    const rank = ranks.get(name) ?? PLAYERS.length;
    const total = Number(quota[name]) || 0;
    const count = used.get(name) ?? 0;
    return { name, rank, total, used: count, left: Math.max(0, total - count) };
  }).sort((a, b) => a.rank - b.rank || PLAYERS.indexOf(a.name) - PLAYERS.indexOf(b.name));
}

export function quotaOf(player) {
  return kujiQuotas().find(q => q.name === player) ?? null;
}

// ==========================================
// 畫面
// ==========================================

function renderConsole(prizes) {
  const opened = prizes.filter(p => kujiDrawOf(p.id)).length;
  const prizeA = prizes.filter(p => p.tier === 'A');
  const aLeft = prizeA.filter(p => !kujiDrawOf(p.id)).length;
  const aWinner = prizeA.map(p => kujiDrawOf(p.id)?.by).filter(Boolean);

  document.getElementById('kuji-stat-left').textContent = prizes.length - opened;
  document.getElementById('kuji-stat-total').textContent = prizes.length;
  document.getElementById('kuji-stat-opened').textContent = opened;
  document.getElementById('kuji-stat-a').textContent = prizeA.length === 0
    ? '—'
    : aLeft > 0 ? '還在籤池！' : `${aWinner.join('、')} 抱走`;

  document.getElementById('kuji-tier-left').innerHTML = TIER_ORDER.map(tier => {
    const group = prizes.filter(p => p.tier === tier);
    if (group.length === 0) return '';
    const left = group.filter(p => !kujiDrawOf(p.id)).length;
    return `
      <span class="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${left > 0 ? KUJI_TIERS[tier].badgeClass : 'bg-cream-100/10 text-cream-300 line-through'}">
        <span class="font-display">${tier} 賞</span>
        <span class="bg-forest-900/25 px-1.5 rounded-full">剩 ${left}</span>
      </span>`;
  }).join('');

  // 輪到誰抽
  const quotas = kujiQuotas();
  if (state.ui.kujiDrawer && !PLAYERS.includes(state.ui.kujiDrawer)) state.ui.kujiDrawer = null;
  document.getElementById('kuji-drawers').innerHTML = quotas.map(q => `
    <button type="button" data-action="kuji-drawer" data-player="${escapeHtml(q.name)}"
      aria-pressed="${state.ui.kujiDrawer === q.name}" class="completer-option kuji-drawer flex-col !gap-0 ${q.left === 0 ? 'is-done' : ''}">
      <span>${escapeHtml(q.name)}</span>
      <span class="text-[10px] font-medium opacity-80">${q.total === 0 ? '未分配抽數' : `第 ${q.rank} 名・剩 ${q.left}/${q.total} 抽`}</span>
    </button>`).join('');

  const totalQuota = quotas.reduce((sum, q) => sum + q.total, 0);
  const note = document.getElementById('kuji-quota-note');
  note.textContent = totalQuota === prizes.length ? ''
    : `全員共 ${totalQuota} 抽，籤池共 ${prizes.length} 份獎品（${totalQuota > prizes.length ? `多 ${totalQuota - prizes.length} 抽` : `還有 ${prizes.length - totalQuota} 份沒人能抽`}），可到「獎品分發」設定每位玩家的抽數。`;
}

function renderTurn() {
  const el = document.getElementById('kuji-turn');
  const q = state.ui.kujiDrawer ? quotaOf(state.ui.kujiDrawer) : null;
  if (!q) {
    el.className = 'text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full bg-cream-200 text-hinoki-700 border border-dashed border-hinoki-500/50';
    el.textContent = '請先在上方選擇輪到誰抽';
    return;
  }
  el.className = q.left > 0
    ? 'text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full bg-berry-700 text-cream-50 shadow'
    : 'text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full bg-cream-200 text-hinoki-700 border border-hinoki-500/40';
  el.textContent = q.left > 0 ? `輪到 ${q.name}・還可抽 ${q.left} 次`
    : q.total === 0 ? `${q.name} 還沒有分配抽數` : `${q.name} 的抽數已用完`;
}

function sealedTicket(prize, index) {
  return `
    <button type="button" data-action="kuji-open" data-id="${escapeHtml(prize.id)}" class="kuji-ticket is-sealed">
      <div class="flex items-center justify-between w-full">
        <span class="font-display font-bold text-sm bg-berry-700 text-cream-50 px-2 py-0.5 rounded">#${String(index + 1).padStart(2, '0')}</span>
        <span class="text-[10px] font-bold text-hinoki-400 tracking-widest">SEALED</span>
      </div>
      <div class="my-auto text-center py-2">
        <i class="fa-solid fa-tree text-2xl text-hinoki-400"></i>
        <div class="font-display font-bold text-sm tracking-wide mt-1">一番くじ 2026</div>
      </div>
      <div class="w-full text-center text-[10px] font-bold border border-dashed border-cream-100/40 rounded py-0.5 text-cream-200">
        點選沿虛線撕開
      </div>
    </button>`;
}

function openedTicket(prize, index) {
  const draw = kujiDrawOf(prize.id);
  return `
    <div class="kuji-ticket is-opened">
      <div class="flex items-center justify-between w-full">
        <span class="font-display font-bold text-xs text-hinoki-700">#${String(index + 1).padStart(2, '0')}</span>
        ${tierBadge(prize.tier)}
      </div>
      <div class="my-auto py-1 relative">
        <div class="font-bold text-xs sm:text-sm text-forest-900 line-clamp-2 leading-snug pr-7">${escapeHtml(prize.name)}</div>
        <span class="postmark-stamp absolute right-0 top-1/2 -translate-y-1/2 font-serifTC font-bold text-xs px-1.5 py-0.5 rounded bg-cream-50/80">済</span>
      </div>
      <div class="text-[11px] font-bold text-forest-700 flex items-center gap-1 border-t border-dashed border-hinoki-500/40 pt-1">
        <i class="fa-solid ${draw.pending ? 'fa-spinner fa-spin' : 'fa-user'} text-[10px] text-hinoki-600"></i>
        <span class="truncate">${escapeHtml(draw.by)}${draw.pending ? '（記錄中…）' : ''}</span>
      </div>
    </div>`;
}

function renderBoard({ prizes, tickets }) {
  const board = document.getElementById('kuji-board');
  if (prizes.length === 0) {
    board.innerHTML = `
      <div class="col-span-full text-center text-sm text-hinoki-700 py-10 rounded-xl border-2 border-dashed border-hinoki-500/40 bg-cream-50">
        <i class="fa-regular fa-folder-open text-xl mb-1 block"></i>籤池還沒有獎品，請到「獎品分發」新增。
      </div>`;
    return;
  }
  board.innerHTML = tickets.map((id, index) => {
    const prize = prizes.find(p => p.id === id);
    if (!prize) return '';
    return kujiDrawOf(id) ? openedTicket(prize, index) : sealedTicket(prize, index);
  }).join('');
}

function renderPoster(prizes) {
  document.getElementById('kuji-poster').innerHTML = TIER_ORDER.map(tier => {
    const group = prizes.filter(p => p.tier === tier);
    if (group.length === 0) return '';
    const left = group.filter(p => !kujiDrawOf(p.id)).length;
    return `
      <div class="rounded-xl border border-hinoki-500/35 bg-cream-100 p-3 space-y-2">
        <div class="flex items-center justify-between">
          ${tierBadge(tier, 'text-sm px-2.5 py-0.5')}
          <span class="text-xs font-bold ${left > 0 ? 'text-forest-800' : 'text-hinoki-700/60 line-through'}">剩 ${left} / ${group.length}</span>
        </div>
        <ul class="space-y-1 text-xs sm:text-sm">
          ${group.map(p => {
            const out = Boolean(kujiDrawOf(p.id));
            return `
              <li class="flex items-start justify-between gap-2 ${out ? 'text-hinoki-700/60 line-through' : 'font-bold text-forest-900'}">
                <span>• ${escapeHtml(p.name)}</span>
                ${out ? '<span class="shrink-0 text-[10px] font-bold text-berry-700 no-underline">已出</span>' : ''}
              </li>`;
          }).join('')}
        </ul>
      </div>`;
  }).join('');
}

function renderHistory(prizes) {
  const rows = prizes
    .map(prize => ({ prize, draw: kuji().draws[prize.id] }))
    .filter(r => r.draw)
    .sort((a, b) => b.draw.timestamp.localeCompare(a.draw.timestamp));

  document.getElementById('kuji-history').innerHTML = rows.length ? rows.map(({ prize, draw }) => {
    const award = kujiAwardOf(prize.id);
    return `
      <tr class="hover:bg-cream-100 transition">
        <td class="py-2.5 px-3 font-display font-bold text-hinoki-700">#${kujiTicketNo(prize.id)}</td>
        <td class="py-2.5 px-3 font-bold text-forest-900">${escapeHtml(draw.by)}</td>
        <td class="py-2.5 px-3">${tierBadge(prize.tier)}</td>
        <td class="py-2.5 px-3 font-bold text-forest-900">${escapeHtml(prize.name)}</td>
        <td class="py-2.5 px-3 text-xs">${award
          ? `<span class="text-forest-700 font-bold"><i class="fa-solid fa-gift text-hinoki-600"></i> ${escapeHtml(award.to)}</span>`
          : '<span class="text-hinoki-700">待分發</span>'}</td>
        <td class="py-2.5 px-3 text-right text-[11px] text-hinoki-700 font-mono">${escapeHtml(draw.timestamp)}</td>
      </tr>`;
  }).join('') : `
    <tr><td colspan="6" class="py-8 text-center text-sm text-hinoki-700">尚無開獎紀錄，選好抽獎人後撕開第一張阿里山幸運籤吧！</td></tr>`;
}

export function renderKuji() {
  if (!state.isEditor) return;
  const data = kuji();
  const left = data.prizes.filter(p => !kujiDrawOf(p.id)).length;
  document.querySelector('[data-badge="kuji"]').textContent = `剩 ${left}/${data.prizes.length}`;
  renderConsole(data.prizes);
  renderTurn();
  renderBoard(data);
  renderPoster(data.prizes);
  renderHistory(data.prizes);
}

// ==========================================
// 撕籤視窗
// ==========================================

let activePrizeId = null;
let activeDrawer = null;
let torn = false;
let onTearCallback = null;

const $ = id => document.getElementById(id);

/** 點選密封籤紙：檢查抽獎人與剩餘抽數，再放大籤紙 */
export function openKujiTicket(prizeId) {
  const prize = kujiPrize(prizeId);
  if (!prize || kujiDrawOf(prizeId)) return;

  const drawer = state.ui.kujiDrawer;
  if (!drawer) {
    showToast('請先在上方選擇輪到誰抽！', 'error');
    $('kuji-drawers').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  const quota = quotaOf(drawer);
  if (!quota || quota.total === 0) {
    showToast(`${drawer} 還沒有分配抽數，請先到「獎品分發」設定`, 'error');
    return;
  }
  if (quota.left <= 0) {
    showToast(`${drawer} 的抽數已經用完囉！`, 'error');
    return;
  }

  activePrizeId = prizeId;
  activeDrawer = drawer;
  torn = false;

  const no = kujiTicketNo(prizeId);
  const tier = tierOf(prize);
  $('kuji-modal-no').textContent = no;
  $('kuji-cover-no').textContent = `#${no}`;
  $('kuji-reveal-no').textContent = `#${no}`;
  $('kuji-modal-drawer').textContent = `抽獎人：${drawer}`;
  $('kuji-reveal-winner').textContent = `恭喜 ${drawer}！`;
  const tierEl = $('kuji-reveal-tier');
  tierEl.textContent = `${prize.tier} 賞`;
  tierEl.className = `font-display font-bold text-6xl sm:text-7xl leading-none tracking-tight ${tier.textClass}`;
  $('kuji-reveal-name').textContent = prize.name;

  const cover = $('kuji-cover');
  cover.classList.remove('is-torn');
  cover.style.transform = '';
  cover.style.opacity = '';
  $('kuji-reveal-stamp').classList.add('hidden');
  $('kuji-inner').classList.remove('kuji-reveal-pop');
  $('kuji-btn-tear').classList.remove('hidden');
  $('kuji-btn-done').classList.add('hidden');

  openModal($('kuji-tear-modal'), $('kuji-btn-tear'));
}

function closeTear() {
  closeModal($('kuji-tear-modal'));
}

function launchConfetti(tier) {
  const colors = ['#8B2635', '#A67B5B', '#1E3A2F', '#B88E6D', '#F9F6F0'];
  const count = ['A', 'B', 'C'].includes(tier) ? 75 : 35;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'kuji-confetti';
    const size = Math.random() * 10 + 6;
    piece.style.width = `${size}px`;
    piece.style.height = `${size * (Math.random() > 0.5 ? 0.5 : 1)}px`;
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.borderRadius = Math.random() > 0.5 ? '9999px' : '2px';
    piece.style.setProperty('--drift-x', `${(Math.random() - 0.5) * 200}px`);
    piece.style.setProperty('--dur', `${2.1 + Math.random() * 1.6}s`);
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 4000);
  }
}

/** 撕開：立刻揭曉，同時把結果存到 GitHub；存檔失敗時關閉視窗並提示 */
function performTear() {
  if (torn || !activePrizeId) return;
  torn = true;
  const prizeId = activePrizeId;
  const drawer = activeDrawer;
  const prize = kujiPrize(prizeId);

  $('kuji-cover').classList.add('is-torn');
  state.ui.kujiPending.set(prizeId, drawer);
  renderKuji();

  onTearCallback(prizeId, drawer)
    .catch(err => {
      if (activePrizeId === prizeId) closeTear();
      showToast(`開獎結果沒有存到，籤已重新封上：${err.message}`, 'error');
    })
    .finally(() => {
      state.ui.kujiPending.delete(prizeId);
      renderKuji();
    });

  setTimeout(() => {
    if (activePrizeId !== prizeId) return;
    $('kuji-inner').classList.add('kuji-reveal-pop');
    $('kuji-reveal-stamp').classList.remove('hidden');
    $('kuji-btn-tear').classList.add('hidden');
    $('kuji-btn-done').classList.remove('hidden');
    launchConfetti(prize?.tier);
  }, 320);
}

/**
 * 綁定撕籤視窗的拖曳與按鈕
 * @param {(prizeId: string, drawer: string) => Promise<void>} onTear  存檔失敗時應丟出錯誤
 */
export function initKujiTear(onTear) {
  onTearCallback = onTear;
  const cover = $('kuji-cover');
  let dragging = false;
  let startX = 0;

  cover.addEventListener('pointerdown', e => {
    if (torn) return;
    dragging = true;
    startX = e.clientX;
    cover.setPointerCapture(e.pointerId);
  });
  cover.addEventListener('pointermove', e => {
    if (!dragging || torn) return;
    const deltaX = e.clientX - startX;
    if (deltaX <= 0) return;
    const progress = Math.min(deltaX / 180, 1);
    cover.style.transform = `translate(${deltaX * 0.85}px, ${-progress * 26}px) rotate(${progress * 12}deg)`;
    cover.style.opacity = `${1 - progress * 0.45}`;
    if (deltaX > 110) {
      dragging = false;
      performTear();
    }
  });
  const endDrag = () => {
    if (!dragging || torn) return;
    dragging = false;
    cover.style.transform = '';
    cover.style.opacity = '';
  };
  cover.addEventListener('pointerup', endDrag);
  cover.addEventListener('pointercancel', endDrag);

  $('kuji-btn-tear').addEventListener('click', performTear);
  $('kuji-btn-done').addEventListener('click', closeTear);
  // 用 [data-close]、背景或 Esc 關閉時也清掉目前的籤
  new MutationObserver(() => {
    if ($('kuji-tear-modal').classList.contains('hidden')) activePrizeId = null;
  }).observe($('kuji-tear-modal'), { attributes: true, attributeFilter: ['class'] });
}
