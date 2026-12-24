// Запуск: npm install && npm start
// Сервер лабораторной №8: AJAX, long polling и WebSocket.

const http = require("node:http");
const path = require("node:path");
const express = require("express");
const { WebSocketServer, WebSocket } = require("ws");

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });
const PORT = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// Общий список сообщений для AJAX и long polling.
const messages = [];
let nextId = 1;
const waiting = [];

function createMessage(text) {
  return {
    id: nextId++,
    text: String(text),
    time: new Date().toLocaleTimeString("ru-RU")
  };
}

// GET /api/messages — получить все сообщения (AJAX).
app.get("/api/messages", (req, res) => {
  res.json(messages);
});

// POST /api/messages — сохранить сообщение и уведомить long polling-клиентов.
app.post("/api/messages", (req, res) => {
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) {
    return res.status(400).json({ error: "Введите текст сообщения." });
  }

  const message = createMessage(text);
  messages.push(message);

  // Разбудить ожидающие запросы long polling.
  while (waiting.length > 0) {
    const response = waiting.shift();
    if (!response.writableEnded) response.json([message]);
  }

  // Рассылка сообщения всем подключённым WebSocket-клиентам.
  const payload = JSON.stringify(message);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(payload);
  }

  res.status(201).json(message);
});

// GET /api/poll — держать запрос открытым до нового сообщения.
// Тайм-аут нужен, чтобы периодически освобождать зависшие соединения.
app.get("/api/poll", (req, res) => {
  if (req.query.since) {
    const since = Number(req.query.since);
    const newer = messages.filter((message) => message.id > since);
    if (newer.length) return res.json(newer);
  }

  const timeout = setTimeout(() => {
    const index = waiting.indexOf(res);
    if (index !== -1) waiting.splice(index, 1);
    if (!res.writableEnded) res.json([]);
  }, 25000);

  waiting.push(res);
  res.on("close", () => {
    clearTimeout(timeout);
    const index = waiting.indexOf(res);
    if (index !== -1) waiting.splice(index, 1);
  });
});

// WebSocket использует тот же HTTP-сервер.
wss.on("connection", (socket) => {
  // При подключении отправляем историю сообщений.
  socket.send(JSON.stringify({ type: "history", messages }));

  socket.on("message", (data) => {
    let incoming;
    try {
      incoming = JSON.parse(data.toString());
    } catch {
      socket.send(JSON.stringify({ type: "error", text: "Некорректный JSON." }));
      return;
    }

    const text = typeof incoming.text === "string" ? incoming.text.trim() : "";
    if (!text) return;

    const message = createMessage(text);
    messages.push(message);
    const payload = JSON.stringify({ type: "message", ...message });

    // Сервер отправляет новое сообщение всем клиентам.
    for (const client of wss.clients) {
      if (client.readyState === WebSocket.OPEN) client.send(payload);
    }
  });
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`Сервер запущен: http://localhost:${PORT}`);
});
