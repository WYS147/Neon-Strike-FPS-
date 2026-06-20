// ==================== UI管理（HUD、击杀提示、伤害指示、敌人方向指示器） ====================
import * as THREE from 'three';
import { CONFIG, PERFORMANCE } from '../config/config.js';

export function updateHUD(gameState) {
    document.getElementById('health-bar').style.width = `${(gameState.health / gameState.maxHealth) * 100}%`;
    document.getElementById('health-val').textContent = Math.ceil(gameState.health);
    document.getElementById('shield-bar').style.width = `${(gameState.shield / gameState.maxShield) * 100}%`;
    document.getElementById('shield-val').textContent = Math.ceil(gameState.shield);
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('enemies-left').textContent = `Targets: ${gameState.enemies.filter(e => e.state !== 'dead').length}`;
    document.getElementById('wave-info').textContent = `Enemy: ${gameState.enemyIndex} / ${CONFIG.enemyMaxCount}`;

    if (!gameState.isReloading) {
        const ammoEl = document.getElementById('ammo');
        ammoEl.textContent = `${gameState.ammo} / ${CONFIG.magazineSize}`;
        if (gameState.ammo <= 5) ammoEl.classList.add('low');
        else ammoEl.classList.remove('low');
    }
}

export function addScore(points, isHeadshot, gameState) {
    gameState.score += points;
    const scoreEl = document.getElementById('score');
    scoreEl.style.transform = 'scale(1.2)';
    scoreEl.style.color = isHeadshot ? '#ffd700' : '#00ffc8';
    setTimeout(() => {
        scoreEl.style.transform = 'scale(1)';
        scoreEl.style.color = '#00cc88';
    }, 150);
}

export function showKillFeed(isHeadshot) {
    const feed = document.getElementById('kill-feed');
    const msg = document.createElement('div');
    msg.className = 'kill-msg';
    msg.textContent = isHeadshot ? 'Headshot Kill! +250' : 'Kill +100';
    feed.appendChild(msg);
    setTimeout(() => msg.remove(), 3000);
    while (feed.children.length > 4) feed.removeChild(feed.firstChild);
}

export function showDamageOverlay() {
    const overlay = document.getElementById('damage-overlay');
    overlay.classList.add('active');
    setTimeout(() => overlay.classList.remove('active'), 120);
}

export function showDamageDirection(attackerPos, camera) {
    const dir = new THREE.Vector3().subVectors(attackerPos, camera.position);
    dir.y = 0;
    dir.normalize();

    const camForward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    camForward.y = 0; camForward.normalize();

    const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
    camRight.y = 0; camRight.normalize();

    const dotF = dir.dot(camForward);
    const dotR = dir.dot(camRight);
    const angle = Math.atan2(dotR, dotF);

    const flash = document.createElement('div');
    flash.style.cssText = `
        position: fixed; top: 0; left: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 99;
        background: radial-gradient(circle at ${50 + Math.sin(angle) * 45}% ${50 - Math.cos(angle) * 30}%,
            rgba(255,30,30,0.5) 0%, rgba(255,30,30,0.15) 25%, transparent 50%);
        opacity: 0; transition: opacity 0.1s;
    `;
    document.body.appendChild(flash);
    requestAnimationFrame(() => { flash.style.opacity = '1'; });
    setTimeout(() => {
        flash.style.opacity = '0';
        setTimeout(() => flash.remove(), 200);
    }, 150);
}

// === 敌人方向指示器 ===
const _indicatorPos = new THREE.Vector3();
const _indicatorDir = new THREE.Vector3();
const _toEnemy = new THREE.Vector3();
const _cameraForward = new THREE.Vector3();
const _cameraRight = new THREE.Vector3();

export function createIndicatorPool() {
    const container = document.getElementById('enemy-indicators');
    const pool = [];
    const MAX = 20;
    for (let i = 0; i < MAX; i++) {
        const el = document.createElement('div');
        el.className = 'enemy-indicator';
        el.style.opacity = '0';
        el.innerHTML = `
            <svg viewBox="0 0 36 36" xmlns="http://www.w3.org/2000/svg">
                <path d="M18 4 L30 28 L18 22 L6 28 Z" fill="rgba(255,51,51,0.85)" stroke="#ffaaaa" stroke-width="1.5"/>
            </svg>
            <div class="dist-text"></div>
        `;
        container.appendChild(el);
        pool.push({ el, distText: el.querySelector('.dist-text'), svg: el.querySelector('svg'), active: false });
    }
    return pool;
}

export function updateEnemyIndicators(indicatorPool, enemies, camera) {
    _cameraForward.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    _cameraRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();

    const screenW = window.innerWidth;
    const screenH = window.innerHeight;
    const cx = screenW / 2;
    const cy = screenH / 2;
    const margin = 50;

    let activeIdx = 0;

    for (const enemy of enemies) {
        if (enemy.state === 'dead') continue;

        _indicatorPos.copy(enemy.group.position);
        _indicatorPos.y += 2.5;

        _toEnemy.subVectors(_indicatorPos, camera.position);
        const dist = _toEnemy.length();
        _toEnemy.normalize();

        const dotForward = _toEnemy.dot(_cameraForward);
        const projected = _indicatorPos.clone().project(camera);

        const inScreenX = projected.x >= -1 && projected.x <= 1;
        const inScreenY = projected.y >= -1 && projected.y <= 1;
        const inFront = dotForward > 0;

        if (inScreenX && inScreenY && inFront) continue;

        let screenX, screenY;

        if (inFront) {
            screenX = (projected.x * 0.5 + 0.5) * screenW;
            screenY = (-projected.y * 0.5 + 0.5) * screenH;
        } else {
            _indicatorDir.subVectors(_indicatorPos, camera.position);
            const rightComp = _indicatorDir.dot(_cameraRight);
            const upVec = new THREE.Vector3().crossVectors(_cameraRight, _cameraForward).normalize();
            const upComp = _indicatorDir.dot(upVec);
            const angle = Math.atan2(-upComp, rightComp);
            const halfW = screenW / 2 - margin;
            const halfH = screenH / 2 - margin;
            const tanAngle = Math.tan(angle);
            let ex, ey;
            if (Math.abs(tanAngle) < halfH / halfW) {
                ex = Math.sign(Math.cos(angle)) * halfW;
                ey = -ex * tanAngle;
                if (Math.abs(ey) > halfH) { ey = Math.sign(ey) * halfH; ex = -ey / tanAngle; }
            } else {
                ey = -Math.sign(Math.sin(angle)) * halfH;
                ex = -ey / tanAngle;
                if (Math.abs(ex) > halfW) { ex = Math.sign(ex) * halfW; ey = -ex * tanAngle; }
            }
            screenX = cx + ex;
            screenY = cy + ey;
        }

        screenX = Math.max(margin, Math.min(screenW - margin, screenX));
        screenY = Math.max(margin, Math.min(screenH - margin, screenY));

        if (activeIdx >= 20) break;
        const ind = indicatorPool[activeIdx];
        ind.active = true;
        ind.el.style.opacity = '1';
        ind.el.style.left = `${screenX}px`;
        ind.el.style.top = `${screenY}px`;

        if (!inFront) {
            _indicatorDir.subVectors(_indicatorPos, camera.position);
            const rightComp = _indicatorDir.dot(_cameraRight);
            const upVec = new THREE.Vector3().crossVectors(_cameraRight, _cameraForward).normalize();
            const upComp = _indicatorDir.dot(upVec);
            const angle = Math.atan2(rightComp, upComp) * 180 / Math.PI;
            ind.svg.style.transform = `rotate(${angle}deg)`;
        } else {
            const dx = screenX - cx;
            const dy = screenY - cy;
            const angle = Math.atan2(dx, -dy) * 180 / Math.PI;
            ind.svg.style.transform = `rotate(${angle}deg)`;
        }

        ind.distText.textContent = `${Math.round(dist)}m`;
        activeIdx++;
    }

    for (let i = activeIdx; i < 20; i++) {
        if (indicatorPool[i].active) {
            indicatorPool[i].active = false;
            indicatorPool[i].el.style.opacity = '0';
        }
    }
}
