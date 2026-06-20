// ==================== 掉落物系统（血包、护盾、加分、弹药） ====================
import * as THREE from 'three';

export function spawnPickup(position, scene, gameState) {
    const types = ['health', 'shield', 'score', 'ammo'];
    const type = types[Math.floor(Math.random() * types.length)];

    let color, emissive;
    switch (type) {
        case 'health': color = 0xff3366; emissive = 0xff2244; break;
        case 'shield': color = 0x3388ff; emissive = 0x2266dd; break;
        case 'score': color = 0xffd700; emissive = 0xddaa00; break;
        case 'ammo': color = 0x00ff88; emissive = 0x00cc66; break;
    }

    const pickupGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const mat = new THREE.MeshStandardMaterial({
        color, emissive, emissiveIntensity: 0.8, roughness: 0.2, metalness: 0.8,
    });
    const mesh = new THREE.Mesh(pickupGeo, mat);
    const light = new THREE.PointLight(color, 0.8, 4);
    mesh.add(light);

    mesh.position.copy(position);
    mesh.position.y = 0.6;

    scene.add(mesh);
    gameState.pickups.push({ mesh, type, light, lifetime: 15 });
}

export function updatePickups(delta, playerPos, scene, gameState, spawnParticle, particlePool) {
    for (let i = gameState.pickups.length - 1; i >= 0; i--) {
        const pickup = gameState.pickups[i];
        pickup.lifetime -= delta;

        pickup.mesh.rotation.y += delta * 2;
        pickup.mesh.position.y = 0.6 + Math.sin(performance.now() * 0.002 + i) * 0.15;

        if (pickup.lifetime < 3) {
            pickup.mesh.material.opacity = Math.sin(performance.now() * 0.01) > 0 ? 1 : 0.3;
            pickup.mesh.material.transparent = true;
        }

        const dist = pickup.mesh.position.distanceTo(playerPos);
        if (dist < 1.5) {
            collectPickup(pickup, gameState, spawnParticle, particlePool);
            scene.remove(pickup.mesh);
            pickup.mesh.material.dispose();
            gameState.pickups.splice(i, 1);
            continue;
        }

        if (pickup.lifetime <= 0) {
            scene.remove(pickup.mesh);
            pickup.mesh.material.dispose();
            gameState.pickups.splice(i, 1);
        }
    }
}

function collectPickup(pickup, gameState, spawnParticle, particlePool) {
    const toast = document.getElementById('pickup-toast');
    switch (pickup.type) {
        case 'health':
            gameState.health = Math.min(gameState.maxHealth, gameState.health + 30);
            toast.textContent = '+30 HP';
            break;
        case 'shield':
            gameState.shield = Math.min(gameState.maxShield, gameState.shield + 25);
            toast.textContent = '+25 Shield';
            break;
        case 'score':
            gameState.score += 200;
            toast.textContent = '+200 Score';
            break;
        case 'ammo':
            gameState.ammo = 30; // CONFIG.magazineSize
            toast.textContent = 'AMMO FULL';
            break;
    }
    toast.style.opacity = '1';
    setTimeout(() => toast.style.opacity = '0', 1200);

    const col = pickup.type === 'health' ? 0xff3366 :
                pickup.type === 'shield' ? 0x3388ff :
                pickup.type === 'ammo' ? 0x00ff88 : 0xffd700;
    for (let i = 0; i < 8; i++) {
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 4, Math.random() * 3 + 1,
            (Math.random() - 0.5) * 4
        );
        spawnParticle(particlePool, pickup.mesh.position, vel, col, 0.04, 0.4, 'spark');
    }
}
