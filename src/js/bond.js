/**
 * 羁绊与性格：完全本地的树语系统。
 * 只读取事件名称和已有的树状态，不联网，也不生成不可预期的外部文本。
 */
(function () {
  'use strict';

  const DAY = 86400000;
  const $ = (id) => document.getElementById(id);

  const LEVELS = [
    { level: 1, at: 0, name: '初识', unlock: '基础问候与天气回应' },
    { level: 2, at: 20, name: '相识', unlock: '触摸树木时会得到回应' },
    { level: 3, at: 60, name: '相知', unlock: '树洞开始保存最近发生的事' },
    { level: 4, at: 140, name: '相依', unlock: '天气、季节和昼夜会唤起更多回应' },
    { level: 5, at: 260, name: '共鸣', unlock: '完成专注时触发共鸣，额外获得 10 生长值' }
  ];

  const PERSONALITIES = {
    calm: { name: '安静', hint: '话说得少，记得很久' },
    lively: { name: '活泼', hint: '对每一件小事都有反应' },
    proud: { name: '傲娇', hint: '嘴上不承认，枝叶很诚实' }
  };

  const LINES = {
    calm: {
      morning: ['晨光刚好落在叶背上。今天也不用急着长大。', '早上好。昨夜的露水还在盆沿。'],
      afternoon: ['风从枝间过去，我把声音留在这里。', '你忙你的，我会安静地长。'],
      night: ['夜里的根系比白天更清醒。', '灯关掉以后，树冠里还有一点光。'],
      water: ['水到根了。谢谢。', '土面凉下来了。'],
      poke: ['我在这里。', '轻一点，叶子会记住你的方向。'],
      prune: ['那根枝已经离开了。缺口会慢慢长成新的形状。', '我听见剪口的风声了。'],
      harvest: ['果子被你带走，枝条轻了一点。', '收下的东西，明年还会再回来。'],
      focus: ['你专注的时候，树冠里很安静。', '这轮专注，我替你记着。'],
      ecology: ['有客人在附近。不要惊动它。', '新的脚印留在土边了。'],
      rain: ['下雨了。今天可以少浇一点。', '雨声把整棵树洗得很轻。'],
      snow: ['雪落在枝上，我会慢一点呼吸。'],
      proud: ['哼，只是在等雨而已。', '我才没有一直看着你回来。'],
      generic: ['我在。', '今天的风，适合发呆。']
    },
    lively: {
      morning: ['早上好！今天的叶子比昨天更亮一点！', '太阳出来了，快看我新长的那片叶！'],
      afternoon: ['你终于来了！我已经在窗边转了三圈。', '今天的风把我的叶子吹成了小旗子！'],
      night: ['夜里也能听见我长高吗？应该不能，但我很想让你听见。', '嘘，萤火虫刚刚从左边飞过去了。'],
      water: ['水来了！从根尖一路凉到叶尖！', '再一点点就好，我快喝饱啦。'],
      poke: ['呀，是你！再点一下也可以！', '我看见你的手了，叶子先动起来的！'],
      prune: ['咔嚓一下，轻了好多！我会把剩下的枝长得更稳！', '那根枝去旅行了，我们继续往前长吧！'],
      harvest: ['收下吧收下吧！枝头空出来正好晒太阳！', '这次结得不错吧？我可是很努力在长的！'],
      focus: ['专注果熟了！刚才整棵树都在发光！', '你专心的时候，我也在偷偷用力！'],
      ecology: ['有访客！有访客！快看它落在哪根枝上！', '它刚刚碰了我的叶子，好痒！'],
      rain: ['下雨啦！今天不喝水，改听雨！', '雨点把我的每片叶子都敲响了！'],
      snow: ['雪！枝头变成白色的了！'],
      proud: ['才不是特别欢迎你，只是今天风比较大。', '别误会，我晃叶子只是锻炼。'],
      generic: ['今天我们做点什么？', '你有空的时候，记得看看树冠！']
    },
    proud: {
      morning: ['这么早就来了？我只是刚好醒着。', '早。别把“想你”这类词乱加在我身上。'],
      afternoon: ['你忙完了？我可没有一直朝门口看。', '风刚才很大，不是我在摇叶子。'],
      night: ['夜里不睡，是准备陪我吗？随便问问。', '别把灯都关了，我还在长。'],
      water: ['还行吧，勉强够喝。', '这次浇得不错，下次也照着这个来。'],
      poke: ['别戳了……叶子会掉。再一下也行。', '我没有高兴，树枝只是自己动了一下。'],
      prune: ['剪掉就剪掉了，我又不心疼。……养分记得给自己留一点。', '哼，少一根枝而已，我长得回来。'],
      harvest: ['拿走拿走，反正仓库里也不差这一颗。', '果子结出来就是给人收的，别一直盯着我看。'],
      focus: ['专注果？只是刚好成熟。下一次也坐得住的话再说。', '我才没有因为你专注就一直亮着。'],
      ecology: ['那只虫子只是路过。不是我叫来的。', '访客挺可爱？……树比较可爱。'],
      rain: ['看什么，我又没有把水接得特别快。', '雨天而已，不会因为你来我就高兴。'],
      snow: ['雪落在树上很正常。别一直拍。'],
      proud: ['你今天又来了。习惯而已，不代表什么。', '别误会，我只是刚好长在这里。'],
      generic: ['有事就说，我很忙。忙着长叶。', '没有在等你。真的。']
    }
  };

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function dayDistance(a, b) {
    if (!a || !b) return 99;
    const pa = a.split('-').map(Number);
    const pb = b.split('-').map(Number);
    const da = new Date(pa[0], pa[1] - 1, pa[2]);
    const db = new Date(pb[0], pb[1] - 1, pb[2]);
    return Math.round((db - da) / DAY);
  }

  const Bond = {
    app: null,
    started: false,
    timer: null,
    _lastAction: {},
    _speechTimer: null,

    state() {
      if (!Store.state.bond) Store.state.bond = { name: '青岚', personality: 'calm', xp: 0, level: 1, lastVisitDay: '', loginStreak: 0, memories: [], unlocked: [1], lastReplyAt: 0, eventCount: 0 };
      const b = Store.state.bond;
      if (!PERSONALITIES[b.personality]) b.personality = 'calm';
      b.xp = Math.max(0, Number(b.xp) || 0);
      b.level = this.levelFor(b.xp);
      b.unlocked = LEVELS.filter((x) => x.level <= b.level).map((x) => x.level);
      if (!Array.isArray(b.memories)) b.memories = [];
      return b;
    },

    levelFor(xp) {
      let level = 1;
      for (const item of LEVELS) if (xp >= item.at) level = item.level;
      return level;
    },

    progress() {
      const b = this.state();
      const next = LEVELS.find((x) => x.level === b.level + 1);
      if (!next) return 1;
      const cur = LEVELS.find((x) => x.level === b.level) || LEVELS[0];
      return Math.max(0, Math.min(1, (b.xp - cur.at) / (next.at - cur.at)));
    },

    init(app) {
      if (this.started || !app) return;
      this.started = true;
      this.app = app;
      this.state();
      this.bind();
      this.visit();
      this.timer = setInterval(() => this.ambient(), 52000);
      setTimeout(() => this.greet(), 1800);
    },

    bind() {
      const box = $('bondSpeech');
      if (box) {
        box.onclick = () => {
          this.hide();
          const app = this.app || window.__app;
          if (app) app.togglePanel(true);
          setTimeout(() => window.Host && Host.mount('bond'), 70);
        };
      }
      Bus.on('weather', () => setTimeout(() => this.onWeather(), 350));
      Bus.on('season', () => setTimeout(() => this.onSeason(), 500));
      Bus.on('focus-complete', (e) => this.action('focus', e));
      Bus.on('ecology', () => {
        const count = Store.state.ecology && Store.state.ecology.encounters;
        if (count && count !== this._ecoCount) {
          this._ecoCount = count;
        }
      });
      Bus.on('levelup', () => this.gain(2, 'levelup', true));
    },

    visit() {
      const b = this.state();
      const today = todayKey();
      if (b.lastVisitDay === today) return;
      const gap = dayDistance(b.lastVisitDay, today);
      b.loginStreak = gap === 1 ? (b.loginStreak || 0) + 1 : 1;
      b.lastVisitDay = today;
      this.remember('visit', b.loginStreak > 1 ? `连续第 ${b.loginStreak} 天回来看看` : '第一次正式见面');
      this.gain(3 + Math.min(4, b.loginStreak || 1), 'visit', true);
      Store.saveSoon();
      Bus.emit('bond', this.snapshot());
    },

    greet() {
      const b = this.state();
      const hour = new Date().getHours();
      const time = hour < 11 ? 'morning' : hour < 18 ? 'afternoon' : 'night';
      const line = this.pick(time) + (b.loginStreak > 2 ? ` 已经第 ${b.loginStreak} 天见到你了。` : '');
      this.speak(line, 'greet');
    },

    pick(kind, personality) {
      const b = this.state();
      const p = personality || b.personality;
      const set = LINES[p] || LINES.calm;
      const list = set[kind] || set.generic;
      return list[(Math.random() * list.length) | 0];
    },

    gain(n, source, silent) {
      const b = this.state();
      const before = b.level;
      b.xp += Math.max(0, Number(n) || 0);
      b.eventCount = (b.eventCount || 0) + 1;
      b.level = this.levelFor(b.xp);
      b.unlocked = LEVELS.filter((x) => x.level <= b.level).map((x) => x.level);
      Store.saveSoon();
      if (b.level > before) {
        const def = LEVELS[b.level - 1];
        this.remember('bond', `羁绊升到 ${def.name}，解锁${def.unlock}`);
        Store.log(`与${b.name}的羁绊升到「${def.name}」。${def.unlock}。`, 'bond');
        this.speak(this.pick('generic'), 'levelup');
        Bus.emit('toast', `羁绊升级 · ${def.name} · ${def.unlock}`);
        if (window.Sound) Sound.achievement();
      } else if (!silent && source) {
        this.remember('bond', source);
      }
      Bus.emit('bond', this.snapshot());
    },

    action(kind, meta) {
      if (!this.started) return;
      const now = Date.now();
      const b = this.state();
      const cooldowns = { water: 5000, poke: 9000, prune: 0, harvest: 3000, focus: 0, ecology: 3000 };
      if ((cooldowns[kind] || 0) && now - (this._lastAction[kind] || 0) < cooldowns[kind]) return;
      this._lastAction[kind] = now;
      const gain = kind === 'focus' ? 8 : kind === 'prune' ? 3 : kind === 'ecology' ? 3 : kind === 'poke' ? 2 : 1;
      if (kind === 'focus' && b.level >= 5) {
        Store.addXp(10, 'bond');
        Bus.emit('toast', '共鸣触发 · 额外生长 +10');
      }
      if (kind === 'prune') this.remember('prune', `剪去一枝，带走 ${(meta && meta.cut) || 1} 根枝条`);
      else if (kind === 'harvest') this.remember('harvest', `收下 ${(meta && meta.n) || 1} 份枝头收获`);
      else if (kind === 'focus') this.remember('focus', `完成 ${(meta && meta.minutes) || 25} 分钟专注`);
      else if (kind === 'ecology') this.remember('ecology', `遇见了${(meta && meta.name) || '一位新访客'}`);
      this.gain(gain, kind, true);
      if (kind === 'poke' && b.level < 2) return;
      if ((kind === 'water' && Math.random() > 0.32) || (kind === 'harvest' && Math.random() > 0.52)) return;
      this.speak(this.withMemory(this.pick(kind)), kind);
    },

    remember(kind, text) {
      const b = this.state();
      if (!text) return;
      const last = b.memories[0];
      if (last && last.kind === kind && last.text === text && Date.now() - last.t < 45000) return;
      b.memories.unshift({ t: Date.now(), kind, text });
      if (b.memories.length > 16) b.memories.length = 16;
      Store.saveSoon();
    },

    withMemory(line) {
      const b = this.state();
      if (b.level < 3) return line;
      const recent = b.memories.find((m) => Date.now() - m.t < DAY && m.kind !== 'bond' && m.kind !== 'visit');
      if (!recent || Math.random() > 0.38) return line;
      const echoes = {
        prune: '我还记得那处剪口，风从那里经过时声音变了。',
        harvest: '上一批果实被收走后，枝条晒到了很好的太阳。',
        focus: '你上次专注时，树冠亮了很久。',
        ecology: '上次来的访客，在叶背留下了一点很轻的痕迹。'
      };
      return echoes[recent.kind] || line;
    },

    onWeather() {
      const b = this.state();
      if (b.level < 2 || Date.now() - (b.lastReplyAt || 0) < 18000) return;
      const w = window.Weather ? Weather.current().id : 'sunny';
      const kind = w === 'rain' ? 'rain' : w === 'snow' ? 'snow' : 'generic';
      this.speak(this.pick(kind), 'weather');
    },

    onSeason() {
      const b = this.state();
      if (b.level < 4) return;
      this.remember('season', `季节变成了${window.Season ? Season.current().name : '新的一季'}`);
      this.speak(this.withMemory(this.pick('generic')), 'season');
    },

    ambient() {
      const b = this.state();
      if (document.hidden || b.level < 2 || Date.now() - (b.lastReplyAt || 0) < 30000) return;
      const f = window.Focus && Focus.snapshot ? Focus.snapshot() : null;
      if (f && f.running) return this.speak(this.pick('focus'), 'focus');
      const w = window.Weather ? Weather.current().id : 'sunny';
      if (w === 'rain') return this.speak(this.pick('rain'), 'ambient');
      if (w === 'snow') return this.speak(this.pick('snow'), 'ambient');
      const hour = new Date().getHours();
      const time = hour < 11 ? 'morning' : hour < 18 ? 'afternoon' : 'night';
      this.speak(this.withMemory(this.pick(time)), 'ambient');
    },

    speak(text, source) {
      const b = this.state();
      if (!text || document.hidden) return;
      b.lastReplyAt = Date.now();
      const box = $('bondSpeech');
      const name = $('bondSpeaker');
      const line = $('bondSpeechText');
      if (!box || !line) return;
      if (name) name.textContent = `${b.name} · ${LEVELS[b.level - 1].name}`;
      line.textContent = text;
      box.classList.remove('show', 'calm', 'lively', 'proud');
      void box.offsetWidth;
      box.classList.add('show', b.personality);
      clearTimeout(this._speechTimer);
      this._speechTimer = setTimeout(() => this.hide(), 7200);
      Store.saveSoon();
      Bus.emit('bond-speak', { text, source });
    },

    hide() {
      const box = $('bondSpeech');
      if (box) box.classList.remove('show');
    },

    rename(name) {
      const clean = String(name || '').trim().slice(0, 12);
      if (!clean) return false;
      const b = this.state();
      b.name = clean;
      this.remember('name', `把树的名字改成了「${clean}」`);
      Store.saveSoon();
      Bus.emit('bond', this.snapshot());
      this.speak('名字被叫出来的时候，叶脉轻轻响了一下。', 'rename');
      return true;
    },

    setPersonality(id) {
      if (!PERSONALITIES[id]) return false;
      const b = this.state();
      b.personality = id;
      Store.saveSoon();
      Bus.emit('bond', this.snapshot());
      this.speak(this.pick('generic'), 'personality');
      return true;
    },

    snapshot() {
      const b = this.state();
      const next = LEVELS.find((x) => x.level === b.level + 1);
      return {
        name: b.name,
        personality: b.personality,
        xp: b.xp,
        level: b.level,
        levelName: LEVELS[b.level - 1].name,
        nextAt: next ? next.at : null,
        progress: this.progress(),
        loginStreak: b.loginStreak || 0,
        memories: b.memories.slice(),
        unlocked: b.unlocked.slice()
      };
    }
  };

  Bond.LEVELS = LEVELS;
  Bond.PERSONALITIES = PERSONALITIES;
  window.Bond = Bond;
})();
