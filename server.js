import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 5173;
const WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

// --- Minimal RFC 6455 WebSocket Framing (Zero Dependencies) ---

function encodeWsFrame(payload, opcode = 0x1) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(String(payload), 'utf8');
  const len = data.length;
  let header;

  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, data]);
}

function tryDecodeWsFrame(buf) {
  if (buf.length < 2) return null;
  const first = buf[0];
  const second = buf[1];
  const opcode = first & 0x0f;
  const masked = (second & 0x80) !== 0;
  let payloadLen = second & 0x7f;
  let offset = 2;

  if (payloadLen === 126) {
    if (buf.length < offset + 2) return null;
    payloadLen = buf.readUInt16BE(offset);
    offset += 2;
  } else if (payloadLen === 127) {
    if (buf.length < offset + 8) return null;
    payloadLen = Number(buf.readBigUInt64BE(offset));
    offset += 8;
  }

  // Guard against absurdly large frames (> 64KB)
  if (payloadLen > 65536) {
    return { opcode: 0x8, payload: Buffer.alloc(0), bytesConsumed: buf.length };
  }

  let maskKey = null;
  if (masked) {
    if (buf.length < offset + 4) return null;
    maskKey = buf.subarray(offset, offset + 4);
    offset += 4;
  }

  if (buf.length < offset + payloadLen) return null;

  const payload = Buffer.alloc(payloadLen);
  for (let i = 0; i < payloadLen; i++) {
    payload[i] = masked ? buf[offset + i] ^ maskKey[i % 4] : buf[offset + i];
  }

  return { opcode, payload, bytesConsumed: offset + payloadLen };
}

// --- Shared Multiplayer Camp State ---

const clients = new Map(); // id -> { id, socket, player, lastChatAt }
const chatHistory = []; // last 40 chat/system messages
const sharedWorld = {
  soccer: { x: 542, y: 1142, vx: 0, vy: 0, scoreLeft: 0, scoreRight: 0 },
  flamingo: { x: 3975, y: 2025, riderId: null },
};

function sanitizeText(str, maxLen) {
  return String(str || '')
    .replace(/[\r\n\t]+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sendJson(client, obj) {
  if (!client || !client.socket || client.socket.destroyed || !client.socket.writable) return;
  try {
    client.socket.write(encodeWsFrame(JSON.stringify(obj), 0x1));
  } catch {
    // ignore write errors on closing sockets
  }
}

function broadcastJson(obj, excludeId = null) {
  const frame = encodeWsFrame(JSON.stringify(obj), 0x1);
  for (const [id, client] of clients.entries()) {
    if (id === excludeId) continue;
    if (client.socket && !client.socket.destroyed && client.socket.writable) {
      try {
        client.socket.write(frame);
      } catch {
        // ignore
      }
    }
  }
}

function pushChatMessage(msg) {
  chatHistory.push(msg);
  if (chatHistory.length > 40) chatHistory.shift();
}

function removeClient(id) {
  const client = clients.get(id);
  if (!client) return;
  clients.delete(id);

  if (sharedWorld.flamingo.riderId === id) {
    sharedWorld.flamingo.riderId = null;
    broadcastJson({ type: 'flamingo', ...sharedWorld.flamingo });
  }

  if (client.joined) {
    const sysMsg = {
      id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'system',
      text: `${client.player.flag} ${client.player.name} left the camp.`,
      ts: Date.now(),
    };
    pushChatMessage(sysMsg);
    broadcastJson({ type: 'player_leave', id, sysMsg });
  }
}

function handleClientMessage(client, msg) {
  if (!msg || typeof msg !== 'object') return;

  switch (msg.type) {
    case 'join': {
      const name = sanitizeText(msg.name, 20) || 'Camper';
      const flag = sanitizeText(msg.flag, 8) || '🇺🇸';
      client.player.name = name;
      client.player.flag = flag;
      client.player.cosmetics = Array.isArray(msg.cosmetics) ? msg.cosmetics.slice(0, 5) : [];
      if (typeof msg.x === 'number' && typeof msg.y === 'number') {
        client.player.x = msg.x;
        client.player.y = msg.y;
      }

      const wasJoined = client.joined;
      client.joined = true;

      if (!wasJoined) {
        const sysMsg = {
          id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          kind: 'system',
          text: `⛺ ${flag} ${name} joined Cursor Camp!`,
          ts: Date.now(),
        };
        pushChatMessage(sysMsg);
        broadcastJson({ type: 'player_join', player: client.player, sysMsg }, client.id);
        sendJson(client, { type: 'chat', message: sysMsg });
      } else {
        broadcastJson({ type: 'player_profile', player: client.player }, client.id);
      }
      break;
    }

    case 'profile': {
      client.player.name = sanitizeText(msg.name, 20) || client.player.name;
      client.player.flag = sanitizeText(msg.flag, 8) || client.player.flag;
      if (Array.isArray(msg.cosmetics)) {
        client.player.cosmetics = msg.cosmetics.slice(0, 5);
      }
      broadcastJson({ type: 'player_profile', player: client.player }, client.id);
      break;
    }

    case 'state': {
      if (typeof msg.x === 'number') client.player.x = Math.max(0, Math.min(4600, msg.x));
      if (typeof msg.y === 'number') client.player.y = Math.max(0, Math.min(3200, msg.y));
      client.player.inWater = Boolean(msg.inWater);
      client.player.jumpHeight = Number(msg.jumpHeight) || 0;
      client.player.isWiggling = Boolean(msg.isWiggling);
      client.player.sittingSeatId = msg.sittingSeatId || null;
      if (Array.isArray(msg.cosmetics)) {
        client.player.cosmetics = msg.cosmetics.slice(0, 5);
      }

      broadcastJson(
        {
          type: 'player_state',
          id: client.id,
          x: Math.round(client.player.x),
          y: Math.round(client.player.y),
          inWater: client.player.inWater,
          jumpHeight: Math.round(client.player.jumpHeight),
          isWiggling: client.player.isWiggling,
          sittingSeatId: client.player.sittingSeatId,
          cosmetics: client.player.cosmetics,
        },
        client.id
      );
      break;
    }

    case 'chat': {
      const now = Date.now();
      if (now - client.lastChatAt < 350) return; // gentle anti-spam
      const text = sanitizeText(msg.text, 140);
      if (!text) return;
      client.lastChatAt = now;

      const chatMsg = {
        id: `msg_${now}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'chat',
        senderId: client.id,
        name: client.player.name,
        flag: client.player.flag,
        text,
        ts: now,
      };
      pushChatMessage(chatMsg);
      broadcastJson({ type: 'chat', message: chatMsg });
      break;
    }

    case 'private_chat': {
      const now = Date.now();
      if (now - client.lastChatAt < 350) return;
      const toId = sanitizeText(msg.toId, 32);
      const text = sanitizeText(msg.text, 140);
      if (!toId || !text || toId === client.id) return;

      const target = clients.get(toId);
      if (!target || !target.joined) {
        sendJson(client, {
          type: 'private_error',
          toId,
          error: 'That camper is no longer online.',
        });
        return;
      }

      client.lastChatAt = now;
      const pm = {
        id: `pm_${now}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'private',
        senderId: client.id,
        senderName: client.player.name,
        senderFlag: client.player.flag,
        toId: target.id,
        toName: target.player.name,
        toFlag: target.player.flag,
        text,
        ts: now,
      };
      // Deliver ONLY to sender and recipient — never broadcast publicly!
      sendJson(client, { type: 'private_chat', message: pm });
      sendJson(target, { type: 'private_chat', message: pm });
      break;
    }

    case 'emote': {
      const emote = sanitizeText(msg.emote, 8);
      if (!emote) return;
      broadcastJson({ type: 'emote', id: client.id, emote });
      break;
    }

    case 'ripple': {
      if (typeof msg.x !== 'number' || typeof msg.y !== 'number') return;
      broadcastJson({ type: 'ripple', id: client.id, x: msg.x, y: msg.y }, client.id);
      break;
    }

    case 'gong': {
      broadcastJson({ type: 'gong', id: client.id }, client.id);
      break;
    }

    case 'fun_event': {
      const kind = sanitizeText(msg.kind, 24);
      if (!kind) return;
      broadcastJson(
        {
          type: 'fun_event',
          id: client.id,
          kind,
          index: Number(msg.index) || 0,
          x: Number(msg.x) || 0,
          y: Number(msg.y) || 0,
        },
        client.id
      );
      break;
    }

    case 'soccer': {
      if (typeof msg.x === 'number') sharedWorld.soccer.x = msg.x;
      if (typeof msg.y === 'number') sharedWorld.soccer.y = msg.y;
      if (typeof msg.vx === 'number') sharedWorld.soccer.vx = msg.vx;
      if (typeof msg.vy === 'number') sharedWorld.soccer.vy = msg.vy;
      if (typeof msg.scoreLeft === 'number') sharedWorld.soccer.scoreLeft = msg.scoreLeft;
      if (typeof msg.scoreRight === 'number') sharedWorld.soccer.scoreRight = msg.scoreRight;
      broadcastJson({ type: 'soccer', ...sharedWorld.soccer, scored: Boolean(msg.scored), gx: msg.gx, gy: msg.gy }, client.id);
      break;
    }

    case 'flamingo': {
      if (typeof msg.x === 'number') sharedWorld.flamingo.x = msg.x;
      if (typeof msg.y === 'number') sharedWorld.flamingo.y = msg.y;
      sharedWorld.flamingo.riderId = msg.riding ? client.id : sharedWorld.flamingo.riderId === client.id ? null : sharedWorld.flamingo.riderId;
      broadcastJson({ type: 'flamingo', ...sharedWorld.flamingo }, client.id);
      break;
    }

    case 'badge': {
      const badgeName = sanitizeText(msg.badgeName, 32);
      const badgeIcon = sanitizeText(msg.badgeIcon, 8);
      if (!badgeName) return;
      const sysMsg = {
        id: `bdg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        kind: 'badge',
        text: `${badgeIcon || '🏅'} ${client.player.flag} ${client.player.name} earned the "${badgeName}" badge!`,
        ts: Date.now(),
      };
      pushChatMessage(sysMsg);
      broadcastJson({ type: 'badge_announce', id: client.id, x: client.player.x, y: client.player.y, sysMsg });
      break;
    }
  }
}

// --- HTTP Static Server + WebSocket Upgrade ---

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  const relPath = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const fullPath = path.resolve(__dirname, relPath);

  if (!fullPath.startsWith(__dirname)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    res.end(content);
  });
});

server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (!key) {
    socket.destroy();
    return;
  }

  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  socket.write(
    [
      'HTTP/1.1 101 Switching Protocols',
      'Upgrade: websocket',
      'Connection: Upgrade',
      `Sec-WebSocket-Accept: ${accept}`,
      '',
      '',
    ].join('\r\n')
  );

  const id = `p_${crypto.randomBytes(4).toString('hex')}`;
  const client = {
    id,
    socket,
    joined: false,
    lastChatAt: 0,
    player: {
      id,
      name: 'Camper',
      flag: '🇺🇸',
      x: 2045,
      y: 1485,
      cosmetics: [],
      inWater: false,
      jumpHeight: 0,
      isWiggling: false,
      sittingSeatId: null,
    },
  };
  clients.set(id, client);

  // Send welcome snapshot of all currently joined campers & recent chat
  const existingPlayers = [];
  for (const [cid, c] of clients.entries()) {
    if (cid !== id && c.joined) existingPlayers.push(c.player);
  }
  sendJson(client, {
    type: 'welcome',
    id,
    players: existingPlayers,
    chatHistory,
    world: sharedWorld,
  });

  let recvBuffer = Buffer.alloc(0);

  socket.on('data', (chunk) => {
    recvBuffer = Buffer.concat([recvBuffer, chunk]);
    while (true) {
      const frame = tryDecodeWsFrame(recvBuffer);
      if (!frame) break;
      recvBuffer = recvBuffer.subarray(frame.bytesConsumed);

      if (frame.opcode === 0x8) {
        // Close frame
        try {
          socket.write(encodeWsFrame(Buffer.alloc(0), 0x8));
        } catch {
          // ignore
        }
        socket.end();
        removeClient(id);
        return;
      } else if (frame.opcode === 0x9) {
        // Ping -> Pong
        try {
          socket.write(encodeWsFrame(frame.payload, 0xa));
        } catch {
          // ignore
        }
      } else if (frame.opcode === 0x1) {
        // Text frame
        try {
          const parsed = JSON.parse(frame.payload.toString('utf8'));
          handleClientMessage(client, parsed);
        } catch {
          // ignore malformed JSON
        }
      }
    }
  });

  socket.on('close', () => removeClient(id));
  socket.on('error', () => removeClient(id));
});

// Periodic keepalive ping every 25s
setInterval(() => {
  const pingFrame = encodeWsFrame(Buffer.from('hi'), 0x9);
  for (const client of clients.values()) {
    if (client.socket && !client.socket.destroyed && client.socket.writable) {
      try {
        client.socket.write(pingFrame);
      } catch {
        // ignore
      }
    }
  }
}, 25000);

function getLanAddresses() {
  const nets = os.networkInterfaces();
  const addrs = [];
  for (const list of Object.values(nets)) {
    for (const net of list || []) {
      if (net.family === 'IPv4' && !net.internal) {
        addrs.push(net.address);
      }
    }
  }
  return addrs;
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  ⛺ Cursor Camp Multiplayer Server running!`);
  console.log(`  ➜ Local:   http://localhost:${PORT}`);
  for (const ip of getLanAddresses()) {
    console.log(`  ➜ Network: http://${ip}:${PORT}`);
  }
  console.log('');
});
