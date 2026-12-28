/**
 * 進入點：初始化、整體渲染、事件分派
 *
 * 開啟網站時先顯示登入視窗（登入前不顯示任何內容），依密碼進入：
 * - 玩家模式：密碼符合 config.js 的 playerAccounts，只可預覽「我的任務」與「積分排行榜」，
 *   收到新的秘密任務時跳出通知
 * - 主辦人模式：密碼能解開加密的 GitHub Token，即可打勾與新增／編輯／刪除題目，
 *   修改直接提交到倉庫
 *
 * 所有按鈕以 data-action 標示行為，由底部的 ACTIONS 表統一處理（事件委派），
 * 因此重新渲染清單後不需要重新綁定事件。
 */

import {
  COLLECTIONS, SCORED_COLLECTIONS, rankBonusText, diceScore,
  describeItem, pointsOf, awardsOf, completersOf, isMultiCompleter, hasIssue, ISSUE_ALL, isIssuedTo, hasRankBonus, flatPointsText,
} from './catalog.js';
import { SITE_CONFIG } from './config.js';
import { getToken, clearToken, getPlayerToken, setPlayerToken, clearPlayerToken, login, loadPublicData, loadRepoData } from './github.js';
import * as dataOps from './data.js';
import { state, items, checkOf, issueOf, diceOf, findItem, kujiPrize, kujiDrawOf, kujiAwardOf, kujiTicketNo } from './state.js';
import { copyText, showToast } from './utils.js';
import { initModals, askConfirm, openEditor, openLogin, openCompleter, openLogoEgg, openFooterHint, openKangEgg, openYueEgg, openRoseEgg, openCatEgg, openBeeEgg, openEmperorEgg, openAmberEgg } from './modals.js';
import { initNotifications, takeNewMissions, takeNewPrizes, showSystemNotification, requestNotifyPermission } from './notify.js';
import { getPlayer, loginPlayer, logoutPlayer } from './player.js';
import { decryptToken } from './crypto.js';
import { unlockSecret, playSecret, stopSecret } from './secret.js';
import { startTimer, pauseTimer, resetTimer, rollDice } from './tools.js';
import { buildReport, downloadReport } from './report.js';
import { renderProps } from './views/props.js';
import { renderElectronic, buildLineCopy } from './views/electronic.js';
import { renderChallenges, initDrawSelect, showChallenge, drawRandomChallenge } from './views/challenges.js';
import { renderSecrets } from './views/secrets.js';
import { renderScoreboard } from './views/scoreboard.js';
import { renderMyTasks, toggleDone, toggleSecret } from './views/mytasks.js';
import { renderDiceScores, updateDiceDraft, readDiceDraft, setDiceDraft } from './views/dice.js';
import { renderAdjust, readAdjustInput, setAdjustInput } from './views/adjust.js';
import { openKujiTicket, initKujiTear } from './views/kuji.js';
import { renderKujiAdmin } from './views/kujiadmin.js';
import { renderMyPrizes, prizesOf } from './views/myprizes.js';

/** 有打勾清單的分頁（計入總進度） */
const CHECKLIST_TABS = ['props', 'electronic', 'challenges', 'secrets'];
const TAB_IDS = [...CHECKLIST_TABS, 'dice', 'scoreboard', 'adjust', 'kuji', 'mytasks', 'myprizes'];
/** 玩家模式（只可預覽）可看的分頁 */
const PLAYER_TABS = ['mytasks', 'myprizes', 'scoreboard'];
/** 只有玩家看得到的分頁（主辦人不顯示） */
const PLAYER_ONLY_TABS = ['mytasks', 'myprizes'];

// ==========================================
// 渲染
// ==========================================

function renderProgress() {
  let totalDone = 0;
  let totalAll = 0;

  for (const collection of CHECKLIST_TABS) {
    const list = items(collection);
    const done = list.filter(item => checkOf(item.id)).length;
    totalDone += done;
    totalAll += list.length;
    document.querySelector(`[data-badge="${collection}"]`).textContent = `${done}/${list.length}`;
    document.querySelectorAll(`[data-count="${collection}"]`).forEach(el => {
      el.textContent = list.length;
    });
  }

  const pct = totalAll > 0 ? Math.round((totalDone / totalAll) * 100) : 0;
  document.getElementById('global-progress-text').textContent = `${totalDone} / ${totalAll} (${pct}%)`;
  document.getElementById('global-progress-bar').style.width = `${pct}%`;
  document.getElementById('updated-at').textContent = state.shared?.updatedAt || '—';
}

function renderTabs() {
  // 切換身分後，目前分頁不在可看範圍時，改回該身分的第一個分頁
  const allowed = state.player ? PLAYER_TABS : TAB_IDS.filter(id => !PLAYER_ONLY_TABS.includes(id));
  if (!allowed.includes(state.ui.activeTab)) state.ui.activeTab = allowed[0];

  document.querySelectorAll('.tab-btn').forEach(btn => {
    const active = btn.dataset.tab === state.ui.activeTab;
    btn.classList.toggle('bg-forest-800', active);
    btn.classList.toggle('text-cream-50', active);
    btn.classList.toggle('bg-cream-100', !active);
    btn.classList.toggle('text-forest-800', !active);
    btn.classList.toggle('hover:bg-cream-200', !active);
    btn.setAttribute('aria-selected', String(active));

    const badge = btn.querySelector('.tab-badge');
    badge.classList.toggle('bg-cream-100/20', active);
    badge.classList.toggle('bg-forest-800/10', !active);
  });

  for (const id of TAB_IDS) {
    document.getElementById(`tab-${id}`).classList.toggle('hidden', id !== state.ui.activeTab);
  }
}

function renderAll() {
  if (!state.shared) return;
  renderProps();
  renderElectronic();
  renderChallenges();
  renderSecrets();
  renderDiceScores();
  renderScoreboard();
  renderAdjust();
  renderMyTasks();
  renderKujiAdmin();
  renderMyPrizes();
  renderProgress();
}

/** 切換登入前／主辦人／玩家模式的顯示（[data-edit-only]、[data-player-*] 由 CSS 控制） */
function renderMode() {
  state.canWrite = Boolean(state.player && getPlayerToken());
  document.body.classList.toggle('is-locked', !state.isEditor && !state.player && !state.secret);
  document.body.classList.toggle('is-secret', state.secret);
  document.body.classList.toggle('is-editor', state.isEditor);
  document.body.classList.toggle('is-player', Boolean(state.player));
  document.getElementById('kang-egg').classList.toggle('hidden', state.player !== '慷');
  document.getElementById('yue-egg').classList.toggle('hidden', state.player !== '岳');
  document.getElementById('cat-egg').classList.toggle('hidden', state.player !== '笨貓');
  document.getElementById('amber-egg').classList.toggle('hidden', state.player !== 'Amber');
  document.getElementById('mytasks-icon').classList.toggle('hidden', state.player === '笨貓');
  document.querySelectorAll('[data-player-name]').forEach(el => {
    el.textContent = state.player ?? '';
  });
  renderTabs();
}

function setSaving(saving) {
  document.getElementById('saving-indicator').classList.toggle('hidden', !saving);
}

// ==========================================
// 讀取資料
// ==========================================

async function loadData() {
  // 能寫入的人（主辦人、可撕籤的玩家）直接讀倉庫最新內容；其他人讀網站上發布的版本（約有 1 分鐘延遲）
  const fresh = state.isEditor || state.canWrite;
  state.shared = fresh ? (await loadRepoData()).data : await loadPublicData();
  renderAll();
  checkNewMissions();
  checkNewPrizes();
}

/**
 * 玩家模式下定期重新讀取，主辦人修改後玩家不用手動重新整理。
 * 切到背景也繼續讀取，才能在收到新的秘密任務時跳出通知（瀏覽器可能放慢或暫停背景分頁）。
 * 主辦人停在「一番賞」分頁時也定期重新讀取，即時看到玩家撕出的籤。
 */
function startPlayerRefresh() {
  setInterval(() => {
    const editorOnKuji = state.isEditor && state.ui.activeTab === 'kuji' && !document.hidden;
    if (state.player || editorOnKuji) loadData().catch(() => {});
  }, SITE_CONFIG.viewerRefreshMs);
}

/** 玩家：有新發給自己的秘密任務時，跳出系統通知與畫面提示 */
function checkNewMissions() {
  if (!state.player) return;
  const issued = items('secrets').filter(item => isIssuedTo(issueOf(item.id), state.player));
  const fresh = takeNewMissions(state.player, issued);
  if (fresh.length === 0) return;

  const codes = fresh.map(item => item.code).join('、');
  const title = '🎄 你收到新的秘密任務！';
  const body = `${codes}｜打開「我的任務」拆封查看（別被其他人看到喔）`;
  showSystemNotification(title, body);
  navigator.vibrate?.([200, 100, 200]);
  showToast(`你收到新的秘密任務：${codes}`, 'info');
}

/** 玩家：主辦人分發新的一番賞獎品給自己時，跳出通知 */
function checkNewPrizes() {
  if (!state.player) return;
  const fresh = takeNewPrizes(state.player, prizesOf(state.player));
  if (fresh.length === 0) return;

  const names = fresh.map(p => `${p.tier} 賞 ${p.name}`).join('、');
  showSystemNotification('🎁 你收到一番賞獎品！', `${names}｜打開「我的獎品」查看`, 'kuji-prize');
  navigator.vibrate?.([200, 100, 200]);
  showToast(`你收到新的獎品：${names}`, 'success');
}

async function enableNotifications() {
  const result = await requestNotifyPermission();
  renderMyTasks();
  if (result === 'granted') {
    showSystemNotification('🔔 通知已開啟', '收到新的秘密任務時會通知你');
  } else if (result === 'denied') {
    showToast('通知已被封鎖，請到瀏覽器的網站設定中允許通知', 'error');
  }
}

// ==========================================
// 主辦人修改
// ==========================================

/** 執行修改：顯示儲存中狀態，成功後以最新資料重新渲染 */
async function save(operation, successMessage, successType = 'success') {
  setSaving(true);
  try {
    state.shared = await operation();
    renderAll();
    showToast(successMessage, successType);
  } finally {
    setSaving(false);
  }
}

/** 給不經過 Modal 的操作使用：錯誤以 Toast 顯示 */
async function saveWithToast(operation, successMessage) {
  try {
    await save(operation, successMessage);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

/** 完成者選單的計分說明 */
function pointsText(collection, item) {
  const base = pointsOf(collection, item);
  if (isMultiCompleter(collection) && !hasRankBonus(item)) return flatPointsText(item);
  return isMultiCompleter(collection)
    ? `每位有效回報者得基本 ${base} 分，另加順位加分：${rankBonusText(item)}`
    : `完成者可得 ${base} 分`;
}

/** 儲存後的提示：誰得了幾分 */
function awardMessage(prefix, collection, item, names) {
  if (names.length === 0) return `${prefix}（無人得分）`;
  const awards = awardsOf(collection, item, { by: names });
  return `${prefix}：${awards.map(a => `${a.name} +${a.points}`).join('、')} 分`;
}

function completerMeta(record) {
  const names = completersOf(record);
  return `原打勾時間：${record.timestamp}${names.length ? `｜完成者：${names.join('、')}` : ''}`;
}

function toggleCheck(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  const record = checkOf(itemId);

  if (!record) {
    if (hasIssue(collection)) {
      completeIssued(collection, item);
      return;
    }
    if (!SCORED_COLLECTIONS.includes(collection)) {
      saveWithToast(() => dataOps.checkItem(collection, itemId), '已打勾並儲存！');
      return;
    }
    // 計分任務：先選擇完成者
    openCompleter({
      heading: '由誰完成？',
      targetTitle: describeItem(collection, item),
      pointsText: pointsText(collection, item),
      multiple: isMultiCompleter(collection),
      ordered: hasRankBonus(item),
      confirmLabel: '確認打勾',
      onConfirm: names => save(
        () => dataOps.checkItem(collection, itemId, names),
        awardMessage('已打勾', collection, item, names),
      ),
    });
    return;
  }

  askConfirm({
    heading: '確定要取消打勾嗎？',
    targetLabel: '欲取消勾選項目（完成者與分數會一併清除）：',
    targetTitle: describeItem(collection, item),
    targetMeta: completerMeta(record),
    cancelLabel: '保留勾選',
    confirmLabel: '確認取消打勾',
    onConfirm: () => save(() => dataOps.uncheckItem(collection, itemId), '已取消打勾並清除紀錄。', 'info'),
  });
}

/** 秘密任務：標記完成，分數歸給拿到任務的玩家 */
function completeIssued(collection, item) {
  const issue = issueOf(item.id);
  if (!issue) {
    showToast('請先標記發放給哪位玩家', 'error');
    return;
  }
  if (issue.to === ISSUE_ALL) {
    chooseIssuedCompleters(collection, item);
    return;
  }
  saveWithToast(
    () => dataOps.completeIssued(collection, item.id),
    `已完成：${issue.to} +${pointsOf(collection, item)} 分！`,
  );
}

/** 發放給全員的秘密任務：選擇有哪些玩家完成（之後有人完成可再補選） */
function chooseIssuedCompleters(collection, item) {
  const selected = completersOf(checkOf(item.id));
  openCompleter({
    heading: selected.length ? '修改完成者' : '有誰完成？',
    targetTitle: describeItem(collection, item),
    pointsText: `每位完成者各得 ${pointsOf(collection, item)} 分`,
    multiple: true,
    ordered: false,
    allowNone: false,
    selected,
    confirmLabel: selected.length ? '儲存完成者' : '確認完成',
    onConfirm: names => save(
      () => dataOps.setIssuedCompleters(collection, item.id, names),
      awardMessage(selected.length ? '已更新完成者' : '已完成', collection, item, names),
    ),
  });
}

/** 秘密任務：發放給玩家或全員，或改發給別人 */
function issueItem(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  const issue = issueOf(itemId);
  openCompleter({
    heading: issue ? '改發給誰？' : '發放給誰？',
    targetTitle: describeItem(collection, item),
    pointsText: `完成後，拿到任務的玩家可得 ${pointsOf(collection, item)} 分`,
    multiple: false,
    allowNone: false,
    mode: 'issue',
    allOption: ISSUE_ALL,
    selected: issue ? [issue.to] : [],
    confirmLabel: issue ? '儲存' : '確認發放',
    onConfirm: ([to]) => save(() => dataOps.issueItem(collection, itemId, to), `已發放給 ${to}`),
  });
}

function unissueItem(collection, itemId) {
  const item = findItem(collection, itemId);
  const issue = issueOf(itemId);
  if (!item || !issue) return;
  const done = checkOf(itemId);
  askConfirm({
    heading: '確定要取消發放嗎？',
    targetLabel: done ? '欲取消發放項目（完成紀錄與分數會一併清除）：' : '欲取消發放項目：',
    targetTitle: describeItem(collection, item),
    targetMeta: `發放給：${issue.to}｜發放時間：${issue.timestamp}`,
    cancelLabel: '保留',
    confirmLabel: '確認取消發放',
    onConfirm: () => save(() => dataOps.unissueItem(collection, itemId), '已取消發放', 'info'),
  });
}

/** 修改已打勾項目的完成者（例如 Electronic Hunt 後續有人回報） */
function editCompleters(collection, itemId) {
  const item = findItem(collection, itemId);
  const record = checkOf(itemId);
  if (!item || !record) return;
  if (hasIssue(collection)) {
    chooseIssuedCompleters(collection, item);
    return;
  }
  openCompleter({
    heading: '修改完成者',
    targetTitle: describeItem(collection, item),
    pointsText: pointsText(collection, item),
    multiple: isMultiCompleter(collection),
    ordered: hasRankBonus(item),
    selected: completersOf(record),
    confirmLabel: '儲存完成者',
    onConfirm: names => save(
      () => dataOps.setCompleters(collection, itemId, names),
      awardMessage('已更新完成者', collection, item, names),
    ),
  });
}

async function addDice(player) {
  const input = readDiceDraft(player);
  if (!input) {
    showToast(`請先選好 ${player} 三次擲骰的點數`, 'error');
    return;
  }
  // 先清空輸入欄，避免連點時重複記錄；失敗再還原
  const draft = state.ui.diceDraft[player];
  setDiceDraft(player, null);
  renderDiceScores();
  try {
    await save(() => dataOps.addDice(player, input.rolls, input.note), `已記錄 ${player} 的骰子成績 +${diceScore(input.rolls).total} 分`);
  } catch (err) {
    setDiceDraft(player, draft);
    renderDiceScores();
    showToast(err.message, 'error');
  }
}

function deleteDice(player, entryId) {
  const entry = diceOf(player).find(e => e.id === entryId);
  if (!entry) return;
  askConfirm({
    heading: '確定要刪除這筆骰子成績嗎？',
    targetLabel: '玩家：',
    targetTitle: `${player}　${entry.rolls.join('-')}（${diceScore(entry.rolls).total} 分）`,
    targetMeta: [entry.note && `備註：${entry.note}`, entry.timestamp && `時間：${entry.timestamp}`].filter(Boolean).join('｜'),
    cancelLabel: '保留',
    confirmLabel: '確認刪除',
    onConfirm: () => save(() => dataOps.deleteDice(player, entryId), `已刪除 ${player} 的這筆骰子成績`, 'info'),
  });
}

async function addAdjustment(player, sign) {
  const input = readAdjustInput(player, sign);
  if (!input) {
    showToast(`請先輸入要給 ${player} ${sign > 0 ? '加' : '扣'}幾分`, 'error');
    return;
  }
  // 先清空輸入欄，避免儲存後重新渲染時又被填回去；失敗再還原
  setAdjustInput(player);
  const verb = input.points > 0 ? `加 ${input.points}` : `扣 ${-input.points}`;
  try {
    await save(() => dataOps.addAdjustment(player, input.points, input.reason), `已給 ${player} ${verb} 分`);
  } catch (err) {
    setAdjustInput(player, { points: String(Math.abs(input.points)), reason: input.reason });
    showToast(err.message, 'error');
  }
}

function deleteAdjustment(player, entryId) {
  const entry = (state.shared?.adjustments?.[player] ?? []).find(e => e.id === entryId);
  if (!entry) return;
  askConfirm({
    heading: '確定要刪除這筆分數調配嗎？',
    targetLabel: '玩家：',
    targetTitle: `${player}　${entry.points > 0 ? '+' : ''}${entry.points} 分`,
    targetMeta: `${entry.reason ? `備註：${entry.reason}｜` : ''}時間：${entry.timestamp}`,
    cancelLabel: '保留',
    confirmLabel: '確認刪除',
    onConfirm: () => save(() => dataOps.deleteAdjustment(player, entryId), `已刪除 ${player} 的這筆調整`, 'info'),
  });
}

function createItem(collection) {
  openEditor({
    collection,
    item: null,
    onSubmit: values => save(
      () => dataOps.createItem(collection, values),
      `已新增至「${COLLECTIONS[collection].label}」`,
    ),
  });
}

function editItem(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  openEditor({
    collection,
    item,
    onSubmit: values => save(() => dataOps.updateItem(collection, itemId, values), '已儲存修改'),
  });
}

function deleteItem(collection, itemId) {
  const item = findItem(collection, itemId);
  if (!item) return;
  askConfirm({
    heading: '確定要刪除這個項目嗎？',
    targetLabel: '欲刪除項目（打勾紀錄與分數將一併清除）：',
    targetTitle: describeItem(collection, item),
    cancelLabel: '保留題目',
    confirmLabel: '確認刪除',
    onConfirm: () => save(() => dataOps.deleteItem(collection, itemId), '已刪除項目', 'info'),
  });
}

// ==========================================
// 一番賞
// ==========================================

const prizeTitle = prize => `#${kujiTicketNo(prize.id)} ${prize.tier} 賞：${prize.name}`;

/** 撕開籤紙後存檔（由撕籤視窗呼叫；失敗時丟出錯誤，視窗會關閉並提示） */
function saveKujiDraw(prizeId, drawer) {
  const prize = kujiPrize(prizeId);
  return save(
    () => dataOps.drawKuji(prizeId, drawer),
    `已記錄：你抽中 ${prize?.tier ?? ''} 賞！主辦人分發後會出現在「我的獎品」`,
  );
}

function awardKuji(prizeId, to) {
  const prize = kujiPrize(prizeId);
  if (!prize) return;
  saveWithToast(() => dataOps.awardKuji(prizeId, to), `已將 ${prize.tier} 賞分發給 ${to}`);
}

function pickKujiRecipient(prizeId) {
  const prize = kujiPrize(prizeId);
  const draw = kujiDrawOf(prizeId);
  if (!prize || !draw) return;
  const award = kujiAwardOf(prizeId);
  openCompleter({
    heading: award ? '改發給誰？' : '分發給誰？',
    targetTitle: prizeTitle(prize),
    pointsText: `抽獎人：${draw.by}｜分發後玩家會在「我的獎品」看到`,
    multiple: false,
    allowNone: false,
    mode: 'prize',
    selected: [award?.to ?? draw.by],
    confirmLabel: award ? '儲存' : '確認分發',
    onConfirm: ([to]) => save(() => dataOps.awardKuji(prizeId, to), `已將 ${prize.tier} 賞分發給 ${to}`),
  });
}

function unawardKuji(prizeId) {
  const prize = kujiPrize(prizeId);
  const award = kujiAwardOf(prizeId);
  if (!prize || !award) return;
  askConfirm({
    heading: '確定要取消分發嗎？',
    targetLabel: '欲取消分發的獎品（玩家的「我的獎品」會移除）：',
    targetTitle: prizeTitle(prize),
    targetMeta: `分發給：${award.to}｜分發時間：${award.timestamp}`,
    cancelLabel: '保留',
    confirmLabel: '確認取消分發',
    onConfirm: () => save(() => dataOps.unawardKuji(prizeId), '已取消分發', 'info'),
  });
}

function undrawKuji(prizeId) {
  const prize = kujiPrize(prizeId);
  const draw = kujiDrawOf(prizeId);
  if (!prize || !draw) return;
  askConfirm({
    heading: '確定要退回籤池嗎？',
    targetLabel: '這張籤會重新封上，抽獎人的抽數會還回去（分發紀錄一併清除）：',
    targetTitle: prizeTitle(prize),
    targetMeta: `抽獎人：${draw.by}｜開獎時間：${draw.timestamp}`,
    cancelLabel: '保留',
    confirmLabel: '確認退回',
    onConfirm: () => save(() => dataOps.undrawKuji(prizeId), '已退回籤池', 'info'),
  });
}

function setKujiQuota(player, draws) {
  saveWithToast(
    () => dataOps.setKujiQuota(player, draws),
    draws === 0 ? `已取消 ${player} 的抽數` : `${player} 的抽數：${draws} 抽`,
  );
}

function editKujiPrize(prizeId) {
  const prize = prizeId ? kujiPrize(prizeId) : null;
  if (prizeId && !prize) return;
  openEditor({
    collection: 'kuji',
    item: prize,
    onSubmit: values => save(
      () => (prize ? dataOps.updateKujiPrize(prizeId, values) : dataOps.createKujiPrize(values)),
      prize ? '已儲存修改' : '已新增獎品並重新洗牌未開封的籤',
    ),
  });
}

function deleteKujiPrize(prizeId) {
  const prize = kujiPrize(prizeId);
  if (!prize) return;
  const draw = kujiDrawOf(prizeId);
  askConfirm({
    heading: '確定要刪除這個獎品嗎？',
    targetLabel: '欲刪除獎品（籤紙、開獎與分發紀錄將一併清除）：',
    targetTitle: `${prize.tier} 賞：${prize.name}`,
    targetMeta: draw ? `已被 ${draw.by} 抽出` : '還在籤池中',
    cancelLabel: '保留獎品',
    confirmLabel: '確認刪除',
    onConfirm: () => save(() => dataOps.deleteKujiPrize(prizeId), '已刪除獎品', 'info'),
  });
}

function shuffleKuji() {
  askConfirm({
    heading: '重新洗牌未開封的籤？',
    targetLabel: '還沒撕開的籤會重新隨機排列，已開出的籤與紀錄不變：',
    targetTitle: '一番賞籤池',
    cancelLabel: '取消',
    confirmLabel: '確認洗牌',
    onConfirm: () => save(() => dataOps.shuffleKuji(), '已重新洗牌未開封的籤'),
  });
}

function resetKuji() {
  askConfirm({
    heading: '確定要重置一番賞嗎？',
    targetLabel: '全部開獎與分發紀錄會清除、所有籤重新洗牌（獎品清單與額外抽數保留）：',
    targetTitle: '一番賞籤池',
    cancelLabel: '保留紀錄',
    confirmLabel: '確認重置',
    onConfirm: () => save(() => dataOps.resetKuji(), '已重置全部籤紙並重新洗牌', 'info'),
  });
}

// ==========================================
// 登入／登出
// ==========================================

/** 依密碼判斷身分：先比對玩家帳號，再嘗試解開主辦人的 GitHub Token */
async function submitLogin(password) {
  const name = await loginPlayer(password);
  if (name) {
    // 玩家的寫入 Token（撕一番賞的籤用）：以同一組密碼解開，沒有設定或解不開時只能瀏覽
    const encrypted = SITE_CONFIG.playerTokens?.[name];
    const token = encrypted ? await decryptToken(encrypted, password) : null;
    if (token) setPlayerToken(token);
    else clearPlayerToken();
    state.player = name;
    renderMode();
    await loadData();
    showToast(`歡迎，${name}！`, 'success');
    return;
  }

  // 特殊帳號：秘密頁面（不讀取任務資料）
  const message = await unlockSecret(password);
  if (message) {
    state.secret = true;
    renderMode();
    playSecret(message);
    return;
  }

  const token = await decryptToken(SITE_CONFIG.encryptedToken, password);
  if (!token) throw new Error('密碼錯誤');
  await login(token); // 確認 Token 仍有效且可寫入倉庫
  state.isEditor = true;
  renderMode();
  await loadData();
  showToast('已進入主辦人模式，修改會直接儲存到 GitHub', 'success');
}

function showLogin() {
  openLogin(submitLogin);
}

function logout() {
  clearToken();
  clearPlayerToken();
  logoutPlayer();
  stopSecret();
  state.isEditor = false;
  state.player = null;
  state.secret = false;
  renderMode();
  showLogin();
}

// 彩蛋：玩家在 1.5 秒內連點 Logo 兩下
let logoTaps = 0;
let logoTapTimer = null;
function tapLogo() {
  if (!state.player) return;
  clearTimeout(logoTapTimer);
  logoTaps += 1;
  if (logoTaps >= 2) {
    logoTaps = 0;
    openLogoEgg();
    return;
  }
  logoTapTimer = setTimeout(() => { logoTaps = 0; }, 1500);
}

// ==========================================
// 事件分派表：data-action → 處理函式
// ==========================================

const ACTIONS = {
  'switch-tab': ({ tab }) => {
    state.ui.activeTab = tab;
    renderTabs();
  },
  filter: ({ collection, value }) => {
    state.ui.filters[collection] = value;
    renderAll();
  },

  'toggle-check': ({ collection, id }) => toggleCheck(collection, id),
  'edit-completers': ({ collection, id }) => editCompleters(collection, id),
  'issue-item': ({ collection, id }) => issueItem(collection, id),
  'unissue-item': ({ collection, id }) => unissueItem(collection, id),
  'dice-add': ({ player }) => addDice(player),
  'dice-delete': ({ player, id }) => deleteDice(player, id),
  'adjust-add': ({ player, sign }) => addAdjustment(player, Number(sign)),
  'adjust-delete': ({ player, id }) => deleteAdjustment(player, id),
  'create-item': ({ collection }) => createItem(collection),
  'edit-item': ({ collection, id }) => editItem(collection, id),
  'delete-item': ({ collection, id }) => deleteItem(collection, id),

  'toggle-secret': ({ id }) => {
    toggleSecret(id);
    renderMyTasks();
  },
  'toggle-done': ({ collection }) => {
    toggleDone(collection);
    renderMyTasks();
    // 重新渲染會換掉按鈕，把焦點還給新的按鈕（鍵盤操作）
    document.querySelector(`[data-action="toggle-done"][data-collection="${collection}"]`)?.focus();
  },

  'timer-start': startTimer,
  'timer-pause': pauseTimer,
  'timer-reset': resetTimer,
  'draw-challenge': () => {
    if (drawRandomChallenge()) resetTimer();
  },
  'load-challenge': ({ id }) => {
    showChallenge(id);
    resetTimer();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },
  'roll-dice': rollDice,

  'copy-electronic': async ({ id }) => {
    const card = findItem('electronic', id);
    if (card && await copyText(buildLineCopy(card))) {
      showToast('已複製電子任務卡文案，可直接貼上 LINE 群組！', 'success');
    }
  },
  'export-report': async () => {
    const report = buildReport();
    downloadReport(report);
    await copyText(report);
    showToast('已下載報告，並複製完整 Check List 與時間紀錄至剪貼簿！', 'success');
  },
  'kuji-open': ({ id }) => openKujiTicket(id),
  'kuji-award': ({ id, to }) => awardKuji(id, to),
  'kuji-award-pick': ({ id }) => pickKujiRecipient(id),
  'kuji-unaward': ({ id }) => unawardKuji(id),
  'kuji-undraw': ({ id }) => undrawKuji(id),
  'kuji-create': () => editKujiPrize(null),
  'kuji-edit': ({ id }) => editKujiPrize(id),
  'kuji-delete': ({ id }) => deleteKujiPrize(id),
  'kuji-shuffle': shuffleKuji,
  'kuji-reset': resetKuji,

  logout,
  'tap-logo': tapLogo,
  'footer-hint': openFooterHint,
  'kang-egg': openKangEgg,
  'yue-egg': openYueEgg,
  'rose-egg': openRoseEgg,
  'cat-egg': openCatEgg,
  'bee-egg': openBeeEgg,
  'emperor-egg': openEmperorEgg,
  'amber-egg': openAmberEgg,
  'enable-notify': enableNotifications,
};

document.addEventListener('click', e => {
  const target = e.target.closest('[data-action]');
  if (!target) return;
  const handler = ACTIONS[target.dataset.action];
  if (handler) handler(target.dataset);
});

// 一番賞抽數下拉選單：選了就直接儲存
document.addEventListener('change', e => {
  if (!e.target.matches('[data-kuji-quota]')) return;
  setKujiQuota(e.target.dataset.kujiQuota, Number(e.target.value));
});

// 分數調配：在輸入欄按 Enter 直接送出（輸入負數就是扣分）
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing) return;
  const player = e.target.dataset?.adjustPoints ?? e.target.dataset?.adjustReason;
  if (!player) return;
  e.preventDefault();
  const points = document.querySelector(`[data-adjust-points="${CSS.escape(player)}"]`);
  addAdjustment(player, Number(points?.value) < 0 ? -1 : 1);
});

// 骰子備註：輸入時記下草稿（不重新渲染，以免打斷輸入法），按 Enter 直接記錄
document.addEventListener('input', e => {
  if (e.target.matches('[data-dice-note]')) updateDiceDraft(e.target.dataset.diceNote, { note: e.target.value });
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || !e.target.matches?.('[data-dice-note]')) return;
  e.preventDefault();
  addDice(e.target.dataset.diceNote);
});

// 骰子點數下拉選單：記下尚未記錄的草稿，重新渲染時保留
document.addEventListener('change', e => {
  if (!e.target.matches('[data-dice-player]')) return;
  const { dicePlayer, roll } = e.target.dataset;
  updateDiceDraft(dicePlayer, { roll: Number(roll), value: e.target.value });
  renderDiceScores();
});

// ==========================================
// 啟動
// ==========================================

async function init() {
  initModals();
  initDrawSelect();
  initNotifications();
  initKujiTear(saveKujiDraw, renderAll);

  // 之前登入過的主辦人或玩家：沿用這台裝置保存的登入狀態，否則先登入
  state.isEditor = Boolean(getToken());
  state.player = state.isEditor ? null : getPlayer();
  renderMode();
  startPlayerRefresh();

  if (!state.isEditor && !state.player) {
    showLogin();
    return;
  }

  try {
    await loadData();
  } catch (err) {
    if (state.isEditor && [401, 403, 404].includes(err.status)) {
      showToast(`${err.message}，請重新登入`, 'error');
      logout();
    } else {
      showToast(err.message, 'error');
    }
  }
}

init();
