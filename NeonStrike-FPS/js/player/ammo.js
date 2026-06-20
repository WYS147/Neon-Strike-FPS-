// ==================== 弹药与换弹系统 ====================
import { CONFIG } from '../config/config.js';

export function startReload(gameState) {
    if (gameState.isReloading) return;
    if (gameState.ammo >= CONFIG.magazineSize) return;

    gameState.isReloading = true;
    gameState.reloadTimer = CONFIG.reloadTime;

    const ammoEl = document.getElementById('ammo');
    ammoEl.classList.add('reloading');
    ammoEl.classList.remove('low');
    ammoEl.textContent = 'RELOADING...';

    document.getElementById('reload-hint').classList.add('show');
    document.getElementById('weapon-icon').classList.add('reloading');
    document.getElementById('crosshair').classList.add('reloading');
}

export function finishReload(gameState) {
    gameState.isReloading = false;
    gameState.ammo = CONFIG.magazineSize;

    const ammoEl = document.getElementById('ammo');
    ammoEl.classList.remove('reloading');
    ammoEl.textContent = `${gameState.ammo} / ${CONFIG.magazineSize}`;

    document.getElementById('reload-hint').classList.remove('show');
    document.getElementById('weapon-icon').classList.remove('reloading');
    document.getElementById('crosshair').classList.remove('reloading');
}

export function updateReload(delta, gameState) {
    if (!gameState.isReloading) return;
    gameState.reloadTimer -= delta;
    if (gameState.reloadTimer <= 0) {
        finishReload(gameState);
    }
}
