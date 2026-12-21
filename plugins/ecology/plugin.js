/** 插件：生态手记 —— 记录树边出现的访客与出现条件。 */
(function () {
  'use strict';

  window.GrowTree.register({
    id: 'ecology',
    name: '生态',
    icon: '❧',
    desc: '树边的鸟、虫与雨后来客',
    mount(root, ctx) {
      function render() {
        const Eco = window.Ecology;
        const snap = Eco.snapshot();
        const active = new Set(snap.active);
        const total = Object.keys(Eco.SPECIES).length;
        const found = Object.keys(snap.seen).length;
        root.innerHTML = `
          <div class="eco-journal">
            <div class="eco-journal-head">
              <div><small>桌 面 观 察</small><h3>树 边 生 态</h3></div>
              <span><b>${found}</b> / ${total}</span>
            </div>
            <label class="eco-enable">
              <span><b>允许自然来访</b><small>关闭后不会打断当前工作，访客会自行离开</small></span>
              <span class="switch"><input type="checkbox" id="ecoEnabled" ${snap.enabled ? 'checked' : ''}><i></i></span>
            </label>
            <div class="eco-totals"><span>相遇 <b>${snap.encounters || 0}</b> 次</span><span>此刻可见 <b>${snap.active.length}</b></span></div>
            <div class="eco-species">
              ${Object.keys(Eco.SPECIES).map((id) => {
                const def = Eco.SPECIES[id];
                const seen = snap.seen[id];
                return `<button class="eco-species-card ${seen ? 'seen' : ''} ${active.has(id) ? 'visiting' : ''}" data-id="${id}" style="--c:${def.color}">
                  <i></i><span><b>${seen ? def.name : '未记录'}</b><small>${seen ? `相遇 ${seen.count || 1} 次` : def.hint}</small></span>
                  ${active.has(id) ? '<em>正在附近</em>' : def.rare ? '<em>稀有</em>' : ''}
                </button>`;
              }).join('')}
            </div>
            <div class="eco-journal-note">访客出现与季节、天气、昼夜和树上的花果有关。点桌面上的鸟虫还能触发一次小互动。</div>
          </div>`;
        root.querySelector('#ecoEnabled').onchange = (e) => Eco.setEnabled(e.target.checked);
        root.querySelectorAll('.eco-species-card').forEach((b) => {
          b.onclick = () => {
            const def = Eco.SPECIES[b.dataset.id];
            ctx.toast(def ? `${def.name} · ${def.hint}` : '尚未记录');
          };
        });
      }

      const offs = [
        ctx.on('ecology', render),
        ctx.on('season', render),
        ctx.on('weather', render)
      ];
      render();
      return { destroy() { offs.forEach((off) => off && off()); } };
    }
  });
})();
