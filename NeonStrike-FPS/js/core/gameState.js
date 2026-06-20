// ==================== 游戏状态管理 ====================
import * as THREE from 'three';
import { CONFIG } from '../config/config.js';

export function createGameState() {
    return {
        running: false,
        mode: 'single',
        health: 100,
        maxHealth: 100,
        shield: 50,
        maxShield: 50,
        score: 0,
        kills: 0,
        enemyIndex: 0,
        enemiesKilled: 0,
        isSpawning: false,
        isSprinting: false,
        canJump: true,
        velocity: new THREE.Vector3(),
        shootCooldown: 0,
        enemies: [],
        particles: [],
        pickups: [],
        decals: [],
        lastDamageTime: 0,
        frameCount: 0,
        ammo: CONFIG.magazineSize,
        isReloading: false,
        reloadTimer: 0,
    };
}
