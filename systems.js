// ===== 碰撞检测系统 =====
const CollisionSystem = {
  checkAABB(a, b) {
    const ba = a.getBounds();
    const bb = b.getBounds();
    return (
      ba.x < bb.x + bb.width &&
      ba.x + ba.width > bb.x &&
      ba.y < bb.y + bb.height &&
      ba.y + ba.height > bb.y
    );
  },

  update(game) {
    const { bullets, enemies, obstacles, player, powerups, allies, boss, arrayEyes } = game;

    // 子弹 vs 实体
    for (const bullet of bullets) {
      if (!bullet.active) continue;

      // 玩家/友方子弹 → 敌人
      if (bullet.owner === 'player' || bullet.owner === 'ally') {
        for (const enemy of enemies) {
          if (!enemy.active) continue;
          if (this.checkAABB(bullet, enemy)) {
            bullet.active = false;
            enemy.takeDamage(game);
            game.particles.emit(bullet.x, bullet.y, 5, () => ({
              vx: (Math.random() - 0.5) * 2,
              vy: (Math.random() - 0.5) * 2,
              life: 400, size: 3 + Math.random() * 4,
              color: CONFIG.COLORS.inkBlack, spread: 'ink',
            }));
            break;
          }
        }

        // ★ 玩家/友方子弹 → Boss
        if (bullet.active && boss && boss.active && this.checkAABB(bullet, boss)) {
          bullet.active = false;
          boss.takeDamage(game);
          game.particles.emit(bullet.x, bullet.y, 5, () => ({
            vx: (Math.random() - 0.5) * 2.5,
            vy: (Math.random() - 0.5) * 2.5,
            life: 400, size: 3 + Math.random() * 4,
            color: CONFIG.COLORS.gold, spread: 'ink',
          }));
        }

        // ★ 玩家/友方子弹 → 阵眼（青龙关）
        if (bullet.active && arrayEyes) {
          for (const eye of arrayEyes) {
            if (!eye.active) continue;
            if (this.checkAABB(bullet, eye)) {
              bullet.active = false;
              eye.takeDamage(game);
              game.particles.emit(bullet.x, bullet.y, 5, () => ({
                vx: (Math.random() - 0.5) * 2,
                vy: (Math.random() - 0.5) * 2,
                life: 400, size: 3 + Math.random() * 4,
                color: CONFIG.COLORS.inkBlack, spread: 'ink',
              }));
              break;
            }
          }
        }

        // ★ 玩家/友方子弹 → 击落 Boss 追踪弹（白虎关）
        if (bullet.active) {
          for (const b2 of bullets) {
            if (!b2.active || b2 === bullet) continue;
            if (!b2.homing) continue;
            if (b2.owner !== 'boss') continue;
            if (this.checkAABB(bullet, b2)) {
              bullet.active = false;
              b2.active = false;
              game.particles.emit(b2.x, b2.y, 8, () => ({
                vx: (Math.random() - 0.5) * 4,
                vy: (Math.random() - 0.5) * 4,
                life: 500, size: 3 + Math.random() * 4,
                color: b2.color, spread: 'ink',
              }));
              break;
            }
          }
        }
      }

      // 敌方子弹 → 玩家
      if (bullet.owner === 'enemy' || bullet.owner === 'boss') {
        if (player && player.active && this.checkAABB(bullet, player)) {
          bullet.active = false;
          player.hit(game);
          continue;
        }
        // 敌方子弹 → 友方坦克
        if (allies) {
          for (const ally of allies) {
            if (!ally.active) continue;
            if (this.checkAABB(bullet, ally)) {
              bullet.active = false;
              ally.takeDamage(game);
              game.particles.emit(bullet.x, bullet.y, 5, () => ({
                vx: (Math.random() - 0.5) * 2,
                vy: (Math.random() - 0.5) * 2,
                life: 400, size: 3 + Math.random() * 4,
                color: CONFIG.COLORS.inkBlack, spread: 'ink',
              }));
              break;
            }
          }
        }
      }

      // ★ 所有子弹 → 障碍物（反弹，不摧毁）
      if (bullet.active) {
        for (const obs of obstacles) {
          if (!obs.active) continue;
          if (this.checkAABB(bullet, obs)) {
            bullet.bounce(obs);
            break;
          }
        }
      }
    }

    // 玩家 vs 道具
    if (player && player.active) {
      for (const pu of powerups) {
        if (!pu.active) continue;
        if (this.checkAABB(player, pu)) {
          pu.active = false;
          game.audio.playPowerup();
          if (pu.powerType === 'clear') {
            game.bullets.forEach(b => {
              if (b.owner === 'enemy' || b.owner === 'boss') b.active = false;
            });
            game.particles.emit(player.x, player.y, 40, () => ({
              vx: (Math.random() - 0.5) * 8,
              vy: (Math.random() - 0.5) * 8,
              life: 800, size: 5 + Math.random() * 8,
              color: CONFIG.COLORS.inkBlack, spread: 'ink',
            }));
          } else {
            player.applyPowerup(pu.powerType);
          }
        }
      }
    }

    // 坦克 vs 障碍物（阻挡，不穿过）
    const tanks = [player, ...(enemies || []), ...(allies || []), ...(game.boss && game.boss.active ? [game.boss] : [])];
    for (const tank of tanks) {
      if (!tank || !tank.active) continue;
      for (const obs of obstacles) {
        if (!obs.active) continue;
        if (this.checkAABB(tank, obs)) {
          const dx = tank.x - obs.x;
          const dy = tank.y - obs.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const push = (tank.width + obs.width) / 2 - dist;
          if (push > 0) {
            tank.x += (dx / dist) * push;
            tank.y += (dy / dist) * push;
          }
        }
      }
    }

    // 玩家 vs 敌人（推开）
    if (player && player.active) {
      for (const enemy of enemies) {
        if (!enemy.active) continue;
        if (this.checkAABB(player, enemy)) {
          const dx = player.x - enemy.x;
          const dy = player.y - enemy.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const push = (player.width + enemy.width) / 2 - dist;
          if (push > 0) {
            player.x += (dx / dist) * push * 0.5;
            player.y += (dy / dist) * push * 0.5;
            enemy.x -= (dx / dist) * push * 0.5;
            enemy.y -= (dy / dist) * push * 0.5;
          }
        }
      }
    }
  },
};
