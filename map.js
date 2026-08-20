// ===== 关卡数据 =====
// 0=空地, 1=W字母墙, 2=Z字母墙, 3=Y字母墙, 4=基地砖墙
const LEVEL_GRID = [
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],  // 行 0
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],  // 行 1
  // W (cols 1-5, type=1) | Z (cols 7-11, type=2) | Y (cols 13-15, type=3)
  [0,1,0,0,0,1,0,2,2,2,2,2,0,3,0,3,0,0],  // 行 2: W顶/Z顶/Y两臂
  [0,1,0,0,0,1,0,0,0,0,2,0,0,3,0,3,0,0],  // 行 3: W/Z斜/Y两臂
  [0,1,0,1,0,1,0,0,0,2,0,0,0,0,3,0,0,0],  // 行 4: W内峰/Z斜/Y茎
  [0,0,1,0,1,0,0,0,2,0,0,0,0,0,3,0,0,0],  // 行 5: W内V/Z斜/Y茎
  [0,1,0,0,0,1,0,2,2,2,2,2,0,0,3,0,0,0],  // 行 6: W底/Z底/Y茎
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],  // 行 7: 空白分隔
  // ★ 中央砖墙基地（移至此处，底部留出口，下方有空间可走出）
  [0,0,0,0,0,4,4,4,0,0,0,0,0,0,0,0,0,0],  // 行 8: 基地顶墙
  [0,0,0,0,0,4,0,4,0,0,0,0,0,0,0,0,0,0],  // 行 9: 基地左右墙（中间是出生点）
  [0,0,0,0,0,4,0,4,0,0,0,0,0,0,0,0,0,0],  // 行 10: 基地底墙（中间留出口）
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],  // 行 11: 出口外的开阔地带
];

// ===== 地图管理 =====
class GameMap {
  constructor() {
    this.grid = [];
    this.obstacles = [];
    // ★ 玩家出生点：基地内部中心（受出生护盾保护）
    this.playerSpawn = { x: 325, y: 475 };  // 行9 col6 = 基地内部
    this.allySpawn = { x: 500, y: 475 };   // 友方在基地右侧开阔地
    this.enemySpawns = [];
  }

  load(levelNum) {
    this.grid = LEVEL_GRID.map(row => [...row]);
    this.obstacles = [];

    for (let row = 0; row < this.grid.length; row++) {
      for (let col = 0; col < this.grid[row].length; col++) {
        const cell = this.grid[row][col];
        if (cell > 0) {
          const x = col * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
          const y = row * CONFIG.GRID_SIZE + CONFIG.GRID_SIZE / 2;
          this.obstacles.push(new Obstacle(x, y, col, row, cell));
        }
      }
    }

    // ★ 敌方出生点池：分布在全图开阔行（顶/中/底），避开字母墙与基地
    const spawnPool = [
      { x: 75,  y: 75 },   // 左上
      { x: 450, y: 75 },   // 中上
      { x: 825, y: 75 },   // 右上
      { x: 75,  y: 375 },  // 左中（分隔行）
      { x: 225, y: 375 },  // 中左
      { x: 675, y: 375 },  // 中右
      { x: 825, y: 375 },  // 右中
      { x: 75,  y: 575 },  // 左下
      { x: 450, y: 575 },  // 中下
      { x: 825, y: 575 },  // 右下
    ];
    // ★ 每关打乱，取 4 个不同点，保证分布广且不重复
    const shuffled = [...spawnPool].sort(() => Math.random() - 0.5);
    this.enemySpawns = shuffled.slice(0, 4);

    // ★ 友方出生点：在剩余开阔点中选一个，远离玩家但不固定右下
    const remain = shuffled.slice(4);
    this.allySpawn = remain[Math.floor(Math.random() * remain.length)] || { x: 675, y: 375 };
  }

  render(ctx) {
    // 障碍物
    for (const obs of this.obstacles) {
      if (obs.active) obs.render(ctx);
    }
  }
}
