// ==================== 敌人AI类（追击 + 智能绕墙 + 躲避 + 随机巡逻 + 排队 + 血量递增） ====================
import * as THREE from 'three';
import { CONFIG, MAP, getEnemyHealthForIndex } from '../config/config.js';
import { getGroundHeightAt } from '../utils/terrain.js';
import { createHumanoid } from './model.js';

export class Enemy {
    constructor(position, enemyIndex, scene, obstacles, ramps, platforms) {
        this.maxHealth = getEnemyHealthForIndex(enemyIndex);
        this.health = this.maxHealth;
        this.enemyIndex = enemyIndex;
        this.speed = CONFIG.enemySpeed * (0.9 + Math.random() * 0.2);
        this.lastAttack = 0;
        this.state = 'chase';
        this.deathTimer = 0;
        this.walkPhase = Math.random() * Math.PI * 2;
        this.attackAnim = 0;
        this.holdBack = false;

        // 躲避系统
        this.isDodging = false;
        this.dodgeTimer = 0;
        this.dodgeDir = new THREE.Vector3();
        this.dodgeCooldown = 0;
        this.dodgeChance = Math.min(0.55, CONFIG.enemyDodgeChance + (enemyIndex - 1) * 0.02);
        this.dodgeRange = 15;

        // 智能绕墙系统
        this.wallSlideDir = new THREE.Vector3();
        this.isWallSliding = false;
        this.wallSlideTimer = 0;
        this.wallSlideDuration = 0;
        this.lastWallNormal = new THREE.Vector3();
        this.repathTimer = 0;

        // 随机巡逻系统
        this.patrolDir = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
        this.patrolTimer = 0;
        this.patrolInterval = 1.5 + Math.random() * 2.0;
        this.patrolBlend = 0;

        // 场景引用
        this._scene = scene;
        this._obstacles = obstacles;
        this._ramps = ramps;
        this._platforms = platforms;

        const parts = createHumanoid();
        Object.assign(this, parts);

        this.group = this.root;
        this.group.position.copy(position);
        this.group.position.y = 0.36;
        scene.add(this.group);

        // 射击命中检测绑定到 hitbox
        this.headHitbox.userData.enemyRef = this;
        this.headHitbox.userData.partType = 'head';
        this.headHitbox.userData.targetType = 'enemy';
        this.torsoHitbox.userData.enemyRef = this;
        this.torsoHitbox.userData.partType = 'torso';
        this.torsoHitbox.userData.targetType = 'enemy';
    }

    tryDodge(bulletDir) {
        if (this.state === 'dead') return false;
        if (this.dodgeCooldown > 0 || this.isDodging) return false;
        const distToPlayer = this.group.position.distanceTo(camera.position);
        if (distToPlayer > this.dodgeRange) return false;
        if (Math.random() < this.dodgeChance) {
            this.isDodging = true;
            this.dodgeTimer = 0.4;
            this.dodgeCooldown = 1.5 + Math.random() * 1.0;
            const perp = new THREE.Vector3(-bulletDir.z, 0, bulletDir.x);
            if (Math.random() > 0.5) perp.negate();
            this.dodgeDir.copy(perp).normalize();
            return true;
        }
        return false;
    }

    checkMoveCollision(newPos) {
        if (Math.abs(newPos.x) >= MAP.bound || Math.abs(newPos.z) >= MAP.bound) {
            const nx = newPos.x >= MAP.bound ? -1 : (newPos.x <= -MAP.bound ? 1 : 0);
            const nz = newPos.z >= MAP.bound ? -1 : (newPos.z <= -MAP.bound ? 1 : 0);
            return { blocked: true, normal: new THREE.Vector3(nx, 0, nz).normalize() };
        }

        let closestObs = null;
        let closestDist = Infinity;
        for (const obs of this._obstacles) {
            const dx = newPos.x - obs.mesh.position.x;
            const dz = newPos.z - obs.mesh.position.z;
            const expandW = obs.halfWidth + 0.5;
            const expandD = obs.halfDepth + 0.5;
            if (Math.abs(dx) < expandW && Math.abs(dz) < expandD) {
                const penX = expandW - Math.abs(dx);
                const penZ = expandD - Math.abs(dz);
                const minPen = Math.min(penX, penZ);
                if (minPen < closestDist) {
                    closestDist = minPen;
                    closestObs = { obs, dx, dz, penX, penZ };
                }
            }
        }

        if (closestObs) {
            const { obs, dx, dz, penX, penZ } = closestObs;
            const normal = new THREE.Vector3();
            if (penX < penZ) {
                normal.set(dx > 0 ? 1 : -1, 0, 0);
                normal.z = dz > 0 ? 0.3 : -0.3;
            } else {
                normal.set(0, 0, dz > 0 ? 1 : -1);
                normal.x = dx > 0 ? 0.3 : -0.3;
            }
            normal.normalize();
            return { blocked: true, normal };
        }

        return { blocked: false, normal: null };
    }

    getWallSlideDir(wallNormal, dirToPlayer) {
        const tangent1 = new THREE.Vector3(-wallNormal.z, 0, wallNormal.x).normalize();
        const tangent2 = new THREE.Vector3(wallNormal.z, 0, -wallNormal.x).normalize();
        const dot1 = tangent1.dot(dirToPlayer);
        const dot2 = tangent2.dot(dirToPlayer);
        let slideDir = dot1 >= dot2 ? tangent1 : tangent2;
        const randomAngle = (Math.random() - 0.5) * 0.6;
        const cos = Math.cos(randomAngle);
        const sin = Math.sin(randomAngle);
        const rx = slideDir.x * cos - slideDir.z * sin;
        const rz = slideDir.x * sin + slideDir.z * cos;
        slideDir.set(rx, 0, rz).normalize();
        return slideDir;
    }

    update(delta, playerPos, gameState) {
        if (this.dodgeCooldown > 0) this.dodgeCooldown -= delta;

        if (this.state === 'dead') {
            this.deathTimer -= delta;
            const t = 1 - this.deathTimer / 2;
            this.group.rotation.x = Math.min(Math.PI / 2, t * Math.PI / 2);
            this.group.position.y = Math.max(0, 0.36 - t * 0.36);
            this.marker.visible = false;
            this.halo.visible = false;
            if (this.deathTimer < 0.5) {
                const fade = this.deathTimer / 0.5;
                this.group.scale.setScalar(fade);
            }
            if (this.deathTimer <= 0) {
                this.destroy(gameState);
                return false;
            }
            return true;
        }

        const dirToPlayer = new THREE.Vector3().subVectors(playerPos, this.group.position);
        dirToPlayer.y = 0;
        const distance = dirToPlayer.length();
        dirToPlayer.normalize();

        this.group.lookAt(playerPos.x, this.group.position.y, playerPos.z);
        const time = performance.now() * 0.001;

        // === 躲避状态 ===
        if (this.isDodging) {
            this.dodgeTimer -= delta;
            if (this.dodgeTimer <= 0) {
                this.isDodging = false;
            } else {
                const moveDir = this.dodgeDir.clone().multiplyScalar(CONFIG.enemyDodgeSpeed * delta);
                const newPos = this.group.position.clone().add(moveDir);
                const collision = this.checkMoveCollision(newPos);
                if (!collision.blocked) {
                    this.group.position.copy(newPos);
                } else {
                    const slideDir = this.getWallSlideDir(collision.normal, this.dodgeDir);
                    const slidePos = this.group.position.clone().add(slideDir.multiplyScalar(CONFIG.enemyDodgeSpeed * delta * 0.8));
                    if (!this.checkMoveCollision(slidePos).blocked) {
                        this.group.position.copy(slidePos);
                        this.dodgeDir.copy(slideDir);
                    } else {
                        const otherDir = slideDir.clone().negate();
                        const otherPos = this.group.position.clone().add(otherDir.multiplyScalar(CONFIG.enemyDodgeSpeed * delta * 0.8));
                        if (!this.checkMoveCollision(otherPos).blocked) {
                            this.group.position.copy(otherPos);
                            this.dodgeDir.copy(otherDir);
                        }
                    }
                }
                this.group.rotation.z = Math.sin((0.4 - this.dodgeTimer) * 15) * 0.3;
                this.legLU.rotation.x = 0.8; this.legRU.rotation.x = -0.8;
                this.armLU.rotation.x = -0.5; this.armRU.rotation.x = 0.5;
                this.hpBarFill.lookAt(camera.position);
                this.hpBarBg.lookAt(camera.position);
                this.hpBarFill.scale.x = Math.max(0, this.health / this.maxHealth);
                return true;
            }
        }

        this.group.rotation.z = 0;

        if (distance <= CONFIG.enemyAttackRange) {
            // === 攻击状态 ===
            this.state = 'attack';
            const now = performance.now() / 1000;
            if (now - this.lastAttack >= CONFIG.enemyAttackRate) {
                this.lastAttack = now;
                this.attack(gameState);
                this.attackAnim = 1.0;
            }
            const atkAnim = Math.sin(time * 8) * 0.5;
            this.armRU.rotation.x = -1.2 + atkAnim;
            this.armLU.rotation.x = 1.2 - atkAnim;
            if (this.attackAnim > 0) {
                this.attackAnim -= delta * 3;
                const lean = this.attackAnim * 0.4;
                this.torso.rotation.x = lean;
                this.headGroup.rotation.x = -lean * 0.5;
            } else {
                this.torso.rotation.x = 0;
                this.headGroup.rotation.x = 0;
            }
            const atkTerrainY = getGroundHeightAt(this.group.position.x, this.group.position.z, this._ramps, this._platforms);
            this.group.position.y = atkTerrainY + 0.36;
        } else {
            // === 追击 + 随机巡逻混合 ===
            this.state = 'chase';
            this.attackAnim = 0;
            this.torso.rotation.x = 0;
            this.headGroup.rotation.x = 0;

            // 排队机制
            let closerCount = 0;
            for (const other of gameState.enemies) {
                if (other === this || other.state === 'dead') continue;
                const otherDist = other.group.position.distanceTo(playerPos);
                if (otherDist < distance) closerCount++;
            }
            const shouldHoldBack = closerCount >= 2 && distance < 8;

            this.patrolTimer += delta;
            if (this.patrolTimer >= this.patrolInterval) {
                this.patrolTimer = 0;
                this.patrolInterval = 1.5 + Math.random() * 2.0;
                const randomAngle = Math.random() * Math.PI * 2;
                this.patrolDir.set(Math.cos(randomAngle), 0, Math.sin(randomAngle)).normalize();
            }

            const moveDir = new THREE.Vector3();

            // 绕墙状态持续
            if (this.isWallSliding) {
                this.wallSlideTimer += delta;
                this.repathTimer += delta;
                const directCheck = this.group.position.clone().add(dirToPlayer.clone().multiplyScalar(2.0));
                const directBlocked = this.checkMoveCollision(directCheck).blocked;
                if (!directBlocked || this.wallSlideTimer > this.wallSlideDuration) {
                    this.isWallSliding = false;
                }
                if (this.isWallSliding) {
                    moveDir.copy(this.wallSlideDir).multiplyScalar(0.7);
                    moveDir.addScaledVector(dirToPlayer, 0.3);
                    moveDir.normalize();
                    if (this.repathTimer > 0.3) {
                        this.repathTimer = 0;
                        const newSlide = this.getWallSlideDir(this.lastWallNormal, dirToPlayer);
                        this.wallSlideDir.lerp(newSlide, 0.5).normalize();
                    }
                }
            }

            if (!this.isWallSliding) {
                if (shouldHoldBack) {
                    if (distance < 5.5) {
                        moveDir.copy(dirToPlayer).multiplyScalar(-1);
                        moveDir.addScaledVector(this.patrolDir, 0.5);
                    } else {
                        moveDir.copy(this.patrolDir);
                    }
                    this.holdBack = true;
                } else {
                    const patrolWeight = Math.min(0.4, distance / 30);
                    const chaseWeight = 1 - patrolWeight;
                    moveDir.addScaledVector(dirToPlayer, chaseWeight);
                    moveDir.addScaledVector(this.patrolDir, patrolWeight);
                    this.holdBack = false;
                }
            }

            // 敌人间分离力
            const separation = new THREE.Vector3();
            let sepCount = 0;
            for (const other of gameState.enemies) {
                if (other === this || other.state === 'dead') continue;
                const dx = this.group.position.x - other.group.position.x;
                const dz = this.group.position.z - other.group.position.z;
                const distSq = dx * dx + dz * dz;
                if (distSq < 4.0 && distSq > 0.001) {
                    const dist = Math.sqrt(distSq);
                    separation.x += (dx / dist) * (1.0 - dist / 2.0);
                    separation.z += (dz / dist) * (1.0 - dist / 2.0);
                    sepCount++;
                }
            }
            if (sepCount > 0) moveDir.addScaledVector(separation, 0.8);

            const finalSpeed = this.holdBack ? this.speed * 0.5 : this.speed;
            moveDir.normalize().multiplyScalar(finalSpeed * delta);

            const newPos = this.group.position.clone().add(moveDir);
            const collision = this.checkMoveCollision(newPos);

            if (!collision.blocked) {
                this.group.position.copy(newPos);
                if (this.isWallSliding) {
                    this.wallSlideTimer += delta;
                    if (this.wallSlideTimer > this.wallSlideDuration) {
                        this.isWallSliding = false;
                    }
                }
            } else {
                // 智能绕墙
                this.lastWallNormal.copy(collision.normal);
                const slideDir = this.getWallSlideDir(collision.normal, dirToPlayer);
                this.wallSlideDir.copy(slideDir);
                this.isWallSliding = true;
                this.wallSlideTimer = 0;
                this.wallSlideDuration = 0.5 + Math.random() * 0.7;

                const slideMove = slideDir.clone().multiplyScalar(finalSpeed * delta);
                const slidePos = this.group.position.clone().add(slideMove);
                const slideCollision = this.checkMoveCollision(slidePos);

                if (!slideCollision.blocked) {
                    this.group.position.copy(slidePos);
                } else {
                    const otherSlideDir = slideDir.clone().negate();
                    const otherSlidePos = this.group.position.clone().add(otherSlideDir.multiplyScalar(finalSpeed * delta));
                    if (!this.checkMoveCollision(otherSlidePos).blocked) {
                        this.group.position.copy(otherSlidePos);
                        this.wallSlideDir.copy(otherSlideDir);
                    } else {
                        const backOff = collision.normal.clone().multiplyScalar(finalSpeed * delta * 0.8);
                        const backPos = this.group.position.clone().add(backOff);
                        if (!this.checkMoveCollision(backPos).blocked) {
                            this.group.position.copy(backPos);
                        }
                        const retryDir = this.getWallSlideDir(collision.normal, dirToPlayer);
                        const retryPos = this.group.position.clone().add(retryDir.multiplyScalar(finalSpeed * delta * 0.7));
                        if (!this.checkMoveCollision(retryPos).blocked) {
                            this.group.position.copy(retryPos);
                        }
                    }
                }

                this.patrolTimer = 0;
                this.patrolDir.copy(this.wallSlideDir);
                this.patrolDir.x += (Math.random() - 0.5) * 0.3;
                this.patrolDir.z += (Math.random() - 0.5) * 0.3;
                this.patrolDir.normalize();
            }

            // 走路动画
            this.walkPhase += delta * this.speed * 0.8;
            const swing = Math.sin(this.walkPhase) * 0.4;
            this.legLU.rotation.x = swing; this.legRU.rotation.x = -swing;
            this.armLU.rotation.x = -swing * 0.6; this.armRU.rotation.x = swing * 0.6;

            const terrainY = getGroundHeightAt(this.group.position.x, this.group.position.z, this._ramps, this._platforms);
            this.group.position.y = terrainY + 0.36 + Math.abs(Math.sin(this.walkPhase * 2)) * 0.05;
        }

        // 血条朝向相机
        this.hpBarFill.lookAt(camera.position);
        this.hpBarBg.lookAt(camera.position);
        this.hpBarFill.scale.x = Math.max(0, this.health / this.maxHealth);

        // 头顶标记
        this.marker.lookAt(camera.position);
        this.halo.lookAt(camera.position);
        const markerPulse = 1.0 + Math.sin(time * 5) * 0.15;
        this.marker.scale.setScalar(markerPulse);
        this.halo.scale.setScalar(1.0 + Math.sin(time * 5 + 1) * 0.2);
        this.halo.material.opacity = 0.3 + Math.sin(time * 5) * 0.2;

        // 核心脉冲
        const pulse = 0.7 + Math.sin(time * 4) * 0.3;
        this.core.material.opacity = pulse;
        this.eyeL.material.opacity = pulse;
        this.eyeR.material.opacity = pulse;
        this.light.intensity = 0.4 + pulse * 0.5;

        // 科幻元素动画
        if (this.shieldRing) {
            this.shieldRing.rotation.z += delta * 2;
            this.shieldRing.material.opacity = 0.3 + Math.sin(time * 3) * 0.15;
        }
        if (this.coreRing) {
            this.coreRing.rotation.z -= delta * 3;
            this.coreRing.scale.setScalar(1.0 + Math.sin(time * 4) * 0.1);
        }

        return true;
    }

    takeDamage(amount, partType) {
        if (this.state === 'dead') return false;
        const isHeadshot = partType === 'head';
        const actualDmg = isHeadshot ? amount * CONFIG.headshotMultiplier : amount;
        this.health -= actualDmg;

        this.mats.body.emissiveIntensity = 2;
        this.mats.head.emissiveIntensity = 2;
        setTimeout(() => {
            this.mats.body.emissiveIntensity = 0.6;
            this.mats.head.emissiveIntensity = 0.7;
        }, 80);

        if (this.health <= 0) {
            return true;
        }
        return false;
    }

    die(isHeadshot, gameState) {
        this.state = 'dead';
        this.deathTimer = 2;
        gameState.kills++;
        gameState.enemiesKilled++;
        const points = isHeadshot ? Math.floor(CONFIG.scorePerKill * CONFIG.headshotMultiplier) : CONFIG.scorePerKill;
        // addScore 和 showKillFeed 由外部调用
    }

    attack(gameState) {
        const attackPos = this.group.position.clone();
        attackPos.y += 1.2;
        // createAttackEffect 和 takeDamage 由外部调用
        gameState._lastAttackPos = attackPos;
    }

    destroy(gameState) {
        this._scene.remove(this.group);
        this.mats.body.dispose();
        this.mats.head.dispose();
        this.mats.eye.dispose();
        this.mats.limb.dispose();
        const idx = gameState.enemies.indexOf(this);
        if (idx > -1) gameState.enemies.splice(idx, 1);
    }
}
