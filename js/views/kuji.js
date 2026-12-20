/**
 * 一番賞：玩家的籤紙抽獎區與撕籤視窗，以及主辦人與玩家共用的抽數計算
 * ------------------------------------------------------------
 * 玩家登入自己的帳號後，在「我的獎品」點一張密封籤紙放大，沿虛線往右滑或按「一鍵撕開」揭曉。
 * 開獎結果存回 data/db.json（需要玩家帳號的寫入 Token）；
 * 抽出的獎品由主辦人在「一番賞」分頁分發後，才會出現在玩家的「我的獎品」。
 */

import { PLAYERS, KUJI_TIERS } from '../catalog.js';
import { escapeHtml, showToast } from '../utils.js';
import { state, kuji, kujiPrize, kujiDrawOf, kujiTicketNo } from '../state.js';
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
// 共用：各賞剩餘
// ==========================================

/** 各賞剩餘數量徽章（dark：放在深綠底上） */
export function tierChips(prizes, { dark = false } = {}) {
  const doneClass = dark ? 'bg-cream-100/10 text-cream-300 line-through' : 'bg-cream-200 text-hinoki-700/60 line-through';
  return TIER_ORDER.map(tier => {
    const group = prizes.filter(p => p.tier === tier);
    if (group.length === 0) return '';
    const left = group.filter(p => !kujiDrawOf(p.id)).length;
    return `
      <span class="inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-full ${left > 0 ? KUJI_TIERS[tier].badgeClass : doneClass}">
        <span class="font-display">${tier} 賞</span>
        <span class="bg-forest-900/25 px-1.5 rounded-full">剩 ${left}</span>
      </span>`;
  }).join('');
}

// ==========================================
// 玩家：籤紙抽獎區
// ==========================================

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
  const mine = draw.by === state.player;
  return `
    <div class="kuji-ticket is-opened ${mine ? 'ring-2 ring-berry-700/50' : ''}">
      <div class="flex items-center justify-between w-full">
        <span class="font-display font-bold text-xs text-hinoki-700">#${String(index + 1).padStart(2, '0')}</span>
        ${tierBadge(prize.tier)}
      </div>
      <div class="my-auto py-1 relative">
        <div class="font-bold text-xs sm:text-sm text-forest-900 line-clamp-2 leading-snug pr-7">${escapeHtml(prize.name)}</div>
        <span class="postmark-stamp absolute right-0 top-1/2 -translate-y-1/2 font-serifTC font-bold text-xs px-1.5 py-0.5 rounded bg-cream-50/80">済</span>
      </div>
      <div class="text-[11px] font-bold ${mine ? 'text-berry-700' : 'text-forest-700'} flex items-center gap-1 border-t border-dashed border-hinoki-500/40 pt-1">
        <i class="fa-solid ${draw.pending ? 'fa-spinner fa-spin' : 'fa-user'} text-[10px] text-hinoki-600"></i>
        <span class="truncate">${mine ? '我' : escapeHtml(draw.by)}${draw.pending ? '（記錄中…）' : ''}</span>
      </div>
    </div>`;
}

/** 玩家的抽獎狀態提示 */
function turnText(q) {
  if (!state.canWrite) return { text: '這個帳號還不能抽獎，請找主辦人', active: false };
  if (!q || q.total === 0) return { text: '主辦人還沒有分配你的抽數', active: false };
  if (q.left > 0) return { text: `你還可以抽 ${q.left} 次！`, active: true };
  return { text: '你的抽數已用完', active: false };
}

/** 玩家頁的籤紙抽獎區（在「我的獎品」分頁） */
export function renderKujiBoard() {
  if (!state.player) return;
  const { prizes, tickets } = kuji();

  const { text, active } = turnText(quotaOf(state.player));
  const turn = document.getElementById('kuji-turn');
  turn.textContent = text;
  turn.className = active
    ? 'text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full bg-berry-700 text-cream-50 shadow self-start sm:self-center'
    : 'text-xs sm:text-sm font-bold px-3.5 py-1.5 rounded-full bg-cream-200 text-hinoki-700 border border-dashed border-hinoki-500/50 self-start sm:self-center';

  const board = document.getElementById('kuji-board');
  board.innerHTML = prizes.length
    ? tickets.map((id, index) => {
      const prize = prizes.find(p => p.id === id);
      if (!prize) return '';
      return kujiDrawOf(id) ? openedTicket(prize, index) : sealedTicket(prize, index);
    }).join('')
    : `
      <div class="col-span-full text-center text-sm text-hinoki-700 py-10 rounded-xl border-2 border-dashed border-hinoki-500/40 bg-cream-50">
        <i class="fa-regular fa-folder-open text-xl mb-1 block"></i>籤池還沒有獎品。
      </div>`;
}

// ==========================================
// 撕籤視窗
// ==========================================

let activePrizeId = null;
let activeDrawer = null;
let torn = false;
let onTearCallback = null;
let onChange = () => {};

const $ = id => document.getElementById(id);

/** 點選密封籤紙：檢查寫入權限與剩餘抽數，再放大籤紙 */
export function openKujiTicket(prizeId) {
  const prize = kujiPrize(prizeId);
  if (!prize || kujiDrawOf(prizeId)) return;

  const drawer = state.player;
  if (!drawer) return;
  if (!state.canWrite) {
    showToast('這個帳號還不能抽獎，請找主辦人開通', 'error');
    return;
  }
  const quota = quotaOf(drawer);
  if (!quota || quota.total === 0) {
    showToast('主辦人還沒有分配你的抽數喔！', 'error');
    return;
  }
  if (quota.left <= 0) {
    showToast('你的抽數已經用完囉！', 'error');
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
  onChange();

  onTearCallback(prizeId, drawer)
    .catch(err => {
      if (activePrizeId === prizeId) closeTear();
      showToast(`開獎結果沒有存到，籤已重新封上：${err.message}`, 'error');
    })
    .finally(() => {
      state.ui.kujiPending.delete(prizeId);
      onChange();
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
 * @param {() => void} onPendingChange  記錄中的籤有變化時重新渲染
 */
export function initKujiTear(onTear, onPendingChange) {
  onTearCallback = onTear;
  onChange = onPendingChange;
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
