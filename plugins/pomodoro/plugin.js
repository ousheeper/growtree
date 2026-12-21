/**
 * 插件：专注生长
 * 计时与跨页状态由 Focus 维护，本页只负责选择和操作。
 */
(function () {
  'use strict';

  function mmss(ms) {
    ms = Math.max(0, ms);
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  }

  window.GrowTree.register({
    id: 'pomodoro',
    name: '专注',
    icon: '◷',
    desc: '进入整棵树的专注生长状态',
    mount(root, ctx) {
      const F = window.Focus;
      F.ensure(window.__app);
      const f = F.state();
      const selected = f.running ? Math.round(f.total / 60000) : Math.round((f.total || 25 * 60000) / 60000);

      root.innerHTML = `
        <div class="pomo focus-page">
          <div class="focus-page-head"><h3>专 注 生 长</h3><span id="focusStreak">连续 ${f.streak || 0} 轮</span></div>
          <div class="focus-durations" id="focusDurations">
            ${F.DURATIONS.map((m) => `<button data-min="${m}" class="${m === selected ? 'on' : ''}">${m}<small>分钟</small></button>`).join('')}
          </div>
          <div class="ring focus-ring" id="pRing">
            <span class="focus-orbit o1"></span><span class="focus-orbit o2"></span>
            <div class="time" id="pTime">25:00</div>
            <div class="lbl" id="pLbl">等 待 播 种</div>
          </div>
          <div class="pomo-ctrls">
            <button class="btn primary" id="pStart">开始专注</button>
            <button class="btn ghost" id="pAbort">收起</button>
          </div>
          <div class="focus-reward" id="focusReward">完成后结出专注果 · 生长 +${selected * 4}</div>
          <div class="focus-stats">
            <span><b>${f.completed || 0}</b>成熟</span>
            <span><b>${f.abandoned || 0}</b>收起</span>
            <span><b>${f.streak || 0}</b>连续</span>
          </div>
          <div class="pomo-tip">专注时树冠会逐分钟亮起，结束时吸引月蛾。<br>切换页面不会中断计时。</div>
        </div>`;

      const ring = root.querySelector('#pRing');
      const timeEl = root.querySelector('#pTime');
      const lbl = root.querySelector('#pLbl');
      const btn = root.querySelector('#pStart');
      const abort = root.querySelector('#pAbort');
      const reward = root.querySelector('#focusReward');
      const streak = root.querySelector('#focusStreak');
      let chosen = selected;

      function paint() {
        const snap = F.snapshot();
        ring.style.setProperty('--deg', (snap.progress * 360).toFixed(1) + 'deg');
        timeEl.textContent = mmss(snap.remain);
        lbl.textContent = snap.running ? '树 冠 正 在 发 光' : snap.remain < snap.total ? '已 暂 停' : '等 待 播 种';
        btn.textContent = snap.running ? '暂停' : snap.remain < snap.total ? '继续专注' : '开始专注';
        abort.disabled = !snap.running && snap.remain === snap.total;
        streak.textContent = `连续 ${snap.streak || 0} 轮`;
        root.querySelectorAll('#focusDurations button').forEach((b) => {
          b.classList.toggle('on', Number(b.dataset.min) === Math.round(snap.total / 60000));
          b.disabled = snap.running;
        });
        reward.textContent = `完成后结出专注果 · 生长 +${Math.round(snap.total / 60000) * 4}`;
      }

      root.querySelector('#focusDurations').onclick = (e) => {
        const b = e.target.closest('button[data-min]');
        if (!b || F.state().running) return;
        chosen = Number(b.dataset.min);
        F.select(chosen);
        paint();
      };

      btn.onclick = () => {
        const snap = F.snapshot();
        if (snap.running) F.pause();
        else if (snap.remain < snap.total) F.resume();
        else F.start(chosen);
        paint();
      };

      abort.onclick = async () => {
        const snap = F.snapshot();
        if (!snap.running && snap.remain === snap.total) return;
        const ok = await ctx.ask({ title: '收起这次专注？', text: '还没成熟的专注果会落下，但树枝不会受伤。', ok: '收起' });
        if (!ok) return;
        F.cancel();
        paint();
      };

      const offs = [
        ctx.on('focus-tick', paint),
        ctx.on('focus-complete', paint),
        ctx.on('focus-cancel', paint)
      ];
      paint();
      return { destroy() { offs.forEach((off) => off && off()); } };
    }
  });
})();
