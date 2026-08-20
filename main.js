// ===== 游戏主引擎 =====
class Game {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.state = GAME_STATE.BOOT;

    // 系统
    this.input = new InputManager();
    this.audio = new AudioManager();
    this.particles = new ParticleSystem();
    this.camera = new Camera();
    this.transition = new TransitionManager();
    this.ui = new UIManager();
    this.map = new GameMap();

    // 实体
    this.player = null;
    this.enemies = [];
    this.allies = [];
    this.bullets = [];
    this.obstacles = [];
    this.powerups = [];
    this.boss = null;
    this.arrayEyes = [];          // ★ 青龙关：阵眼

    // 游戏数据
    this.score = 0;
    this.killCount = 0;
    this.level = 1;
    this.autoFire = false;
    this.lastTime = 0;
    this.pauseToggleLock = false;
    this.totalEnemies = 4;
    this.bossSpawned = false;     // ★ 本关 Boss 是否已登场
    this.resultShown = false;     // ★ 本局结算是否已展示

    // ★ Boss 登场警告 / 名称 / 操作提示
    this.bossWarning = { active: false, timer: 0, duration: 1500 };
    this.bossName = { text: '', timer: 0, duration: 2500 };
    this.bossHint = { text: '', timer: 0, duration: 3000, fade: 0 };
    this.seenBossHints = new Set();  // ★ 已显示过操作提示的关卡（失败重来自动跳过）

    // ★ 玩家皮肤：通关解锁 + localStorage 持久化
    this.currentSkin = localStorage.getItem('tank_skin') || 'gold';
    this.unlockedSkins = new Set(
      (localStorage.getItem('tank_unlocked') || 'gold').split(',').filter(Boolean)
    );
    this.justUnlockedSkin = null;   // ★ 本次结算刚解锁的皮肤（给 UI 提示）

    // 背景图
    this.bgImage = new Image();
    this.bgImage.src = CONFIG.BG_IMAGE;
    this.bgLoaded = false;
    this.bgImage.onload = () => { this.bgLoaded = true; };

    // 漂浮岛屿
    this.islands = [];
    for (let i = 0; i < 5; i++) {
      this.islands.push({
        x: Math.random() * CONFIG.CANVAS_WIDTH,
        y: Math.random() * CONFIG.CANVAS_HEIGHT,
        r: 20 + Math.random() * 40,
        vx: (Math.random() - 0.5) * 0.2,
        vy: (Math.random() - 0.5) * 0.2,
        alpha: 0.05 + Math.random() * 0.08,
      });
    }

    this._initEvents();
    this._fitContainer();
    window.addEventListener('resize', () => this._fitContainer());
    window.addEventListener('orientationchange', () => setTimeout(() => this._fitContainer(), 150));
    this._startMenu();
  }

  // ★ 画布自适应：保持 3:2 内部比例，填满屏幕并居中
  _fitContainer() {
    const container = this.canvas.parentElement;
    const ratio = CONFIG.CANVAS_WIDTH / CONFIG.CANVAS_HEIGHT; // 1.5
    const availW = window.innerWidth;
    const availH = window.innerHeight;
    let w = availW, h = w / ratio;
    if (h > availH) { h = availH; w = h * ratio; }
    container.style.width = w + 'px';
    container.style.height = h + 'px';
  }

  _initEvents() {
    this.input.init(this.canvas);

    // ★ BGM：页面加载即尝试播放
    this.audio.startBGM();

    // 开始按钮
    document.getElementById('startBtn').addEventListener('click', () => {
      this.audio.startBGM();
      this.ui.hideMenu();
      this.score = 0;
      this.killCount = 0;
      this.level = 1;                 // ★ 新游戏从第1关开始
      this.seenBossHints = new Set();  // ★ 新游戏重置已读提示
      setTimeout(() => this._startLevel(), 600);
    });

    // 操作说明（详细玩法）
    document.getElementById('helpBtn').addEventListener('click', () => {
      const el = document.getElementById('helpOverlay');
      if (el) el.style.display = 'flex';
    });
    const helpClose = document.getElementById('helpCloseBtn');
    if (helpClose) {
      helpClose.addEventListener('click', () => {
        document.getElementById('helpOverlay').style.display = 'none';
      });
    }

    // ★ 坦克皮肤面板
    document.getElementById('skinBtn').addEventListener('click', () => {
      this.ui.showSkins(this);
    });
    const skinClose = document.getElementById('skinCloseBtn');
    if (skinClose) {
      skinClose.addEventListener('click', () => {
        this.ui.hideSkins();
      });
    }

    // 暂停按钮
    document.getElementById('pauseBtn').addEventListener('click', () => {
      this._togglePause();
    });

    // 结算按钮：胜利→进入下一关；失败→重打本关
    document.getElementById('nextBtn').addEventListener('click', () => {
      this.ui.hideResult();
      if (this.lastWin && this.level < CONFIG.TOTAL_LEVELS) {
        this.level++;                 // ★ 进入下一关（共 12 关）
        this._startLevel();
      } else {
        // 通关或非胜利，回到菜单
        this._startMenu();
      }
    });
    document.getElementById('retryBtn').addEventListener('click', () => {
      this.ui.hideResult();
      this.score = 0;
      this.killCount = 0;
      this._startLevel();            // ★ 重打本关（level 不变，提示不重复）
    });
    document.getElementById('menuBtn').addEventListener('click', () => {
      this.ui.hideResult();
      this._startMenu();
    });
  }

  _startMenu() {
    this.state = GAME_STATE.MENU;
    this.ui.showMenu();
    this.audio.resumeBGM();
    this._loop();
  }

  _startLevel() {
    this.state = GAME_STATE.PLAYING;
    this.particles.clear();
    this.bullets = [];
    this.powerups = [];
    this.boss = null;
    this.arrayEyes = [];
    this.bossSpawned = false;
    this.resultShown = false;
    this.lastWin = false;
    // ★ 重置 Boss 登场相关
    this.bossWarning = { active: false, timer: 0, duration: 1500 };
    this.bossName = { text: '', timer: 0, duration: 2500 };
    this.bossHint = { text: '', timer: 0, duration: 3000, fade: 0 };

    // ★ BGM：每次开始/重来都播放
    this.audio.startBGM();

    this.map.load(this.level);
    this.obstacles = this.map.obstacles;

    // 玩家在基地内（出生自带一次性护盾）
    this.player = new Player(this.map.playerSpawn.x, this.map.playerSpawn.y, this.currentSkin);

    // ★ 友方坦克
    this.allies = [new Ally(this.map.allySpawn.x, this.map.allySpawn.y)];

    // ★ 4辆敌方坦克
    this.enemies = [];
    for (const spawn of this.map.enemySpawns) {
      this.enemies.push(new Enemy(spawn.x, spawn.y));
    }
    this.totalEnemies = this.enemies.length;

    // 过渡动画：淡入
    this.transition.fade('in', 800, null);
  }

  // ★ 是否 Boss 关（第 3/6/9/12 关）
  isBossLevel(level) {
    return level % CONFIG.BOSS_INTERVAL === 0;
  }
  // ★ 当前 Boss 在 BOSS_LEVELS 中的索引（0-3）
  bossIndex(level) {
    return Math.floor(level / CONFIG.BOSS_INTERVAL) - 1;
  }

  // ★ 触发 Boss 登场警告（屏幕变暗 + ⚠强敌来袭 + 震动）
  _triggerBossWarning() {
    this.bossWarning.active = true;
    this.bossWarning.timer = 0;
    this.camera.shake(4, 1200);
  }

  // ★ 警告结束：生成 Boss + 显示名称/提示
  _spawnBoss() {
    const idx = this.bossIndex(this.level);           // ★ Boss 索引（0-3）
    const data = CONFIG.BOSS_LEVELS[idx] || CONFIG.BOSS_LEVELS[0];
    this.boss = new Boss(CONFIG.CANVAS_WIDTH / 2, 130, idx);
    this.bossSpawned = true;
    // 顶部名称条
    this.bossName.text = data.name;
    this.bossName.timer = 0;
    // 首次出现才显示操作提示（失败重来自动跳过）
    if (!this.seenBossHints.has(idx)) {
      this.bossHint.text = data.hint;
      this.bossHint.timer = 0;
      this.bossHint.fade = 1;
      this.seenBossHints.add(idx);
    } else {
      this.bossHint.text = '';
    }
  }

  _rollPowerup() {
    const r = Math.random();
    let acc = 0;
    for (let i = 0; i < CONFIG.POWERUP_TYPES.length; i++) {
      acc += CONFIG.POWERUP_WEIGHTS[i];
      if (r < acc) return CONFIG.POWERUP_TYPES[i];
    }
    return 'speed';
  }

  _togglePause() {
    if (this.state === GAME_STATE.PLAYING) {
      this.state = GAME_STATE.PAUSED;
      this.audio.pauseBGM();
    } else if (this.state === GAME_STATE.PAUSED) {
      this.state = GAME_STATE.PLAYING;
      this.audio.resumeBGM();
    }
  }

  onPlayerDeath() {
    this.audio.pauseBGM();
    this.audio.playGameOver();
    this.state = GAME_STATE.RESULT;
    setTimeout(() => {
      this.ui.showResult(false, this);
    }, 1500);
  }

  // ★ 胜利判定：普通关清兵即胜；Boss 关清兵后触发 Boss 登场，击败 Boss 才胜
  _checkWin() {
    if (this.resultShown) return;

    // ---- Boss 关 ----
    if (this.isBossLevel(this.level)) {
      // Boss 登场后被击败 → 本关胜利
      if (this.bossSpawned && this.boss && !this.boss.active) {
        this.resultShown = true;
        this.lastWin = true;
        this.state = GAME_STATE.RESULT;
        this.audio.pauseBGM();
        // ★ 击败 Boss → 解锁对应神兽皮肤
        const idx = this.bossIndex(this.level);
        const skin = CONFIG.SKINS.find(s => s.unlockBoss === idx);
        if (skin && !this.unlockedSkins.has(skin.id)) {
          this.unlockedSkins.add(skin.id);
          localStorage.setItem('tank_unlocked', [...this.unlockedSkins].join(','));
          this.justUnlockedSkin = skin;
        } else {
          this.justUnlockedSkin = null;
        }
        const cleared = (this.level >= CONFIG.TOTAL_LEVELS); // 第 12 关 → 通关
        this.transition.slide(cleared ? '通关' : '胜', 600, '#d4a843', 1000, () => {
          setTimeout(() => this.ui.showResult(true, this), 500);
        });
        return;
      }
      // 敌方全灭 + Boss 未登场 → 触发 Boss 登场警告
      if (this.enemies.filter(e => e.active).length === 0 && !this.bossSpawned && !this.bossWarning.active) {
        this._triggerBossWarning();
      }
      return;
    }

    // ---- 普通关：敌方全灭 → 直接胜利 ----
    if (this.enemies.filter(e => e.active).length === 0) {
      this.resultShown = true;
      this.lastWin = true;
      this.state = GAME_STATE.RESULT;
      this.audio.pauseBGM();
      this.transition.slide('胜', 600, '#d4a843', 1000, () => {
        setTimeout(() => this.ui.showResult(true, this), 500);
      });
    }
  }

  // ===== 主循环 =====
  _loop(time = 0) {
    requestAnimationFrame((t) => this._loop(t));
    const dt = Math.min(50, time - this.lastTime);
    this.lastTime = time;

    this._update(dt);
    this._render();
  }

  _update(dt) {
    // 暂停切换
    if (this.input.isPaused() && !this.pauseToggleLock) {
      this.pauseToggleLock = true;
      this._togglePause();
    }
    if (!this.input.isPaused()) this.pauseToggleLock = false;

    if (this.state !== GAME_STATE.PLAYING) {
      this.transition.update(dt);
      this.camera.update(dt);
      return;
    }

    // ★ Boss 登场警告期间：冻结战斗，只跑警告/震动/粒子
    if (this.bossWarning.active) {
      this.bossWarning.timer += dt;
      // 持续轻微震动
      if (Math.floor(this.bossWarning.timer / 120) % 2 === 0) {
        this.camera.shake(3, 100);
      }
      if (this.bossWarning.timer >= this.bossWarning.duration) {
        this.bossWarning.active = false;
        this._spawnBoss();
      }
      this.particles.update(dt);
      this.camera.update(dt);
      this.transition.update(dt);
      this.ui.updateHUD(this);
      return;
    }

    // 更新实体
    if (this.player) this.player.update(dt, this);
    this.allies.forEach(a => { if (a.active) a.update(dt, this); });
    this.enemies.forEach(e => { if (e.active) e.update(dt, this); });
    this.bullets.forEach(b => { if (b.active) b.update(dt, this); });
    this.powerups.forEach(p => { if (p.active) p.update(dt); });
    // ★ Boss 与阵眼
    if (this.boss && this.boss.active) this.boss.update(dt, this);
    this.arrayEyes.forEach(e => { if (e.active) e.update(dt); });

    // ★ 清理死亡实体
    this.bullets = this.bullets.filter(b => b.active);
    this.enemies = this.enemies.filter(e => e.active);
    this.allies = this.allies.filter(a => a.active);
    this.powerups = this.powerups.filter(p => p.active);
    this.arrayEyes = this.arrayEyes.filter(e => e.active);

    // 碰撞
    CollisionSystem.update(this);

    // 粒子
    this.particles.update(dt);

    // 摄像机
    this.camera.update(dt);

    // 过渡动画
    this.transition.update(dt);

    // ★ Boss 名称/提示倒计时
    if (this.bossName.timer < this.bossName.duration) this.bossName.timer += dt;
    if (this.bossHint.text && this.bossHint.timer < this.bossHint.duration) {
      this.bossHint.timer += dt;
      const remaining = this.bossHint.duration - this.bossHint.timer;
      this.bossHint.fade = remaining < 800 ? Math.max(0, remaining / 800) : 1;
    }

    // 漂浮岛屿
    this.islands.forEach(is => {
      is.x += is.vx * dt;
      is.y += is.vy * dt;
      if (is.x < -50) is.x = CONFIG.CANVAS_WIDTH + 50;
      if (is.x > CONFIG.CANVAS_WIDTH + 50) is.x = -50;
      if (is.y < -50) is.y = CONFIG.CANVAS_HEIGHT + 50;
      if (is.y > CONFIG.CANVAS_HEIGHT + 50) is.y = -50;
    });

    // 胜利检测
    this._checkWin();

    // 更新HUD
    this.ui.updateHUD(this);
  }

  _render() {
    const ctx = this.ctx;

    // 清屏
    ctx.clearRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

    // 背景
    if (this.bgLoaded) {
      ctx.drawImage(this.bgImage, 0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    } else {
      ctx.fillStyle = CONFIG.COLORS.paperWhite;
      ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
    }

    // 漂浮岛屿
    this.islands.forEach(is => {
      ctx.save();
      ctx.globalAlpha = is.alpha;
      ctx.fillStyle = CONFIG.COLORS.inkBlack;
      ctx.beginPath();
      ctx.arc(is.x, is.y, is.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // 摄像机偏移
    ctx.save();
    ctx.translate(this.camera.offsetX, this.camera.offsetY);

    // 地图 + 基地护盾
    this.map.render(ctx);

    // 道具
    this.powerups.forEach(p => p.render(ctx));

    // 敌方坦克
    this.enemies.forEach(e => e.render(ctx));

    // 友方坦克
    this.allies.forEach(a => a.render(ctx));

    // 子弹
    this.bullets.forEach(b => b.render(ctx));

    // 玩家坦克
    if (this.player && this.player.active) this.player.render(ctx);

    // 粒子
    this.particles.render(ctx);

    // Boss（保留兼容）
    if (this.boss && this.boss.active) this.boss.render(ctx);
    // ★ 阵眼
    this.arrayEyes.forEach(e => e.render(ctx));

    ctx.restore();

    // 过渡动画
    this.transition.render(ctx);

    // ★ Boss 登场警告 / 名称 / 操作提示（水墨毛笔风）
    this._renderBossOverlay(ctx);

    // 暂停遮罩
    if (this.state === GAME_STATE.PAUSED) {
      ctx.save();
      ctx.fillStyle = 'rgba(13, 13, 26, 0.6)';
      ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
      ctx.fillStyle = CONFIG.COLORS.gold;
      ctx.font = 'bold 48px "Noto Serif SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('暂停', CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2);
      ctx.restore();
    }
  }

  // ★ Boss 登场警告 / 名称 / 操作提示（水墨毛笔风格：粗体、半透明、墨迹纹理，暗红+金色）
  _renderBossOverlay(ctx) {
    // ---- 1. Boss 登场警告：屏幕变暗 + ⚠ 强敌来袭（1.5s）----
    if (this.bossWarning.active) {
      const t = this.bossWarning.timer / this.bossWarning.duration; // 0→1
      // 变暗：开头 0.15 渐暗，中间保持，末尾 0.88→1 渐亮（恢复亮度）
      let dark;
      if (t < 0.15) dark = (t / 0.15) * 0.68;
      else if (t < 0.88) dark = 0.68;
      else dark = 0.68 * (1 - (t - 0.88) / 0.12);
      dark = Math.max(0, dark);

      ctx.save();
      ctx.fillStyle = `rgba(13, 13, 26, ${dark})`;
      ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

      // 文字脉动 + 入场放大
      const inScale = t < 0.2 ? 0.6 + (t / 0.2) * 0.4 : 1;
      const pulse = (Math.sin(t * Math.PI * 8) * 0.06 + 1) * inScale;
      ctx.translate(CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2);
      ctx.scale(pulse, pulse);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // 主文字：暗红、粗体、半透明
      ctx.font = 'bold 86px "Noto Serif SC", "KaiTi", "STKaiti", serif';
      // 外层墨晕（错位投影，模拟墨迹洇开）
      ctx.fillStyle = 'rgba(120, 20, 20, 0.25)';
      ctx.fillText('⚠ 强敌来袭', 5, 5);
      ctx.fillText('⚠ 强敌来袭', -3, 4);
      // 主体
      ctx.shadowColor = 'rgba(120, 20, 20, 0.85)';
      ctx.shadowBlur = 26;
      ctx.fillStyle = 'rgba(196, 75, 75, 0.95)';
      ctx.fillText('⚠ 强敌来袭', 0, 0);
      // 金色描边
      ctx.shadowBlur = 0;
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(212, 168, 67, 0.65)';
      ctx.strokeText('⚠ 强敌来袭', 0, 0);
      ctx.restore();
      return;
    }

    // ---- 2. Boss 名称条（屏幕顶部，水墨毛笔风）----
    if (this.bossName.text && this.bossName.timer < this.bossName.duration) {
      const t = this.bossName.timer / this.bossName.duration;
      let alpha;
      if (t < 0.12) alpha = t / 0.12;            // 淡入
      else if (t < 0.80) alpha = 1;              // 保持
      else alpha = 1 - (t - 0.80) / 0.20;        // 淡出
      alpha = Math.max(0, Math.min(1, alpha));

      ctx.save();
      ctx.globalAlpha = alpha;
      const cy = 44;
      // 背景墨条（上下渐隐）
      const grad = ctx.createLinearGradient(0, cy - 28, 0, cy + 28);
      grad.addColorStop(0, 'rgba(26, 26, 46, 0)');
      grad.addColorStop(0.5, 'rgba(26, 26, 46, 0.6)');
      grad.addColorStop(1, 'rgba(26, 26, 46, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, cy - 28, CONFIG.CANVAS_WIDTH, 56);
      // 金线
      ctx.strokeStyle = 'rgba(212, 168, 67, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(60, cy - 18); ctx.lineTo(CONFIG.CANVAS_WIDTH - 60, cy - 18);
      ctx.moveTo(60, cy + 18); ctx.lineTo(CONFIG.CANVAS_WIDTH - 60, cy + 18);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 34px "Noto Serif SC", "KaiTi", "STKaiti", serif';
      // 墨晕投影
      ctx.fillStyle = 'rgba(120, 20, 20, 0.35)';
      ctx.fillText(this.bossName.text, 3, 3);
      // 金色主色
      ctx.shadowColor = 'rgba(120, 20, 20, 0.7)';
      ctx.shadowBlur = 12;
      ctx.fillStyle = 'rgba(212, 168, 67, 0.96)';
      ctx.fillText(this.bossName.text, CONFIG.CANVAS_WIDTH / 2, cy);
      ctx.shadowBlur = 0;
      // 暗红描边
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(196, 75, 75, 0.55)';
      ctx.strokeText(this.bossName.text, CONFIG.CANVAS_WIDTH / 2, cy);
      ctx.restore();
    }

    // ---- 3. Boss 操作提示（屏幕下方，仅首次出现，3 秒后淡出）----
    if (this.bossHint.text && this.bossHint.timer < this.bossHint.duration) {
      const fade = this.bossHint.fade;
      ctx.save();
      ctx.globalAlpha = fade;
      const cy = CONFIG.CANVAS_HEIGHT - 46;
      // 背景墨条
      const grad = ctx.createLinearGradient(0, cy - 22, 0, cy + 22);
      grad.addColorStop(0, 'rgba(26, 26, 46, 0)');
      grad.addColorStop(0.5, 'rgba(26, 26, 46, 0.55)');
      grad.addColorStop(1, 'rgba(26, 26, 46, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, cy - 22, CONFIG.CANVAS_WIDTH, 44);

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 23px "Noto Serif SC", "KaiTi", "STKaiti", serif';
      const txt = '▸ ' + this.bossHint.text;
      // 暗红主色 + 金色墨晕
      ctx.fillStyle = 'rgba(120, 20, 20, 0.4)';
      ctx.fillText(txt, 2, 2);
      ctx.shadowColor = 'rgba(212, 168, 67, 0.6)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = 'rgba(196, 75, 75, 0.95)';
      ctx.fillText(txt, CONFIG.CANVAS_WIDTH / 2, cy);
      ctx.shadowBlur = 0;
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = 'rgba(212, 168, 67, 0.5)';
      ctx.strokeText(txt, CONFIG.CANVAS_WIDTH / 2, cy);
      ctx.restore();
    }
  }
}

// ===== 启动 =====
window.addEventListener('DOMContentLoaded', () => {
  const game = new Game();
  window.game = game;
});
