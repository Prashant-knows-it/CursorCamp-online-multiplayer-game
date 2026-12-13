import { getWaterState } from './worldData.js';

export class CampMultiplayerClient {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.myId = null;
    this.ws = null;
    this.connected = false;
    this.peers = new Map(); // id -> remote player object
    this.lastSendAt = 0;
    this.pendingProfile = null;
    this.reconnectTimer = null;
    this.reconnectDelay = 1000;

    // Fallback BroadcastChannel if WebSocket isn't reachable
    this.localId = `local_${Math.random().toString(36).slice(2, 9)}`;
    this.channel = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('cursor-camp-chat-v2') : null;
    if (this.channel) {
      this.channel.onmessage = (ev) => {
        if (this.connected) return; // prefer live WebSocket when connected
        this.handleFallbackMessage(ev.data);
      };
    }

    this.connect();
  }

  connect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;

    try {
      this.ws = new WebSocket(url);
    } catch {
      this.scheduleReconnect();
      return;
    }

    this.ws.addEventListener('open', () => {
      this.connected = true;
      this.reconnectDelay = 1000;
      this.callbacks.onConnectionChange?.(true);
      if (this.pendingProfile) {
        this.send({ type: 'join', ...this.pendingProfile });
      }
    });

    this.ws.addEventListener('message', (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        this.handleServerMessage(msg);
      } catch {
        // ignore invalid message
      }
    });

    this.ws.addEventListener('close', () => {
      const wasConnected = this.connected;
      this.connected = false;
      this.peers.clear();
      this.callbacks.onPlayersChange?.();
      if (wasConnected) {
        this.callbacks.onConnectionChange?.(false);
      }
      this.scheduleReconnect();
    });

    this.ws.addEventListener('error', () => {
      // close event handles reconnect
    });
  }

  scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.reconnectDelay = Math.min(8000, this.reconnectDelay * 1.5);
      this.connect();
    }, this.reconnectDelay);
  }

  send(obj) {
    if (this.connected && this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(obj));
      return true;
    }
    return false;
  }

  join(profile) {
    this.pendingProfile = { ...profile };
    if (!this.send({ type: 'join', ...profile }) && this.channel) {
      this.channel.postMessage({ type: 'join', id: this.localId, ...profile });
    }
  }

  updateProfile(profile) {
    this.pendingProfile = { ...(this.pendingProfile || {}), ...profile };
    if (!this.send({ type: 'profile', ...profile }) && this.channel) {
      this.channel.postMessage({ type: 'profile', id: this.localId, ...profile });
    }
  }

  sendState(player, equippedCosmetics, now) {
    if (now - this.lastSendAt < 40) return;
    this.lastSendAt = now;

    const payload = {
      type: 'state',
      x: Math.round(player.x),
      y: Math.round(player.y),
      inWater: player.inWater,
      jumpHeight: Math.round(player.jumpHeight || 0),
      isWiggling: player.isWiggling,
      sittingSeatId: player.sittingSeatId,
      cosmetics: equippedCosmetics,
    };

    if (!this.send(payload) && this.channel) {
      this.channel.postMessage({
        ...payload,
        id: this.localId,
        name: player.name,
        flag: player.flag,
      });
    }
  }

  sendChat(text, localProfile) {
    const clean = String(text || '').trim().slice(0, 140);
    if (!clean) return;
    if (!this.send({ type: 'chat', text: clean })) {
      const msg = {
        id: `local_${Date.now()}`,
        kind: 'chat',
        senderId: this.localId,
        name: localProfile.name,
        flag: localProfile.flag,
        text: clean,
        ts: Date.now(),
      };
      this.callbacks.onChatMessage?.(msg, true);
      if (this.channel) {
        this.channel.postMessage({ type: 'chat', message: msg });
      }
    }
  }

  sendPrivateChat(toId, text, localProfile, targetInfo) {
    const clean = String(text || '').trim().slice(0, 140);
    if (!toId || !clean) return;
    if (!this.send({ type: 'private_chat', toId, text: clean })) {
      const pm = {
        id: `local_pm_${Date.now()}`,
        kind: 'private',
        senderId: this.localId,
        senderName: localProfile.name,
        senderFlag: localProfile.flag,
        toId,
        toName: targetInfo?.name || 'Camper',
        toFlag: targetInfo?.flag || '🇺🇸',
        text: clean,
        ts: Date.now(),
      };
      this.callbacks.onPrivateMessage?.(pm, true);
      if (this.channel) {
        this.channel.postMessage({ type: 'private_chat', message: pm });
      }
    }
  }

  sendEmote(emote) {
    if (!this.send({ type: 'emote', emote })) {
      this.callbacks.onLocalEmote?.(emote);
      if (this.channel) {
        this.channel.postMessage({ type: 'emote', id: this.localId, emote });
      }
    }
  }

  sendRipple(x, y) {
    this.send({ type: 'ripple', x: Math.round(x), y: Math.round(y) });
  }

  sendGong() {
    this.send({ type: 'gong' });
  }

  sendFunEvent(kind, payload = {}) {
    this.send({ type: 'fun_event', kind, ...payload });
  }

  sendSoccer(soccer, scored = false, gx = 0, gy = 0) {
    this.send({
      type: 'soccer',
      x: Math.round(soccer.x),
      y: Math.round(soccer.y),
      vx: Math.round(soccer.vx),
      vy: Math.round(soccer.vy),
      scoreLeft: soccer.scoreLeft,
      scoreRight: soccer.scoreRight,
      scored,
      gx,
      gy,
    });
  }

  sendFlamingo(x, y, riding) {
    this.send({ type: 'flamingo', x: Math.round(x), y: Math.round(y), riding });
  }

  sendBadgeUnlock(badge) {
    this.send({ type: 'badge', badgeName: badge.name, badgeIcon: badge.icon });
  }

  upsertPeer(p) {
    if (!p || p.id === this.myId) return;
    const existing = this.peers.get(p.id);
    if (existing) {
      if (p.name) existing.name = p.name;
      if (p.flag) existing.flag = p.flag;
      if (typeof p.x === 'number') existing.targetX = p.x;
      if (typeof p.y === 'number') existing.targetY = p.y;
      if (Array.isArray(p.cosmetics)) existing.cosmetics = p.cosmetics;
      if (typeof p.inWater === 'boolean') existing.inWater = p.inWater;
      if (typeof p.jumpHeight === 'number') existing.jumpHeight = p.jumpHeight;
      if (typeof p.isWiggling === 'boolean') existing.isWiggling = p.isWiggling;
      if ('sittingSeatId' in p) existing.sittingSeatId = p.sittingSeatId;
      existing.lastSeen = performance.now();
    } else {
      this.peers.set(p.id, {
        id: p.id,
        isRemoteHuman: true,
        name: p.name || 'Camper',
        flag: p.flag || '🇺🇸',
        x: typeof p.x === 'number' ? p.x : 1380,
        y: typeof p.y === 'number' ? p.y : 1120,
        targetX: typeof p.x === 'number' ? p.x : 1380,
        targetY: typeof p.y === 'number' ? p.y : 1120,
        vx: 0,
        vy: 0,
        cosmetics: Array.isArray(p.cosmetics) ? p.cosmetics : [],
        inWater: Boolean(p.inWater),
        jumpHeight: Number(p.jumpHeight) || 0,
        isWiggling: Boolean(p.isWiggling),
        sittingSeatId: p.sittingSeatId || null,
        emote: '👋',
        emoteTimer: 2.0,
        chatText: '',
        chatPrivate: false,
        chatTimer: 0,
        lastSeen: performance.now(),
      });
      this.callbacks.onPlayersChange?.();
    }
  }

  handleServerMessage(msg) {
    switch (msg.type) {
      case 'welcome':
        this.myId = msg.id;
        this.peers.clear();
        for (const p of msg.players || []) {
          this.upsertPeer(p);
        }
        this.callbacks.onPlayersChange?.();
        if (Array.isArray(msg.chatHistory)) {
          this.callbacks.onChatHistory?.(msg.chatHistory);
        }
        if (msg.world) {
          this.callbacks.onWorldSnapshot?.(msg.world);
        }
        break;

      case 'player_join':
        this.upsertPeer(msg.player);
        this.callbacks.onPlayersChange?.();
        if (msg.sysMsg) this.callbacks.onChatMessage?.(msg.sysMsg, false);
        break;

      case 'player_leave':
        this.peers.delete(msg.id);
        this.callbacks.onPlayersChange?.();
        if (msg.sysMsg) this.callbacks.onChatMessage?.(msg.sysMsg, false);
        break;

      case 'player_profile':
        this.upsertPeer(msg.player);
        this.callbacks.onPlayersChange?.();
        break;

      case 'player_state':
        this.upsertPeer(msg);
        break;

      case 'chat': {
        const m = msg.message;
        if (!m) break;
        const isSelf = m.senderId === this.myId;
        if (!isSelf && m.senderId) {
          const peer = this.peers.get(m.senderId);
          if (peer) {
            peer.chatText = m.text;
            peer.chatPrivate = false;
            peer.chatTimer = 6.5;
          }
        }
        this.callbacks.onChatMessage?.(m, isSelf);
        break;
      }

      case 'private_chat': {
        const pm = msg.message;
        if (!pm) break;
        const isSelf = pm.senderId === this.myId;
        if (!isSelf && pm.senderId) {
          const peer = this.peers.get(pm.senderId);
          if (peer) {
            peer.chatText = pm.text;
            peer.chatPrivate = true;
            peer.chatTimer = 6.5;
          }
        }
        this.callbacks.onPrivateMessage?.(pm, isSelf);
        break;
      }

      case 'private_error':
        this.callbacks.onPrivateError?.(msg.error || 'Unable to deliver private message.');
        break;

      case 'emote': {
        if (msg.id === this.myId) {
          this.callbacks.onLocalEmote?.(msg.emote);
        } else {
          const peer = this.peers.get(msg.id);
          if (peer) {
            peer.emote = msg.emote;
            peer.emoteTimer = 2.8;
          }
        }
        break;
      }

      case 'ripple':
        this.callbacks.onRemoteRipple?.(msg.x, msg.y);
        break;

      case 'gong':
        this.callbacks.onRemoteGong?.();
        break;

      case 'fun_event':
        this.callbacks.onRemoteFunEvent?.(msg);
        break;

      case 'soccer':
        this.callbacks.onRemoteSoccer?.(msg);
        break;

      case 'flamingo':
        this.callbacks.onRemoteFlamingo?.(msg);
        break;

      case 'badge_announce':
        if (msg.sysMsg) this.callbacks.onChatMessage?.(msg.sysMsg, msg.id === this.myId);
        if (msg.id !== this.myId) {
          this.callbacks.onRemoteCelebration?.(msg.x, msg.y);
        }
        break;
    }
  }

  handleFallbackMessage(msg) {
    if (!msg || msg.id === this.localId) return;
    if (msg.type === 'state' || msg.type === 'join' || msg.type === 'profile') {
      this.upsertPeer(msg);
    } else if (msg.type === 'chat' && msg.message) {
      const peer = this.peers.get(msg.message.senderId);
      if (peer) {
        peer.chatText = msg.message.text;
        peer.chatPrivate = false;
        peer.chatTimer = 6.5;
      }
      this.callbacks.onChatMessage?.(msg.message, false);
    } else if (msg.type === 'private_chat' && msg.message) {
      if (msg.message.toId !== this.localId) return;
      const peer = this.peers.get(msg.message.senderId);
      if (peer) {
        peer.chatText = msg.message.text;
        peer.chatPrivate = true;
        peer.chatTimer = 6.5;
      }
      this.callbacks.onPrivateMessage?.(msg.message, false);
    } else if (msg.type === 'emote') {
      const peer = this.peers.get(msg.id);
      if (peer) {
        peer.emote = msg.emote;
        peer.emoteTimer = 2.8;
      }
    }
  }

  update(dt, now) {
    for (const [id, p] of this.peers.entries()) {
      // Remove stale fallback peers
      if (!this.connected && now - p.lastSeen > 5500) {
        this.peers.delete(id);
        this.callbacks.onPlayersChange?.();
        continue;
      }
      const prevX = p.x;
      const prevY = p.y;
      p.x += (p.targetX - p.x) * Math.min(1, dt * 15);
      p.y += (p.targetY - p.y) * Math.min(1, dt * 15);
      p.vx = (p.x - prevX) / Math.max(dt, 0.001);
      p.vy = (p.y - prevY) / Math.max(dt, 0.001);
      p.inWater = getWaterState(p.x, p.y, true).inWater;

      if (p.emoteTimer > 0) {
        p.emoteTimer = Math.max(0, p.emoteTimer - dt);
        if (p.emoteTimer === 0) p.emote = null;
      }
      if (p.chatTimer > 0) {
        p.chatTimer = Math.max(0, p.chatTimer - dt);
        if (p.chatTimer === 0) p.chatText = '';
      }
    }
  }

  getPeerList() {
    return Array.from(this.peers.values());
  }

  getHumanCount() {
    return 1 + this.peers.size;
  }
}
