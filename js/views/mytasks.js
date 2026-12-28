/** 玩家模式：我的任務（Electronic Hunt 全部任務 + 主辦人發給我的秘密任務） */

import { SECRET_LEVELS, awardsOf, completersOf, isIssuedTo, hasRankBonus, rankBonusText, flatPointsText } from '../catalog.js';
import { escapeHtml } from '../utils.js';
import { state, items, checkOf, issueOf, isMissionDoneBy, themeOf } from '../state.js';
import { emptyState } from '../components.js';
import { computeScores } from './scoreboard.js';
import { notifyStatus } from '../notify.js';


function statusBadge(done, text) {
  return done
    ? `<span class="px-2.5 py-1 rounded-xl bg-forest-800 text-cream-50 text-xs font-bold flex items-center gap-1.5">
        <i class="fa-solid fa-square-check text-hinoki-400"></i> ${escapeHtml(text)}
      </span>`
    : `<span class="px-2.5 py-1 rounded-xl bg-cream-200/70 text-hinoki-700 border border-dashed border-hinoki-500/40 text-xs font-bold flex items-center gap-1.5">
        <i class="fa-regular fa-square"></i> ${escapeHtml(text)}
      </span>`;
}

/** 通知狀態與開啟按鈕 */
function notifyPanel(player) {
  const status = notifyStatus();
  // 咖咖：「開啟手機通知」按鈕的鈴鐺換成蜜蜂；按鈕不在時（已開啟／封鎖…），改換左邊的圖示，蜜蜂一直都在
  const bee = player === BEE_PLAYER;
  const buttonBee = bee && status === 'default';
  const statusIcon = icon => (bee && !buttonBee ? BEE_ICON : `<i class="fa-solid ${icon} text-hinoki-400"></i>`);
  const box = (icon, text, extra = '') => `
    <div class="mt-4 pt-3 border-t border-cream-100/15 flex flex-wrap items-center justify-between gap-2 text-xs text-cream-200">
      <span class="flex items-center gap-1.5">${statusIcon(icon)} ${text}</span>
      ${extra}
    </div>`;

  switch (status) {
    case 'granted':
      return box('fa-bell', '已開啟通知：收到新的秘密任務時會提醒你（需開著這個網站）');
    case 'default':
      return box('fa-bell-slash', '開啟通知，收到新的秘密任務時就會提醒你', `
        <button data-action="enable-notify" class="px-3 py-1.5 rounded-lg bg-hinoki-500 hover:bg-hinoki-400 text-forest-900 font-bold transition active:scale-95">
          ${buttonBee ? BEE_ICON : '<i class="fa-solid fa-bell"></i>'} 開啟手機通知
        </button>`);
    case 'denied':
      return box('fa-bell-slash', '通知已被封鎖，請到瀏覽器的網站設定中允許通知');
    case 'ios-install':
      return box('fa-mobile-screen', 'iPhone 要收到通知：請用 Safari 點「分享」→「加入主畫面」，再從主畫面的圖示開啟');
    default:
      return box('fa-bell-slash', '這個瀏覽器不支援通知，新任務會顯示在這一頁');
  }
}

// 彩蛋：玩家咖咖「開啟手機通知」的鈴鐺換成小蜜蜂（自己畫的 SVG，Android / iOS 顯示相同）
// 點蜜蜂只跳彈窗（事件分派找最內層的 data-action），點按鈕其他地方照常開啟通知
const BEE_PLAYER = '咖咖';
const BEE_ICON = `
  <span data-action="bee-egg" role="button" aria-label="蜜蜂" class="bee-egg inline-flex align-middle -m-1 p-1 cursor-pointer">
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <defs><clipPath id="bee-body"><ellipse cx="12.5" cy="15" rx="7" ry="5"/></clipPath></defs>
      <ellipse cx="10" cy="8.5" rx="3.2" ry="4.6" transform="rotate(-28 10 8.5)" fill="#FCFBF8" fill-opacity=".85" stroke="#C9A27E" stroke-width=".6"/>
      <ellipse cx="14.5" cy="8" rx="3.2" ry="4.6" transform="rotate(24 14.5 8)" fill="#FCFBF8" fill-opacity=".85" stroke="#C9A27E" stroke-width=".6"/>
      <ellipse cx="12.5" cy="15" rx="7" ry="5" fill="#F2C14E"/>
      <g clip-path="url(#bee-body)" fill="#142820">
        <rect x="10.2" y="9" width="2" height="12"/>
        <rect x="14.4" y="9" width="2" height="12"/>
      </g>
      <polygon points="19.3,14.3 22.5,15 19.3,15.7" fill="#142820"/>
      <circle cx="5.6" cy="14.4" r="2.9" fill="#142820"/>
      <circle cx="4.7" cy="13.7" r=".75" fill="#FCFBF8"/>
      <path d="M5 11.8 Q4 9.5 2.6 9.2 M6.4 11.6 Q6.6 9.2 5.6 8.3" stroke="#142820" stroke-width=".7" fill="none" stroke-linecap="round"/>
    </svg>
  </span>`;

function renderSummary(player) {
  const me = computeScores().players.find(p => p.name === player);
  const total = me?.total ?? 0;
  document.querySelector('[data-badge="mytasks"]').textContent = `${total} 分`;
  document.getElementById('mytasks-summary').innerHTML = `
    <div class="flex items-center justify-between gap-4">
      <div>
        <div class="text-xs font-display tracking-widest text-hinoki-400 uppercase">EXPLORER</div>
        <div class="font-serifTC font-bold text-2xl text-cream-50 mt-0.5">${escapeHtml(player)}</div>
        <div class="text-xs text-cream-300 mt-1">目前排名：第 <strong class="text-cream-50">${me?.rank ?? '—'}</strong> 名</div>
      </div>
      <div class="text-right">
        <div class="text-xs text-cream-300">累計積分</div>
        <div class="font-display font-bold text-5xl text-cream-50 leading-none mt-1">${total}<span class="text-base text-cream-300 ml-1">分</span></div>
      </div>
    </div>
    ${notifyPanel(player)}`;
}

function renderSecretCard(item, player) {
  const level = SECRET_LEVELS[item.diff] ?? { points: 0, stars: '', badgeClass: 'bg-forest-700 text-cream-50' };
  const revealed = state.ui.revealedSecrets.has(item.id);
  const done = isMissionDoneBy(item.id, player);
  const id = escapeHtml(item.id);

  const body = revealed
    ? `
      <h4 class="font-serifTC font-bold text-base text-forest-900">${escapeHtml(item.title)}</h4>
      <p class="text-xs sm:text-sm text-forest-800 mt-1.5 leading-relaxed">${escapeHtml(item.desc)}</p>`
    : `
      <button type="button" data-action="toggle-secret" data-id="${id}" class="w-full cursor-pointer py-5 px-3 rounded-xl bg-hinoki-600/15 border border-dashed border-hinoki-600/50 text-center hover:bg-hinoki-600/20 transition">
        <i class="fa-solid fa-envelope text-hinoki-600 text-xl mb-1"></i>
        <div class="font-serifTC font-bold text-sm text-forest-800">機密任務已封蠟</div>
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
          ${revealed ? `
            <button data-action="toggle-secret" data-id="${id}" class="text-xs font-bold text-berry-700 hover:underline flex items-center gap-1 shrink-0">
              <i class="fa-solid fa-eye-slash"></i> 隱藏
            </button>` : ''}
        </div>
        <div class="mt-3">${body}</div>
      </div>
      <div class="mt-4 pt-3 border-t border-hinoki-500/25 flex items-center justify-between gap-2">
        <span class="text-[11px] text-hinoki-700">發放時間：${escapeHtml(issueOf(item.id)?.timestamp ?? '')}</span>
        ${statusBadge(done, done ? `已完成 +${awardsOf('secrets', item, checkOf(item.id)).find(a => a.name === player)?.points ?? 0} 分` : '進行中')}
      </div>
    </div>`;
}

// 彩蛋：指定玩家的電子任務卡中，隨機挑一張指定底色的卡，主題圖示換成彩蛋圖示
// （挑中的卡記在這台裝置，重新整理也不會換位置；圖示用 Font Awesome，Android / iOS 顯示相同）
const CARD_EGGS = {
  // Rose：紅底（Christmas Hunt）卡換成蘋果
  Rose: { accentClass: 'bg-berry-700', icon: 'fa-apple-whole', label: '蘋果', action: 'rose-egg', storageKey: 'xmas_lucky_hunt_2026_rose_apple' },
  // 11：咖底（Color Hunt）卡換成皇冠
  11: { accentClass: 'bg-hinoki-600', icon: 'fa-crown', label: '皇冠', action: 'emperor-egg', storageKey: 'xmas_lucky_hunt_2026_11_crown' },
};

function eggCardId(egg, allCards) {
  const cards = allCards.filter(card => themeOf(card.theme).accentClass === egg.accentClass);
  if (!cards.length) return null;
  let id = null;
  try { id = localStorage.getItem(egg.storageKey); } catch { /* 無痕模式 */ }
  if (!cards.some(card => card.id === id)) {
    id = cards[Math.floor(Math.random() * cards.length)].id;
    try { localStorage.setItem(egg.storageKey, id); } catch { /* 無痕模式 */ }
  }
  return id;
}

/** 彩蛋圖示按鈕，點擊跳出彩蛋 */
const eggIcon = egg => `<button type="button" data-action="${egg.action}" aria-label="${egg.label}"
  class="-m-1 p-1 leading-none hover:scale-125 active:scale-95 transition"><i class="fa-solid ${egg.icon}"></i></button>`;

function renderElectronicCard(card, player, egg = null) {
  const theme = themeOf(card.theme);
  const record = checkOf(card.id);
  const mine = awardsOf('electronic', card, record).find(a => a.name === player);
  const reporters = completersOf(record).length;

  return `
    <article class="journal-frame rounded-2xl bg-cream-50 p-4 flex flex-col justify-between ${mine ? 'ring-2 ring-forest-700/40' : ''}">
      <div>
        <div class="flex items-center justify-between gap-2 pb-2.5 border-b border-hinoki-500/30">
          <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${theme.accentClass} text-cream-50 text-xs font-bold">
            ${egg ? eggIcon(egg) : `<i class="fa-solid ${theme.icon}"></i>`} ${escapeHtml(card.theme)}
          </span>
          <span class="font-display font-bold text-xs px-2.5 py-0.5 rounded-full bg-cream-200 text-forest-900 border border-hinoki-500/40">
            LEVEL ${card.level} ｜ ${card.points} PTS
          </span>
        </div>
        <div class="mt-3">
          <div class="text-[11px] text-hinoki-700 font-bold mb-0.5">${escapeHtml(theme.zh)}</div>
          <h3 class="font-serifTC text-base font-bold text-forest-900">${escapeHtml(card.title)}</h3>
          <p class="text-xs sm:text-sm text-forest-800 mt-1.5 leading-relaxed">${escapeHtml(card.task)}</p>
          <p class="text-xs text-berry-700 font-bold mt-1.5">${hasRankBonus(card) ? `順位加分：${rankBonusText(card)}` : flatPointsText(card)}</p>
          ${card.hint ? `
            <div class="mt-2.5 p-2.5 rounded-xl bg-cream-200/70 text-xs text-forest-700 border border-hinoki-500/25">
              <i class="fa-solid fa-lightbulb text-hinoki-600 mr-1"></i><strong>核定提示：</strong>${escapeHtml(card.hint)}
            </div>` : ''}
        </div>
      </div>
      <div class="mt-3 pt-2.5 border-t border-hinoki-500/25 flex items-center justify-between gap-2">
        <span class="text-[11px] text-hinoki-700">${reporters ? `已有 ${reporters} 人完成` : '尚無人完成'}</span>
        ${statusBadge(Boolean(mine), mine ? (mine.points ? `已完成 +${mine.points} 分` : '已完成') : '尚未完成')}
      </div>
    </article>`;
}

/** 拆封／遮罩一張秘密任務（只有玩家頁面有遮罩） */
export function toggleSecret(id) {
  const { revealedSecrets } = state.ui;
  if (!revealedSecrets.delete(id)) revealedSecrets.add(id);
}

/** 展開／收合某一區的已完成任務 */
export function toggleDone(collection) {
  const { expandedDone } = state.ui;
  if (!expandedDone.delete(collection)) expandedDone.add(collection);
}

/** 該玩家在這個項目得到的分數紀錄（未完成為 undefined） */
function myAward(collection, item, player) {
  return awardsOf(collection, item, checkOf(item.id)).find(a => a.name === player);
}

/** 未完成的任務照常顯示，已完成的收合成一列，點擊才展開 */
function renderTaskList({ collection, list, isDone, renderCard, player, emptyText }) {
  const container = document.getElementById(`mytasks-${collection}`);
  if (list.length === 0) {
    container.innerHTML = emptyState(emptyText);
    return;
  }

  const pending = list.filter(item => !isDone(item));
  const done = list.filter(isDone);
  const cards = group => group.map(item => renderCard(item)).join('');
  if (done.length === 0) {
    container.innerHTML = cards(pending);
    return;
  }

  const expanded = state.ui.expandedDone.has(collection);
  const points = done.reduce((sum, item) => sum + (myAward(collection, item, player)?.points ?? 0), 0);
  container.innerHTML = `
    ${cards(pending)}
    <button type="button" data-action="toggle-done" data-collection="${collection}" aria-expanded="${expanded}"
      class="col-span-full w-full px-4 py-3 rounded-xl bg-forest-800/10 hover:bg-forest-800/20 border border-forest-700/30 text-forest-800 text-sm font-bold flex items-center justify-between gap-2 transition cursor-pointer">
      <span class="flex items-center gap-2">
        <i class="fa-solid fa-square-check text-forest-700"></i> 已完成 ${done.length} 項${points ? `（+${points} 分）` : ''}
      </span>
      <span class="text-xs flex items-center gap-1.5 shrink-0">
        ${expanded ? '收合' : '展開'} <i class="fa-solid ${expanded ? 'fa-chevron-up' : 'fa-chevron-down'}"></i>
      </span>
    </button>
    ${expanded ? cards(done) : ''}`;
}

export function renderMyTasks() {
  const player = state.player;
  if (!player) return;

  renderSummary(player);

  renderTaskList({
    collection: 'secrets',
    list: items('secrets').filter(item => isIssuedTo(issueOf(item.id), player)),
    isDone: item => isMissionDoneBy(item.id, player),
    renderCard: item => renderSecretCard(item, player),
    player,
    emptyText: '目前還沒有收到秘密任務。',
  });

  const electronic = items('electronic');
  const egg = CARD_EGGS[player];
  const eggId = egg ? eggCardId(egg, electronic) : null;
  // 電子任務可多人完成：只有自己完成的才收合
  renderTaskList({
    collection: 'electronic',
    list: electronic,
    isDone: item => Boolean(myAward('electronic', item, player)),
    renderCard: card => renderElectronicCard(card, player, card.id === eggId ? egg : null),
    player,
    emptyText: '目前還沒有電子任務。',
  });
}
