// ==================== 场景构建（地面、墙壁、障碍物、坡道、平台、装饰） ====================
import * as THREE from 'three';
import { MAP } from '../config/config.js';

export function createGround(scene, materialCache) {
    const mapSize = MAP.size;
    const gridHelper = new THREE.GridHelper(mapSize, mapSize, 0x999999, 0xcccccc);
    gridHelper.material.opacity = 0.3;
    gridHelper.material.transparent = true;
    scene.add(gridHelper);

    const groundGeo = new THREE.PlaneGeometry(mapSize, mapSize);
    const ground = new THREE.Mesh(groundGeo, materialCache.ground);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    ground.name = 'ground';
    scene.add(ground);

    const edgeGeo = new THREE.EdgesGeometry(new THREE.PlaneGeometry(mapSize, mapSize));
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x888899, linewidth: 2 });
    const edge = new THREE.LineSegments(edgeGeo, edgeMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.y = 0.01;
    scene.add(edge);
}

export function createWalls(scene, materialCache, geoCache) {
    const half = MAP.size / 2;
    const wallData = [
        { size: [MAP.size, MAP.wallHeight, 1], pos: [0, MAP.wallHeight/2, -half] },
        { size: [MAP.size, MAP.wallHeight, 1], pos: [0, MAP.wallHeight/2, half] },
        { size: [1, MAP.wallHeight, MAP.size], pos: [-half, MAP.wallHeight/2, 0] },
        { size: [1, MAP.wallHeight, MAP.size], pos: [half, MAP.wallHeight/2, 0] },
    ];
    for (const w of wallData) {
        const mesh = new THREE.Mesh(geoCache.getBox(...w.size), materialCache.wall);
        mesh.position.set(...w.pos);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.name = 'wall';
        scene.add(mesh);

        const edges = new THREE.EdgesGeometry(mesh.geometry);
        const lineMat = new THREE.LineBasicMaterial({ color: 0x2a7ab0, transparent: true, opacity: 0.6 });
        mesh.add(new THREE.LineSegments(edges, lineMat));
    }
}

export function createObstacles(scene, materialCache, geoCache) {
    const obstacles = [];
    const ramps = [];
    const platforms = [];

    // === 掩体墙 ===
    const wallData = [
        { pos: [-10, 1, -6], size: [5, 2, 0.5], rot: 0 },
        { pos: [10, 1, -6], size: [5, 2, 0.5], rot: 0 },
        { pos: [-10, 1, 6], size: [5, 2, 0.5], rot: 0 },
        { pos: [10, 1, 6], size: [5, 2, 0.5], rot: 0 },
        { pos: [0, 1.25, -12], size: [6, 2.5, 0.5], rot: 0 },
        { pos: [0, 1.25, 12], size: [6, 2.5, 0.5], rot: 0 },
        { pos: [-16, 1, 0], size: [0.5, 2, 6], rot: 0 },
        { pos: [16, 1, 0], size: [0.5, 2, 6], rot: 0 },
    ];
    for (const w of wallData) {
        const mat = new THREE.MeshStandardMaterial({ color: 0xeaeaef, roughness: 0.6, metalness: 0.1 });
        const mesh = new THREE.Mesh(geoCache.getBox(...w.size), mat);
        mesh.position.set(...w.pos);
        if (w.rot) mesh.rotation.y = w.rot;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.name = 'obstacle';
        scene.add(mesh);

        const edges = new THREE.EdgesGeometry(mesh.geometry);
        const lineMat = new THREE.LineBasicMaterial({ color: 0x4488cc, transparent: true, opacity: 0.6 });
        mesh.add(new THREE.LineSegments(edges, lineMat));
        obstacles.push({ mesh, halfWidth: w.size[0]/2, halfDepth: w.size[2]/2 });
    }

    // === 方块掩体 ===
    const blockData = [
        { pos: [-6, 0.75, -3], size: [1.5, 1.5, 1.5] },
        { pos: [6, 0.75, -3], size: [1.5, 1.5, 1.5] },
        { pos: [-6, 0.75, 3], size: [1.5, 1.5, 1.5] },
        { pos: [6, 0.75, 3], size: [1.5, 1.5, 1.5] },
    ];
    for (const b of blockData) {
        const mat = new THREE.MeshStandardMaterial({ color: 0xe0e0e8, roughness: 0.5, metalness: 0.15 });
        const mesh = new THREE.Mesh(geoCache.getBox(...b.size), mat);
        mesh.position.set(...b.pos);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.name = 'obstacle';
        scene.add(mesh);

        const edges = new THREE.EdgesGeometry(mesh.geometry);
        const lineMat = new THREE.LineBasicMaterial({ color: 0xcc6644, transparent: true, opacity: 0.5 });
        mesh.add(new THREE.LineSegments(edges, lineMat));
        obstacles.push({ mesh, halfWidth: b.size[0]/2, halfDepth: b.size[2]/2 });
    }

    // === 坡道 ===
    createRamp(scene, materialCache, ramps, [-14, 0, -10], 5, 3, 0);
    createRamp(scene, materialCache, ramps, [14, 0, -10], 5, 3, Math.PI);
    createRamp(scene, materialCache, ramps, [-14, 0, 10], 5, 3, 0);
    createRamp(scene, materialCache, ramps, [14, 0, 10], 5, 3, Math.PI);

    // === 高处平台 ===
    createPlatform(scene, materialCache, platforms, [-14, 3, -10], 5, 4);
    createPlatform(scene, materialCache, platforms, [14, 3, -10], 5, 4);
    createPlatform(scene, materialCache, platforms, [-14, 3, 10], 5, 4);
    createPlatform(scene, materialCache, platforms, [14, 3, 10], 5, 4);

    // === 中央高台 ===
    createPlatform(scene, materialCache, platforms, [0, 1, -14], 6, 3);
    createPlatform(scene, materialCache, platforms, [0, 2, -16], 6, 2);
    createRamp(scene, materialCache, ramps, [0, 0, -11], 4, 1, 0);

    // === L形掩体墙 ===
    createLWall(scene, geoCache, obstacles, [-3, 0, 8]);
    createLWall(scene, geoCache, obstacles, [3, 0, -8], Math.PI);

    return { obstacles, ramps, platforms };
}

function createRamp(scene, materialCache, ramps, pos, width, height, rotY) {
    const rampLength = width * 1.5;
    const rampGeo = new THREE.BoxGeometry(width, 0.3, rampLength);
    const mesh = new THREE.Mesh(rampGeo, materialCache.ramp);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.rotation.y = rotY;
    mesh.rotation.x = -Math.atan2(height, rampLength);
    mesh.position.y = height / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'ramp';
    scene.add(mesh);

    const edges = new THREE.EdgesGeometry(mesh.geometry);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x8a6818, transparent: true, opacity: 0.5 });
    mesh.add(new THREE.LineSegments(edges, lineMat));

    ramps.push({
        mesh,
        pos: new THREE.Vector3(pos[0], pos[1], pos[2]),
        width, height, rotY, rampLength,
        zStart: pos[2] - rampLength / 2,
        zEnd: pos[2] + rampLength / 2,
        xRange: [pos[0] - width / 2, pos[0] + width / 2],
    });
}

function createPlatform(scene, materialCache, platforms, pos, width, depth) {
    const platGeo = new THREE.BoxGeometry(width, 0.4, depth);
    const mesh = new THREE.Mesh(platGeo, materialCache.platform);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = 'platform';
    scene.add(mesh);

    const edges = new THREE.EdgesGeometry(mesh.geometry);
    const lineMat = new THREE.LineBasicMaterial({ color: 0x6688aa, transparent: true, opacity: 0.5 });
    mesh.add(new THREE.LineSegments(edges, lineMat));

    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xccccd0, roughness: 0.6 });
    const pillarPositions = [
        [pos[0] - width/2 + 0.3, pos[1]/2, pos[2] - depth/2 + 0.3],
        [pos[0] + width/2 - 0.3, pos[1]/2, pos[2] - depth/2 + 0.3],
        [pos[0] - width/2 + 0.3, pos[1]/2, pos[2] + depth/2 - 0.3],
        [pos[0] + width/2 - 0.3, pos[1]/2, pos[2] + depth/2 - 0.3],
    ];
    for (const pp of pillarPositions) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.3, pos[1], 0.3), pillarMat);
        pillar.position.set(...pp);
        pillar.castShadow = true;
        pillar.name = 'platform_pillar';
        scene.add(pillar);
    }

    platforms.push({
        pos: new THREE.Vector3(pos[0], pos[1], pos[2]),
        halfWidth: width / 2,
        halfDepth: depth / 2,
        topY: pos[1] + 0.2,
    });
}

function createLWall(scene, geoCache, obstacles, pos, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(...pos);
    group.rotation.y = rotY;

    const mat = new THREE.MeshStandardMaterial({ color: 0xeaeaef, roughness: 0.6, metalness: 0.1 });

    const wall1 = new THREE.Mesh(geoCache.getBox(4, 2, 0.4), mat);
    wall1.position.set(0, 1, 0);
    wall1.castShadow = true;
    wall1.receiveShadow = true;
    wall1.name = 'obstacle';
    group.add(wall1);
    obstacles.push({ mesh: wall1, halfWidth: 2, halfDepth: 0.2 });

    const wall2 = new THREE.Mesh(geoCache.getBox(0.4, 2, 3), mat);
    wall2.position.set(-1.8, 1, 1.3);
    wall2.castShadow = true;
    wall2.receiveShadow = true;
    wall2.name = 'obstacle';
    group.add(wall2);
    obstacles.push({ mesh: wall2, halfWidth: 0.2, halfDepth: 1.5 });

    const edges1 = new THREE.EdgesGeometry(wall1.geometry);
    wall1.add(new THREE.LineSegments(edges1, new THREE.LineBasicMaterial({ color: 0x4488cc, transparent: true, opacity: 0.5 })));
    const edges2 = new THREE.EdgesGeometry(wall2.geometry);
    wall2.add(new THREE.LineSegments(edges2, new THREE.LineBasicMaterial({ color: 0x4488cc, transparent: true, opacity: 0.5 })));

    scene.add(group);
}

export function createDecorations(scene) {
    const pillarColors = [0x00ffc8, 0xff3366, 0x3388ff, 0xffd700, 0xaa44ff, 0x00ff88];
    for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        const radius = MAP.size / 2 - 3;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        const col = pillarColors[i];

        const pillarGroup = new THREE.Group();
        const poleMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: col, emissiveIntensity: 0.5 });
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 5, 6), poleMat);
        pole.position.y = 2.5;
        pillarGroup.add(pole);

        const ringMat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7 });
        for (let j = 0; j < 3; j++) {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 16), ringMat);
            ring.position.y = 1.5 + j * 1.2;
            ring.rotation.x = Math.PI / 2;
            pillarGroup.add(ring);
        }

        const pLight = new THREE.PointLight(col, 1.0, 10);
        pLight.position.y = 3;
        pillarGroup.add(pLight);

        pillarGroup.position.set(x, 0, z);
        scene.add(pillarGroup);
    }

    // 天空星星
    const starGeo = new THREE.BufferGeometry();
    const starCount = 200;
    const positions = new THREE.Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        const r = 80 + Math.random() * 30;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 15;
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({
        color: 0xaaaabb, size: 0.3, transparent: true, opacity: 0.3, sizeAttenuation: true,
    }));
    stars.name = 'stars';
    scene.add(stars);
}
