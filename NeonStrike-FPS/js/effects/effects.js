// ==================== 特效系统（粒子、弹痕、爆炸、枪口火焰、攻击特效） ====================
import * as THREE from 'three';
import { PERFORMANCE } from '../config/config.js';

// === 粒子系统 ===
export class Particle {
    constructor(scene) {
        this.active = false;
        this.mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.05, 4, 3),
            new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true })
        );
        this.mesh.visible = false;
        scene.add(this.mesh);
        this.velocity = new THREE.Vector3();
    }

    spawn(position, velocity, color, size, life, type) {
        this.active = true;
        this.life = life;
        this.maxLife = life;
        this.type = type;
        this.mesh.visible = true;
        this.mesh.position.copy(position);
        this.velocity.copy(velocity);
        this.mesh.material.color.setHex(color);
        this.mesh.material.opacity = 1;
        this.mesh.scale.setScalar(size / 0.05);
        this.mesh.geometry = (type === 'smoke') ? smokeGeo : sparkGeo;
    }

    update(delta) {
        if (!this.active) return;
        this.life -= delta;
        if (this.life <= 0) {
            this.active = false;
            this.mesh.visible = false;
            return;
        }
        const t = this.life / this.maxLife;
        this.mesh.position.addScaledVector(this.velocity, delta);

        if (this.type !== 'smoke') {
            this.velocity.y -= 15 * delta;
        } else {
            this.velocity.y += 2 * delta;
            this.mesh.scale.multiplyScalar(1 + delta * 1.5);
        }
        this.mesh.material.opacity = t;
    }
}

const sparkGeo = new THREE.SphereGeometry(0.05, 4, 3);
const smokeGeo = new THREE.PlaneGeometry(0.4, 0.4);

export function createParticlePool(scene) {
    const pool = [];
    for (let i = 0; i < PERFORMANCE.particleLimit; i++) {
        pool.push(new Particle(scene));
    }
    return pool;
}

export function spawnParticle(pool, position, velocity, color, size, life, type) {
    for (const p of pool) {
        if (!p.active) {
            p.spawn(position, velocity, color, size, life, type);
            return;
        }
    }
}

// === 枪口火焰 ===
export function createMuzzleFlash(camera, pool) {
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const flashPos = camera.position.clone().add(forward.multiplyScalar(1));

    const flashLight = new THREE.PointLight(0xffaa33, 4, 5);
    flashLight.position.copy(flashPos);
    camera.getScene?.()?.add(flashLight);
    // 通过参数传入scene
    if (window._scene) window._scene.add(flashLight);

    for (let i = 0; i < 6; i++) {
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 5,
            (Math.random() - 0.5) * 5,
            (Math.random() - 0.5) * 5
        ).addScaledVector(forward, 2.5);
        const colors = [0xffaa00, 0xff5500, 0xffdd44];
        spawnParticle(pool, flashPos, vel, colors[Math.floor(Math.random() * 3)],
            0.03 + Math.random() * 0.03, 0.1 + Math.random() * 0.1, 'spark');
    }

    setTimeout(() => {
        if (window._scene) window._scene.remove(flashLight);
    }, 50);
}

// === 弹痕效果 ===
export function createImpactEffect(position, normal, pool, decalPool) {
    for (let i = 0; i < 8; i++) {
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 6 + (normal ? normal.x * 2 : 0),
            Math.random() * 4 + 1,
            (Math.random() - 0.5) * 6 + (normal ? normal.z * 2 : 0)
        );
        spawnParticle(pool, position, vel,
            [0xffaa00, 0xff4400, 0xffff88][Math.floor(Math.random() * 3)],
            0.02 + Math.random() * 0.02, 0.25 + Math.random() * 0.2, 'spark');
    }

    let decal = decalPool.find(d => !d.active);
    if (!decal && decalPool.length < PERFORMANCE.decalLimit) {
        decal = {
            mesh: new THREE.Mesh(
                new THREE.CircleGeometry(0.06, 6),
                new THREE.MeshBasicMaterial({ color: 0x111111, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
            ),
            active: false,
        };
        if (window._scene) window._scene.add(decal.mesh);
        decalPool.push(decal);
    }
    if (decal) {
        decal.active = true;
        decal.mesh.visible = true;
        decal.mesh.position.copy(position);
        if (normal) {
            decal.mesh.position.addScaledVector(normal, 0.01);
            decal.mesh.lookAt(position.clone().add(normal));
        }
        decal.mesh.material.opacity = 0.5;
        const d = decal;
        setTimeout(() => { d.active = false; d.mesh.visible = false; }, 8000);
    }
}

// === 爆炸效果 ===
export function createExplosion(position, baseColor, pool) {
    for (let i = 0; i < 20; i++) {
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 12,
            Math.random() * 8 + 2,
            (Math.random() - 0.5) * 12
        );
        spawnParticle(pool, position, vel,
            [baseColor, 0xff8800, 0xffff00][Math.floor(Math.random() * 3)],
            0.04 + Math.random() * 0.06, 0.4 + Math.random() * 0.5, 'spark');
    }
    for (let i = 0; i < 4; i++) {
        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 2, 1 + Math.random(),
            (Math.random() - 0.5) * 2
        );
        spawnParticle(pool, position, vel, 0x444444, 0.3, 0.8 + Math.random() * 0.5, 'smoke');
    }

    const expLight = new THREE.PointLight(baseColor, 6, 15);
    expLight.position.copy(position);
    if (window._scene) window._scene.add(expLight);
    let intensity = 6;
    const fadeInterval = setInterval(() => {
        intensity *= 0.75;
        expLight.intensity = intensity;
        if (intensity < 0.1) {
            clearInterval(fadeInterval);
            if (window._scene) window._scene.remove(expLight);
        }
    }, 50);
}

// === 攻击挥击特效 ===
export function createAttackEffect(fromPos, toPos, pool) {
    const dist = fromPos.distanceTo(toPos);
    const steps = Math.min(8, Math.max(4, Math.floor(dist * 2)));

    for (let i = 0; i < steps; i++) {
        const t = i / steps;
        const p = fromPos.clone().lerp(toPos, t);
        p.y += Math.sin(t * Math.PI) * 0.5;
        p.x += (Math.random() - 0.5) * 0.3;
        p.z += (Math.random() - 0.5) * 0.3;

        const vel = new THREE.Vector3(
            (Math.random() - 0.5) * 2,
            Math.random() * 1,
            (Math.random() - 0.5) * 2
        );
        spawnParticle(pool, p, vel, 0xff2244, 0.15 + Math.random() * 0.1, 0.3, 'spark');
    }
}

// === 屏幕震动 ===
export function screenShake() {
    const container = document.getElementById('game-container');
    container.classList.add('shake-active');
    setTimeout(() => container.classList.remove('shake-active'), 100);
}
