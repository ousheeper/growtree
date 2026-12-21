/**
 * 桌面生态：根据天气、季节、昼夜和树冠数量，让原生的访客逐渐出现。
 * 生物不进入树的生成器，避免每次重绘树时打断它们的独立动作。
 */
(function () {
  'use strict';

  const ART = {
    firefly: `<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="16" r="9" fill="#b8ef9c" opacity=".08"/><circle cx="15" cy="16" r="4" fill="#d9f7a7"/><path d="M12 13C7 8 4 10 7 15l5 2m6-4c5-5 8-3 5 2l-5 2" fill="#d9f7c2" opacity=".56"/><circle cx="13.6" cy="14.7" r="1" fill="#fff8ca"/></svg>`,
    butterfly: `<svg viewBox="0 0 34 30" aria-hidden="true"><path d="M17 15C10 4 2 7 5 16c1.5 4.5 7 5.5 12 1Z" fill="#eaa29e"/><path d="M17 15c7-11 15-8 12 1-1.5 4.5-7 5.5-12 1Z" fill="#d6b1d8"/><path d="M17 15C10 25 4 22 7 17c1.4-2.7 5.6-3 10-2Z" fill="#f2c3aa" opacity=".88"/><path d="M17 15c7 10 13 7 10 2-1.4-2.7-5.6-3-10-2Z" fill="#b9a6de" opacity=".88"/><path d="M17 8v14M17 9l-3-4m3 4 3-4" stroke="#273b33" stroke-width="1.4" stroke-linecap="round"/></svg>`,
    bee: `<svg viewBox="0 0 32 28" aria-hidden="true"><ellipse cx="16" cy="16" rx="8" ry="6" fill="#d7ad62"/><path d="M11 12h10M10 16h12M12 20h8" stroke="#21332c" stroke-width="2.2"/><path d="M12 12C4 4 2 12 11 15m9-3c8-8 10 0 1 3" fill="#d8eee2" opacity=".62"/><circle cx="23.5" cy="14" r="3.4" fill="#21332c"/><circle cx="24.6" cy="13" r=".8" fill="#fff"/></svg>`,
    bird: `<svg viewBox="0 0 42 34" aria-hidden="true"><path d="M8 20C5 13 10 8 18 10c4-5 13-2 14 6 6 5 3 12-5 13H13c-5 0-7-4-5-9Z" fill="#477d67"/><path d="M18 11C20 3 28 5 28 12" fill="#356452"/><path d="M30 17l9 3-9 3Z" fill="#d9b46e"/><circle cx="33" cy="17" r="1.3" fill="#13251f"/><path d="M16 25v6m8-6v6" stroke="#d7b776" stroke-width="1.8" stroke-linecap="round"/><path d="M11 23c7 3 14 2 18-2" fill="none" stroke="#8cc2a3" stroke-width="1.2" opacity=".55"/></svg>`,
    snail: `<svg viewBox="0 0 38 28" aria-hidden="true"><path d="M6 22c7-6 20-7 27-1-4 5-20 7-27 1Z" fill="#9fc8a7"/><path d="M5 22c0-3 4-5 8-4" fill="none" stroke="#274538" stroke-width="2" stroke-linecap="round"/><circle cx="19" cy="15" r="9" fill="#b99062"/><path d="M19 7c-5 0-8 4-7 8 1 4 5 6 9 4 4-2 5-6 2-9-2-2-5-2-7 0-2 2-1 5 1 6" fill="none" stroke="#6d5038" stroke-width="2"/><path d="M7 20 4 13m7 7 1-8" stroke="#91b69b" stroke-width="1.5" stroke-linecap="round"/><circle cx="4" cy="12.5" r="1.2" fill="#183129"/><circle cx="12" cy="11.5" r="1.2" fill="#183129"/></svg>`,
    frog: `<svg viewBox="0 0 36 28" aria-hidden="true"><ellipse cx="18" cy="18" rx="13" ry="8" fill="#6ca47a"/><circle cx="9" cy="11" r="5" fill="#78af82"/><circle cx="27" cy="11" r="5" fill="#78af82"/><circle cx="9" cy="10" r="2" fill="#f0d894"/><circle cx="27" cy="10" r="2" fill="#f0d894"/><path d="M4 20 1 25m31-5 3 5M14 23l4 3 4-3" stroke="#315c45" stroke-width="1.8" stroke-linecap="round" fill="none"/><path d="M15 15q3 2 6 0" stroke="#315c45" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>`,
    moth: `<svg viewBox="0 0 38 32" aria-hidden="true"><path d="M19 16C10 3 3 7 7 17c1.7 4.5 8 5 12 .5Z" fill="#f2dfac"/><path d="M19 16C28 3 35 7 31 17c-1.7 4.5-8 5-12 .5Z" fill="#d6e2b6"/><circle cx="11" cy="14" r="3" fill="#bea263" opacity=".6"/><circle cx="27" cy="14" r="3" fill="#a6bd86" opacity=".6"/><path d="M19 8v16M19 9l-3-5m3 5 3-5" stroke="#5d6244" stroke-width="1.4" stroke-linecap="round"/></svg>`
  };

  const SPECIES = {
    firefly: { name: '流萤', hint: '夏秋夜间、阴雨或树冠安静时出现', color: '#d9f7a7', zone: 'canopy' },
    butterfly: { name: '纸蝶', hint: '春季或夏季的晴天，树上有花时出现', color: '#eaa29e', zone: 'canopy' },
    bee: { name: '木蜂', hint: '春、夏花期会来授粉', color: '#d7ad62', zone: 'canopy' },
    bird: { name: '苔雀', hint: '秋冬季果树成熟时会停枝休息', color: '#77ad8f', zone: 'branch' },
    snail: { name: '露蜗', hint: '雨天或土壤湿润时靠近花盆', color: '#b99062', zone: 'pot' },
    frog: { name: '苔蛙', hint: '小雨的夜晚会从土里探出头', color: '#78af82', zone: 'pot' },
    moth: { name: '月蛾', hint: '完成专注后短暂来访', color: '#f2dfac', zone: 'canopy', rare: true }
  };

  const Ecology = {
    app: null,
    started: false,
    active: [],
    nextAt: 0,
    timer: null,

    state() {
      if (!Store.state.ecology) Store.state.ecology = { enabled: true, seen: {}, encounters: 0, lastSpawnAt: 0 };
      const e = Store.state.ecology;
      if (!e.seen || typeof e.seen !== 'object') e.seen = {};
      return e;
    },

    init(app) {
      if (this.started || !app) return;
      this.started = true;
      this.app = app;
      const e = this.state();
      this.nextAt = Math.max(Date.now() + 4500, Number(e.lastSpawnAt || 0) + 12000);
      this.timer = setInterval(() => this.tick(), 4000);
      Bus.on('weather', () => this.tick());
      Bus.on('season', () => this.tick());
      Bus.on('tree-stats', () => this.tick());
    },

    snapshot() {
      const e = this.state();
      return {
        enabled: e.enabled !== false,
        seen: Object.assign({}, e.seen),
        encounters: e.encounters || 0,
        active: this.active.map((x) => x.type)
      };
    },

    setEnabled(on) {
      const e = this.state();
      e.enabled = !!on;
      if (!e.enabled) this.clearAll();
      else this.nextAt = Date.now() + 1800;
      Store.saveSoon();
      Bus.emit('ecology', this.snapshot());
    },

    isDay() {
      if (window.Sky && typeof Sky.isDay === 'boolean') return Sky.isDay;
      const h = new Date().getHours();
      return h >= 6 && h < 18;
    },

    counts() {
      return (this.app && this.app.built && this.app.built.stats && this.app.built.stats.species) || { flower: 0, fruit: 0 };
    },

    candidates() {
      const season = window.Season ? Season.current().id : 'spring';
      const weather = window.Weather ? Weather.current().id : 'sunny';
      const day = this.isDay();
      const c = this.counts();
      const soil = Store.state.soil || 0;
      const list = [];
      const add = (id, w) => { if (w > 0) list.push({ id, w }); };
      if ((!day || weather !== 'sunny') && (season === 'summer' || season === 'autumn')) add('firefly', 3);
      if (day && c.flower > 0 && (season === 'spring' || season === 'summer')) add('butterfly', season === 'spring' ? 4 : 2);
      if (c.flower > 0 && (season === 'spring' || season === 'summer')) add('bee', 5);
      if (c.fruit > 0 && (season === 'autumn' || season === 'winter')) add('bird', 4);
      if (weather === 'rain' && soil > 55) add('snail', 5);
      if (weather === 'rain' && !day && soil > 68) add('frog', 2);
      return list;
    },

    tick() {
      if (!this.started) return;
      const e = this.state();
      const now = Date.now();
      this.active = this.active.filter((it) => {
        if (now < it.until && it.el.isConnected) return true;
        it.el.remove();
        return false;
      });
      if (e.enabled === false || document.hidden || this.active.length >= 3 || now < this.nextAt) return;
      const pool = this.candidates();
      const present = new Set(this.active.map((x) => x.type));
      const usable = pool.filter((x) => !present.has(x.id));
      if (!usable.length) {
        this.nextAt = now + 16000;
        return;
      }
      const bag = [];
      for (const it of usable) for (let i = 0; i < it.w; i++) bag.push(it.id);
      this.spawn(bag[(Math.random() * bag.length) | 0]);
      this.nextAt = now + 22000 + Math.random() * 26000;
      e.lastSpawnAt = now;
      Store.saveSoon(1800);
    },

    mapPoint(x, y) {
      const svg = document.getElementById('tree');
      const layer = document.getElementById('ecologyLayer');
      if (!svg || !layer) return null;
      const z = parseFloat(document.documentElement.style.zoom) || 1;
      const sr = layer.getBoundingClientRect();
      const tr = svg.getBoundingClientRect();
      const tw = tr.width / z;
      const th = tr.height / z;
      const scale = Math.min(tw / 460, th / 800);
      const ox = (tw - 460 * scale) / 2;
      const oy = th - 800 * scale;
      return { x: (tr.left - sr.left) / z + ox + x * scale, y: (tr.top - sr.top) / z + oy + y * scale };
    },

    spawn(type, rare) {
      const def = SPECIES[type];
      const host = document.getElementById('ecologyLayer');
      if (!def || !host || this.state().enabled === false) return null;
      const spots = def.zone === 'pot'
        ? [[175, 655], [225, 670], [275, 650]]
        : def.zone === 'branch'
          ? [[160, 360], [250, 300], [315, 410]]
          : [[115, 300], [165, 245], [235, 210], [290, 285], [345, 350]];
      const spot = spots[(Math.random() * spots.length) | 0];
      const p = this.mapPoint(spot[0] + (Math.random() - 0.5) * 22, spot[1] + (Math.random() - 0.5) * 22);
      if (!p) return null;
      const el = document.createElement('button');
      el.className = 'eco-creature eco-' + type + ' ui-hit';
      el.type = 'button';
      el.title = def.name + ' · ' + def.hint + ' · 点一下互动';
      el.setAttribute('aria-label', def.name + '，点一下互动');
      el.style.left = p.x.toFixed(1) + 'px';
      el.style.top = p.y.toFixed(1) + 'px';
      el.style.setProperty('--eco-color', def.color);
      el.style.setProperty('--fly-x', ((Math.random() - 0.5) * 42).toFixed(1) + 'px');
      el.style.setProperty('--fly-y', (-12 - Math.random() * 22).toFixed(1) + 'px');
      el.style.setProperty('--fly-d', (4.2 + Math.random() * 3.8).toFixed(2) + 's');
      el.innerHTML = ART[type];
      const item = { type, el, until: Date.now() + (rare ? 22000 : 28000 + Math.random() * 18000), claimed: false };
      el.onclick = (ev) => {
        ev.stopPropagation();
        this.encounter(item);
      };
      host.appendChild(el);
      this.active.push(item);
      Bus.emit('ecology', this.snapshot());
      return item;
    },

    encounter(item) {
      if (!item || item.claimed) return;
      item.claimed = true;
      const e = this.state();
      const prev = e.seen[item.type];
      const first = !prev;
      e.seen[item.type] = { firstAt: prev ? prev.firstAt : Date.now(), count: ((prev && prev.count) || 0) + 1 };
      e.encounters = (e.encounters || 0) + 1;
      const def = SPECIES[item.type];
      if (window.Bond) Bond.action('ecology', { name: def.name, type: item.type });
      item.el.classList.add('touched');
      if (item.type === 'bee') Store.addXp(2, 'ecology');
      else if (item.type === 'moth') Store.addXp(3, 'ecology');
      else if (item.type === 'bird') Store.state.nutrient += 1;
      else if (item.type === 'snail') Store.state.soil = Math.min(100, (Store.state.soil || 0) + 1);
      else if (item.type === 'frog') Store.state.nutrient += 1;
      else Store.addXp(1, 'ecology');
      Store.saveSoon();
      if (first) {
        Store.log(`生态手记第一次记录「${def.name}」。${def.hint}。`, 'eco');
        Bus.emit('toast', `发现新访客 · ${def.name}`);
        if (window.Sound) Sound.achievement();
      } else {
        const texts = { bee: '木蜂替花授粉，树冠亮了一下', bird: '苔雀叼来一点松软的养分', snail: '露蜗慢慢爬过，土面更润了', frog: '苔蛙从湿土里探出头', firefly: '流萤绕着你转了一圈', butterfly: '纸蝶停在最近的叶尖', moth: '月蛾留下专注的微光' };
        Bus.emit('toast', texts[item.type] || `与${def.name}打了个照面`);
      }
      setTimeout(() => this.remove(item), 900);
      Bus.emit('ecology', this.snapshot());
    },

    remove(item) {
      if (!item) return;
      item.until = 0;
      item.el.classList.add('leaving');
      setTimeout(() => {
        item.el.remove();
        this.active = this.active.filter((x) => x !== item);
        Bus.emit('ecology', this.snapshot());
      }, 500);
    },

    clearAll() {
      for (const it of this.active) it.el.remove();
      this.active = [];
    },

    focusMoth() {
      if (this.state().enabled === false) return;
      const existing = this.active.find((x) => x.type === 'moth');
      if (existing) this.remove(existing);
      setTimeout(() => this.spawn('moth', true), 550);
    }
  };

  Ecology.SPECIES = SPECIES;
  window.Ecology = Ecology;
})();
