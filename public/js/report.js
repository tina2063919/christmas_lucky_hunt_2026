/** 匯出純文字執行進度報告（複製到剪貼簿並下載 .txt） */

import { CHALLENGE_LEVELS, SECRET_LEVELS } from '../shared/catalog.js';
import { formatNow } from './utils.js';
import { items, checkOf } from './state.js';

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
      const status = record ? `[✓ 已完成｜${record.timestamp}｜${record.by}]` : '[  未完成]';
      lines.push(`${status} ${section.label(item)}`);
    }
    lines.push('');
  }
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
