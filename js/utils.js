/** 共用小工具：HTML 跳脫、複製、Toast 提示 */

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** 題庫內容可由任何人編輯，輸出到 HTML 前一律跳脫 */
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => HTML_ESCAPES[ch]);
}

/** 本機時間 YYYY/MM/DD HH:mm:ss（僅用於匯出報告標頭） */
export function formatNow() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${now.getFullYear()}/${pad(now.getMonth() + 1)}/${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

/** 複製文字到剪貼簿（優先使用 Clipboard API，失敗時退回 execCommand） */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      textarea.remove();
    }
  }
}

/**
 * 右下角提示訊息
 * @param {string} message
 * @param {'success'|'info'|'error'} type
 */
export function showToast(message, type = 'success') {
  const styles = {
    success: { bg: 'bg-forest-800 border-hinoki-400', icon: 'fa-circle-check text-hinoki-400' },
    info: { bg: 'bg-berry-700 border-cream-200', icon: 'fa-bell' },
    error: { bg: 'bg-berry-800 border-cream-200', icon: 'fa-circle-exclamation' },
  }[type];

  const el = document.createElement('div');
  el.className = `${styles.bg} text-cream-50 text-xs sm:text-sm px-4 py-2.5 rounded-xl shadow-lg border flex items-center gap-2 transition-opacity duration-300`;
  el.innerHTML = `<i class="fa-solid ${styles.icon}"></i><span></span>`;
  el.querySelector('span').textContent = message;

  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 300);
  }, 2800);
}
