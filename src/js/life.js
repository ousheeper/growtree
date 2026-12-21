/**
 * 生命反应层：只把输入强度、光标位置和专注阶段翻译成树的动作。
 * 不读取按键内容，也不抢占鼠标事件。
 */
(function () {
  'use strict';

  const IDLE_MS = 45000;
  const $ = (id) => document.getElementById(id);

  const Life = {
    app: null,
    started: false,
    lastActivity: Date.now(),
    lastPulse: 0,
    lastNear: 0,
    nearLeaves: [],
    idleTimer: null,

    init(app) {
      if (this.started || !app) return;
      this.started = true;
      this.app = app;
      this.bind();
      this.idleTimer = setInterval(() => this.checkIdle(), 2500);
    },

    bind() {
      document.addEventListener('pointermove', (e) => this.pointerMove(e), { passive: true });
      document.addEventListener('pointerdown', () => this.wake(), { passive: true });
      Bus.on('focus-start', () => this.wake());
      Bus.on('focus-cancel', () => this.focusDrop());
    },

    wake() {
      this.lastActivity = Date.now();
      if (document.body.classList.contains('tree-resting')) {
        document.body.classList.remove('tree-resting');
        this.spawnMote('life-wake', 230, 390, 1);
      }
    },

    svgPoint(clientX, clientY) {
      const svg = $('tree');
      if (!svg) return null;
      const z = parseFloat(document.documentElement.style.zoom) || 1;
      const r = svg.getBoundingClientRect();
      const w = r.width / z;
      const h = r.height / z;
      const scale = Math.min(w / 460, h / 800);
      const ox = (w - 460 * scale) / 2;
      const oy = h - 800 * scale;
      const x = (clientX - r.left) / z;
      const y = (clientY - r.top) / z;
      return { x: (x - ox) / scale, y: (y - oy) / scale, scale, ox, oy };
    },

    pointerMove(e) {
      this.wake();
      const now = performance.now();
      if (now - this.lastNear < 90) return;
      this.lastNear = now;
      const p = this.svgPoint(e.clientX, e.clientY);
      if (!p || p.x < -30 || p.x > 490 || p.y < 0 || p.y > 820) {
        this.clearNear();
        return;
      }
      const leaves = Array.from(document.querySelectorAll('.lvg[data-lx]'));
      const near = [];
      for (const el of leaves) {
        const dx = Number(el.dataset.lx) - p.x;
        const dy = Number(el.dataset.ly) - p.y;
        if (dx * dx + dy * dy < 118 * 118) near.push(el);
      }
      near.sort((a, b) => {
        const ad = Math.hypot(Number(a.dataset.lx) - p.x, Number(a.dataset.ly) - p.y);
        const bd = Math.hypot(Number(b.dataset.lx) - p.x, Number(b.dataset.ly) - p.y);
        return ad - bd;
      });
      const keep = new Set(near.slice(0, 14));
      for (const el of this.nearLeaves) if (!keep.has(el)) el.classList.remove('leaf-near');
      for (const el of keep) el.classList.add('leaf-near');
      this.nearLeaves = Array.from(keep);
      document.body.style.setProperty('--life-glow-x', ((e.clientX / innerWidth) * 100).toFixed(2) + '%');
    },

    clearNear() {
      for (const el of this.nearLeaves) el.classList.remove('leaf-near');
      this.nearLeaves = [];
    },

    pulse(n) {
      this.wake();
      if (document.hidden) return;
      const now = performance.now();
      if (now - this.lastPulse < 105) return;
      this.lastPulse = now;
      const tree = $('tree');
      if (tree) {
        tree.classList.remove('tree-key-pulse');
        void tree.offsetWidth;
        tree.style.setProperty('--key-energy', Math.min(1, 0.28 + Number(n || 1) * 0.08).toFixed(2));
        tree.classList.add('tree-key-pulse');
        clearTimeout(this._pulseTimer);
        this._pulseTimer = setTimeout(() => tree.classList.remove('tree-key-pulse'), 520);
      }
      const leaves = Array.from(document.querySelectorAll('.lvg[data-lx]'));
      for (let i = 0; i < Math.min(5, Math.max(1, n || 1)); i++) {
        const el = leaves[(Math.random() * leaves.length) | 0];
        if (!el) continue;
        el.classList.remove('leaf-chime');
        el.style.setProperty('--chime-i', i);
        void el.offsetWidth;
        el.classList.add('leaf-chime');
        setTimeout(() => el.classList.remove('leaf-chime'), 680);
      }
      this.spawnMote('life-mote', 150 + Math.random() * 160, 245 + Math.random() * 260, 2);
    },

    checkIdle() {
      if (!this.started || document.hidden) return;
      const idle = Date.now() - this.lastActivity > IDLE_MS;
      document.body.classList.toggle('tree-resting', idle);
      if (idle) this.clearNear();
    },

    spawnMote(cls, x, y, n) {
      const host = $('lifeFx');
      if (!host) return;
      for (let i = 0; i < (n || 1); i++) {
        const el = document.createElement('i');
        el.className = cls;
        el.style.left = (x + (Math.random() - 0.5) * 34).toFixed(1) + 'px';
        el.style.top = (y + (Math.random() - 0.5) * 28).toFixed(1) + 'px';
        el.style.setProperty('--dx', ((Math.random() - 0.5) * 42).toFixed(1) + 'px');
        el.style.setProperty('--dy', (-24 - Math.random() * 58).toFixed(1) + 'px');
        el.style.setProperty('--delay', (Math.random() * 0.16).toFixed(2) + 's');
        host.appendChild(el);
        setTimeout(() => el.remove(), 1500);
      }
    },

    focusStart() {
      for (let i = 0; i < 6; i++) {
        setTimeout(() => this.spawnMote('focus-spark', 150 + Math.random() * 170, 260 + Math.random() * 260, 1), i * 90);
      }
    },

    focusDrop() {
      const host = $('lifeFx');
      if (!host) return;
      for (let i = 0; i < 4; i++) {
        const el = document.createElement('i');
        el.className = 'focus-fallen-leaf';
        el.style.left = (190 + Math.random() * 100).toFixed(1) + 'px';
        el.style.top = (250 + Math.random() * 180).toFixed(1) + 'px';
        el.style.setProperty('--drift', ((Math.random() - 0.5) * 80).toFixed(1) + 'px');
        el.style.setProperty('--delay', (i * 0.1).toFixed(2) + 's');
        host.appendChild(el);
        setTimeout(() => el.remove(), 2200);
      }
    },

    focusCelebrate() {
      for (let i = 0; i < 22; i++) {
        setTimeout(() => {
          this.spawnMote(i % 3 === 0 ? 'focus-petal' : 'focus-spark', 130 + Math.random() * 210, 210 + Math.random() * 320, 1);
        }, i * 45);
      }
      this.spawnMote('focus-bloom', 230, 360, 1);
    }
  };

  window.Life = Life;
})();
