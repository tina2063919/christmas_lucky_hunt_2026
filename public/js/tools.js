/** 現場小工具：30 秒倒數計時器、Lucky Dice 模擬擲骰 */

import { showToast } from './utils.js';

// ==========================================
// 30 秒倒數計時器
// ==========================================
const TIMER_SECONDS = 30;
const WARNING_SECONDS = 5;

let remaining = TIMER_SECONDS;
let intervalId = null;

function renderTimer() {
  const el = document.getElementById('timer-value');
  el.textContent = Math.max(0, remaining).toFixed(1);
  el.classList.toggle('text-berry-600', remaining > 0 && remaining <= WARNING_SECONDS);
}

/** 使用 Web Audio API 產生提示音（無需外部音效檔） */
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // 瀏覽器不支援音效時略過
  }
}

export function startTimer() {
  if (intervalId) return;
  if (remaining <= 0) remaining = TIMER_SECONDS;

  const startedAt = Date.now();
  const initial = remaining;

  intervalId = setInterval(() => {
    remaining = initial - (Date.now() - startedAt) / 1000;
    if (remaining <= 0) {
      remaining = 0;
      pauseTimer();
      playBeep();
      showToast('時間到！30 秒挑戰結束！', 'info');
    }
    renderTimer();
  }, 50);
}

export function pauseTimer() {
  clearInterval(intervalId);
  intervalId = null;
}

export function resetTimer() {
  pauseTimer();
  remaining = TIMER_SECONDS;
  renderTimer();
}

// ==========================================
// Lucky Dice：擲 3 顆，三同點額外 +5 分
// ==========================================
const DICE_COUNT = 3;
const TRIPLE_BONUS = 5;

export function rollDice() {
  const dice = Array.from({ length: DICE_COUNT }, () => Math.floor(Math.random() * 6) + 1);
  const sum = dice.reduce((a, b) => a + b, 0);
  const isTriple = dice.every(d => d === dice[0]);

  document.getElementById('dice-container').innerHTML =
    dice.map(n => `<div class="dice-face">${n}</div>`).join('');

  document.getElementById('dice-result-text').textContent = isTriple
    ? `太神啦！三同點 ${dice.join('-')} ＝ ${sum} + ${TRIPLE_BONUS} ＝ ${sum + TRIPLE_BONUS} 分！`
    : `擲出 ${dice.join(' + ')} ＝ 累計 ${sum} 分`;
}
