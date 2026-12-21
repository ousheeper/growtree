/**
 * 专注生长：把计时器变成整棵树共享的状态。
 * 插件只负责按钮与选择，计时、跨页持续、完成奖励和画面状态都由这里维护。
 */
(function () {
  'use strict';

  const DURATIONS = [15, 25, 50];
  const DEFAULT_MIN = 25;
  const $ = (id) => document.getElementById(id);

  function blank(minutes) {
    const total = (minutes || DEFAULT_MIN) * 60000;
    return {
      running: false,
      startedAt: 0,
      endsAt: 0,
      remain: total,
      total,
      completed: 0,
      abandoned: 0,
      streak: 0,
      lastResult: '',
      lastCompletedAt: 0
    };
  }

  function mmss(ms) {
    ms = Math.max(0, ms);
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }

  const Focus = {
    app: null,
    timer: null,
    started: false,

    ensure(app) {
      if (this.started) return true;
      if (!window.Store || !Store.state) return false;
      this.app = app || window.__app || null;
      const s = Store.state;
      s.focus = Object.assign(blank(DEFAULT_MIN), s.focus || {});
      s.focus.total = Math.max(60000, Number(s.focus.total) || DEFAULT_MIN * 60000);
      s.focus.remain = Math.max(0, Number(s.focus.remain) || s.focus.total);
      this.started = true;
      this.bindHud();
      this.timer = setInterval(() => this.tick(), 1000);
      this.tick();
      return true;
    },

    init(app) {
      return this.ensure(app);
    },

    state() {
      if (!Store.state.focus) Store.state.focus = blank(DEFAULT_MIN);
      return Store.state.focus;
    },

    minutes() {
      return Math.max(1, Math.round(this.state().total / 60000));
    },

    remaining() {
      const f = this.state();
      return f.running ? Math.max(0, f.endsAt - Date.now()) : Math.max(0, f.remain);
    },

    progress() {
      const f = this.state();
      return Math.max(0, Math.min(1, 1 - this.remaining() / Math.max(1, f.total)));
    },

    snapshot() {
      const f = this.state();
      return {
        running: !!f.running,
        remain: this.remaining(),
        total: f.total,
        minutes: this.minutes(),
        progress: this.progress(),
        completed: f.completed || 0,
        abandoned: f.abandoned || 0,
        streak: f.streak || 0,
        lastResult: f.lastResult || ''
      };
    },

    start(minutes) {
      if (!this.ensure(this.app)) return false;
      const f = this.state();
      if (f.running) return false;
      const m = DURATIONS.includes(Number(minutes)) ? Number(minutes) : DEFAULT_MIN;
      const now = Date.now();
      f.total = m * 60000;
      f.remain = f.total;
      f.startedAt = now;
      f.endsAt = now + f.total;
      f.running = true;
      f.lastResult = '';
      Store.saveSoon();
      this.paint();
      Bus.emit('focus-start', this.snapshot());
      Bus.emit('focus-tick', this.snapshot());
      if (window.Life) Life.focusStart();
      Bus.emit('toast', `专注生长开始 · ${m} 分钟后结出专注果`);
      return true;
    },

    select(minutes) {
      const f = this.state();
      if (f.running) return false;
      const m = DURATIONS.includes(Number(minutes)) ? Number(minutes) : DEFAULT_MIN;
      f.total = m * 60000;
      f.remain = f.total;
      f.lastResult = '';
      Store.saveSoon();
      this.paint();
      return true;
    },

    pause() {
      const f = this.state();
      if (!f.running) return false;
      f.remain = this.remaining();
      f.running = false;
      f.endsAt = 0;
      Store.saveSoon();
      this.paint();
      Bus.emit('focus-pause', this.snapshot());
      Bus.emit('toast', '专注已暂停 · 树会等你回来');
      return true;
    },

    resume() {
      const f = this.state();
      if (f.running || f.remain <= 1000) return false;
      f.startedAt = Date.now();
      f.endsAt = f.startedAt + f.remain;
      f.running = true;
      Store.saveSoon();
      this.paint();
      Bus.emit('focus-start', this.snapshot());
      Bus.emit('toast', '继续专注 · 树冠重新亮起来了');
      return true;
    },

    cancel(silent) {
      const f = this.state();
      if (!f.running && f.remain === f.total) return false;
      f.running = false;
      f.remain = f.total;
      f.endsAt = 0;
      f.abandoned = (f.abandoned || 0) + 1;
      f.streak = 0;
      f.lastResult = 'leaf';
      Store.saveSoon();
      this.paint();
      Bus.emit('focus-cancel', this.snapshot());
      if (!silent) {
        Store.log('专注提前结束，树收回了还没成熟的专注果，但枝干没有受伤。', 'grow');
        Bus.emit('toast', '专注结束 · 一片叶子轻轻落下');
        if (window.Life) Life.focusDrop();
      }
      return true;
    },

    complete(offline) {
      const f = this.state();
      if (!f.running) return false;
      const minutes = this.minutes();
      const xp = Math.max(60, minutes * 4);
      const now = Date.now();
      f.running = false;
      f.remain = f.total;
      f.endsAt = 0;
      f.completed = (f.completed || 0) + 1;
      f.streak = now - (f.lastCompletedAt || 0) < 36 * 3600000 ? (f.streak || 0) + 1 : 1;
      f.lastCompletedAt = now;
      f.lastResult = 'fruit';
      Store.addXp(xp, 'focus');
      Store.log(`完成一轮 ${minutes} 分钟专注，树冠结出一颗带着暖光的专注果。`, 'feed');
      Store.saveSoon();
      this.paint(true);
      Bus.emit('focus-complete', Object.assign({ xp, offline: !!offline }, this.snapshot()));
      Bus.emit('toast', `专注完成 · 专注果成熟 · 生长 +${xp}`);
      if (window.Life) Life.focusCelebrate();
      if (window.Ecology) Ecology.focusMoth();
      return true;
    },

    tick() {
      if (!this.ensure(this.app)) return;
      const f = this.state();
      if (f.running && Date.now() >= f.endsAt) {
        this.complete(true);
        return;
      }
      const sec = Math.ceil(this.remaining() / 1000);
      if (sec === this._lastTickSec) return;
      this._lastTickSec = sec;
      this.paint();
    },

    paint(completed) {
      const f = this.state();
      const remain = this.remaining();
      const progress = this.progress();
      document.body.classList.toggle('focusing', !!f.running);
      document.body.classList.toggle('focus-paused', !f.running && remain < f.total);
      document.documentElement.style.setProperty('--focus-progress', (progress * 100).toFixed(2) + '%');
      if (completed) {
        document.body.classList.remove('focus-complete');
        void document.body.offsetWidth;
        document.body.classList.add('focus-complete');
        clearTimeout(this._burstTimer);
        this._burstTimer = setTimeout(() => document.body.classList.remove('focus-complete'), 2400);
      }
      const hud = $('focusHud');
      const time = $('focusHudTime');
      const label = $('focusHudLbl');
      const fill = $('focusHudFill');
      if (hud) hud.classList.toggle('show', !!f.running || remain < f.total);
      if (time) time.textContent = mmss(remain);
      if (label) label.textContent = f.running ? '专注生长中' : remain < f.total ? '专注已暂停' : '专注生长';
      if (fill) fill.style.height = (progress * 100).toFixed(1) + '%';
      Bus.emit('focus-tick', this.snapshot());
    },

    bindHud() {
      const hud = $('focusHud');
      if (!hud || hud.dataset.bound) return;
      hud.dataset.bound = '1';
      hud.onclick = () => {
        const app = this.app || window.__app;
        if (app) app.togglePanel(true);
        setTimeout(() => window.Host && Host.mount('pomodoro'), 60);
      };
    }
  };

  Focus.DURATIONS = DURATIONS;
  window.Focus = Focus;
})();
