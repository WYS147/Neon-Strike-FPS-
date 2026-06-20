// ==================== Three.js 引擎初始化 ====================
import * as THREE from 'three';
import { PERFORMANCE, MAP } from '../config/config.js';

export function initEngine() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe8ecf5);
    scene.fog = new THREE.FogExp2(0xe8ecf5, 0.008);

    const camera = new THREE.PerspectiveCamera(85, window.innerWidth / window.innerHeight, 0.1, 500);
    camera.position.set(0, 1.7, 0);

    const renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'high-performance',
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, PERFORMANCE.maxPixelRatio));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.BasicShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    document.getElementById('game-container').insertBefore(
        renderer.domElement,
        document.getElementById('damage-overlay')
    );

    return { scene, camera, renderer };
}

// ==================== 光照系统（白色明亮场景） ====================
export function setupLighting(scene) {
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.5);
    scene.add(ambientLight);

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xcccccc, 1.0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(30, 50, 20);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = PERFORMANCE.shadowMapSize;
    dirLight.shadow.mapSize.height = PERFORMANCE.shadowMapSize;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 120;
    dirLight.shadow.camera.left = -35;
    dirLight.shadow.camera.right = 35;
    dirLight.shadow.camera.top = 35;
    dirLight.shadow.camera.bottom = -35;
    dirLight.shadow.bias = -0.001;
    scene.add(dirLight);

    const playerLight = new THREE.PointLight(0xffffff, 1.5, 20);
    playerLight.position.set(0, 2, 0);
    scene.add(playerLight);

    return { ambientLight, hemiLight, dirLight, playerLight };
}

// ==================== 材质缓存 ====================
export function createMaterialCache() {
    return {
        wall: new THREE.MeshStandardMaterial({
            color: 0x5bb8e8, roughness: 0.5, metalness: 0.15,
        }),
        ground: new THREE.MeshStandardMaterial({
            color: 0xe0e0e8, roughness: 0.8, metalness: 0.05,
        }),
        ramp: new THREE.MeshStandardMaterial({
            color: 0xd4a838, roughness: 0.7, metalness: 0.1,
        }),
        platform: new THREE.MeshStandardMaterial({
            color: 0xe8e8f0, roughness: 0.6, metalness: 0.1,
        }),
    };
}

// ==================== 几何体缓存 ====================
export function createGeoCache() {
    return {
        box: {},
        getBox(w, h, d) {
            const key = `${w}_${h}_${d}`;
            if (!this.box[key]) this.box[key] = new THREE.BoxGeometry(w, h, d);
            return this.box[key];
        }
    };
}
