// ==================== 性能配置 ====================
export const PERFORMANCE = {
    maxPixelRatio: 1.5,
    shadowMapSize: 1024,
    particleLimit: 150,
    decalLimit: 20,
    enemyUpdateInterval: 1,
    hudUpdateInterval: 5,
    fogDensity: 0.015,
};

// ==================== 地图配置（白色明亮小型地图） ====================
export const MAP = {
    size: 50,
    wallHeight: 7,
    bound: 22,
    spawnMinDist: 8,
    spawnMaxDist: 20,
};

// ==================== 游戏配置 ====================
export const CONFIG = {
    playerSpeed: 12,
    sprintMultiplier: 1.8,
    jumpForce: 9,
    gravity: 25,
    enemySpeed: 3.2,
    enemyDamage: 10,
    enemyAttackRange: 2.5,
    enemyAttackRate: 1.2,
    bulletDamage: 25,
    fireRate: 0.12,
    // 敌人血量系统：每次生成1个敌人，血量递增（每个比上个多1/5）
    enemyBaseHealth: 100,
    enemyHealthGrowth: 0.2,
    enemyMaxCount: 30,
    enemySpawnDelay: 2.5,
    scorePerKill: 100,
    headshotMultiplier: 2.5,
    // 弹药系统
    magazineSize: 30,
    reloadTime: 1.5,
    // 敌人躲避
    enemyDodgeChance: 0.35,
    enemyDodgeSpeed: 7,
};

// 玩家眼高
export const PLAYER_EYE_HEIGHT = 1.7;
export const PLAYER_RADIUS = 0.35;

// 计算第n个敌人的血量（递增1/5）
export function getEnemyHealthForIndex(index) {
    return Math.round(CONFIG.enemyBaseHealth * Math.pow(1 + CONFIG.enemyHealthGrowth, index - 1));
}
