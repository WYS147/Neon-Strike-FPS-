// ==================== 玩家移动系统（WASD + 跳跃 + 坡道/平台高度 + 压枪后坐力恢复） ====================
import * as THREE from 'three';
import { CONFIG, PLAYER_EYE_HEIGHT, PLAYER_RADIUS } from '../config/config.js';
import { MAP } from '../config/config.js';
import { checkCollisionAt } from '../utils/collision.js';
import { getGroundHeightAt } from '../utils/terrain.js';

const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

export function handleMovement(delta, camera, gameState, keys, obstacles, ramps, platforms, playerLight) {
    if (!gameState.running) return;

    const moveSpeed = CONFIG.playerSpeed * (gameState.isSprinting ? CONFIG.sprintMultiplier : 1);
    _moveDir.set(0, 0, 0);

    _forward.set(0, 0, -1).applyQuaternion(camera.quaternion);
    _forward.y = 0; _forward.normalize();
    _right.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _right.y = 0; _right.normalize();

    if (keys['KeyW'] || keys['ArrowUp']) _moveDir.add(_forward);
    if (keys['KeyS'] || keys['ArrowDown']) _moveDir.sub(_forward);
    if (keys['KeyA'] || keys['ArrowLeft']) _moveDir.sub(_right);
    if (keys['KeyD'] || keys['ArrowRight']) _moveDir.add(_right);

    if (_moveDir.lengthSq() > 0) {
        _moveDir.normalize();
        const moveDist = moveSpeed * delta;

        const newX = camera.position.x + _moveDir.x * moveDist;
        const newZ = camera.position.z + _moveDir.z * moveDist;

        let finalX = camera.position.x;
        let finalZ = camera.position.z;

        if (!checkCollisionAt(newX, camera.position.z, obstacles)) {
            finalX = Math.max(-MAP.bound, Math.min(MAP.bound, newX));
        }
        if (!checkCollisionAt(finalX, newZ, obstacles)) {
            finalZ = Math.max(-MAP.bound, Math.min(MAP.bound, newZ));
        }

        camera.position.x = finalX;
        camera.position.z = finalZ;
    }

    const groundHeight = getGroundHeightAt(camera.position.x, camera.position.z, ramps, platforms);
    const targetY = groundHeight + PLAYER_EYE_HEIGHT;

    if (gameState.canJump) {
        const currentY = camera.position.y;
        if (Math.abs(currentY - targetY) > 0.02) {
            if (Math.abs(currentY - targetY) < 1.5) {
                camera.position.y += (targetY - currentY) * Math.min(1, delta * 12);
            } else {
                camera.position.y = targetY;
            }
        }
    } else {
        gameState.velocity.y -= CONFIG.gravity * delta;
        camera.position.y += gameState.velocity.y * delta;

        if (camera.position.y <= targetY) {
            camera.position.y = targetY;
            gameState.velocity.y = 0;
            gameState.canJump = true;
        }
    }

    gameState.isSprinting = !!keys['ShiftLeft'] || !!keys['ShiftRight'];
    playerLight.position.copy(camera.position);

    if (gameState.shootCooldown > 0) gameState.shootCooldown -= delta;
}

export function jump(gameState) {
    if (gameState.canJump && gameState.running) {
        gameState.velocity.y = CONFIG.jumpForce;
        gameState.canJump = false;
    }
}
