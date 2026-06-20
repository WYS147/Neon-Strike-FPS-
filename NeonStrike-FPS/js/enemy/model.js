// ==================== 人形敌人模型（科幻机甲风格） ====================
import * as THREE from 'three';

const humanoidGeo = {
    head: new THREE.OctahedronGeometry(0.26, 0),
    torso: new THREE.BoxGeometry(0.6, 0.85, 0.38),
    upperArm: new THREE.BoxGeometry(0.16, 0.4, 0.16),
    lowerArm: new THREE.BoxGeometry(0.14, 0.38, 0.14),
    upperLeg: new THREE.BoxGeometry(0.18, 0.42, 0.18),
    lowerLeg: new THREE.BoxGeometry(0.16, 0.38, 0.16),
    hip: new THREE.BoxGeometry(0.45, 0.25, 0.32),
    shoulder: new THREE.SphereGeometry(0.14, 6, 4),
};

function createHumanoidMaterials() {
    return {
        body: new THREE.MeshStandardMaterial({
            color: 0x1a1a2e, emissive: 0x00aaff, emissiveIntensity: 0.3,
            roughness: 0.3, metalness: 0.85, flatShading: true,
        }),
        head: new THREE.MeshStandardMaterial({
            color: 0x252540, emissive: 0x440022, emissiveIntensity: 0.5,
            roughness: 0.2, metalness: 0.9, flatShading: true,
        }),
        eye: new THREE.MeshBasicMaterial({ color: 0xff0033, transparent: true, opacity: 1.0 }),
        limb: new THREE.MeshStandardMaterial({
            color: 0x151528, emissive: 0x002244, emissiveIntensity: 0.4,
            roughness: 0.35, metalness: 0.8, flatShading: true,
        }),
        core: new THREE.MeshBasicMaterial({ color: 0x00ddff, transparent: true, opacity: 0.95 }),
        joint: new THREE.MeshStandardMaterial({
            color: 0x666677, emissive: 0x222233, emissiveIntensity: 0.3,
            roughness: 0.4, metalness: 0.9, flatShading: true,
        }),
    };
}

export function createHumanoid() {
    const mats = createHumanoidMaterials();
    const root = new THREE.Group();

    // === 头部 ===
    const headGroup = new THREE.Group();
    headGroup.position.y = 1.65;

    const head = new THREE.Mesh(humanoidGeo.head, mats.head);
    head.castShadow = true;
    head.name = 'head';
    head.scale.set(1, 1.1, 1);
    headGroup.add(head);

    const headHitbox = new THREE.Mesh(
        new THREE.SphereGeometry(0.4, 8, 6),
        new THREE.MeshBasicMaterial({ visible: false })
    );
    headHitbox.name = 'head';
    headHitbox.userData.isHitbox = true;
    headGroup.add(headHitbox);

    const visorGeo = new THREE.BoxGeometry(0.3, 0.06, 0.08);
    const eyeL = new THREE.Mesh(visorGeo, mats.eye);
    eyeL.position.set(0, 0.02, 0.2);
    headGroup.add(eyeL);
    const eyeR = new THREE.Mesh(visorGeo, mats.eye);
    eyeR.position.set(0, 0.02, 0.2);
    headGroup.add(eyeR);

    const antennaGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.2, 4);
    const antenna = new THREE.Mesh(antennaGeo, mats.joint);
    antenna.position.set(0, 0.32, 0);
    headGroup.add(antenna);
    const antennaTip = new THREE.Mesh(
        new THREE.SphereGeometry(0.03, 4, 3),
        new THREE.MeshBasicMaterial({ color: 0xff0044 })
    );
    antennaTip.position.set(0, 0.44, 0);
    headGroup.add(antennaTip);

    root.add(headGroup);

    // === 躯干 ===
    const torso = new THREE.Mesh(humanoidGeo.torso, mats.body);
    torso.position.y = 1.05;
    torso.castShadow = true;
    torso.name = 'torso';
    root.add(torso);

    const torsoHitbox = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 1.3, 0.5),
        new THREE.MeshBasicMaterial({ visible: false })
    );
    torsoHitbox.position.y = 1.1;
    torsoHitbox.name = 'torso';
    torsoHitbox.userData.isHitbox = true;
    root.add(torsoHitbox);

    // 能量核心
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), mats.core);
    core.position.set(0, 1.15, 0.22);
    root.add(core);

    const coreRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.15, 0.02, 4, 12),
        new THREE.MeshBasicMaterial({ color: 0x00aaff, transparent: true, opacity: 0.7 })
    );
    coreRing.position.set(0, 1.15, 0.22);
    root.add(coreRing);

    // 肩部装甲
    const shoulderL = new THREE.Mesh(humanoidGeo.shoulder, mats.joint);
    shoulderL.position.set(-0.38, 1.35, 0);
    shoulderL.castShadow = true;
    root.add(shoulderL);
    const shoulderR = new THREE.Mesh(humanoidGeo.shoulder, mats.joint);
    shoulderR.position.set(0.38, 1.35, 0);
    shoulderR.castShadow = true;
    root.add(shoulderR);

    const pauldronGeo = new THREE.BoxGeometry(0.25, 0.12, 0.3);
    const pauldronL = new THREE.Mesh(pauldronGeo, mats.body);
    pauldronL.position.set(-0.42, 1.38, 0);
    pauldronL.castShadow = true;
    root.add(pauldronL);
    const pauldronR = new THREE.Mesh(pauldronGeo, mats.body);
    pauldronR.position.set(0.42, 1.38, 0);
    pauldronR.castShadow = true;
    root.add(pauldronR);

    // 髋部
    const hip = new THREE.Mesh(humanoidGeo.hip, mats.body);
    hip.position.y = 0.6;
    hip.castShadow = true;
    root.add(hip);

    // 手臂
    const armLU = new THREE.Mesh(humanoidGeo.upperArm, mats.limb);
    armLU.position.set(-0.45, 1.2, 0); armLU.castShadow = true; root.add(armLU);
    const armLL = new THREE.Mesh(humanoidGeo.lowerArm, mats.limb);
    armLL.position.set(-0.45, 0.75, 0); armLL.castShadow = true; root.add(armLL);
    const armLStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.3, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x00aaff })
    );
    armLStrip.position.set(-0.45, 0.75, 0.08); root.add(armLStrip);

    const armRU = new THREE.Mesh(humanoidGeo.upperArm, mats.limb);
    armRU.position.set(0.45, 1.2, 0); armRU.castShadow = true; root.add(armRU);
    const armRL = new THREE.Mesh(humanoidGeo.lowerArm, mats.limb);
    armRL.position.set(0.45, 0.75, 0); armRL.castShadow = true; root.add(armRL);
    const armRStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.3, 0.04),
        new THREE.MeshBasicMaterial({ color: 0x00aaff })
    );
    armRStrip.position.set(0.45, 0.75, 0.08); root.add(armRStrip);

    // 腿部
    const legLU = new THREE.Mesh(humanoidGeo.upperLeg, mats.limb);
    legLU.position.set(-0.18, 0.3, 0); legLU.castShadow = true; root.add(legLU);
    const legLL = new THREE.Mesh(humanoidGeo.lowerLeg, mats.limb);
    legLL.position.set(-0.18, -0.15, 0); legLL.castShadow = true; root.add(legLL);
    const legRU = new THREE.Mesh(humanoidGeo.upperLeg, mats.limb);
    legRU.position.set(0.18, 0.3, 0); legRU.castShadow = true; root.add(legRU);
    const legRL = new THREE.Mesh(humanoidGeo.lowerLeg, mats.limb);
    legRL.position.set(0.18, -0.15, 0); legRL.castShadow = true; root.add(legRL);

    // 膝关节发光点
    const kneeGeo = new THREE.SphereGeometry(0.05, 4, 3);
    const kneeL = new THREE.Mesh(kneeGeo, new THREE.MeshBasicMaterial({ color: 0x00aaff }));
    kneeL.position.set(-0.18, 0.08, 0.08); root.add(kneeL);
    const kneeR = new THREE.Mesh(kneeGeo, new THREE.MeshBasicMaterial({ color: 0x00aaff }));
    kneeR.position.set(0.18, 0.08, 0.08); root.add(kneeR);

    // 脚部装甲板
    const footGeo = new THREE.BoxGeometry(0.2, 0.08, 0.32);
    const footL = new THREE.Mesh(footGeo, mats.joint);
    footL.position.set(-0.18, -0.36, 0.06); footL.castShadow = true; root.add(footL);
    const footR = new THREE.Mesh(footGeo, mats.joint);
    footR.position.set(0.18, -0.36, 0.06); footR.castShadow = true; root.add(footR);

    // 能量护盾环
    const shieldRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.7, 0.02, 4, 16),
        new THREE.MeshBasicMaterial({ color: 0x00ddff, transparent: true, opacity: 0.4 })
    );
    shieldRing.position.y = 1.05;
    shieldRing.rotation.x = Math.PI / 2;
    root.add(shieldRing);

    // 敌人光源
    const light = new THREE.PointLight(0x00aaff, 0.8, 6);
    light.position.y = 1;
    root.add(light);

    // 血条
    const hpBarBg = new THREE.Mesh(
        new THREE.PlaneGeometry(1.0, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x001122, transparent: true, opacity: 0.8 })
    );
    hpBarBg.position.y = 2.1; root.add(hpBarBg);

    const hpBarFill = new THREE.Mesh(
        new THREE.PlaneGeometry(0.96, 0.07),
        new THREE.MeshBasicMaterial({ color: 0x00ffaa })
    );
    hpBarFill.position.y = 2.1; hpBarFill.position.z = 0.01; root.add(hpBarFill);

    // 头顶位置指示标记
    const markerShape = new THREE.Shape();
    markerShape.moveTo(0, -0.25);
    markerShape.lineTo(-0.18, 0.1);
    markerShape.lineTo(0.18, 0.1);
    markerShape.lineTo(0, -0.25);
    const markerGeo = new THREE.ShapeGeometry(markerShape);
    const markerMat = new THREE.MeshBasicMaterial({
        color: 0xff3333, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthTest: false,
    });
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.position.y = 2.5; marker.renderOrder = 999; root.add(marker);

    const haloGeo = new THREE.RingGeometry(0.15, 0.22, 12);
    const haloMat = new THREE.MeshBasicMaterial({
        color: 0xff6644, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthTest: false,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.y = 2.5; halo.renderOrder = 998; root.add(halo);

    return {
        root, headGroup, head, headHitbox, torso, torsoHitbox, core, hip,
        armLU, armLL, armRU, armRL, legLU, legLL, legRU, legRL,
        eyeL, eyeR, light, hpBarFill, hpBarBg, mats, marker, halo,
        shieldRing, coreRing,
    };
}
