/** 分頁五：積分排行榜（依打勾時選擇的完成者累計分數） */

import { PLAYERS, SCORED_COLLECTIONS, awardsOf, describeItem, diceEntries, diceScore } from '../catalog.js';
import { escapeHtml } from '../utils.js';
import { state, items, checkOf } from '../state.js';

/** 排行榜分類：三個計分題庫 + Lucky Dice */
const CATEGORIES = {
  electronic: { label: '電子任務', icon: 'fa-camera-retro' },
  challenges: { label: '30秒挑戰', icon: 'fa-stopwatch' },
  secrets: { label: '秘密任務', icon: 'fa-envelope-open-text' },
  dice: { label: '骰子', icon: 'fa-dice' },
  adjust: { label: '分數調配', icon: 'fa-sliders' },
};

/** 帶正負號的分數 */
export const signed = n => (n > 0 ? `+${n}` : `${n}`);

const RANK_STYLES = [
  'bg-berry-700 text-cream-50',
  'bg-forest-800 text-cream-50',
  'bg-hinoki-600 text-cream-50',
];

/**
 * 計算每位玩家的累計分數
 * @returns {{ players: { name: string, total: number, rank: number, byCategory: Record<string, number>, tasks: { label: string, note: string, points: number, timestamp: string }[] }[], scoredCount: number }}
 */
export function computeScores() {
  const table = new Map();
  // 名單外的名字（例如之後從名單移除的玩家）也照樣列出，避免分數消失
  const playerOf = name => {
    if (!table.has(name)) {
      table.set(name, {
        name,
        total: 0,
        byCategory: Object.fromEntries(Object.keys(CATEGORIES).map(c => [c, 0])),
        tasks: [],
      });
    }
    return table.get(name);
  };
  const award = (name, category, task) => {
    const player = playerOf(name);
    player.total += task.points;
    player.byCategory[category] += task.points;
    player.tasks.push(task);
  };

  PLAYERS.forEach(playerOf);
  let scoredCount = 0;

  for (const collection of SCORED_COLLECTIONS) {
    for (const item of items(collection)) {
      const record = checkOf(item.id);
      const awards = awardsOf(collection, item, record).filter(a => a.points !== 0); // 不計分的任務不列入
      if (awards.length) scoredCount += 1;
      for (const { name, points, note } of awards) {
        award(name, collection, { collection, label: describeItem(collection, item), note, points, timestamp: record.timestamp });
      }
    }
  }

  for (const [name, saved] of Object.entries(state.shared?.dice ?? {})) {
    for (const { rolls, note, timestamp } of diceEntries(saved)) {
      const { isTriple, total } = diceScore(rolls);
      award(name, 'dice', {
        label: 'Lucky Dice 幸運骰子',
        note: `${rolls.join('-')}${isTriple ? '（三同點）' : ''}${note ? ` ${note}` : ''}`,
        points: total,
        timestamp, // 舊紀錄沒有時間，排在任務前面
      });
    }
  }

  for (const [name, entries] of Object.entries(state.shared?.adjustments ?? {})) {
    for (const entry of entries) {
      award(name, 'adjust', {
        label: entry.points > 0 ? '主辦人加分' : '主辦人扣分',
        note: entry.reason,
        points: entry.points,
        timestamp: entry.timestamp,
      });
    }
  }

  const players = [...table.values()].sort((a, b) => b.total - a.total);
  // 同分同名次（1, 2, 2, 4…）
  players.forEach((player, i) => {
    player.rank = i > 0 && player.total === players[i - 1].total ? players[i - 1].rank : i + 1;
    player.tasks.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  });
  return { players, scoredCount };
}

/** 玩家模式下只看得到自己的分類小計與得分明細，其他人只顯示名次和總分；主辦人看得到所有人的 */
const canSeeDetails = player => !state.player || player.name === state.player;

function renderRow(player, maxTotal, opened) {
  const rankClass = RANK_STYLES[player.rank - 1] ?? 'bg-cream-200 text-forest-800 border border-hinoki-500/40';
  const pct = maxTotal > 0 ? Math.max(0, Math.round((player.total / maxTotal) * 100)) : 0;

  // 分數調配只在有調整時顯示
  const breakdown = Object.entries(CATEGORIES).filter(([key]) => key !== 'adjust' || player.byCategory[key] !== 0).map(([key, { label, icon }]) => `
    <span class="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded bg-cream-200 text-forest-800">
      <i class="fa-solid ${icon} text-hinoki-600"></i>
      ${label} ${key === 'adjust' ? signed(player.byCategory[key]) : player.byCategory[key]}
    </span>`).join('');

  const tasks = player.tasks.length ? `
    <details class="mt-2" data-player="${escapeHtml(player.name)}" ${opened.has(player.name) ? 'open' : ''}>
      <summary class="text-xs text-hinoki-700 font-bold cursor-pointer select-none hover:text-berry-700">
        得分明細 ${player.tasks.length} 筆（點擊展開）
      </summary>
      <ul class="mt-1.5 space-y-1 text-xs text-forest-700">
        ${player.tasks.map(t => `
          <li class="flex items-center justify-between gap-2 border-b border-dashed border-hinoki-500/25 pb-1">
            <span>${escapeHtml(t.label)}${t.note ? `<span class="text-hinoki-700 ml-1">${escapeHtml(t.note)}</span>` : ''}</span>
            <span class="shrink-0 font-display font-bold ${t.points < 0 ? 'text-berry-700' : 'text-forest-900'}">${signed(t.points)}</span>
          </li>`).join('')}
      </ul>
    </details>` : '<div class="mt-2 text-xs text-hinoki-700">尚未得分</div>';

  return `
    <div class="rounded-xl p-4 border border-hinoki-500/35 bg-cream-100">
      <div class="flex items-center gap-3">
        <span class="w-10 h-10 rounded-full ${rankClass} font-display font-bold flex items-center justify-center shrink-0 shadow-sm">
          ${player.rank}
        </span>
        <div class="flex-1 min-w-0">
          <div class="flex items-baseline justify-between gap-2">
            <span class="font-serifTC font-bold text-lg text-forest-900 truncate">${escapeHtml(player.name)}</span>
            <span class="font-display font-bold text-2xl text-berry-700 shrink-0">${player.total}<span class="text-xs text-hinoki-700 ml-0.5">分</span></span>
          </div>
          <div class="w-full h-2 bg-cream-200 rounded-full overflow-hidden mt-1">
            <div class="h-full bg-gradient-to-r from-hinoki-500 to-berry-600 rounded-full transition-all duration-500" style="width: ${pct}%"></div>
          </div>
        </div>
      </div>
      ${canSeeDetails(player) ? `<div class="mt-2.5 flex flex-wrap gap-1.5">${breakdown}</div>${tasks}` : ''}
    </div>`;
}

export function renderScoreboard() {
  const { players, scoredCount } = computeScores();
  const maxTotal = players[0]?.total ?? 0;

  document.getElementById('scoreboard-task-count').textContent = scoredCount;
  // 玩家與主辦人各有一個排行榜分頁按鈕
  document.querySelectorAll('[data-badge="scoreboard"]').forEach(el => {
    el.textContent = maxTotal > 0 ? `最高 ${maxTotal} 分` : '0 分';
  });

  // 保留已展開的任務明細，避免每分鐘自動重新整理時收合
  const list = document.getElementById('scoreboard-list');
  const opened = new Set([...list.querySelectorAll('details[open]')].map(d => d.dataset.player));
  list.innerHTML = players.map(p => renderRow(p, maxTotal, opened)).join('');
}
