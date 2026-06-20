// ==================== 游戏流程控制（开始、结束、重开） ====================
import * as THREE from 'three';
import { CONFIG } from '../config/config.js';

export function startGame(mode, gameState, camera, scene, particlePool, decalPool, indicatorPool, resetRecoil, spawnNextEnemy) {
    gameState.running = true;
    gameState.mode = mode;
    gameState.health = 100;
    gameState.shield = 50;
    gameState.score = 0;
    gameState.kills = 0;
    gameState.enemyIndex = 0;
    gameState.enemiesKilled = 0;
    gameState.isSpawning = false;
    gameState.velocity.set(0, 0, 0);
    gameState.canJump = true;
    gameState.frameCount = 0;
    gameState.ammo = CONFIG.magazineSize;
    gameState.isReloading = false;
    gameState.reloadTimer = 0;

    // 清理旧敌人
    for (const e of gameState.enemies) scene.remove(e.group);
    gameState.enemies = [];
    for (const p of particlePool) p.active = false;
    for (const d of decalPool) { d.active = false; d.mesh.visible = false; }
    for (const pk of gameState.pickups) { scene.remove(pk.mesh); pk.mesh.material.dispose(); }
    gameState.pickups = [];

    // 重置UI
    document.getElementById('ammo').classList.remove('reloading', 'low');
    document.getElementById('ammo').textContent = `${gameState.ammo} / ${CONFIG.magazineSize}`;
    document.getElementById('reload-hint').classList.remove('show');
    document.getElementById('weapon-icon').classList.remove('reloading');
    document.getElementById('crosshair').classList.remove('reloading');

    // 清空指示器
    for (const ind of indicatorPool) {
        ind.active = false;
        ind.el.style.opacity = '0';
    }

    camera.position.set(0, 1.7, 0);

    // 重置后坐力
    resetRecoil();

    // 清空按键状态
    for (const k in window._keys) delete window._keys[k];

    document.getElementById('start-screen').style.display = 'none';
    document.getElementById('game-over').style.display = 'none';

    setTimeout(() => spawnNextEnemy(), 2000);
}

export function gameOver(won, gameState, indicatorPool) {
    gameState.running = false;
    document.exitPointerLock();
    for (const ind of indicatorPool) {
        ind.active = false;
        ind.el.style.opacity = '0';
    }
    const goEl = document.getElementById('game-over');
    goEl.className = won ? 'win' : 'lose';
    goEl.querySelector('#go-title').textContent = won ? 'VICTORY!' : 'GAME OVER';
    goEl.querySelector('#final-stats').innerHTML = `
        Score: <strong style="color:#00cc88">${gameState.score}</strong><br>
        Kills: <strong>${gameState.kills}</strong><br>
        Enemies: <strong>${gameState.enemiesKilled} / ${CONFIG.enemyMaxCount}</strong>
    `;
    goEl.style.display = 'flex';
}
