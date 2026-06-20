// ==================== 碰撞检测工具 ====================
import { MAP, PLAYER_RADIUS } from '../config/config.js';

// 检查玩家在指定位置是否会与障碍物碰撞
export function checkCollisionAt(x, z, obstacles) {
    for (const obs of obstacles) {
        const dx = Math.abs(x - obs.mesh.position.x);
        const dz = Math.abs(z - obs.mesh.position.z);
        if (dx < obs.halfWidth + PLAYER_RADIUS && dz < obs.halfDepth + PLAYER_RADIUS) {
            return true;
        }
    }
    return false;
}

// 检查位置是否在障碍物/坡道内部（用于敌人生成位置验证）
export function isPosInsideObstacle(pos, obstacles, ramps) {
    for (const obs of obstacles) {
        const dx = Math.abs(pos.x - obs.mesh.position.x);
        const dz = Math.abs(pos.z - obs.mesh.position.z);
        if (dx < obs.halfWidth + 0.5 && dz < obs.halfDepth + 0.5) return true;
    }
    for (const ramp of ramps) {
        const dx = Math.abs(pos.x - ramp.pos.x);
        const dz = Math.abs(pos.z - ramp.pos.z);
        if (dx < ramp.width / 2 + 0.5 && dz < ramp.width * 0.75 + 0.5) return true;
    }
    return false;
}
