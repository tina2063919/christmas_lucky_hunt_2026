/** 匯出純文字執行進度報告（複製到剪貼簿並下載 .txt） */

import { CHALLENGE_LEVELS, SECRET_LEVELS, PLAYERS, completersOf, diceScore } from './catalog.js';
import { formatNow } from './utils.js';
import { items, checkOf, diceOf, issueOf, kuji, kujiTicketNo } from './state.js';
import { computeScores } from './views/scoreboard.js';

const SECTIONS = [
  {
    title: '一、道具採購與攜帶清單',
    collection: 'props',
    label: i => `(${i.carrier}) ${i.name}`,
  },
  {
    title: '二、Electronic Hunt 電子任務卡',
    collection: 'electronic',
    label: i => `${i.theme} Lv.${i.level}《${i.title}》(${i.points}分)`,
  },
  {
    title: '三、30 Seconds Challenge 挑戰題庫',
    collection: 'challenges',
    label: i => `[${i.diff} ${CHALLENGE_LEVELS[i.diff]?.points ?? '?'}分] ${i.title}`,
  },
  {
    title: '四、Secret Mission 秘密任務',
    collection: 'secrets',
    label: i => `[${i.code} ${i.diff} ${SECRET_LEVELS[i.diff]?.points ?? '?'}分] ${i.title}`,
  },
];

export function buildReport() {
  const lines = [
    '========================================',
    'CHRISTMAS LUCKY HUNT 2026｜執行進度報告',
    `匯出時間：${formatNow()}`,
    '========================================',
    '',
  ];

  for (const section of SECTIONS) {
    lines.push(`【${section.title}】`);
    for (const item of items(section.collection)) {
      const record = checkOf(item.id);
      const names = completersOf(record);
      const by = names.length ? `｜${names.join('、')}` : '';
      const status = record ? `[✓ 已完成｜${record.timestamp}${by}]` : '[  未完成]';
      const issue = section.collection === 'secrets' ? issueOf(item.id) : null;
      const issued = section.collection !== 'secrets' ? ''
        : issue ? `（發放給 ${issue.to}｜${issue.timestamp}）` : '（尚未發放）';
      lines.push(`${status} ${section.label(item)}${issued}`);
    }
    lines.push('');
  }

  lines.push('【Lucky Dice 擲骰成績】');
  for (const player of PLAYERS) {
    const entries = diceOf(player);
    if (!entries.length) lines.push(`${player}：尚未擲骰`);
    for (const { rolls, note, timestamp } of entries) {
      const { isTriple, total } = diceScore(rolls);
      const meta = [note, timestamp].filter(Boolean).map(text => `｜${text}`).join('');
      lines.push(`${player}：${rolls.join('-')}${isTriple ? '（三同點 +5）' : ''} ＝ ${total} 分${meta}`);
    }
  }
  lines.push('');

  lines.push('【五、積分排行榜】');
  for (const player of computeScores().players) {
    lines.push(`第 ${player.rank} 名  ${player.name}：${player.total} 分（得分 ${player.tasks.length} 筆）`);
  }
  lines.push('');

  lines.push('【六、一番賞開獎與分發】');
  const { prizes, draws, awards } = kuji();
  for (const prize of prizes) {
    const draw = draws[prize.id];
    const award = awards[prize.id];
    const status = !draw ? '[  在籤池]'
      : `[✓ #${kujiTicketNo(prize.id)} ${draw.by} 抽出｜${draw.timestamp}]${award ? `（分發給 ${award.to}｜${award.timestamp}）` : '（尚未分發）'}`;
    lines.push(`${status} ${prize.tier} 賞：${prize.name}`);
  }
  lines.push('');
  return lines.join('\n');
}

export function downloadReport(text) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `christmas_lucky_hunt_2026_report_${formatNow().replace(/[/: ]/g, '')}.txt`;
  link.click();
  URL.revokeObjectURL(url);
}
