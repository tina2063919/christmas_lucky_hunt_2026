/**
 * Christmas Lucky Hunt 2026 – 網站伺服器
 * ------------------------------------------------------------
 * - 提供前端靜態檔（public/ 與 shared/）
 * - REST API：打勾、取消打勾、題庫新增／編輯／刪除
 * - Server-Sent Events：任何人修改後，即時推送最新資料給所有在線者
 *
 * 環境變數：
 *   PORT             伺服器埠號（預設 3000）
 *   UNLOCK_PASSWORD  取消打勾／刪除題目的解鎖密碼（預設 1225）
 *   DATA_FILE        資料檔路徑（預設 data/db.json）
 *   TIME_ZONE        時間戳記時區（預設 Asia/Taipei）
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { Store, StoreError } from './store.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const config = {
  port: Number(process.env.PORT) || 3000,
  unlockPassword: process.env.UNLOCK_PASSWORD || '1225',
  dataFile: path.resolve(ROOT, process.env.DATA_FILE || 'data/db.json'),
  timeZone: process.env.TIME_ZONE || 'Asia/Taipei',
};

const store = new Store({
  file: config.dataFile,
  unlockPassword: config.unlockPassword,
  timeZone: config.timeZone,
});

// ==========================================
// 即時同步（Server-Sent Events）
// ==========================================
const clients = new Set();

function send(res, event, payload) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
}

function broadcast(event, payload) {
  for (const res of clients) send(res, event, payload);
}

function broadcastState() {
  broadcast('state', store.snapshot());
}

function broadcastPresence() {
  broadcast('presence', { online: clients.size });
}

// ==========================================
// HTTP 路由
// ==========================================
const app = express();
app.use(express.json({ limit: '64kb' }));
app.use(express.static(path.join(ROOT, 'public')));
app.use('/shared', express.static(path.join(ROOT, 'shared')));

/** 包裝路由：成功後廣播最新資料，錯誤統一轉成 JSON 回應 */
const mutation = handler => (req, res) => {
  try {
    const result = handler(req);
    broadcastState();
    res.json({ ok: true, result: result ?? null });
  } catch (err) {
    const status = err instanceof StoreError ? err.status : 500;
    if (status === 500) console.error(err);
    res.status(status).json({ ok: false, error: status === 500 ? '伺服器發生錯誤' : err.message });
  }
};

app.get('/api/config', (req, res) => {
  // 原設計即在頁面上明示解鎖密碼（防手滑誤取消用，而非真正的權限控管）
  res.json({ unlockPassword: config.unlockPassword });
});

app.get('/api/state', (req, res) => {
  res.json(store.snapshot());
});

app.get('/api/events', (req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.flushHeaders();

  clients.add(res);
  send(res, 'state', store.snapshot());
  broadcastPresence();

  // 定時送出註解行，避免代理伺服器因閒置而斷線
  const heartbeat = setInterval(() => res.write(': ping\n\n'), 25_000);

  req.on('close', () => {
    clearInterval(heartbeat);
    clients.delete(res);
    broadcastPresence();
  });
});

// 打勾／取消打勾
app.post('/api/checks/:id', mutation(req =>
  store.check(req.params.id, req.body.by)));

app.delete('/api/checks/:id', mutation(req =>
  store.uncheck(req.params.id, req.body.by, req.body.password)));

// 題庫新增／編輯／刪除
app.post('/api/collections/:collection', mutation(req =>
  store.createItem(req.params.collection, req.body.item, req.body.by)));

app.put('/api/collections/:collection/:id', mutation(req =>
  store.updateItem(req.params.collection, req.params.id, req.body.item, req.body.by)));

app.delete('/api/collections/:collection/:id', mutation(req =>
  store.deleteItem(req.params.collection, req.params.id, req.body.by, req.body.password)));

app.listen(config.port, () => {
  console.log(`🎄 Christmas Lucky Hunt 2026 已啟動：http://localhost:${config.port}`);
  console.log(`   資料檔：${config.dataFile}`);
});
