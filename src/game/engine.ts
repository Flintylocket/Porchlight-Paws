import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { AsmrAudioEngine } from './audio';
import {
  buildDenver,
  buildIvan,
  buildRaccoon,
  buildStations,
  buildWildlifeCustomer,
  buildWinchesterHouse,
  buildWinchesterYard,
  type ActorRig,
  type HouseUpgradeRefs,
} from './models';
import { createProceduralTextures, type ProceduralTextures } from './textures';
import {
  STATIONS,
  type EngineSnapshot,
  type GamePhase,
  type LightingMood,
  type PorchUpgradeDef,
  type StationId,
  type WildlifeSpecies,
} from './types';

// Reusable module-scope math helpers (zero GC inside render loop)
const _vec2 = new THREE.Vector2();
const _vec3 = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _camOffset = new THREE.Vector3(14, 13.5, 14);
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

interface BurstParticle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export interface EngineCallbacks {
  onSnapshot: (snap: EngineSnapshot) => void;
  onStationClick: (stationId: StationId) => void;
  onDenverClick: () => void;
  onIvanClick: () => void;
}

export class GameEngine {
  private container: HTMLElement;
  private audio: AsmrAudioEngine;
  private callbacks: EngineCallbacks;

  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.OrthographicCamera;
  private textures: ProceduralTextures;
  private houseUpgrades: HouseUpgradeRefs;
  private raccoon: ActorRig;
  private denver: ActorRig;
  private ivan: ActorRig;
  private stationMeshes: Map<string, { group: THREE.Group; ring: THREE.Mesh }>;
  private fireflies: THREE.Points;
  private butterflies: THREE.Group[] = [];
  private customerMesh: THREE.Group | null = null;
  private currentCustomerSpecies: WildlifeSpecies | null = null;
  private customerPos = new THREE.Vector3(17.2, 0, 7.4);
  private customerYaw = -2.1;
  private customerState: 'arriving' | 'waiting' | 'leaving' = 'arriving';
  private nextCustomerSpecies: WildlifeSpecies | null = null;
  private customerLeaveTimer = 0;

  private keyLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fillLight: THREE.DirectionalLight;

  private raycaster = new THREE.Raycaster();
  private clickRing: THREE.Mesh;
  private clickRingLife = 0;

  private particles: BurstParticle[] = [];
  private particleGroup = new THREE.Group();

  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;
  private elapsed = 0;
  private phase: GamePhase = 'title';
  private mood: LightingMood = 'golden';

  private zoom = 15.8;
  private targetZoom = 15.8;

  private playerPos = new THREE.Vector3(-1.4, 0, 5.6);
  private playerYaw = 0;
  private moveTarget: THREE.Vector3 | null = null;
  private pendingStationOpen: StationId | null = null;
  private denverPos = new THREE.Vector3(0.3, 0, 5.6);
  private denverYaw = 0;
  private denverGuideStation: StationId | null = null;
  private denverGuideTimer = 0;
  private denverExcited = 0;
  private ivanPos = new THREE.Vector3(1.1, 0, 1.8);
  private ivanTarget = new THREE.Vector3(1.1, 0, 1.8);
  private ivanWaitTimer = 2.0;
  private ivanYaw = -0.3;
  private ivanHappy = 0;
  private playerHop = 0;
  private stepAccum = 0;

  private heldKeys = new Set<string>();
  private joyVec = { x: 0, y: 0 };
  private lastSnapshotTime = 0;
  private lastNearestId: StationId | null = null;
  private modalOpen = false;

  private fireflyBasePos: Float32Array;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(
    container: HTMLElement,
    audio: AsmrAudioEngine,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.audio = audio;
    this.callbacks = callbacks;

    this.isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcab69b);
    this.scene.fog = new THREE.FogExp2(0xcab69b, 0.022);

    // Zero-dependency procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = w / h;
    this.camera = new THREE.OrthographicCamera(
      (-this.zoom * aspect) / 1.0,
      (this.zoom * aspect) / 1.0,
      this.zoom,
      -this.zoom,
      0.5,
      90,
    );
    this.camera.position.set(14, 14, 15);
    this.camera.lookAt(0, 1.8, 0.5);

    // 3-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xbcd3e8, 0x5c4f38, 0.72);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xffdca2, 1.95);
    this.keyLight.position.set(14, 20, 11);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -26;
    this.keyLight.shadow.camera.right = 26;
    this.keyLight.shadow.camera.top = 26;
    this.keyLight.shadow.camera.bottom = -26;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 68;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.fillLight = new THREE.DirectionalLight(0x9bb8d6, 0.55);
    this.fillLight.position.set(-12, 8, -10);
    this.scene.add(this.fillLight);

    // Procedural PBR textures
    this.textures = createProceduralTextures(this.renderer.capabilities.getMaxAnisotropy());

    // Build Winchester, KY world
    const yard = buildWinchesterYard(this.textures);
    this.scene.add(yard.group);
    this.fireflies = yard.fireflies;
    this.butterflies = yard.butterflies;
    this.fireflyBasePos = new Float32Array(
      (this.fireflies.geometry.attributes.position as THREE.BufferAttribute).array as Float32Array,
    );

    const house = buildWinchesterHouse(this.textures);
    this.scene.add(house.group);
    this.houseUpgrades = house.upgrades;

    this.stationMeshes = buildStations(this.textures);
    for (const { group } of this.stationMeshes.values()) {
      this.scene.add(group);
    }

    // Characters
    this.raccoon = buildRaccoon(this.textures);
    this.raccoon.root.position.copy(this.playerPos);
    this.scene.add(this.raccoon.root);

    this.denver = buildDenver(this.textures);
    this.denver.root.position.copy(this.denverPos);
    this.scene.add(this.denver.root);

    this.ivan = buildIvan(this.textures);
    this.ivan.root.position.copy(this.ivanPos);
    this.scene.add(this.ivan.root);

    // Subtle ground click feedback ring
    this.clickRing = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.48, 24),
      new THREE.MeshBasicMaterial({
        color: 0xf5d08a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.clickRing.rotation.x = -Math.PI / 2;
    this.clickRing.position.y = 0.05;
    this.scene.add(this.clickRing);

    // Pooled particle meshes
    this.scene.add(this.particleGroup);
    const pGeo = new THREE.DodecahedronGeometry(0.11, 0);
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(
        pGeo,
        new THREE.MeshStandardMaterial({ color: 0xffd166, emissive: 0xe39a3b, emissiveIntensity: 0.6 }),
      );
      m.visible = false;
      this.particleGroup.add(m);
      this.particles.push({ mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 0.8 });
    }

    this.applyLightingMood('golden');
    this.bindEvents();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTime = performance.now();
    this.tick();
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    dom.addEventListener('pointerup', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
  };

  private onResize = () => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.updateCameraFrustum();
  };

  private updateCameraFrustum() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    const aspect = w / h;
    this.camera.left = -this.zoom * aspect;
    this.camera.right = this.zoom * aspect;
    this.camera.top = this.zoom;
    this.camera.bottom = -this.zoom;
    this.camera.updateProjectionMatrix();
  }

  private onWheel = (e: WheelEvent) => {
    if (this.phase !== 'playing' || this.modalOpen) return;
    this.targetZoom = THREE.MathUtils.clamp(this.targetZoom + e.deltaY * 0.004, 6.8, 21.5);
  };

  private onKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
      this.heldKeys.add(e.key);
      if (this.phase === 'playing' && !this.modalOpen) {
        this.moveTarget = null;
        this.pendingStationOpen = null;
      }
    }
    const lower = e.key.toLowerCase();
    if (['w', 'a', 's', 'd'].includes(lower)) {
      this.heldKeys.add(lower);
      if (this.phase === 'playing' && !this.modalOpen) {
        this.moveTarget = null;
        this.pendingStationOpen = null;
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.heldKeys.delete(e.key);
    this.heldKeys.delete(e.key.toLowerCase());
  };

  private onBlur = () => {
    this.heldKeys.clear();
    this.joyVec.x = 0;
    this.joyVec.y = 0;
  };

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY };
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.phase !== 'playing' || this.modalOpen) return;
    const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
    if (moved > 14) return;

    this.audio.unlock();

    const rect = this.renderer.domElement.getBoundingClientRect();
    _vec2.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _vec2.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_vec2, this.camera);

    // Check Denver first
    const denverHits = this.raycaster.intersectObject(this.denver.root, true);
    if (denverHits.length > 0) {
      this.denverExcited = 1.4;
      this.spawnBurst(this.denverPos.x, 1.1, this.denverPos.z, 0xf5d08a, 8);
      this.callbacks.onDenverClick();
      return;
    }

    // Check Ivan the tabby cat!
    const ivanHits = this.raycaster.intersectObject(this.ivan.root, true);
    if (ivanHits.length > 0) {
      this.ivanHappy = 1.6;
      this.spawnBurst(this.ivanPos.x, 0.95, this.ivanPos.z, 0xf7a8c2, 8);
      this.callbacks.onIvanClick();
      return;
    }

    // Check interactive stations
    for (const st of STATIONS) {
      const entry = this.stationMeshes.get(st.id);
      if (!entry) continue;
      const hits = this.raycaster.intersectObject(entry.group, true);
      if (hits.length > 0) {
        this.walkToStation(st.id, true);
        return;
      }
    }

    // Otherwise walk to ground intersection point
    if (this.raycaster.ray.intersectPlane(_groundPlane, _vec3)) {
      const gx = THREE.MathUtils.clamp(_vec3.x, -13.6, 14.2);
      const gz = THREE.MathUtils.clamp(_vec3.z, -1.4, 13.0);
      this.moveTarget = new THREE.Vector3(gx, 0, gz);
      this.pendingStationOpen = null;
      this.clickRing.position.set(gx, 0.05, gz);
      this.clickRingLife = 0.65;
    }
  };

  setPhase(phase: GamePhase) {
    this.phase = phase;
    if (phase === 'playing') {
      this.targetZoom = 14.8;
    } else {
      this.targetZoom = 15.8;
    }
  }

  setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) {
      this.heldKeys.clear();
      this.joyVec.x = 0;
      this.joyVec.y = 0;
    }
  }

  setJoystickVector(x: number, y: number) {
    this.joyVec.x = x;
    this.joyVec.y = y;
    if (Math.hypot(x, y) > 0.15) {
      this.moveTarget = null;
      this.pendingStationOpen = null;
    }
  }

  private spawnCustomerNow(species: WildlifeSpecies, startAtStall = false) {
    this.currentCustomerSpecies = species;
    if (this.customerMesh) {
      this.scene.remove(this.customerMesh);
      this.customerMesh = null;
    }
    const mesh = buildWildlifeCustomer(species, this.textures);
    if (startAtStall) {
      this.customerPos.set(12.8, 0, 5.7);
      this.customerYaw = -2.25;
      this.customerState = 'waiting';
    } else {
      // Walk in visibly from the far-right garden path!
      this.customerPos.set(17.2, 0, 7.4);
      this.customerYaw = -2.1;
      this.customerState = 'arriving';
    }
    mesh.position.copy(this.customerPos);
    mesh.rotation.y = this.customerYaw;
    this.scene.add(mesh);
    this.customerMesh = mesh;
  }

  setCustomerSpecies(species: WildlifeSpecies) {
    if (!this.customerMesh) {
      this.spawnCustomerNow(species, false);
      return;
    }
    if (this.currentCustomerSpecies === species) return;
    // Have current happy customer visibly walk away before the next one strolls in!
    this.nextCustomerSpecies = species;
    this.customerState = 'leaving';
    this.customerLeaveTimer = 2.6;
    this.spawnBurst(this.customerPos.x, 1.2, this.customerPos.z, 0xffe07d, 10);
  }

  petIvan() {
    this.ivanHappy = 1.6;
    this.audio.playIvanPurrMeow();
    this.spawnBurst(this.ivanPos.x, 0.95, this.ivanPos.z, 0xf7a8c2, 8);
  }

  setUpgrades(upgrades: Record<PorchUpgradeDef['id'], boolean>) {
    this.houseUpgrades.stringLights.visible = upgrades.stringLights;
    this.houseUpgrades.barnStar.visible = upgrades.barnStar;
    this.houseUpgrades.geraniums.visible = upgrades.geraniums;
    this.houseUpgrades.lanterns.visible = upgrades.lanterns;
    this.houseUpgrades.windChimes.visible = upgrades.windChimes;
  }

  applyLightingMood(mood: LightingMood) {
    this.mood = mood;
    if (mood === 'golden') {
      this.scene.background = new THREE.Color(0xe6ccb0);
      this.scene.fog = new THREE.FogExp2(0xe6ccb0, 0.017);
      this.keyLight.color.setHex(0xffe1ad);
      this.keyLight.intensity = 1.9;
      this.keyLight.position.set(14, 19, 11);
      this.hemiLight.color.setHex(0xcbe3f7);
      this.hemiLight.groundColor.setHex(0x7c6848);
      this.hemiLight.intensity = 0.92;
      this.fillLight.color.setHex(0xabc4e0);
      this.fillLight.intensity = 0.55;
      this.houseUpgrades.porchPointLight.intensity = 5.0;
      (this.fireflies.material as THREE.PointsMaterial).opacity = 0.55;
      this.houseUpgrades.windowMats.forEach((m) => (m.emissiveIntensity = 0.22));
    } else if (mood === 'dusk') {
      this.scene.background = new THREE.Color(0x2f3b54);
      this.scene.fog = new THREE.FogExp2(0x2f3b54, 0.021);
      this.keyLight.color.setHex(0x9fbce8);
      this.keyLight.intensity = 1.05;
      this.keyLight.position.set(-10, 16, 8);
      this.hemiLight.color.setHex(0x5b75a3);
      this.hemiLight.groundColor.setHex(0x36312c);
      this.hemiLight.intensity = 0.65;
      this.fillLight.color.setHex(0xffbc69);
      this.fillLight.intensity = 0.45;
      this.houseUpgrades.porchPointLight.intensity = 14.0;
      (this.fireflies.material as THREE.PointsMaterial).opacity = 1.0;
      this.houseUpgrades.windowMats.forEach((m) => (m.emissiveIntensity = 0.95));
    } else {
      // Bright Morning Mist
      this.scene.background = new THREE.Color(0xdbeaf0);
      this.scene.fog = new THREE.FogExp2(0xdbeaf0, 0.017);
      this.keyLight.color.setHex(0xfff4de);
      this.keyLight.intensity = 1.85;
      this.keyLight.position.set(-12, 16, 12);
      this.hemiLight.color.setHex(0xdff2fa);
      this.hemiLight.groundColor.setHex(0x708c64);
      this.hemiLight.intensity = 0.98;
      this.fillLight.color.setHex(0xc2daed);
      this.fillLight.intensity = 0.62;
      this.houseUpgrades.porchPointLight.intensity = 2.0;
      (this.fireflies.material as THREE.PointsMaterial).opacity = 0.15;
      this.houseUpgrades.windowMats.forEach((m) => (m.emissiveIntensity = 0.08));
    }
  }

  walkToStation(stationId: StationId, openOnArrival = true) {
    const st = STATIONS.find((s) => s.id === stationId);
    if (!st) return;
    // Pick a cozy spot slightly in front of the station facing it
    const tx = THREE.MathUtils.clamp(st.x + (st.x < 0 ? 0.95 : -0.65), -13.2, 13.6);
    const tz = THREE.MathUtils.clamp(st.z + 1.15, -1.2, 12.7);
    this.moveTarget = new THREE.Vector3(tx, 0, tz);
    this.pendingStationOpen = openOnArrival ? stationId : null;
    this.clickRing.position.set(st.x, 0.05, st.z);
    this.clickRingLife = 0.7;

    // Stereo-panned gentle cue toward station
    const pan = THREE.MathUtils.clamp((st.x - this.playerPos.x) / 12, -0.8, 0.8);
    this.audio.playDirectionalPing(pan);
  }

  guideDenverToStation(stationId: StationId) {
    const st = STATIONS.find((s) => s.id === stationId);
    if (!st) return;
    this.denverGuideStation = stationId;
    this.denverGuideTimer = 5.5;
    this.denverExcited = 1.6;
    const pan = THREE.MathUtils.clamp((st.x - this.playerPos.x) / 12, -0.85, 0.85);
    this.audio.playDenverHint(pan);
    this.spawnBurst(st.x, 1.35, st.z, 0xf0b15a, 10);
  }

  celebrateAction(colorHex = 0xf0b15a) {
    this.playerHop = 1.0;
    this.denverExcited = 1.0;
    this.spawnBurst(this.playerPos.x, 1.25, this.playerPos.z, colorHex, 12);
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number) {
    let spawned = 0;
    for (const p of this.particles) {
      if (p.life > 0) continue;
      p.life = 0.75 + Math.random() * 0.35;
      p.maxLife = p.life;
      p.mesh.visible = true;
      p.mesh.position.set(x, y, z);
      const mat = p.mesh.material as THREE.MeshStandardMaterial;
      mat.color.setHex(colorHex);
      mat.emissive.setHex(colorHex);
      const a = (spawned / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 1.4 + Math.random() * 1.8;
      p.vel.set(Math.cos(a) * spd, 2.5 + Math.random() * 2.1, Math.sin(a) * spd);
      spawned += 1;
      if (spawned >= count) break;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min(Math.max((now - this.lastTime) / 1000, 0.001), 0.05);
    this.lastTime = now;
    this.elapsed += dt;

    this.updateSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateSimulation(dt: number) {
    // 1. Zoom damping
    this.zoom = THREE.MathUtils.damp(this.zoom, this.targetZoom, 5.5, dt);
    if (Math.abs(this.zoom - this.targetZoom) > 0.01) {
      this.updateCameraFrustum();
    }

    // 2. Player Movement (isometric camera-aligned WASD + virtual joystick + click target)
    let moveX = 0;
    let moveZ = 0;
    let isMoving = false;

    if (this.phase === 'playing' && !this.modalOpen) {
      // Camera right & forward projected onto XZ plane (isometric 45° feel)
      let inX = this.joyVec.x;
      let inY = this.joyVec.y;
      if (this.heldKeys.has('a') || this.heldKeys.has('ArrowLeft')) inX -= 1;
      if (this.heldKeys.has('d') || this.heldKeys.has('ArrowRight')) inX += 1;
      if (this.heldKeys.has('w') || this.heldKeys.has('ArrowUp')) inY -= 1;
      if (this.heldKeys.has('s') || this.heldKeys.has('ArrowDown')) inY += 1;

      const inMag = Math.hypot(inX, inY);
      if (inMag > 0.08) {
        inX /= Math.max(1, inMag);
        inY /= Math.max(1, inMag);
        // Align to isometric diagonal (+1, -1) right and (-1, -1) up
        moveX = (inX + inY) * 0.7071;
        moveZ = (inY - inX) * 0.7071;
        isMoving = true;
      } else if (this.moveTarget) {
        const dx = this.moveTarget.x - this.playerPos.x;
        const dz = this.moveTarget.z - this.playerPos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          moveX = dx / dist;
          moveZ = dz / dist;
          isMoving = true;
        } else {
          this.moveTarget = null;
          if (this.pendingStationOpen) {
            const stId = this.pendingStationOpen;
            this.pendingStationOpen = null;
            this.callbacks.onStationClick(stId);
          }
        }
      }
    }

    if (isMoving) {
      const speed = 4.65;
      this.playerPos.x = THREE.MathUtils.clamp(this.playerPos.x + moveX * speed * dt, -13.6, 14.2);
      this.playerPos.z = THREE.MathUtils.clamp(this.playerPos.z + moveZ * speed * dt, -1.4, 13.0);
      const targetYaw = Math.atan2(moveX, moveZ);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 11);

      this.stepAccum += dt * 7.5;
      if (this.stepAccum > Math.PI) {
        this.stepAccum = 0;
        this.audio.playFootstep(false);
      }
    }

    // Raccoon animations (squash-and-stretch, tail swish, gait)
    this.playerHop = Math.max(0, this.playerHop - dt * 2.8);
    const walkBob = isMoving ? Math.abs(Math.sin(this.elapsed * 11.5)) * 0.14 : 0;
    const hopY = Math.sin(this.playerHop * Math.PI) * 0.45;
    this.raccoon.root.position.set(this.playerPos.x, 0, this.playerPos.z);
    this.raccoon.root.rotation.y = this.playerYaw;
    this.raccoon.body.position.y = walkBob + hopY;
    const stretch = 1 + hopY * 0.22;
    this.raccoon.body.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
    this.raccoon.tail.rotation.y = Math.sin(this.elapsed * (isMoving ? 9.5 : 2.6)) * (isMoving ? 0.34 : 0.14);
    this.raccoon.legs.forEach((leg, i) => {
      const sign = i % 2 === 0 ? 1 : -1;
      leg.rotation.x = isMoving ? Math.sin(this.elapsed * 12 + (i > 1 ? Math.PI : 0)) * 0.45 * sign : 0;
    });

    // 3. Helper Rat Terrier ("Denver") follows Biscuit or guides toward a station
    let denverGoalX = this.playerPos.x - Math.sin(this.playerYaw + 1.1) * 1.65;
    let denverGoalZ = this.playerPos.z - Math.cos(this.playerYaw + 1.1) * 1.65;
    if (this.denverGuideTimer > 0 && this.denverGuideStation) {
      this.denverGuideTimer -= dt;
      const st = STATIONS.find((s) => s.id === this.denverGuideStation);
      if (st) {
        denverGoalX = st.x + (st.x < 0 ? 1.1 : -1.1);
        denverGoalZ = st.z + 0.9;
      }
      if (this.denverGuideTimer <= 0) {
        this.denverGuideStation = null;
      }
    }
    const ddx = denverGoalX - this.denverPos.x;
    const ddz = denverGoalZ - this.denverPos.z;
    const dDist = Math.hypot(ddx, ddz);
    const denverMoving = dDist > 0.35;
    if (denverMoving) {
      const dSpd = this.denverGuideTimer > 0 ? 5.6 : 4.2;
      this.denverPos.x += (ddx / dDist) * Math.min(dDist, dSpd * dt);
      this.denverPos.z += (ddz / dDist) * Math.min(dDist, dSpd * dt);
      const targetYaw = Math.atan2(ddx, ddz);
      let diff = targetYaw - this.denverYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.denverYaw += diff * Math.min(1, dt * 10);
    }
    this.denverExcited = Math.max(0, this.denverExcited - dt);
    const wagRate = this.denverExcited > 0 ? 18 : 7.5;
    const dBob = denverMoving ? Math.abs(Math.sin(this.elapsed * 14)) * 0.12 : 0;
    const dExcitedHop = this.denverExcited > 0 ? Math.abs(Math.sin(this.elapsed * 10)) * 0.16 : 0;
    this.denver.root.position.set(this.denverPos.x, 0, this.denverPos.z);
    this.denver.root.rotation.y = this.denverYaw;
    this.denver.body.position.y = dBob + dExcitedHop;
    this.denver.tail.rotation.z = Math.sin(this.elapsed * wagRate) * (this.denverExcited > 0 ? 0.55 : 0.25);
    this.denver.head.rotation.z = Math.sin(this.elapsed * 1.8) * 0.06;
    this.denver.legs.forEach((leg, i) => {
      const sign = i % 2 === 0 ? 1 : -1;
      leg.rotation.x = denverMoving ? Math.sin(this.elapsed * 15 + (i > 1 ? Math.PI : 0)) * 0.55 * sign : 0;
    });

    // 4. Nearest station highlight rings
    let nearestId: StationId | null = null;
    let nearestDist = Infinity;
    for (const st of STATIONS) {
      const d = Math.hypot(this.playerPos.x - st.x, this.playerPos.z - st.z);
      if (d < st.interactRadius && d < nearestDist) {
        nearestDist = d;
        nearestId = st.id;
      }
      const entry = this.stationMeshes.get(st.id);
      if (entry) {
        const mat = entry.ring.material as THREE.MeshBasicMaterial;
        const isGuided = this.denverGuideStation === st.id;
        const isNear = nearestId === st.id;
        const targetOpacity = isGuided ? 0.85 : isNear ? 0.78 : 0.22;
        mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOpacity, 8, dt);
        const s = isNear || isGuided ? 1.06 : 1.0;
        entry.ring.scale.setScalar(THREE.MathUtils.damp(entry.ring.scale.x, s, 8, dt));
      }
    }

    // 4b. Ivan the tabby cat gentle stroll & purr idle
    this.ivanHappy = Math.max(0, this.ivanHappy - dt);
    const iddx = this.ivanTarget.x - this.ivanPos.x;
    const iddz = this.ivanTarget.z - this.ivanPos.z;
    const iDist = Math.hypot(iddx, iddz);
    const ivanMoving = iDist > 0.25 && this.ivanHappy <= 0;
    if (ivanMoving) {
      const iSpd = 1.45;
      this.ivanPos.x += (iddx / iDist) * Math.min(iDist, iSpd * dt);
      this.ivanPos.z += (iddz / iDist) * Math.min(iDist, iSpd * dt);
      const tYaw = Math.atan2(iddx, iddz);
      let d = tYaw - this.ivanYaw;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      this.ivanYaw += d * Math.min(1, dt * 6);
    } else {
      this.ivanWaitTimer -= dt;
      if (this.ivanWaitTimer <= 0) {
        this.ivanWaitTimer = 4.5 + Math.random() * 4.5;
        // Cozy spots across the wide lawn
        const spots = [
          [1.1, 1.8],
          [-6.4, 2.5],
          [-1.5, 6.2],
          [5.8, 5.4],
          [2.4, 8.6],
        ];
        const pick = spots[Math.floor(Math.random() * spots.length)];
        this.ivanTarget.set(pick[0], 0, pick[1]);
      }
    }
    const iHop = this.ivanHappy > 0 ? Math.abs(Math.sin(this.elapsed * 10)) * 0.2 : 0;
    this.ivan.root.position.set(this.ivanPos.x, 0, this.ivanPos.z);
    this.ivan.root.rotation.y = this.ivanYaw;
    this.ivan.body.position.y = (ivanMoving ? Math.abs(Math.sin(this.elapsed * 8)) * 0.06 : 0) + iHop;
    this.ivan.tail.rotation.y = Math.sin(this.elapsed * (this.ivanHappy > 0 ? 7 : 2.1)) * 0.28;
    this.ivan.legs.forEach((leg, i) => {
      const sign = i % 2 === 0 ? 1 : -1;
      leg.rotation.x = ivanMoving ? Math.sin(this.elapsed * 8 + (i > 1 ? Math.PI : 0)) * 0.32 * sign : 0;
    });

    // 5. Wildlife customer VISIBLY walks to and from the Market Stall!
    if (this.customerMesh) {
      let cBob = Math.sin(this.elapsed * 2.5) * 0.035;
      if (this.customerState === 'arriving') {
        const goalX = 12.8;
        const goalZ = 5.7;
        const cdx = goalX - this.customerPos.x;
        const cdz = goalZ - this.customerPos.z;
        const cDist = Math.hypot(cdx, cdz);
        if (cDist > 0.12) {
          const spd = 2.4;
          this.customerPos.x += (cdx / cDist) * Math.min(cDist, spd * dt);
          this.customerPos.z += (cdz / cDist) * Math.min(cDist, spd * dt);
          this.customerYaw = Math.atan2(cdx, cdz);
          cBob = Math.abs(Math.sin(this.elapsed * 9.5)) * 0.16;
        } else {
          this.customerState = 'waiting';
          this.customerYaw = -2.25;
          this.audio.playCustomerArrive();
        }
      } else if (this.customerState === 'leaving') {
        const exitX = 18.0;
        const exitZ = 7.9;
        const cdx = exitX - this.customerPos.x;
        const cdz = exitZ - this.customerPos.z;
        const cDist = Math.hypot(cdx, cdz);
        this.customerLeaveTimer -= dt;
        if (cDist > 0.25 && this.customerLeaveTimer > 0) {
          const spd = 2.9;
          this.customerPos.x += (cdx / cDist) * Math.min(cDist, spd * dt);
          this.customerPos.z += (cdz / cDist) * Math.min(cDist, spd * dt);
          this.customerYaw = Math.atan2(cdx, cdz);
          cBob = Math.abs(Math.sin(this.elapsed * 12)) * 0.2;
        } else if (this.nextCustomerSpecies) {
          const nextSp = this.nextCustomerSpecies;
          this.nextCustomerSpecies = null;
          this.spawnCustomerNow(nextSp, false);
        }
      }
      this.customerMesh.position.set(this.customerPos.x, cBob, this.customerPos.z);
      this.customerMesh.rotation.y = this.customerYaw;
      const badge = this.customerMesh.getObjectByName('orderBadge');
      if (badge) {
        badge.visible = this.customerState === 'waiting';
        badge.rotation.y = this.elapsed * 2.1;
        badge.position.y = 1.62 + Math.sin(this.elapsed * 3.5) * 0.08;
      }
    }

    // 6. Click feedback ring
    if (this.clickRingLife > 0) {
      this.clickRingLife = Math.max(0, this.clickRingLife - dt);
      const t = 1 - this.clickRingLife / 0.7;
      (this.clickRing.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.7;
      this.clickRing.scale.setScalar(0.8 + t * 1.15);
    } else {
      (this.clickRing.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // 7. Gentle Kentucky fireflies drift
    const ffAttr = this.fireflies.geometry.attributes.position as THREE.BufferAttribute;
    const arr = ffAttr.array as Float32Array;
    for (let i = 0; i < ffAttr.count; i++) {
      const ix = i * 3;
      arr[ix] = this.fireflyBasePos[ix] + Math.sin(this.elapsed * 0.55 + i * 1.3) * 0.65;
      arr[ix + 1] = this.fireflyBasePos[ix + 1] + Math.sin(this.elapsed * 0.9 + i * 2.1) * 0.35;
      arr[ix + 2] = this.fireflyBasePos[ix + 2] + Math.cos(this.elapsed * 0.45 + i * 1.7) * 0.5;
    }
    ffAttr.needsUpdate = true;

    // 8. Wind chime gentle sway, waving American flag, butterflies + porchlight warm flicker
    if (this.houseUpgrades.windChimes.visible) {
      this.houseUpgrades.windChimes.rotation.z = Math.sin(this.elapsed * 1.6) * 0.04;
    }
    if (this.houseUpgrades.flagMesh) {
      this.houseUpgrades.flagMesh.rotation.y = 0.42 + Math.sin(this.elapsed * 2.1) * 0.12;
      this.houseUpgrades.flagMesh.rotation.z = Math.sin(this.elapsed * 3.4) * 0.035;
    }
    this.butterflies.forEach((bf, idx) => {
      const ang = this.elapsed * (0.48 + idx * 0.14) + idx * 2.15;
      const cx = idx === 0 ? -3.0 : idx === 1 ? 4.8 : -7.6;
      const cz = idx === 0 ? 9.4 : idx === 1 ? 8.8 : 3.6;
      const rx = 1.6 + idx * 0.45;
      const rz = 1.15 + idx * 0.25;
      const nx = cx + Math.cos(ang) * rx;
      const nz = cz + Math.sin(ang) * rz;
      const ny = 1.35 + Math.sin(this.elapsed * 2.8 + idx * 1.7) * 0.35;
      bf.rotation.y = Math.atan2(-Math.sin(ang) * rx, Math.cos(ang) * rz);
      bf.position.set(nx, ny, nz);
      const flap = Math.sin(this.elapsed * 14 + idx * 1.9) * 0.62;
      const wL = bf.getObjectByName('wingL');
      const wR = bf.getObjectByName('wingR');
      if (wL) wL.rotation.z = flap;
      if (wR) wR.rotation.z = -flap;
    });
    const basePorchIntensity = this.mood === 'dusk' ? 15.0 : this.mood === 'golden' ? 5.0 : 2.0;
    this.houseUpgrades.porchPointLight.intensity =
      basePorchIntensity + Math.sin(this.elapsed * 3.1) * 0.35;

    // 9. Pooled burst particles
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 7.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 4;
      p.mesh.rotation.y += dt * 3;
      const s = Math.max(0.01, p.life / p.maxLife);
      p.mesh.scale.setScalar(s);
    }

    // 10. Camera choreography (Title live pan vs Gameplay isometric follow)
    if (this.phase === 'title') {
      const swayX = Math.sin(this.elapsed * 0.16) * 2.8;
      const swayZ = Math.cos(this.elapsed * 0.14) * 1.2;
      _targetLook.set(0.0 + swayX * 0.2, 1.4, 1.1);
      this.camera.position.set(14.5 + swayX, 13.8, 15.2 + swayZ);
      this.camera.lookAt(_targetLook);
    } else {
      const goalX = THREE.MathUtils.clamp(this.playerPos.x * 0.5, -6.8, 6.8);
      const goalZ = THREE.MathUtils.clamp(this.playerPos.z * 0.45 - 0.1, -2.2, 5.8);
      _targetLook.set(
        THREE.MathUtils.damp(this.camera.userData.lookX ?? 0, goalX, 4.5, dt),
        1.1,
        THREE.MathUtils.damp(this.camera.userData.lookZ ?? 0, goalZ, 4.5, dt),
      );
      this.camera.userData.lookX = _targetLook.x;
      this.camera.userData.lookZ = _targetLook.z;
      this.camera.position.set(
        _targetLook.x + _camOffset.x,
        _targetLook.y + _camOffset.y,
        _targetLook.z + _camOffset.z,
      );
      this.camera.lookAt(_targetLook);
    }

    // 11. Throttled immutable React HUD snapshots (never re-render canvas!)
    const nowMs = performance.now();
    if (nowMs - this.lastSnapshotTime > 160 || nearestId !== this.lastNearestId) {
      this.lastSnapshotTime = nowMs;
      this.lastNearestId = nearestId;
      this.callbacks.onSnapshot({
        playerX: this.playerPos.x,
        playerZ: this.playerPos.z,
        nearestStationId: nearestId,
        nearestStationDist: Number.isFinite(nearestDist) ? nearestDist : 99,
        denverStatus: this.denverGuideStation
          ? `Guiding to ${STATIONS.find((s) => s.id === this.denverGuideStation)?.shortLabel ?? 'yard'}`
          : 'By your side',
        walkingToStationId: this.pendingStationOpen,
        isMoving,
      });
    }
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);

    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    dom.removeEventListener('pointerup', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.textures.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mt) => mt.dispose());
        else m.material?.dispose();
      }
    });
    this.renderer.dispose();
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom);
    }
  }
}
