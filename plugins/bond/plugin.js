/** 插件：羁绊与性格 —— 名称、性格、五级羁绊与树洞记忆。 */
(function () {
  'use strict';

  const KIND = { prune: '剪', harvest: '收', focus: '静', ecology: '客', visit: '归', bond: '纹', season: '季', name: '名' };

  window.GrowTree.register({
    id: 'bond',
    name: '羁绊',
    icon: '♡',
    desc: '树的名字、性格与树洞记忆',
    mount(root, ctx) {
      const B = window.Bond;
      if (!B.started) B.init(window.__app);

      function render() {
        const s = B.snapshot();
        const next = s.nextAt == null ? '已达到最高羁绊' : `距离下一级还需要 ${Math.max(0, s.nextAt - s.xp)} 点`;
        root.innerHTML = `
          <div class="bond-page">
            <div class="bond-hero">
              <div class="bond-orb" data-p="${s.personality}"><i></i></div>
              <div class="bond-title"><small>你 的 树</small><h3>${escapeHtml(s.name)}</h3><span>Lv.${s.level} ${s.levelName}</span></div>
              <button class="bond-call" id="bondCall">听它说</button>
            </div>
            <div class="bond-level-card">
              <div class="bond-level-head"><span>羁绊 ${s.level} / 5</span><b>${s.xp} 点</b></div>
              <div class="bond-bar"><i style="width:${(s.progress * 100).toFixed(1)}%"></i></div>
              <small>${next} · 连续回来 ${s.loginStreak} 天</small>
            </div>
            <div class="bond-name-row">
              <input id="bondName" maxlength="12" value="${escapeAttr(s.name)}" aria-label="树的名字">
              <button id="bondRename">改名</button>
            </div>
            <div class="bond-personality">
              ${Object.keys(B.PERSONALITIES).map((id) => `<button data-p="${id}" class="${id === s.personality ? 'on' : ''}"><b>${B.PERSONALITIES[id].name}</b><small>${B.PERSONALITIES[id].hint}</small></button>`).join('')}
            </div>
            <div class="bond-unlocks">
              ${B.LEVELS.map((lv) => `<div class="${s.level >= lv.level ? 'unlocked' : ''}"><b>${lv.level}</b><span><strong>${lv.name}</strong><small>${lv.unlock}</small></span></div>`).join('')}
            </div>
            <div class="tree-hollow">
              <div class="tree-hollow-head"><h4>树 洞</h4><span>${s.memories.length ? '它记得最近发生的事' : '还没有留下记忆'}</span></div>
              <div class="tree-hollow-list">
                ${s.memories.length ? s.memories.map((m) => `<div><i>${KIND[m.kind] || '记'}</i><span><b>${escapeHtml(m.text)}</b><small>${stamp(m.t)}</small></span></div>`).join('') : '<p>浇水、修剪、专注和生态相遇都会在这里留下痕迹。</p>'}
              </div>
            </div>
            <div class="bond-note">所有回应都由本地模板生成，不会上传树名、记忆或专注内容。</div>
          </div>`;
        root.querySelector('#bondCall').onclick = () => {
          B.speak(B.withMemory(B.pick('generic')), 'panel');
        };
        root.querySelector('#bondRename').onclick = () => {
          if (B.rename(root.querySelector('#bondName').value)) ctx.toast('名字已经叫给它听了');
        };
        root.querySelector('#bondName').onkeydown = (e) => {
          if (e.key === 'Enter') root.querySelector('#bondRename').click();
        };
        root.querySelectorAll('.bond-personality button').forEach((b) => {
          b.onclick = () => B.setPersonality(b.dataset.p);
        });
      }

      function stamp(t) {
        const d = new Date(t);
        const now = new Date();
        const same = d.toDateString() === now.toDateString();
        return same ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` : `${d.getMonth() + 1}/${d.getDate()}`;
      }

      function escapeHtml(v) {
        return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      }
      function escapeAttr(v) { return escapeHtml(v); }

      const offs = [ctx.on('bond', render)];
      render();
      return { destroy() { offs.forEach((off) => off && off()); } };
    }
  });
})();
