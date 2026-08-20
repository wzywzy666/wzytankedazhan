// ===== 实体基类 =====
class Entity {
  constructor(x, y, width, height) {
    this.x = x; this.y = y;
    this.width = width; this.height = height;
    this.vx = 0; this.vy = 0;
    this.active = true;
    this.type = 'entity';
    this.direction = 0;
  }

  update(dt) {}
  render(ctx) {}

  getBounds() {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height / 2,
      width: this.width,
      height: this.height,
    };
  }
}

// ===== 折纸坦克渲染工具 =====
function drawOrigamiTank(ctx, color, colorLight, colorDark, size, flash) {
  const s = size;
  const fill = flash ? '#f0ead6' : null;

  // 炮管（折纸三角形，向上）
  ctx.fillStyle = fill || color;
  ctx.strokeStyle = CONFIG.COLORS.inkBlack;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-3, -s - 10);
  ctx.lineTo(3, -s - 10);
  ctx.lineTo(2.5, -s + 2);
  ctx.lineTo(-2.5, -s + 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // 面1：左上三角（亮色面）
  ctx.fillStyle = fill || colorLight;
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(-s, 0); ctx.lineTo(0, 0);
  ctx.closePath(); ctx.fill();

  // 面2：右上三角（暗色面）
  ctx.fillStyle = fill || colorDark;
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(s, 0); ctx.lineTo(0, 0);
  ctx.closePath(); ctx.fill();

  // 面3：左下三角（暗色面）
  ctx.fillStyle = fill || colorDark;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(-s, 0); ctx.lineTo(0, s);
  ctx.closePath(); ctx.fill();

  // 面4：右下三角（亮色面）
  ctx.fillStyle = fill || colorLight;
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(s, 0); ctx.lineTo(0, s);
  ctx.closePath(); ctx.fill();

  // 折线（竖线 + 横线）
  ctx.strokeStyle = 'rgba(26,26,46,0.5)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(0, s);
  ctx.moveTo(-s, 0); ctx.lineTo(s, 0);
  ctx.stroke();

  // 外轮廓
  ctx.strokeStyle = CONFIG.COLORS.inkBlack;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -s); ctx.lineTo(s, 0);
  ctx.lineTo(0, s); ctx.lineTo(-s, 0);
  ctx.closePath(); ctx.stroke();

  // 中央折点
  ctx.fillStyle = fill || color;
  ctx.beginPath();
  ctx.arc(0, 0, 3, 0, Math.PI * 2);
  ctx.fill();
}

// ===== 不规则墨滴绘制 =====
function drawInkDot(ctx, x, y, size, filled) {
  if (filled) {
    ctx.fillStyle = CONFIG.COLORS.inkBlack;
    ctx.beginPath();
    // 不规则墨滴形状
    const points = 8;
    for (let i = 0; i <= points; i++) {
      const a = (i / points) * Math.PI * 2;
      const r = size * (0.75 + Math.sin(a * 3 + x * 0.1) * 0.25);
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(100,100,100,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// ★ 全图开阔巡逻点（顶/中/底三排开阔行，避开 WZY 字母墙与基地）
// 让 AI 在这些点之间穿行，保证整局在全图活动而非聚集一角
const OPEN_PATROL_POINTS = [
  { x: 75,  y: 75  }, { x: 250, y: 75  }, { x: 450, y: 75  }, { x: 650, y: 75  }, { x: 825, y: 75  },
  { x: 75,  y: 375 }, { x: 250, y: 375 }, { x: 450, y: 375 }, { x: 650, y: 375 }, { x: 825, y: 375 },
  { x: 75,  y: 575 }, { x: 250, y: 575 }, { x: 450, y: 575 }, { x: 650, y: 575 }, { x: 825, y: 575 },
];
function pickPatrolPoint(self) {
  let pt, tries = 0;
  do {
    pt = OPEN_PATROL_POINTS[Math.floor(Math.random() * OPEN_PATROL_POINTS.length)];
    tries++;
  } while (self && Math.hypot(pt.x - self.x, pt.y - self.y) < 120 && tries < 8);
  return pt;
}

// ===== 神兽纹样绘制（画在坦克中心局部坐标 0,0，已 translate+rotate）=====
function drawSkinPattern(ctx, pattern, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  if (pattern === 'turtle') {
    // 六边形龟甲
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2 - Math.PI / 2;
      const px = Math.cos(a) * 5.5, py = Math.sin(a) * 5.5;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, Math.PI * 2); ctx.fill();
  } else if (pattern === 'tiger') {
    // 三道虎纹
    ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(-4.5, i * 3); ctx.lineTo(4.5, i * 3);
      ctx.stroke();
    }
  } else if (pattern === 'bird') {
    // 雀羽三三角
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 4, -3); ctx.lineTo(i * 4 + 3, 3); ctx.lineTo(i * 4 - 3, 3);
      ctx.closePath();
      ctx.stroke();
    }
  } else if (pattern === 'dragon') {
    // 龙鳞小弧
    ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.arc(i * 3, 1.5, 2.2, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// ===== 玩家坦克 =====
class Player extends Entity {
  constructor(x, y, skinId = 'gold') {
    super(x, y, 36, 36);
    this.type = 'player';
    this.skinId = skinId;           // ★ 当前皮肤
    this.hp = CONFIG.PLAYER_HP;
    this.maxHp = CONFIG.PLAYER_HP;
    this.speed = CONFIG.PLAYER_SPEED;
    this.fireTimer = 0;
    this.fireRate = CONFIG.PLAYER_FIRE_RATE;
    this.invincible = false;
    this.invincibleTimer = 0;
    this.powerups = {};
    this.trackInkTimer = 0;
    // ★ 出生自带护盾：一次性，从出生到第一次被命中都在，命中后消失
    this.bornShield = true;
    this.shieldPulse = 0;
  }

  update(dt, game) {
    const move = game.input.getMoveVector();
    if (move.dx !== 0 || move.dy !== 0) {
      this.direction = Math.atan2(move.dy, move.dx);
      const speed = this.powerups.speed ? this.speed * 1.5 : this.speed;
      // ★ 修复：实际更新位置
      this.x += move.dx * speed;
      this.y += move.dy * speed;
      // 边界
      this.x = Math.max(18, Math.min(CONFIG.CANVAS_WIDTH - 18, this.x));
      this.y = Math.max(18, Math.min(CONFIG.CANVAS_HEIGHT - 18, this.y));

      this.trackInkTimer += dt;
      if (this.trackInkTimer > 50) {
        this._spawnTrackInk(game);
        this.trackInkTimer = 0;
      }
    }

    this.fireTimer += dt;
    if ((game.input.isFiring() || game.autoFire) && this.fireTimer >= this.fireRate) {
      this._shoot(game);
      this.fireTimer = 0;
    }

    for (const key in this.powerups) {
      this.powerups[key] -= dt;
      if (this.powerups[key] <= 0) delete this.powerups[key];
    }

    if (this.invincible) {
      this.invincibleTimer -= dt;
      if (this.invincibleTimer <= 0) this.invincible = false;
    }

    // ★ 出生护盾脉动动画
    if (this.bornShield) {
      this.shieldPulse += dt * 0.005;
    }
  }

  _shoot(game) {
    const speed = CONFIG.PLAYER_BULLET_SPEED;
    const dx = Math.cos(this.direction);
    const dy = Math.sin(this.direction);
    if (this.powerups.fire) {
      [-0.2, 0, 0.2].forEach(offset => {
        const angle = this.direction + offset;
        game.bullets.push(new Bullet(this.x, this.y, Math.cos(angle) * speed, Math.sin(angle) * speed, 'player', CONFIG.COLORS.gold));
      });
    } else {
      game.bullets.push(new Bullet(this.x, this.y, dx * speed, dy * speed, 'player', CONFIG.COLORS.gold));
    }
    game.audio.playShoot();
  }

  _spawnTrackInk(game) {
    const perpX = -Math.sin(this.direction) * this.width * 0.35;
    const perpY = Math.cos(this.direction) * this.height * 0.35;
    game.particles.emit(this.x + perpX, this.y + perpY, 1, {
      life: 1000, size: 3 + Math.random() * 3,
      color: CONFIG.COLORS.trackInk, spread: 'track',
    });
    game.particles.emit(this.x - perpX, this.y - perpY, 1, {
      life: 1000, size: 3 + Math.random() * 3,
      color: CONFIG.COLORS.trackInk, spread: 'track',
    });
  }

  hit(game) {
    // ★ 出生护盾：一次性吸收首次命中，命中后护盾消失
    if (this.bornShield) {
      this.bornShield = false;
      this.invincible = true;
      this.invincibleTimer = 1200;
      game.camera.shake(CONFIG.SHAKE_AMOUNT_HIT, CONFIG.SHAKE_DURATION);
      game.audio.playHit();
      // 护盾破裂墨晕
      game.particles.emit(this.x, this.y, 18, () => ({
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        life: 700 + Math.random() * 300,
        size: 4 + Math.random() * 6,
        color: CONFIG.COLORS.gold, spread: 'ink',
      }));
      return;
    }
    if (this.invincible || this.powerups.shield) {
      if (this.powerups.shield) {
        delete this.powerups.shield;
        game.camera.shake(CONFIG.SHAKE_AMOUNT_HIT, CONFIG.SHAKE_DURATION);
      }
      return;
    }
    this.hp--;
    this.invincible = true;
    this.invincibleTimer = 1500;
    game.camera.shake(CONFIG.SHAKE_AMOUNT_HIT, CONFIG.SHAKE_DURATION);
    game.audio.playHit();
    if (this.hp <= 0) game.onPlayerDeath();
  }

  applyPowerup(type) {
    if (type === 'heal') {
      this.hp = Math.min(this.maxHp, this.hp + 1);
    } else if (type !== 'clear') {
      this.powerups[type] = CONFIG.POWERUP_DURATION;
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.direction + Math.PI / 2);

    // 受击无敌闪烁（护盾被命中后的短暂无敌）
    if (this.invincible && Math.floor(Date.now() / 100) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    }

    // 道具护盾环（powerup，与出生护盾区分）
    if (this.powerups.shield) {
      ctx.strokeStyle = CONFIG.COLORS.inkBlue;
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.6;
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // ★ 折纸坦克（按当前皮肤配色）
    const skin = CONFIG.SKINS.find(s => s.id === this.skinId) || CONFIG.SKINS[0];
    drawOrigamiTank(ctx,
      skin.main,                   // 主色
      skin.light,                  // 亮面
      skin.dark,                   // 暗面
      18, false);
    // ★ 中心神兽纹样
    if (skin.pattern !== 'none') drawSkinPattern(ctx, skin.pattern, skin.accent);

    ctx.restore();

    // ★ 出生护盾环：跟随玩家，一次性，命中后消失
    if (this.bornShield) {
      ctx.save();
      const r = 30;
      const pulse = Math.sin(this.shieldPulse) * 0.2 + 0.8;
      const grad = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, r);
      grad.addColorStop(0, 'rgba(212, 168, 67, 0.02)');
      grad.addColorStop(0.7, 'rgba(212, 168, 67, 0.06)');
      grad.addColorStop(0.88, `rgba(44, 62, 107, ${0.18 * pulse})`);
      grad.addColorStop(1, `rgba(212, 168, 67, ${0.55 * pulse})`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(212, 168, 67, ${0.85 * pulse})`;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.arc(this.x, this.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // ★ 头顶 4 颗墨水 HP
    this._renderShieldIndicator(ctx);
  }

  // ★ 玩家护盾指示器：头顶 4 颗墨水
  _renderShieldIndicator(ctx) {
    const dotSize = 5;
    const spacing = 11;
    const startX = this.x - spacing * (this.maxHp - 1) / 2;
    const y = this.y - this.height / 2 - 12;
    for (let i = 0; i < this.maxHp; i++) {
      const cx = startX + i * spacing;
      drawInkDot(ctx, cx, y, dotSize, i < this.hp);
    }
  }
}

// ===== 敌方坦克 =====
class Enemy extends Entity {
  constructor(x, y, type = 'normal') {
    super(x, y, 34, 34);
    this.type = 'enemy';
    this.enemyType = type;
    this.hp = CONFIG.ENEMY_HP;
    this.maxHp = CONFIG.ENEMY_HP;
    this.speed = CONFIG.ENEMY_SPEED;
    this.direction = Math.random() * Math.PI * 2;
    this.fireTimer = 500 + Math.random() * 1500;
    this.fireRate = CONFIG.ENEMY_FIRE_RATE;
    this.changeTimer = 0;
    // ★ 更短换向间隔，更灵活
    this.changeInterval = 700 + Math.random() * 1200;
    this.hitFlashTimer = 0;
    this.trackInkTimer = 0;
    this.patrolTarget = null;  // ★ 巡逻目标点（让 AI 主动穿行全图）
  }

  update(dt, game) {
    // ★ 智能 AI：开阔巡逻点穿行 + 追击玩家 + 闪避子弹 + 绕墙 + 卡住检测
    this.changeTimer += dt;
    const reached = this.patrolTarget && Math.hypot(this.x - this.patrolTarget.x, this.y - this.patrolTarget.y) < 40;
    if (this.changeTimer >= this.changeInterval || !this.patrolTarget || reached) {
      this.changeTimer = 0;
      const r = Math.random();
      if (r < 0.45 && game.player) {
        // 45% 追击玩家
        const dx = game.player.x - this.x;
        const dy = game.player.y - this.y;
        this.direction = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.3;
        this.patrolTarget = null;
      } else {
        // 55% 选开阔巡逻点 → 主动在全图穿行，避免聚集一角
        this.patrolTarget = pickPatrolPoint(this);
        const dx = this.patrolTarget.x - this.x;
        const dy = this.patrolTarget.y - this.y;
        this.direction = Math.atan2(dy, dx);
      }
    }

    // ★ 闪避子弹：检测附近的玩家/友方子弹
    for (const b of game.bullets) {
      if (!b.active) continue;
      if (b.owner !== 'player' && b.owner !== 'ally') continue;
      const dx = b.x - this.x;
      const dy = b.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 80) {
        // 判断子弹是否朝向自己
        const bAng = Math.atan2(b.vy, b.vx);
        const toMe = Math.atan2(-dy, -dx);
        let diff = Math.abs(bAng - toMe);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.6) {
          // 闪避：垂直方向
          this.direction = bAng + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 0.4);
          this.changeTimer = -500; // 闪避后延迟下次换方向
          break;
        }
      }
    }

    // ★ 预判墙碰撞：前方有墙则选择更开阔的一侧绕行
    const lookX = this.x + Math.cos(this.direction) * this.speed * 10;
    const lookY = this.y + Math.sin(this.direction) * this.speed * 10;
    let blockedAhead = false;
    for (const obs of game.obstacles) {
      if (!obs.active) continue;
      if (Math.abs(lookX - obs.x) < (this.width + obs.width) / 2 &&
          Math.abs(lookY - obs.y) < (this.height + obs.height) / 2) {
        blockedAhead = true;
        break;
      }
    }
    if (blockedAhead) {
      // 探测左右两侧哪边更开阔，朝开阔侧转向
      const leftDir = this.direction - Math.PI / 2;
      const rightDir = this.direction + Math.PI / 2;
      const leftOpen = this._probeOpen(leftDir, game);
      const rightOpen = this._probeOpen(rightDir, game);
      if (leftOpen && !rightOpen) {
        this.direction = leftDir;
      } else if (rightOpen && !leftOpen) {
        this.direction = rightDir;
      } else {
        // 两侧都开放或都受阻，随机选一侧
        this.direction = (Math.random() < 0.5 ? leftDir : rightDir) + (Math.random() - 0.5) * 0.3;
      }
      this.changeTimer = 0;
    }

    // ★ 卡住检测：300ms没怎么动就强制换方向（更快恢复）
    if (!this._lastPos) { this._lastPos = { x: this.x, y: this.y }; this._stuckT = 0; }
    this._stuckT += dt;
    if (this._stuckT > 300) {
      const moved = Math.abs(this.x - this._lastPos.x) + Math.abs(this.y - this._lastPos.y);
      if (moved < 6) {
        // 连续卡住则180度调头
        this.direction = (this.direction + Math.PI) + (Math.random() - 0.5) * 0.6;
        this.changeTimer = 0;
      }
      this._lastPos.x = this.x;
      this._lastPos.y = this.y;
      this._stuckT = 0;
    }

    // 移动
    const moveX = Math.cos(this.direction) * this.speed;
    const moveY = Math.sin(this.direction) * this.speed;
    const nx = this.x + moveX;
    const ny = this.y + moveY;
    if (nx < 20 || nx > CONFIG.CANVAS_WIDTH - 20) {
      this.direction = Math.PI - this.direction + (Math.random() - 0.5) * 0.3;
    } else {
      this.x = nx;
    }
    if (ny < 20 || ny > CONFIG.CANVAS_HEIGHT - 20) {
      this.direction = -this.direction + (Math.random() - 0.5) * 0.3;
    } else {
      this.y = ny;
    }

    // 履带墨点
    this.trackInkTimer += dt;
    if (this.trackInkTimer > 60) {
      const perpX = -Math.sin(this.direction) * this.width * 0.35;
      const perpY = Math.cos(this.direction) * this.height * 0.35;
      game.particles.emit(this.x + perpX, this.y + perpY, 1, {
        life: 1000, size: 2 + Math.random() * 3,
        color: CONFIG.COLORS.trackInk, spread: 'track',
      });
      game.particles.emit(this.x - perpX, this.y - perpY, 1, {
        life: 1000, size: 2 + Math.random() * 3,
        color: CONFIG.COLORS.trackInk, spread: 'track',
      });
      this.trackInkTimer = 0;
    }

    // ★ 射击：朝玩家方向开火（而非移动方向）
    this.fireTimer += dt;
    if (this.fireTimer >= this.fireRate) {
      this.fireTimer = 0;
      const speed = CONFIG.ENEMY_BULLET_SPEED;
      let aimDir = this.direction;
      // 70%概率瞄准玩家
      if (Math.random() < 0.7 && game.player) {
        const dx = game.player.x - this.x;
        const dy = game.player.y - this.y;
        aimDir = Math.atan2(dy, dx);
      }
      game.bullets.push(new Bullet(
        this.x, this.y,
        Math.cos(aimDir) * speed,
        Math.sin(aimDir) * speed,
        'enemy', CONFIG.COLORS.vermilion
      ));
      game.audio.playShoot();
    }

    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;
  }

  // ★ 探测某方向一定距离内是否开阔（无墙、不出界）
  _probeOpen(angle, game) {
    const probeDist = this.speed * 12;
    const px = this.x + Math.cos(angle) * probeDist;
    const py = this.y + Math.sin(angle) * probeDist;
    if (px < 20 || px > CONFIG.CANVAS_WIDTH - 20) return false;
    if (py < 20 || py > CONFIG.CANVAS_HEIGHT - 20) return false;
    for (const obs of game.obstacles) {
      if (!obs.active) continue;
      if (Math.abs(px - obs.x) < (this.width + obs.width) / 2 &&
          Math.abs(py - obs.y) < (this.height + obs.height) / 2) {
        return false;
      }
    }
    return true;
  }

  takeDamage(game) {
    this.hp--;
    this.hitFlashTimer = 150;
    game.audio.playHit();
    if (this.hp <= 0) {
      this.active = false;
      this._onDeath(game);
      return true;
    }
    return false;
  }

  _onDeath(game) {
    // ★ 晕染效果：墨滴扩散更大
    game.particles.emit(this.x, this.y, 25, () => ({
      vx: (Math.random() - 0.5) * 5,
      vy: (Math.random() - 0.5) * 5,
      life: 1000 + Math.random() * 600,
      size: 4 + Math.random() * 8,
      color: CONFIG.COLORS.inkBlack, spread: 'ink',
    }));
    game.particles.emit(this.x, this.y, 10, () => ({
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      life: 600 + Math.random() * 400,
      size: 2 + Math.random() * 4,
      color: CONFIG.COLORS.gold, spread: 'circle',
    }));
    game.camera.shake(CONFIG.SHAKE_AMOUNT_EXPLOSION, CONFIG.SHAKE_DURATION);
    game.audio.playExplosion();
    game.score += 100;
    game.killCount++;
    if (Math.random() < CONFIG.POWERUP_DROP_RATE) {
      game.powerups.push(new Powerup(this.x, this.y, game._rollPowerup()));
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.direction + Math.PI / 2);

    const flash = this.hitFlashTimer > 0;
    if (flash) ctx.globalAlpha = 0.6;

    // ★ 折纸坦克（墨蓝色）
    drawOrigamiTank(ctx,
      CONFIG.COLORS.inkBlue,
      '#4a6ba8',    // 亮面
      '#1a2845',    // 暗面
      16, flash);

    ctx.restore();

    // ★ 头顶不规则墨滴血量
    this._renderHpIndicator(ctx);
  }

  _renderHpIndicator(ctx) {
    const dotSize = 4.5;
    const spacing = 10;
    const startX = this.x - spacing;
    const y = this.y - this.height / 2 - 12;
    for (let i = 0; i < this.maxHp; i++) {
      const cx = startX + i * spacing;
      drawInkDot(ctx, cx, y, dotSize, i < this.hp);
    }
  }
}

// ===== 友方坦克（AI控制，帮助玩家） =====
class Ally extends Enemy {
  constructor(x, y) {
    super(x, y);
    this.type = 'ally';
    this.hp = CONFIG.ENEMY_HP;
    this.maxHp = CONFIG.ENEMY_HP;
    this.speed = CONFIG.ENEMY_SPEED * 1.1;
    this.fireRate = CONFIG.ENEMY_FIRE_RATE * 0.8;
    this.fireTimer = 1500;  // 延迟首次射击
    this.changeInterval = 800 + Math.random() * 1200;
    this.hitFlashTimer = 0;
    this.spawnInvincible = 3000; // ★ 出生3秒无敌
    this.patrolTarget = null;
  }

  // ★ 重写AI：追击最近敌方 + 开阔巡逻穿行 + 闪避子弹 + 预判墙 + 卡住检测
  update(dt, game) {
    this.changeTimer += dt;
    const reached = this.patrolTarget && Math.hypot(this.x - this.patrolTarget.x, this.y - this.patrolTarget.y) < 40;
    if (this.changeTimer >= this.changeInterval || !this.patrolTarget || reached) {
      this.changeTimer = 0;
      // 找最近的敌人
      let nearest = null;
      let minDist = Infinity;
      for (const e of game.enemies) {
        if (!e.active) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const d = dx * dx + dy * dy;
        if (d < minDist) { minDist = d; nearest = e; }
      }
      // 45%追击最近敌人，55%开阔巡逻穿行（保持灵活+全图活动）
      if (Math.random() < 0.45 && nearest) {
        const dx = nearest.x - this.x;
        const dy = nearest.y - this.y;
        this.direction = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.4;
        this.patrolTarget = null;
      } else {
        this.patrolTarget = pickPatrolPoint(this);
        const dx = this.patrolTarget.x - this.x;
        const dy = this.patrolTarget.y - this.y;
        this.direction = Math.atan2(dy, dx);
      }
    }

    // ★ 闪避子弹：检测附近的敌方/Boss子弹
    for (const b of game.bullets) {
      if (!b.active) continue;
      if (b.owner !== 'enemy' && b.owner !== 'boss') continue;
      const dx = b.x - this.x;
      const dy = b.y - this.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 80) {
        const bAng = Math.atan2(b.vy, b.vx);
        const toMe = Math.atan2(-dy, -dx);
        let diff = Math.abs(bAng - toMe);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.6) {
          this.direction = bAng + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 0.4);
          this.changeTimer = -500;
          break;
        }
      }
    }

    // ★ 预判墙碰撞：前方有墙则选择更开阔的一侧绕行
    const lookX = this.x + Math.cos(this.direction) * this.speed * 10;
    const lookY = this.y + Math.sin(this.direction) * this.speed * 10;
    let blockedAhead = false;
    for (const obs of game.obstacles) {
      if (!obs.active) continue;
      if (Math.abs(lookX - obs.x) < (this.width + obs.width) / 2 &&
          Math.abs(lookY - obs.y) < (this.height + obs.height) / 2) {
        blockedAhead = true;
        break;
      }
    }
    if (blockedAhead) {
      const leftDir = this.direction - Math.PI / 2;
      const rightDir = this.direction + Math.PI / 2;
      const leftOpen = this._probeOpen(leftDir, game);
      const rightOpen = this._probeOpen(rightDir, game);
      if (leftOpen && !rightOpen) {
        this.direction = leftDir;
      } else if (rightOpen && !leftOpen) {
        this.direction = rightDir;
      } else {
        this.direction = (Math.random() < 0.5 ? leftDir : rightDir) + (Math.random() - 0.5) * 0.3;
      }
      this.changeTimer = 0;
    }

    // ★ 卡住检测：300ms没怎么动就强制调头
    if (!this._lastPos) { this._lastPos = { x: this.x, y: this.y }; this._stuckT = 0; }
    this._stuckT += dt;
    if (this._stuckT > 300) {
      const moved = Math.abs(this.x - this._lastPos.x) + Math.abs(this.y - this._lastPos.y);
      if (moved < 6) {
        this.direction = (this.direction + Math.PI) + (Math.random() - 0.5) * 0.6;
        this.changeTimer = 0;
      }
      this._lastPos.x = this.x;
      this._lastPos.y = this.y;
      this._stuckT = 0;
    }

    // 移动 + 边界反射
    const moveX = Math.cos(this.direction) * this.speed;
    const moveY = Math.sin(this.direction) * this.speed;
    const nx = this.x + moveX;
    const ny = this.y + moveY;
    if (nx < 20 || nx > CONFIG.CANVAS_WIDTH - 20) {
      this.direction = Math.PI - this.direction + (Math.random() - 0.5) * 0.3;
    } else {
      this.x = nx;
    }
    if (ny < 20 || ny > CONFIG.CANVAS_HEIGHT - 20) {
      this.direction = -this.direction + (Math.random() - 0.5) * 0.3;
    } else {
      this.y = ny;
    }

    // 履带墨点
    this.trackInkTimer += dt;
    if (this.trackInkTimer > 60) {
      const perpX = -Math.sin(this.direction) * this.width * 0.35;
      const perpY = Math.cos(this.direction) * this.height * 0.35;
      game.particles.emit(this.x + perpX, this.y + perpY, 1, {
        life: 1000, size: 2 + Math.random() * 3,
        color: CONFIG.COLORS.trackInk, spread: 'track',
      });
      game.particles.emit(this.x - perpX, this.y - perpY, 1, {
        life: 1000, size: 2 + Math.random() * 3,
        color: CONFIG.COLORS.trackInk, spread: 'track',
      });
      this.trackInkTimer = 0;
    }

    // ★ 射击：瞄准最近敌人方向开火
    this.fireTimer += dt;
    if (this.fireTimer >= this.fireRate) {
      this.fireTimer = 0;
      const speed = CONFIG.PLAYER_BULLET_SPEED * 0.8;
      let aimDir = this.direction;
      // 找最近敌人瞄准
      let nearest = null;
      let minDist = Infinity;
      for (const e of game.enemies) {
        if (!e.active) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const d = dx * dx + dy * dy;
        if (d < minDist) { minDist = d; nearest = e; }
      }
      if (nearest && Math.random() < 0.7) {
        aimDir = Math.atan2(nearest.y - this.y, nearest.x - this.x);
      }
      game.bullets.push(new Bullet(
        this.x, this.y,
        Math.cos(aimDir) * speed,
        Math.sin(aimDir) * speed,
        'ally', '#4dbcb0'
      ));
      game.audio.playShoot();
    }

    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;
    if (this.spawnInvincible > 0) this.spawnInvincible -= dt; // ★ 出生无敌倒计时
  }

  takeDamage(game) {
    if (this.spawnInvincible > 0) return; // ★ 出生无敌期间不受伤害
    this.hp--;
    this.hitFlashTimer = 150;
    game.audio.playHit();
    if (this.hp <= 0) {
      this.active = false;
      game.particles.emit(this.x, this.y, 25, () => ({
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        life: 1000 + Math.random() * 600,
        size: 4 + Math.random() * 8,
        color: CONFIG.COLORS.inkBlack, spread: 'ink',
      }));
      game.camera.shake(CONFIG.SHAKE_AMOUNT_EXPLOSION, CONFIG.SHAKE_DURATION);
      game.audio.playExplosion();
      game.killCount++;
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.direction + Math.PI / 2);

    const flash = this.hitFlashTimer > 0;
    // ★ 出生无敌闪烁
    if (this.spawnInvincible > 0 && Math.floor(Date.now() / 120) % 2 === 0) {
      ctx.globalAlpha = 0.4;
    } else if (flash) {
      ctx.globalAlpha = 0.6;
    }

    // ★ 友方折纸坦克（青绿色，与玩家金色区分）
    drawOrigamiTank(ctx,
      '#2a9d8f',     // 主色：青绿
      '#4dbcb0',     // 亮面
      '#1a6b62',     // 暗面
      16, flash);

    ctx.restore();
    // 头顶墨滴血量
    this._renderHpIndicator(ctx);
  }
}

// ===== Boss（4 关墨将，技能各异） =====
class Boss extends Entity {
  constructor(x, y, bossIndex = 0) {
    super(x, y, 90, 90);
    this.type = 'boss';
    this.bossIndex = bossIndex;
    const data = CONFIG.BOSS_LEVELS[bossIndex] || CONFIG.BOSS_LEVELS[0];
    this.name = data.name;
    this.skill = data.skill;
    this.color = data.color;
    this.accent = data.accent;
    this.hint = data.hint;
    // ★ 强度倍率：随 Boss 顺序递增
    this.hpMul = data.hpMul || 1;
    this.atkMul = data.atkMul || 1;
    this.spdMul = data.spdMul || 1;
    this.hp = Math.round(CONFIG.BOSS_HP * this.hpMul);
    this.maxHp = this.hp;
    this.speed = CONFIG.BOSS_SPEED * this.spdMul;
    this.fireRateBase = CONFIG.BOSS_FIRE_RATE;
    this.phase = 1;
    this.attackTimer = 0;
    this.moveTimer = 0;
    this.moveDir = 1;
    this.moveAng = Math.random() * Math.PI * 2;
    this.target = null;            // ★ 巡逻目标点
    this.chargeTimer = 0;          // ★ 冲刺计时（周期性逼近玩家）
    this.chargeBurst = 0;          // ★ 冲刺剩余时长
    this.summonTimer = 0;
    this.hitFlashTimer = 0;
    this.teleportTimer = 0;
    this.hasTeleported = false;     // 朱雀：是否已进入瞬移阶段
    this.rings = [];                // 朱雀：残留墨环（伤害区）
    this.arrayEyeSpawned = false;   // 青龙：是否已召唤阵眼
  }

  update(dt, game) {
    this.moveTimer += dt;

    // ★ Boss 智能：闪避子弹 + 按阶段逼近玩家 + 全图巡逻 + 周期性冲刺
    // 1) 闪避检测：范围更大、阈值更宽，更早规避
    let dodgeAng = null;
    for (const b of game.bullets) {
      if (!b.active) continue;
      if (b.owner !== 'player' && b.owner !== 'ally') continue;
      const dx = b.x - this.x, dy = b.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 175) {
        const bAng = Math.atan2(b.vy, b.vx);
        const toMe = Math.atan2(-dy, -dx);
        let diff = Math.abs(bAng - toMe);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.9) { dodgeAng = bAng; break; }
      }
    }

    // 2) 周期性冲刺：每 4-6 秒朝玩家冲刺 0.7s（压迫感）
    this.chargeTimer += dt;
    if (this.chargeTimer > 4000 + Math.random() * 2000) {
      this.chargeTimer = 0;
      this.chargeBurst = 700;
    }
    let charging = false;
    if (this.chargeBurst > 0) {
      this.chargeBurst -= dt;
      charging = true;
    }

    if (dodgeAng !== null) {
      this.moveAng = dodgeAng + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2 + (Math.random() - 0.5) * 0.3);
      this.target = null;
    } else if (charging && game.player) {
      // 冲刺：直冲玩家
      const dx = game.player.x - this.x, dy = game.player.y - this.y;
      this.moveAng = Math.atan2(dy, dx);
      this.target = null;
    } else if (!this.target || Math.hypot(this.x - this.target.x, this.y - this.target.y) < 45) {
      // 到达目标或无目标 → 选新目标
      if (Math.random() < 0.6 && game.player) {
        // 按阶段决定与玩家距离：低血量更激进逼近
        const dx = game.player.x - this.x, dy = game.player.y - this.y;
        const d = Math.hypot(dx, dy) || 1;
        let wantD;
        if (this.phase === 3) wantD = 100 + Math.random() * 80;   // 残血逼近
        else if (this.phase === 2) wantD = 180 + Math.random() * 100;
        else wantD = 260 + Math.random() * 80;                    // 满血保持距离骚扰
        const ratio = wantD / d;
        this.target = { x: this.x + dx * ratio, y: this.y + dy * ratio };
      } else {
        // 全图巡逻（可下到玩家区域，不只上半部）
        this.target = {
          x: 120 + Math.random() * (CONFIG.CANVAS_WIDTH - 240),
          y: 80 + Math.random() * 340,
        };
      }
      this.target.x = Math.max(100, Math.min(CONFIG.CANVAS_WIDTH - 100, this.target.x));
      this.target.y = Math.max(70, Math.min(CONFIG.CANVAS_HEIGHT - 160, this.target.y));
      this.moveAng = Math.atan2(this.target.y - this.y, this.target.x - this.x);
    }

    // 移动（冲刺时提速 2 倍）
    const curSpeed = charging ? this.speed * 2.0 : this.speed;
    this.x += Math.cos(this.moveAng) * curSpeed;
    this.y += Math.sin(this.moveAng) * curSpeed;
    this.x = Math.max(80, Math.min(CONFIG.CANVAS_WIDTH - 80, this.x));
    this.y = Math.max(60, Math.min(CONFIG.CANVAS_HEIGHT - 160, this.y));

    const hpPct = this.hp / this.maxHp;
    if (hpPct < 0.3) this.phase = 3;
    else if (hpPct < 0.7) this.phase = 2;

    // ★ 朱雀：半血触发瞬移阶段
    if (this.skill === 'teleport' && hpPct <= 0.5 && !this.hasTeleported) {
      this.hasTeleported = true;
    }

    this.attackTimer += dt;
    // ★ fireRate 受 atkMul 影响（强度越大攻击越快）
    const baseRate = this.phase === 3 ? 500 : (this.phase === 2 ? 700 : this.fireRateBase);
    const fireRate = baseRate / this.atkMul;
    if (this.attackTimer >= fireRate) {
      this.attackTimer = 0;
      this._attack(game);
    }

    // ★ 朱雀：瞬移 + 残留墨环
    if (this.skill === 'teleport' && this.hasTeleported) {
      this.teleportTimer += dt;
      if (this.teleportTimer >= 3500) {
        this.teleportTimer = 0;
        this._teleport(game);
      }
      // 墨环生命倒计时 + 接触玩家伤害
      for (const r of this.rings) {
        r.life -= dt;
        if (game.player && game.player.active) {
          const dx = game.player.x - r.x;
          const dy = game.player.y - r.y;
          if (dx * dx + dy * dy < r.r * r.r && !r.hit) {
            r.hit = true; // 单环只伤害一次
            game.player.hit(game);
          }
        }
      }
      this.rings = this.rings.filter(r => r.life > 0);
    }

    // ★ 青龙：开局召唤阵眼，阵眼全灭前 Boss 无敌
    if (this.skill === 'arrayEye' && !this.arrayEyeSpawned) {
      this.arrayEyeSpawned = true;
      this._spawnArrayEyes(game);
    }

    // 阶段2+ 召唤小兵（非阵眼关）
    if (this.phase >= 2 && this.skill !== 'arrayEye') {
      this.summonTimer += dt;
      if (this.summonTimer >= 8000) {
        this.summonTimer = 0;
        for (let i = 0; i < 2; i++) {
          const ex = 100 + Math.random() * (CONFIG.CANVAS_WIDTH - 200);
          game.enemies.push(new Enemy(ex, 50));
        }
      }
    }

    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;
  }

  _attack(game) {
    // ★ atkMul 影响弹速与弹数（强度递增）
    const speed = CONFIG.ENEMY_BULLET_SPEED * Math.min(1.6, 1 + (this.atkMul - 1) * 0.25);
    const mul = Math.max(1, Math.round(this.atkMul));
    if (this.skill === 'scatter') {
      // 玄甲：扇形/螺旋/全向散射
      if (this.phase === 1) {
        const n = Math.round(7 * mul / 1); // 基础 7 发，左右对称
        const half = (n - 1) / 2;
        for (let i = -half; i <= half; i++) {
          const angle = Math.PI / 2 + i * 0.2;
          game.bullets.push(new Bullet(this.x, this.y + 30, Math.cos(angle) * speed, Math.sin(angle) * speed, 'boss', this.accent));
        }
      } else if (this.phase === 2) {
        const count = Math.round(8 * mul);
        const baseAngle = Date.now() / 300;
        for (let i = 0; i < count; i++) {
          const angle = baseAngle + (i / count) * Math.PI * 2;
          game.bullets.push(new Bullet(this.x, this.y, Math.cos(angle) * speed, Math.sin(angle) * speed, 'boss', this.accent));
        }
      } else {
        const count = Math.round(16 * mul);
        for (let i = 0; i < count; i++) {
          const angle = (i / count) * Math.PI * 2;
          game.bullets.push(new Bullet(this.x, this.y, Math.cos(angle) * speed, Math.sin(angle) * speed, 'boss', this.accent));
        }
      }
    } else if (this.skill === 'tracking') {
      // 白虎：发射追踪弹（可被炮弹击落）
      const base = this.phase === 3 ? 3 : (this.phase === 2 ? 2 : 1);
      const n = Math.max(1, Math.round(base * mul));
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const b = new Bullet(this.x, this.y, Math.cos(a) * speed * 0.7, Math.sin(a) * speed * 0.7, 'boss', this.accent);
        b.homing = true;     // 追踪玩家
        b.maxBounce = 0;     // 追踪弹不反弹
        game.bullets.push(b);
      }
      // 搭配少量直射弹
      if (this.phase >= 2) {
        for (let i = -1; i <= 1; i++) {
          const angle = Math.PI / 2 + i * 0.3;
          game.bullets.push(new Bullet(this.x, this.y + 30, Math.cos(angle) * speed, Math.sin(angle) * speed, 'boss', this.accent));
        }
      }
    } else if (this.skill === 'teleport') {
      // 朱雀：环形散射 + 偶发追踪
      const baseCount = this.phase === 3 ? 14 : (this.phase === 2 ? 10 : 6);
      const count = Math.round(baseCount * mul);
      const base = Date.now() / 400;
      for (let i = 0; i < count; i++) {
        const angle = base + (i / count) * Math.PI * 2;
        game.bullets.push(new Bullet(this.x, this.y, Math.cos(angle) * speed, Math.sin(angle) * speed, 'boss', this.accent));
      }
    } else if (this.skill === 'arrayEye') {
      // 青龙：螺旋弹幕（阵眼在时仍可发射，但自身无敌）
      const baseAngle = Date.now() / 250;
      const baseCount = this.phase === 3 ? 10 : 6;
      const count = Math.round(baseCount * mul);
      for (let i = 0; i < count; i++) {
        const angle = baseAngle + (i / count) * Math.PI * 2;
        game.bullets.push(new Bullet(this.x, this.y, Math.cos(angle) * speed * 0.9, Math.sin(angle) * speed * 0.9, 'boss', this.accent));
      }
    }
    game.audio.playShoot();
  }

  // ★ 朱雀瞬移：留下墨环伤害区，传送到远处
  _teleport(game) {
    const oldX = this.x, oldY = this.y;
    this.rings.push({ x: oldX, y: oldY, r: 55, life: 900, hit: false });
    // 旧位置墨晕
    game.particles.emit(oldX, oldY, 30, () => ({
      vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5,
      life: 900, size: 5 + Math.random() * 8, color: this.accent, spread: 'ink',
    }));
    // 选新位置（远离玩家）
    let nx = oldX, ny = oldY, tries = 0;
    do {
      nx = 120 + Math.random() * (CONFIG.CANVAS_WIDTH - 240);
      ny = 120 + Math.random() * (CONFIG.CANVAS_HEIGHT - 240);
      tries++;
    } while (game.player && Math.hypot(nx - game.player.x, ny - game.player.y) < 200 && tries < 10);
    this.x = nx; this.y = ny;
    this.target = null;  // ★ 瞬移后重新选择巡逻目标
    game.particles.emit(nx, ny, 20, () => ({
      vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.5) * 4,
      life: 700, size: 4 + Math.random() * 6, color: this.color, spread: 'ink',
    }));
    game.camera.shake(6, 250);
  }

  // ★ 青龙：召唤 4 个阵眼
  _spawnArrayEyes(game) {
    const spots = [
      { x: 160, y: 200 },
      { x: CONFIG.CANVAS_WIDTH - 160, y: 200 },
      { x: 160, y: CONFIG.CANVAS_HEIGHT - 160 },
      { x: CONFIG.CANVAS_WIDTH - 160, y: CONFIG.CANVAS_HEIGHT - 160 },
    ];
    for (const s of spots) {
      game.arrayEyes.push(new ArrayEye(s.x, s.y, this.accent));
    }
  }

  // ★ 青龙：阵眼是否仍在场
  _arrayEyesActive(game) {
    return game.arrayEyes.some(e => e.active);
  }

  takeDamage(game) {
    // ★ 青龙：阵眼全灭前免疫
    if (this.skill === 'arrayEye' && this._arrayEyesActive(game)) {
      game.audio.playHit();
      return;
    }
    this.hp--;
    this.hitFlashTimer = 100;
    game.audio.playHit();
    game.particles.emit(this.x, this.y, 8, () => ({
      vx: (Math.random() - 0.5) * 3,
      vy: (Math.random() - 0.5) * 3,
      life: 800, size: 5 + Math.random() * 6,
      color: CONFIG.COLORS.inkBlack, spread: 'ink',
    }));
    if (this.hp <= 0) {
      this.active = false;
      for (let i = 0; i < 4; i++) {
        game.particles.emit(this.x, this.y, 30, () => ({
          vx: (Math.random() - 0.5) * 10,
          vy: (Math.random() - 0.5) * 10,
          life: 1200 + Math.random() * 600,
          size: 5 + Math.random() * 10,
          color: i === 0 ? CONFIG.COLORS.inkBlack : (i === 1 ? CONFIG.COLORS.gold : this.color),
          spread: 'ink',
        }));
      }
      // 清理残留墨环/阵眼
      this.rings = [];
      if (game.arrayEyes) game.arrayEyes.forEach(e => e.active = false);
      game.camera.shake(15, 500);
      game.audio.playExplosion();
      game.score += 1000;
      game.killCount++;
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    const t = Date.now() / 500;

    // 旋转光环（用各关配色）
    ctx.save();
    ctx.rotate(t);
    ctx.strokeStyle = this.accent;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 55, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // ★ 青龙：阵眼在时显示护盾罩（无敌提示，通过全局 game 读取）
    if (this.skill === 'arrayEye' && window.game && this._arrayEyesActive(window.game)) {
      ctx.strokeStyle = `rgba(106, 191, 138, ${0.5 + Math.sin(t * 3) * 0.2})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, 60, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const flash = this.hitFlashTimer > 0;
    if (flash) ctx.globalAlpha = 0.5;

    // 大型折纸Boss：多层菱形 + 折面
    const s = 40;
    ctx.fillStyle = flash ? '#f0ead6' : this.color;
    ctx.strokeStyle = CONFIG.COLORS.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, 0); ctx.lineTo(0, s); ctx.lineTo(-s * 0.8, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.strokeStyle = 'rgba(212,168,67,0.4)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(0, s);
    ctx.moveTo(-s * 0.8, 0); ctx.lineTo(s * 0.8, 0);
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.8, 0);
    ctx.moveTo(0, -s); ctx.lineTo(-s * 0.8, 0);
    ctx.stroke();

    ctx.fillStyle = flash ? '#f0ead6' : this.accent;
    ctx.strokeStyle = CONFIG.COLORS.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.6); ctx.lineTo(s * 0.45, 0); ctx.lineTo(0, s * 0.6); ctx.lineTo(-s * 0.45, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    ctx.fillStyle = CONFIG.COLORS.vermilion;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // ★ 朱雀：残留墨环渲染
    if (this.rings && this.rings.length) {
      for (const r of this.rings) {
        const a = Math.max(0, r.life / 900);
        ctx.save();
        const grad = ctx.createRadialGradient(r.x, r.y, 0, r.x, r.y, r.r);
        grad.addColorStop(0, `rgba(196, 75, 75, ${0.05 * a})`);
        grad.addColorStop(0.7, `rgba(196, 75, 75, ${0.12 * a})`);
        grad.addColorStop(1, `rgba(196, 75, 75, ${0.45 * a})`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `rgba(232, 128, 106, ${0.8 * a})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }
  }
}

// ===== 阵眼（青龙关：打碎前 Boss 无敌） =====
class ArrayEye extends Entity {
  constructor(x, y, color) {
    super(x, y, 30, 30);
    this.type = 'arrayEye';
    this.hp = 3;
    this.maxHp = 3;
    this.color = color;
    this.hitFlashTimer = 0;
    this.spin = Math.random() * Math.PI * 2;
  }

  update(dt) {
    this.spin += dt * 0.003;
    if (this.hitFlashTimer > 0) this.hitFlashTimer -= dt;
  }

  takeDamage(game) {
    this.hp--;
    this.hitFlashTimer = 120;
    game.audio.playHit();
    game.particles.emit(this.x, this.y, 6, () => ({
      vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3,
      life: 500, size: 3 + Math.random() * 4, color: this.color, spread: 'ink',
    }));
    if (this.hp <= 0) {
      this.active = false;
      game.particles.emit(this.x, this.y, 20, () => ({
        vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.5) * 6,
        life: 800, size: 4 + Math.random() * 6, color: this.color, spread: 'ink',
      }));
      game.camera.shake(5, 200);
    }
  }

  render(ctx) {
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.spin);
    const flash = this.hitFlashTimer > 0;
    const s = 15;
    // 外菱
    ctx.fillStyle = flash ? '#f0ead6' : this.color;
    ctx.strokeStyle = CONFIG.COLORS.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(s, 0); ctx.lineTo(0, s); ctx.lineTo(-s, 0);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // 内核
    ctx.fillStyle = CONFIG.COLORS.vermilion;
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 头顶血量墨滴
    const dotSize = 4;
    const spacing = 9;
    const startX = this.x - spacing * (this.maxHp - 1) / 2;
    const y = this.y - this.height / 2 - 10;
    for (let i = 0; i < this.maxHp; i++) {
      drawInkDot(ctx, startX + i * spacing, y, dotSize, i < this.hp);
    }
  }
}

// ===== 子弹 =====
class Bullet extends Entity {
  constructor(x, y, vx, vy, owner, color) {
    super(x, y, 8, 8);
    this.type = 'bullet';
    this.owner = owner;
    this.vx = vx; this.vy = vy;
    this.color = color;
    this.bounced = false;
    this.bounceCount = 0;
    this.maxBounce = 3;  // ★ 双方炮弹都可反弹3次
    this.trailTimer = 0;
    this.homing = false;   // ★ 追踪弹（白虎）：缓慢转向追踪玩家
    this.life = 5000;      // ★ 追踪弹寿命，避免无限追
  }

  update(dt, game) {
    // ★ 追踪弹：缓慢转向玩家
    if (this.homing && game.player && game.player.active) {
      this.life -= dt;
      if (this.life <= 0) { this.active = false; return; }
      const dx = game.player.x - this.x;
      const dy = game.player.y - this.y;
      const targetAng = Math.atan2(dy, dx);
      const curAng = Math.atan2(this.vy, this.vx);
      let diff = targetAng - curAng;
      if (diff > Math.PI) diff -= Math.PI * 2;
      if (diff < -Math.PI) diff += Math.PI * 2;
      const turn = Math.max(-0.04, Math.min(0.04, diff));
      const newAng = curAng + turn;
      const sp = Math.hypot(this.vx, this.vy);
      this.vx = Math.cos(newAng) * sp;
      this.vy = Math.sin(newAng) * sp;
    }

    this.x += this.vx;
    this.y += this.vy;

    if (this.x < 0 || this.x > CONFIG.CANVAS_WIDTH || this.y < 0 || this.y > CONFIG.CANVAS_HEIGHT) {
      this.active = false;
      return;
    }

    // 飞白拖尾
    this.trailTimer += dt;
    if (this.trailTimer > 30) {
      game.particles.emit(this.x, this.y, 3, () => ({
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        life: 300 + Math.random() * 200,
        size: 2 + Math.random() * 4,
        color: this.homing ? this.color : CONFIG.COLORS.feibai,
        spread: 'feibai',
      }));
      this.trailTimer = 0;
    }
  }

  bounce(wall) {
    if (this.bounceCount >= this.maxBounce) {
      this.active = false;
      return false;
    }
    const dx = (this.x - wall.x) / (wall.width / 2);
    const dy = (this.y - wall.y) / (wall.height / 2);
    if (Math.abs(dx) > Math.abs(dy)) {
      this.vx = -this.vx;
    } else {
      this.vy = -this.vy;
    }
    this.bounceCount++;
    this.bounced = true;
    return true;
  }

  render(ctx) {
    ctx.save();
    // ★ 追踪弹：脉冲光环，提示可被炮弹击落
    if (this.homing) {
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = this.color;
      ctx.beginPath();
      ctx.arc(this.x, this.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = this.bounced ? '#8b8b8b' : this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.3;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ===== 障碍物 =====
class Obstacle extends Entity {
  constructor(x, y, gridX, gridY, wallType = 1) {
    super(x, y, CONFIG.GRID_SIZE, CONFIG.GRID_SIZE);
    this.type = 'obstacle';
    this.wallType = wallType;
    this.hp = CONFIG.WALL_HP;
    this.gridX = gridX;
    this.gridY = gridY;
  }

  // ★ 障碍物不可摧毁
  damage() { /* 不可摧毁，不扣血 */ }

  render(ctx) {
    const colors = {
      1: CONFIG.COLORS.inkGray,
      2: CONFIG.COLORS.inkBlue,
      3: CONFIG.COLORS.gold,
      4: CONFIG.COLORS.inkBlack,
    };
    const c = colors[this.wallType] || CONFIG.COLORS.inkGray;
    ctx.save();
    ctx.fillStyle = c;
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1;
    const b = this.getBounds();
    ctx.fillRect(b.x, b.y, b.width, b.height);
    ctx.strokeRect(b.x, b.y, b.width, b.height);
    // 砖墙纹理
    ctx.strokeStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + b.height / 2);
    ctx.lineTo(b.x + b.width, b.y + b.height / 2);
    ctx.moveTo(b.x + b.width / 2, b.y);
    ctx.lineTo(b.x + b.width / 2, b.y + b.height / 2);
    ctx.moveTo(b.x + b.width / 4, b.y + b.height / 2);
    ctx.lineTo(b.x + b.width / 4, b.y + b.height);
    ctx.moveTo(b.x + b.width * 3 / 4, b.y + b.height / 2);
    ctx.lineTo(b.x + b.width * 3 / 4, b.y + b.height);
    ctx.stroke();
    ctx.restore();
  }
}

// ===== 道具 =====
class Powerup extends Entity {
  constructor(x, y, powerType) {
    super(x, y, 22, 22);
    this.type = 'powerup';
    this.powerType = powerType;
    this.lifetime = 10000;
    this.bobOffset = 0;
  }

  update(dt) {
    this.lifetime -= dt;
    this.bobOffset = Math.sin(Date.now() / 300) * 3;
    if (this.lifetime <= 0) this.active = false;
  }

  render(ctx) {
    ctx.save();
    const blink = this.lifetime < 3000 && Math.floor(Date.now() / 200) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.3;

    const colors = {
      speed: CONFIG.COLORS.gold,
      shield: CONFIG.COLORS.inkBlue,
      fire: CONFIG.COLORS.vermilion,
      clear: CONFIG.COLORS.inkBlack,
      heal: '#e8a0a0',
    };
    const labels = { speed: '速', shield: '盾', fire: '火', clear: '清', heal: '回' };
    const c = colors[this.powerType] || CONFIG.COLORS.gold;

    ctx.translate(this.x, this.y + this.bobOffset);
    ctx.strokeStyle = c;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = c;
    ctx.globalAlpha = blink ? 0.3 : 0.6;
    ctx.fill();
    ctx.globalAlpha = blink ? 0.3 : 1;
    ctx.fillStyle = CONFIG.COLORS.paperWhite;
    ctx.font = 'bold 14px "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[this.powerType] || '?', 0, 0);
    ctx.restore();
  }
}
