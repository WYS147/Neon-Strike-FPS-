// ==================== 地形高度系统（坡道/平台高度计算） ====================
import * as THREE from 'three';

// 获取指定坐标的地面高度（考虑坡道和平台）
export function getGroundHeightAt(x, z, ramps, platforms) {
    let groundY = 0;

    // 检查坡道
    for (const ramp of ramps) {
        const dx = Math.abs(x - ramp.pos.x);
        if (dx > ramp.width / 2) continue;

        const dz = z - ramp.pos.z;
        const halfLen = ramp.rampLength / 2;
        if (Math.abs(dz) > halfLen) continue;

        // 坡道倾斜角度
        const angle = Math.atan2(ramp.height, ramp.rampLength);
        // z从-半长到+半长，高度从0到height
        let t;
        if (ramp.rotY === 0) {
            t = (dz + halfLen) / ramp.rampLength;  // 0到1
        } else {
            t = (-dz + halfLen) / ramp.rampLength; // 反向
        }
        t = Math.max(0, Math.min(1, t));
        const rampY = t * ramp.height;
        if (rampY > groundY) groundY = rampY;
    }

    // 检查平台
    for (const plat of platforms) {
        const dx = Math.abs(x - plat.pos.x);
        const dz = Math.abs(z - plat.pos.z);
        if (dx < plat.halfWidth && dz < plat.halfDepth) {
            if (plat.topY > groundY) groundY = plat.topY;
        }
    }

    return groundY;
}
