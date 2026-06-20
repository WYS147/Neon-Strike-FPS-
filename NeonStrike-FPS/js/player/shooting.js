// ==================== 射击系统（含后坐力压枪 + 穿墙修复 + 命中检测） ====================
import * as THREE from 'three';
import { CONFIG } from '../config/config.js';

const _shootDir = new THREE.Vector3();
const _recoilSpread = new THREE.Vector3();

let recoilRecovery = 0;
let recoilKick = 0;

export function getRecoilState() {
    return { recoilRecovery, recoilKick };
}

export function resetRecoil() {
    recoilRecovery = 0;
    recoilKick = 0;
}

export function updateRecoil(delta) {
    if (recoilRecovery > 0) {
        recoilRecovery -= delta;
        const recoverRate = 0.06;
        recoilKick = Math.max(0, recoilKick - recoverRate);
    } else {
        recoilKick = Math.max(0, recoilKick - 0.1 * delta);
    }
}

export function shoot(camera, gameState, scene, enemies, particlePool, createMuzzleFlash, createImpactEffect, takeDamageCallback) {
    if (gameState.shootCooldown > 0) return;
    if (gameState.isReloading) return;

    if (gameState.ammo <= 0) {
        return 'reload';
    }

    gameState.ammo--;
    gameState.shootCooldown = CONFIG.fireRate;
    recoilRecovery = 0.15;

    // 更新弹药UI
    const ammoEl = document.getElementById('ammo');
    ammoEl.textContent = `${gameState.ammo} / ${CONFIG.magazineSize}`;
    if (gameState.ammo <= 5) ammoEl.classList.add('low');
    else ammoEl.classList.remove('low');

    if (gameState.ammo === 0) return 'reload';

    createMuzzleFlash();

    const icon = document.getElementById('weapon-icon');
    icon.classList.add('firing');
    setTimeout(() => icon.classList.remove('firing'), 60);

    // 后坐力：视角上抬
    recoilKick += 0.012;
    recoilKick = Math.min(recoilKick, 0.08);

    // 获取pitch/yaw（从外部传入或从camera提取）
    const euler = new THREE.Euler().setFromQuaternion(camera.quaternion, 'YXZ');
    const pitch = euler.x + 0.012;
    const yaw = euler.y + (Math.random() - 0.5) * 0.008;
    camera.quaternion.setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));

    // 弹道散布
    const spreadBase = 0.003;
    const spreadRecoil = recoilKick * 0.5;
    const totalSpread = spreadBase + spreadRecoil;

    _shootDir.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    _recoilSpread.set(
        (Math.random() - 0.5) * totalSpread * 2,
        (Math.random() - 0.5) * totalSpread * 2,
        0
    );
    _shootDir.add(_recoilSpread).normalize();

    const raycaster = new THREE.Raycaster();
    raycaster.set(camera.position, _shootDir);
    raycaster.far = 500;

    // 收集所有可命中物体
    const allTargets = [];
    for (const e of enemies) {
        if (e.state !== 'dead') {
            e.headHitbox.userData.targetType = 'enemy';
            e.torsoHitbox.userData.targetType = 'enemy';
            allTargets.push(e.headHitbox, e.torsoHitbox);
        }
    }

    // 收集环境物体
    scene.traverse(obj => {
        if (obj.name === 'wall' || obj.name === 'obstacle' || obj.name === 'ground' ||
            obj.name === 'ramp' || obj.name === 'platform') {
            obj.userData.targetType = 'env';
            allTargets.push(obj);
        }
    });

    const hits = raycaster.intersectObjects(allTargets, false);

    if (hits.length > 0) {
        const hit = hits[0];
        const targetType = hit.object.userData.targetType;

        if (targetType === 'enemy') {
            const enemy = hit.object.userData.enemyRef;
            const partType = hit.object.userData.partType;
            const killed = enemy.takeDamage(CONFIG.bulletDamage, partType);
            const isHeadshot = partType === 'head';

            if (killed) {
                enemy.die(isHeadshot);
            }

            // 命中粒子
            createImpactEffect(hit.point, hit.face ? hit.face.normal : null);

            // 触发敌人躲避
            if (!killed) {
                enemy.tryDodge(_shootDir);
            }
        } else if (targetType === 'env') {
            createImpactEffect(hit.point, hit.face ? hit.face.normal : null);
        }
    }

    return null;
}

// 导出recoil状态供主循环更新pitch/yaw
export { recoilKick };
