/**
 * 與伺服器溝通
 * - request 系列：REST API（失敗時丟出帶有中文訊息的 Error）
 * - connect：訂閱 Server-Sent Events，接收即時資料與在線人數
 */

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(method, url, body) {
  let res;
  try {
    res = await fetch(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, '無法連線到伺服器，請檢查網路');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || `請求失敗（${res.status}）`);
  return data;
}

export const api = {
  getConfig: () => request('GET', 'api/config'),

  check: (itemId, by) =>
    request('POST', `api/checks/${encodeURIComponent(itemId)}`, { by }),
  uncheck: (itemId, by, password) =>
    request('DELETE', `api/checks/${encodeURIComponent(itemId)}`, { by, password }),

  createItem: (collection, item, by) =>
    request('POST', `api/collections/${collection}`, { item, by }),
  updateItem: (collection, itemId, item, by) =>
    request('PUT', `api/collections/${collection}/${encodeURIComponent(itemId)}`, { item, by }),
  deleteItem: (collection, itemId, by, password) =>
    request('DELETE', `api/collections/${collection}/${encodeURIComponent(itemId)}`, { by, password }),
};

/**
 * 訂閱即時更新（EventSource 斷線後會自動重連）
 * @param {object} handlers
 * @param {(state: object) => void} handlers.onState
 * @param {(online: number) => void} handlers.onPresence
 * @param {(connected: boolean) => void} handlers.onConnection
 */
export function connect({ onState, onPresence, onConnection }) {
  const source = new EventSource('api/events');
  source.addEventListener('open', () => onConnection(true));
  source.addEventListener('error', () => onConnection(false));
  source.addEventListener('state', e => onState(JSON.parse(e.data)));
  source.addEventListener('presence', e => onPresence(JSON.parse(e.data).online));
  return source;
}
