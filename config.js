// ===== 全局配置常量 =====
const CONFIG = {
  // 画布
  CANVAS_WIDTH: 900,
  CANVAS_HEIGHT: 600,

  // 网格（用于地图）
  GRID_SIZE: 50,
  GRID_COLS: 18,
  GRID_ROWS: 12,

  // 玩家
  PLAYER_SPEED: 3,
  PLAYER_HP: 4,          // ★ 出生自带护盾 = 4 颗墨水（按命中消耗）
  PLAYER_FIRE_RATE: 300,
  PLAYER_BULLET_SPEED: 6,

  // 敌人
  ENEMY_SPEED: 1.5,
  ENEMY_HP: 3,
  ENEMY_FIRE_RATE: 2000,
  ENEMY_BULLET_SPEED: 4,
  ENEMY_MAX_COUNT: 6,

  // Boss
  BOSS_HP: 50,
  BOSS_SPEED: 1.3,
  BOSS_FIRE_RATE: 800,
  BOSS_INTERVAL: 3,        // ★ 每 3 关一个 Boss
  TOTAL_LEVELS: 12,        // ★ 共 12 关 = 4 个 Boss（第 3/6/9/12 关）

  // ★ Boss 关卡数据：4 个墨将，按 bossIndex（0-3）强度递增
  // hpMul/atkMul/spdMul 为强度倍率，随 Boss 顺序提升
  BOSS_LEVELS: [
    { name: '墨将·玄甲', hint: 'Boss会散射炮弹，注意走位！',   color: '#2c3e6b', accent: '#6a8bd6', skill: 'scatter',  hpMul: 1.0, atkMul: 1.0, spdMul: 1.0 },
    { name: '墨将·白虎', hint: '追踪弹可用炮弹击落！',           color: '#c0c0c0', accent: '#e8e8e8', skill: 'tracking', hpMul: 1.3, atkMul: 1.2, spdMul: 1.15 },
    { name: '墨将·朱雀', hint: '半血时Boss会瞬移，远离墨环！', color: '#c44b4b', accent: '#e8806a', skill: 'teleport', hpMul: 1.6, atkMul: 1.35, spdMul: 1.3 },
    { name: '墨将·青龙', hint: '先打碎场上的阵眼，再攻击Boss！', color: '#3a7d5a', accent: '#6abf8a', skill: 'arrayEye', hpMul: 2.0, atkMul: 1.5, spdMul: 1.45 },
  ],

  // ★ 玩家坦克皮肤：金甲默认 + 4 神兽（击败对应 Boss 通关解锁）
  // unlockBoss = -1 表示默认拥有；0-3 对应 BOSS_LEVELS 索引
  SKINS: [
    { id: 'gold',    name: '金甲',   desc: '初心之甲',         main: '#d4a843', light: '#e8c878', dark: '#b8860b', accent: '#1a1a2e', pattern: 'none',    unlockBoss: -1 },
    { id: 'xuanwu',  name: '玄武',   desc: '击败墨将·玄甲解锁', main: '#2a2a3e', light: '#4a4a5e', dark: '#15151f', accent: '#d4a843', pattern: 'turtle',  unlockBoss: 0  },
    { id: 'baihu',   name: '白虎',   desc: '击败墨将·白虎解锁', main: '#d2d2dc', light: '#f0f0f8', dark: '#9a9aa8', accent: '#1a1a2e', pattern: 'tiger',   unlockBoss: 1  },
    { id: 'zhuque',  name: '朱雀',   desc: '击败墨将·朱雀解锁', main: '#c44b4b', light: '#e8806a', dark: '#7a2a2a', accent: '#d4a843', pattern: 'bird',    unlockBoss: 2  },
    { id: 'qinglong',name: '青龙',   desc: '击败墨将·青龙解锁', main: '#3a7d5a', light: '#6abf8a', dark: '#1f4d2f', accent: '#d4a843', pattern: 'dragon',  unlockBoss: 3  },
  ],

  // 障碍物
  WALL_HP: 2,

  // 子弹反弹
  BULLET_BOUNCE_MAX: 1,

  // 道具
  POWERUP_DROP_RATE: 0.25,
  POWERUP_DURATION: 8000,
  POWERUP_TYPES: ['shield', 'speed', 'fire', 'clear', 'heal'],
  POWERUP_WEIGHTS: [0.35, 0.35, 0.1, 0.1, 0.1],

  // 屏幕震动
  SHAKE_DURATION: 200,
  SHAKE_AMOUNT_EXPLOSION: 8,
  SHAKE_AMOUNT_HIT: 5,

  // 关卡（总关数见 BOSS 区域的 TOTAL_LEVELS）

  // 背景
  BG_IMAGE: 'bg.jpg',

  // 背景音乐
  BGM_FILE: '相思miss you.mp3',
  BGM_VOLUME: 0.15,

  // 颜色
  COLORS: {
    inkBlack: '#1a1a2e',
    paperWhite: '#f0ead6',
    inkGray: '#8b8b8b',
    gold: '#d4a843',
    vermilion: '#c44b4b',
    inkBlue: '#2c3e6b',
    feibai: 'rgba(60, 60, 70, 0.4)',
    trackInk: 'rgba(30, 30, 40, 0.3)',
  },
};

// 游戏状态枚举
const GAME_STATE = {
  BOOT: 'BOOT',
  MENU: 'MENU',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  RESULT: 'RESULT',
};
