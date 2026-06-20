// ==================== 敌人生成系统（每次1个，血量递增） ====================
import * as THREE from 'three';
import { CONFIG, MAP, getEnemyHealthForIndex } from '../config/config.js';
import { isPosInsideObstacle } from '../utils/collision.js';
import { Enemy } from './enemyAI.js';

const _spawnPos = new THREE.Vector3();

export function spawnNextEnemy(gameState, scene, obstacles, ramps, platforms, camera) {
    if (!gameState.running) return;
    if (gameState.enemyIndex >= CONFIG.enemyMaxCount) {
        gameOver(true);
        return;
    }

    gameState.enemyIndex++;
    gameState.isSpawning = true;
    const enemyIndex = gameState.enemyIndex;
    const enemyHealth = getEnemyHealthForIndex(enemyIndex);

    announceEnemy(enemyIndex, enemyHealth);

    setTimeout(() => {
        if (!gameState.running) { gameState.isSpawning = false; return; }

        let pos = new THREE.Vector3();
        let attempts = 0;
        let foundValid = false;

        while (attempts < 40 && !foundValid) {
            const angle = Math.random() * Math.PI * 2;
            const dist = MAP.spawnMinDist + Math.random() * (MAP.spawnMaxDist - MAP.spawnMinDist);
            pos.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
            attempts++;

            if (pos.distanceTo(camera.position) < MAP.spawnMinDist) continue;
            if (isPosInsideObstacle(pos, obstacles, ramps)) continue;
            foundValid = true;
        }

        pos.x = Math.max(-MAP.bound, Math.min(MAP.bound, pos.x));
        pos.z = Math.max(-MAP.bound, Math.min(MAP.bound, pos.z));
        pos.y = 0;

        const enemy = new Enemy(pos, enemyIndex, scene, obstacles, ramps, platforms);
        gameState.enemies.push(enemy);
        gameState.isSpawning = false;
    }, 800);
}

export function checkEnemyKilled(gameState, scene, obstacles, ramps, platforms, camera, gameOverFn) {
    const aliveEnemies = gameState.enemies.filter(e => e.state !== 'dead').length;
    if (aliveEnemies <= 0 && gameState.enemies.length > 0 && gameState.mode === 'single' && !gameState.isSpawning) {
        gameState.enemies = gameState.enemies.filter(e => e.state !== 'dead' || e.deathTimer > 0);

        if (gameState.enemiesKilled >= CONFIG.enemyMaxCount) {
            gameOverFn(true);
            return;
        }

        gameState.isSpawning = true;
        setTimeout(() => {
            if (gameState.running) spawnNextEnemy(gameState, scene, obstacles, ramps, platforms, camera);
        }, CONFIG.enemySpawnDelay * 1000);
    }
}

function announceEnemy(index, health) {
    const el = document.getElementById('wave-announce');
    el.querySelector('.wave-text').textContent = `— Enemy ${index} / ${CONFIG.enemyMaxCount} — HP ${health} —`;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 2000);
}
