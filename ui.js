// ===== UI 管理器 =====
class UIManager {
  constructor() {
    this.menuEl = document.getElementById('menuOverlay');
    this.resultEl = document.getElementById('resultOverlay');
    this.resultTitle = document.getElementById('resultTitle');
    this.resultStats = document.getElementById('resultStats');
    this.scoreEl = document.getElementById('scoreDisplay');
    this.levelEl = document.getElementById('levelDisplay');
    this.livesEl = document.getElementById('livesDisplay');
    this.bossHpBar = document.getElementById('bossHpBar');
    this.bossHpFill = document.getElementById('bossHpFill');
    this.bossHpLabel = document.getElementById('bossHpLabel');
    this.nextBtn = document.getElementById('nextBtn');
    this.retryBtn = document.getElementById('retryBtn');
    this.menuBtn = document.getElementById('menuBtn');
    // ★ 皮肤面板
    this.skinOverlay = document.getElementById('skinOverlay');
    this.skinList = document.getElementById('skinList');
  }

  updateHUD(game) {
    this.scoreEl.textContent = game.score;
    // ★ 显示剩余敌方坦克数量
    const remaining = game.enemies ? game.enemies.filter(e => e.active).length : 0;
    this.levelEl.textContent = `敌:${remaining}/${game.totalEnemies || 4}`;
    // ★ 玩家护盾：4 颗墨水（●）显示，命中消耗一颗
    const shield = game.player ? game.player.hp : 0;
    this.livesEl.textContent = shield > 0 ? '●'.repeat(shield) : '✕';

    // ★ Boss 血条：Boss 存活时显示并更新（含名称）
    if (game.boss && game.boss.active) {
      this.bossHpBar.style.display = 'block';
      this.bossHpLabel.style.display = 'block';
      this.bossHpLabel.textContent = game.boss.name;
      const pct = Math.max(0, game.boss.hp / game.boss.maxHp);
      this.bossHpFill.style.width = (pct * 100) + '%';
    } else {
      this.bossHpBar.style.display = 'none';
      this.bossHpLabel.style.display = 'none';
    }
  }

  showMenu() {
    this.menuEl.style.display = 'flex';
    this.menuEl.style.opacity = '1';
    this.resultEl.style.display = 'none';
  }

  hideMenu() {
    this.menuEl.style.opacity = '0';
    setTimeout(() => { this.menuEl.style.display = 'none'; }, 600);
  }

  showResult(win, game) {
    this.resultEl.style.display = 'flex';
    // ★ 通关判定
    const cleared = win && game.level >= CONFIG.TOTAL_LEVELS;
    // 标题
    if (win) {
      this.resultTitle.textContent = cleared ? '通关' : '胜';
      this.resultTitle.className = 'result-win';
    } else {
      this.resultTitle.textContent = '败';
      this.resultTitle.className = 'result-lose';
    }
    // 下一关按钮：仅胜利且未通关时显示
    if (win && !cleared) {
      this.nextBtn.textContent = `进入第 ${game.level + 1} 关`;
      this.nextBtn.style.display = 'block';
    } else {
      this.nextBtn.style.display = 'none';
    }

    // ★ 距离下一个 Boss 的关数（下一个 3 的倍数关）
    const nextBossLevel = Math.floor(game.level / CONFIG.BOSS_INTERVAL) * CONFIG.BOSS_INTERVAL + CONFIG.BOSS_INTERVAL;
    const isBossHere = game.isBossLevel(game.level);

    let bossLine = '';
    if (win && nextBossLevel > CONFIG.TOTAL_LEVELS) {
      // 已无可挑战的 Boss
      bossLine = `<span style="color:#d4a843">全部墨将已击败，通关！</span>`;
    } else if (win) {
      const dist = nextBossLevel - game.level;
      const nextIdx = nextBossLevel / CONFIG.BOSS_INTERVAL - 1;
      const nextData = CONFIG.BOSS_LEVELS[nextIdx];
      bossLine = `<span style="color:#c44b4b">下一个 Boss：${nextData.name}（第 ${nextBossLevel} 关）</span>` +
                 `<span style="color:#8b8b8b"> ｜ 距离下一个 Boss：${dist} 关</span>`;
    } else {
      // 失败
      if (isBossHere) {
        const curIdx = game.bossIndex(game.level);
        const curName = (CONFIG.BOSS_LEVELS[curIdx] || {}).name || '墨将';
        bossLine = `<span style="color:#c44b4b">本关 Boss：${curName}</span>`;
      } else {
        bossLine = `<span style="color:#8b8b8b">普通关，重整旗鼓再战</span>`;
      }
    }

    const stageTag = isBossHere ? ' · Boss 关' : '';
    // ★ 本次结算刚解锁的皮肤提示
    let unlockLine = '';
    if (win && game.justUnlockedSkin) {
      unlockLine = `<br><span style="color:#d4a843">✦ 解锁皮肤：${game.justUnlockedSkin.name} ✦</span>`;
    }
    this.resultStats.innerHTML = `
      第 ${game.level} 关${stageTag}<br>
      最终得分：${game.score}<br>
      击杀数：${game.killCount}<br>
      剩余敌方：${game.enemies.filter(e => e.active).length}<br>
      ${bossLine}${unlockLine}
    `;
  }

  hideResult() {
    this.resultEl.style.display = 'none';
  }

  // ★ 皮肤选择面板：渲染卡片 + 选用 + 持久化
  showSkins(game) {
    this.skinOverlay.style.display = 'flex';
    this.skinList.innerHTML = '';
    for (const skin of CONFIG.SKINS) {
      const unlocked = game.unlockedSkins.has(skin.id);
      const selected = game.currentSkin === skin.id;
      const card = document.createElement('div');
      card.className = 'skin-card' + (selected ? ' selected' : '') + (unlocked ? '' : ' locked');
      card.dataset.id = skin.id;

      // 预览：折纸坦克 + 神兽纹样
      const cv = document.createElement('canvas');
      cv.width = 80; cv.height = 80;
      const ctx = cv.getContext('2d');
      ctx.translate(40, 40);
      drawOrigamiTank(ctx, skin.main, skin.light, skin.dark, 16, false);
      if (skin.pattern !== 'none') drawSkinPattern(ctx, skin.pattern, skin.accent);
      card.appendChild(cv);

      const name = document.createElement('div');
      name.className = 'skin-name';
      name.textContent = skin.name;
      card.appendChild(name);

      const status = document.createElement('div');
      status.className = 'skin-status';
      status.textContent = unlocked ? (selected ? '已选用' : '点击选用') : skin.desc;
      card.appendChild(status);

      if (unlocked) {
        card.addEventListener('click', () => {
          game.currentSkin = skin.id;
          localStorage.setItem('tank_skin', skin.id);
          this.showSkins(game);  // 重渲染选中态
        });
      }
      this.skinList.appendChild(card);
    }
  }

  hideSkins() {
    this.skinOverlay.style.display = 'none';
  }
}
