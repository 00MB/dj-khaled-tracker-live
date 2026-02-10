const express = require('express');
const { WebSocketServer } = require('ws');
const http = require('http');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Task state
let tasks = [];

// Serve static files
app.use(express.static('public'));
app.use(express.json());

// API to get all tasks
app.get('/api/tasks', (req, res) => {
  res.json(tasks);
});

// API to add/update task
app.post('/api/tasks', (req, res) => {
  const task = req.body;
  const existing = tasks.find(t => t.id === task.id);
  if (existing) {
    Object.assign(existing, task);
  } else {
    tasks.push(task);
  }
  broadcast({ type: 'update', tasks });
  res.json({ ok: true });
});

// API to add log to task
app.post('/api/tasks/:id/log', (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (task) {
    task.logs = task.logs || [];
    task.logs.push({ time: new Date().toISOString().slice(11, 19), message: req.body.message });
    if (task.logs.length > 50) task.logs.shift();
    broadcast({ type: 'update', tasks });
  }
  res.json({ ok: true });
});

// API to set task status
app.post('/api/tasks/:id/status', (req, res) => {
  const task = tasks.find(t => t.id === req.params.id);
  if (task) {
    task.status = req.body.status;
    broadcast({ type: 'update', tasks });
  }
  res.json({ ok: true });
});

// WebSocket broadcast
function broadcast(data) {
  wss.clients.forEach(client => {
    if (client.readyState === 1) {
      client.send(JSON.stringify(data));
    }
  });
}

// WebSocket connection
wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'init', tasks }));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🔑 DJ Khaled Task Tracker running on port ${PORT}`);
});
