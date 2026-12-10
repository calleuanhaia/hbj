import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Landmark,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  playSonicVoiceClipById,
  playUiTick,
  preloadSonicKartVoices,
  stopSonicKartVoices,
} from '../game/audio';
import { repairCjModelSkinWeights } from '../game/kartScene3d';
import {
  getMuseumExhibitById,
  MUSEUM_EXHIBITS,
  MuseumCameraPresetId,
  MuseumPoseId,
} from '../game/museumCatalog';
import { RetroCharacterId } from '../game/retroCharacters';

interface CharacterMuseumModalProps {
  unlockedRetroChars?: RetroCharacterId[];
  onClose: () => void;
}

interface ModelMetrics {
  meshCount: number;
  boneCount: number;
  triangleCount: number;
}

const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function rotateBoneInWorldSpace(
  bone: THREE.Object3D | undefined,
  worldAxis: THREE.Vector3,
  angleRad: number
): void {
  if (!bone || !bone.parent) return;
  bone.parent.updateMatrixWorld(true);
  const parentWorldQuat = new THREE.Quaternion();
  bone.parent.getWorldQuaternion(parentWorldQuat);
  const worldDelta = new THREE.Quaternion().setFromAxisAngle(
    worldAxis.clone().normalize(),
    angleRad
  );
  const localDelta = parentWorldQuat
    .clone()
    .invert()
    .multiply(worldDelta)
    .multiply(parentWorldQuat);
  bone.quaternion.premultiply(localDelta);
  bone.updateMatrixWorld(true);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 120);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.32)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGalleryFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0d1017';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function disposeThreeScene(scene: THREE.Scene): void {
  if (scene.environment instanceof THREE.Texture) {
    scene.environment.dispose();
  }
  scene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        const std = m as THREE.MeshStandardMaterial;
        std.map?.dispose();
        std.normalMap?.dispose();
        std.roughnessMap?.dispose();
        std.metalnessMap?.dispose();
        std.emissiveMap?.dispose();
        std.dispose();
      }
    }
  });
}

export function CharacterMuseumModal({
  unlockedRetroChars = [],
  onClose,
}: CharacterMuseumModalProps) {
  const [selectedId, setSelectedId] = useState<string>(MUSEUM_EXHIBITS[0].id);
  const [poseId, setPoseId] = useState<MuseumPoseId>(MUSEUM_EXHIBITS[0].poses[0].id);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>(
    'loading'
  );
  const [contextLost, setContextLost] = useState<boolean>(false);
  const [metrics, setMetrics] = useState<ModelMetrics | null>(null);

  const exhibit = useMemo(() => getMuseumExhibitById(selectedId), [selectedId]);
  const isCollected = exhibit.retroCharId
    ? unlockedRetroChars.includes(exhibit.retroCharId)
    : true;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const poseIdRef = useRef<MuseumPoseId>(poseId);
  poseIdRef.current = poseId;
  const autoRotateRef = useRef<boolean>(autoRotate);
  autoRotateRef.current = autoRotate;

  const applyPoseCallbackRef = useRef<((p: MuseumPoseId) => void) | null>(null);
  const setCameraPresetCallbackRef = useRef<
    ((preset: MuseumCameraPresetId) => void) | null
  >(null);
  const setAutoRotateCallbackRef = useRef<((enabled: boolean) => void) | null>(
    null
  );

  useEffect(() => {
    preloadSonicKartVoices();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        playUiTick();
        onClose();
      } else if (e.key.toLowerCase() === 'h') {
        setHudCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopSonicKartVoices();
    };
  }, [onClose]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    setLoadStatus('loading');
    setMetrics(null);
    setContextLost(false);

    const isSoftwareGl = detectSoftwareWebGL();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(300, container.clientHeight);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setLoadStatus('error');
      return;
    }

    renderer.setSize(width, height);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b0e15);
    scene.fog = new THREE.FogExp2(0x0b0e15, 0.055);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(
      new RoomEnvironment(),
      0.04
    ).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 80);
    camera.position.set(1.65, 1.85, 3.65);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.28, 0);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.45;
    controls.maxDistance = 6.8;
    controls.minPolarAngle = 0.32;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 1.35;
    controls.update();

    // 3-Point Museum Gallery Lighting
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.35);
    keyLight.position.set(2.8, 5.2, 3.4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.6;
    keyLight.shadow.camera.right = 2.6;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -1.6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xf59e0b, 1.35);
    rimLight.position.set(-2.8, 3.2, -3.2);
    scene.add(rimLight);

    const accentSpot = new THREE.SpotLight(
      new THREE.Color(exhibit.accentColor),
      3.2,
      10,
      Math.PI / 5,
      0.55,
      1.4
    );
    accentSpot.position.set(0, 4.4, 1.2);
    accentSpot.target.position.set(0, 1.2, 0);
    scene.add(accentSpot, accentSpot.target);

    // Gallery Floor
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const floorMat = new THREE.MeshStandardMaterial({
      map: createGalleryFloorGridTexture(maxAniso),
      roughness: 0.72,
      metalness: 0.12,
    });
    const galleryFloor = new THREE.Mesh(
      new THREE.CircleGeometry(18, 48),
      floorMat
    );
    galleryFloor.rotation.x = -Math.PI / 2;
    galleryFloor.position.y = 0;
    galleryFloor.receiveShadow = !isSoftwareGl;
    scene.add(galleryFloor);

    // Composite 3-Part Museum Exhibit Plinth
    const plinthGroup = new THREE.Group();
    const plinthTopY = 0.28;

    const baseStep = new THREE.Mesh(
      new THREE.CylinderGeometry(1.16, 1.26, 0.14, 32),
      new THREE.MeshStandardMaterial({
        color: 0x181c26,
        roughness: 0.42,
        metalness: 0.18,
      })
    );
    baseStep.position.y = 0.07;
    baseStep.receiveShadow = !isSoftwareGl;

    const brassCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.01, 1.05, 0.06, 32),
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.2,
        metalness: 0.92,
      })
    );
    brassCollar.position.y = 0.17;

    const topPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.96, 1.0, 0.08, 32),
      new THREE.MeshPhysicalMaterial({
        color: 0x101822,
        roughness: 0.18,
        metalness: 0.25,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
      })
    );
    topPlate.position.y = 0.24;
    topPlate.receiveShadow = !isSoftwareGl;

    const emeraldInlay = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 0.92, 48),
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(exhibit.accentColor),
        emissive: new THREE.Color(exhibit.accentColor),
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );
    emeraldInlay.rotation.x = -Math.PI / 2;
    emeraldInlay.position.y = plinthTopY + 0.004;

    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.25, 1.25),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
      })
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = plinthTopY + 0.008;

    plinthGroup.add(baseStep, brassCollar, topPlate, emeraldInlay, contactShadow);
    scene.add(plinthGroup);

    // Exhibit Model Container
    const exhibitHolder = new THREE.Group();
    exhibitHolder.position.y = plinthTopY;
    scene.add(exhibitHolder);

    // Camera transition state (damped, cancelled immediately on OrbitControls start)
    let transitionActive = false;
    const goalPos = new THREE.Vector3(1.65, 1.85, 3.65);
    const goalTarget = new THREE.Vector3(0, 1.28, 0);

    // On-demand render scheduler & Software WebGL loop guard
    let disposed = false;
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let loopRunning = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync =
        typeof gl.fenceSync === 'function'
          ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
          : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const needsContinuousLoop = () =>
      (!isSoftwareGl && (controls.autoRotate || controls.enableDamping)) ||
      transitionActive;

    const requestRender = () => {
      if (disposed || loopRunning) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = window.requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        controls.update();
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    let lastTime = performance.now();
    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      if (transitionActive) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          goalPos.x,
          7,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          goalPos.y,
          7,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          goalPos.z,
          7,
          dt
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          goalTarget.x,
          7,
          dt
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          goalTarget.y,
          7,
          dt
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          goalTarget.z,
          7,
          dt
        );
        if (
          _camGoal.copy(camera.position).distanceTo(goalPos) < 0.015 &&
          _targetGoal.copy(controls.target).distanceTo(goalTarget) < 0.015
        ) {
          camera.position.copy(goalPos);
          controls.target.copy(goalTarget);
          transitionActive = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (!needsContinuousLoop()) {
        loopRunning = false;
        return;
      }

      if (isSoftwareGl) {
        afterDraw(() => tick(performance.now()));
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const startOrPokeRender = () => {
      if (disposed) return;
      if (needsContinuousLoop()) {
        if (!loopRunning) {
          loopRunning = true;
          lastTime = performance.now();
          frameId = window.requestAnimationFrame(tick);
        }
      } else {
        requestRender();
      }
    };

    controls.addEventListener('start', () => {
      transitionActive = false;
    });
    controls.addEventListener('change', () => {
      if (!loopRunning) requestRender();
    });

    setAutoRotateCallbackRef.current = (enabled: boolean) => {
      controls.autoRotate = !isSoftwareGl && enabled;
      if (!enabled && isSoftwareGl) {
        // One static render when toggled off on software WebGL
        requestRender();
      } else {
        startOrPokeRender();
      }
    };

    setCameraPresetCallbackRef.current = (preset: MuseumCameraPresetId) => {
      if (preset === 'portrait') {
        goalPos.set(0.35, 1.98, 1.75);
        goalTarget.set(0, 1.82, 0);
      } else if (preset === 'rear') {
        goalPos.set(-1.35, 1.82, -3.2);
        goalTarget.set(0, 1.26, 0);
      } else {
        goalPos.set(1.65, 1.85, 3.65);
        goalTarget.set(0, 1.28, 0);
      }
      if (isSoftwareGl) {
        camera.position.copy(goalPos);
        controls.target.copy(goalTarget);
        controls.update();
        requestRender();
      } else {
        transitionActive = true;
        startOrPokeRender();
      }
    };

    // Load .glb model and store initial bind quaternions for clean pose switching
    let loadedModel: THREE.Object3D | null = null;
    const bindBones: Array<{ bone: THREE.Bone; bindQuat: THREE.Quaternion }> = [];

    const applyCharacterPose = (targetPose: MuseumPoseId) => {
      if (!loadedModel) return;
      for (const entry of bindBones) {
        entry.bone.quaternion.copy(entry.bindQuat);
      }
      loadedModel.updateMatrixWorld(true);

      const axisX = new THREE.Vector3(1, 0, 0);
      const axisY = new THREE.Vector3(0, 1, 0);
      const axisZ = new THREE.Vector3(0, 0, 1);

      const pelvis = loadedModel.getObjectByName('pelvis_02');
      const leftThigh = loadedModel.getObjectByName('leg_left_thigh_03');
      const rightThigh = loadedModel.getObjectByName('leg_right_thigh_07');
      const leftKnee = loadedModel.getObjectByName('leg_left_knee_04');
      const rightKnee = loadedModel.getObjectByName('leg_right_knee_08');
      const leftAnkle = loadedModel.getObjectByName('leg_left_ankle_05');
      const rightAnkle = loadedModel.getObjectByName('leg_right_ankle_09');
      const spineLower = loadedModel.getObjectByName('spine_lower_011');
      const spineMiddle = loadedModel.getObjectByName('spine_middle_012');
      const headLower = loadedModel.getObjectByName('head_neck_lower_014');
      const leftClavicle = loadedModel.getObjectByName('arm_left_shoulder_1_038');
      const rightClavicle = loadedModel.getObjectByName('arm_right_shoulder_1_048');
      const leftShoulder = loadedModel.getObjectByName('arm_left_shoulder_2_039');
      const rightShoulder = loadedModel.getObjectByName('arm_right_shoulder_2_049');
      const leftElbow = loadedModel.getObjectByName('arm_left_elbow_040');
      const rightElbow = loadedModel.getObjectByName('arm_right_elbow_050');
      const leftWrist = loadedModel.getObjectByName('arm_left_wrist_041');
      const rightWrist = loadedModel.getObjectByName('arm_right_wrist_051');

      const curlFingers = (sign: number, prefix: string) => {
        for (const suffix of ['1a_045', '1b_046', '2a_042', '2b_043']) {
          const name = prefix === 'arm_right_finger_'
            ? prefix + suffix.replace('_045', '_055').replace('_046', '_056').replace('_042', '_052').replace('_043', '_053')
            : prefix + suffix;
          rotateBoneInWorldSpace(loadedModel?.getObjectByName(name), axisZ, sign * 0.52);
        }
      };

      if (targetPose === 'grove_stance') {
        rotateBoneInWorldSpace(leftClavicle, axisZ, -0.08);
        rotateBoneInWorldSpace(rightClavicle, axisZ, 0.08);
        rotateBoneInWorldSpace(leftShoulder, axisZ, -1.28);
        rotateBoneInWorldSpace(leftElbow, axisY, -0.22);
        rotateBoneInWorldSpace(rightShoulder, axisZ, 1.28);
        rotateBoneInWorldSpace(rightElbow, axisY, 0.22);
        loadedModel.position.set(0, 0, 0);
      } else if (targetPose === 'lowrider_seat') {
        // Seated pelvis + outward knee splay so thighs & shoes never pinch
        rotateBoneInWorldSpace(pelvis, axisX, -0.10);
        rotateBoneInWorldSpace(leftThigh, axisX, -1.26);
        rotateBoneInWorldSpace(leftThigh, axisY, 0.14);
        rotateBoneInWorldSpace(rightThigh, axisX, -1.26);
        rotateBoneInWorldSpace(rightThigh, axisY, -0.14);
        rotateBoneInWorldSpace(leftKnee, axisX, 1.34);
        rotateBoneInWorldSpace(rightKnee, axisX, 1.34);
        rotateBoneInWorldSpace(leftAnkle, axisX, 0.12);
        rotateBoneInWorldSpace(rightAnkle, axisX, 0.12);

        // Relaxed driving posture leaning slightly toward the wheel
        rotateBoneInWorldSpace(spineLower, axisX, 0.05);
        rotateBoneInWorldSpace(spineMiddle, axisX, 0.04);
        rotateBoneInWorldSpace(headLower, axisX, -0.04);

        // Drop clavicles and upper arms DOWN first so elbows don't corkscrew
        rotateBoneInWorldSpace(leftClavicle, axisZ, -0.14);
        rotateBoneInWorldSpace(leftClavicle, axisY, -0.16);
        rotateBoneInWorldSpace(leftShoulder, axisZ, -0.96);
        rotateBoneInWorldSpace(leftShoulder, axisY, -0.78);
        rotateBoneInWorldSpace(leftElbow, axisX, -0.82);
        rotateBoneInWorldSpace(leftElbow, axisY, -0.24);
        rotateBoneInWorldSpace(leftWrist, axisZ, 0.18);

        rotateBoneInWorldSpace(rightClavicle, axisZ, 0.14);
        rotateBoneInWorldSpace(rightClavicle, axisY, 0.16);
        rotateBoneInWorldSpace(rightShoulder, axisZ, 0.96);
        rotateBoneInWorldSpace(rightShoulder, axisY, 0.78);
        rotateBoneInWorldSpace(rightElbow, axisX, -0.82);
        rotateBoneInWorldSpace(rightElbow, axisY, 0.24);
        rotateBoneInWorldSpace(rightWrist, axisZ, -0.18);

        curlFingers(-1, 'arm_left_finger_');
        curlFingers(1, 'arm_right_finger_');
        loadedModel.position.set(0, 0, -0.08);
      } else if (targetPose === 'sonic_stance') {
        const sHead = loadedModel.getObjectByName('Head_06');
        const sSpine1 = loadedModel.getObjectByName('Spine1_01');
        const sShoulderL = loadedModel.getObjectByName('Shoulder_L_048');
        const sShoulderR = loadedModel.getObjectByName('Shoulder_R_068');
        const sUpperArmL = loadedModel.getObjectByName('UpperArm_L_049');
        const sUpperArmR = loadedModel.getObjectByName('UpperArm_R_069');
        const sForeArmL = loadedModel.getObjectByName('ForeArm_L_050');
        const sForeArmR = loadedModel.getObjectByName('ForeArm_R_070');
        const sHandL = loadedModel.getObjectByName('Hand_L_051');
        const sHandR = loadedModel.getObjectByName('Hand_R_071');
        const sThighL = loadedModel.getObjectByName('Thigh_L_091');
        const sThighR = loadedModel.getObjectByName('Thigh_R_097');
        const sCalfL = loadedModel.getObjectByName('Calf_L_092');
        const sCalfR = loadedModel.getObjectByName('Calf_R_098');

        rotateBoneInWorldSpace(sSpine1, axisY, -0.1);
        rotateBoneInWorldSpace(sHead, axisY, 0.14);
        rotateBoneInWorldSpace(sHead, axisX, 0.05);

        rotateBoneInWorldSpace(sShoulderL, axisZ, -0.1);
        rotateBoneInWorldSpace(sUpperArmL, axisZ, -1.06);
        rotateBoneInWorldSpace(sUpperArmL, axisY, 0.16);
        rotateBoneInWorldSpace(sForeArmL, axisY, -0.48);
        rotateBoneInWorldSpace(sHandL, axisY, -0.12);

        rotateBoneInWorldSpace(sShoulderR, axisZ, 0.1);
        rotateBoneInWorldSpace(sUpperArmR, axisZ, 1.06);
        rotateBoneInWorldSpace(sUpperArmR, axisY, -0.16);
        rotateBoneInWorldSpace(sForeArmR, axisY, 0.48);
        rotateBoneInWorldSpace(sHandR, axisY, 0.12);

        // Relaxed athletic stance
        rotateBoneInWorldSpace(sThighL, axisZ, -0.06);
        rotateBoneInWorldSpace(sThighR, axisZ, 0.06);
        rotateBoneInWorldSpace(sCalfL, axisX, 0.08);
        rotateBoneInWorldSpace(sCalfR, axisX, 0.08);

        for (const fName of ['Index1_L_055', 'Middle1_L_058', 'Ring1_L_061', 'Pinky1_L_064']) {
          rotateBoneInWorldSpace(loadedModel.getObjectByName(fName), axisZ, -0.45);
        }
        for (const fName of ['Index1_R_075', 'Middle1_R_078', 'Ring1_R_081', 'Pinky1_R_084']) {
          rotateBoneInWorldSpace(loadedModel.getObjectByName(fName), axisZ, 0.45);
        }
        loadedModel.position.set(0, 0, 0);
      } else if (targetPose === 'speedstar_seat') {
        const sHips = loadedModel.getObjectByName('Hips_02');
        const sSpine = loadedModel.getObjectByName('Spine_04');
        const sSpine1 = loadedModel.getObjectByName('Spine1_01');
        const sHead = loadedModel.getObjectByName('Head_06');
        const sShoulderL = loadedModel.getObjectByName('Shoulder_L_048');
        const sShoulderR = loadedModel.getObjectByName('Shoulder_R_068');
        const sUpperArmL = loadedModel.getObjectByName('UpperArm_L_049');
        const sUpperArmR = loadedModel.getObjectByName('UpperArm_R_069');
        const sForeArmL = loadedModel.getObjectByName('ForeArm_L_050');
        const sForeArmR = loadedModel.getObjectByName('ForeArm_R_070');
        const sThighL = loadedModel.getObjectByName('Thigh_L_091');
        const sThighR = loadedModel.getObjectByName('Thigh_R_097');
        const sCalfL = loadedModel.getObjectByName('Calf_L_092');
        const sCalfR = loadedModel.getObjectByName('Calf_R_098');
        const sFootL = loadedModel.getObjectByName('Foot_L_093');
        const sFootR = loadedModel.getObjectByName('Foot_R_099');

        rotateBoneInWorldSpace(sHips, axisX, -0.1);
        rotateBoneInWorldSpace(sThighL, axisX, -1.24);
        rotateBoneInWorldSpace(sThighL, axisY, 0.16);
        rotateBoneInWorldSpace(sThighR, axisX, -1.24);
        rotateBoneInWorldSpace(sThighR, axisY, -0.16);
        rotateBoneInWorldSpace(sCalfL, axisX, 1.32);
        rotateBoneInWorldSpace(sCalfR, axisX, 1.32);
        rotateBoneInWorldSpace(sFootL, axisX, 0.12);
        rotateBoneInWorldSpace(sFootR, axisX, 0.12);

        rotateBoneInWorldSpace(sSpine, axisX, 0.08);
        rotateBoneInWorldSpace(sSpine1, axisX, 0.06);
        rotateBoneInWorldSpace(sHead, axisX, -0.1);

        rotateBoneInWorldSpace(sShoulderL, axisZ, -0.12);
        rotateBoneInWorldSpace(sUpperArmL, axisZ, -0.82);
        rotateBoneInWorldSpace(sUpperArmL, axisY, -0.86);
        rotateBoneInWorldSpace(sForeArmL, axisX, -0.45);
        rotateBoneInWorldSpace(sForeArmL, axisY, -0.32);

        rotateBoneInWorldSpace(sShoulderR, axisZ, 0.12);
        rotateBoneInWorldSpace(sUpperArmR, axisZ, 0.82);
        rotateBoneInWorldSpace(sUpperArmR, axisY, 0.86);
        rotateBoneInWorldSpace(sForeArmR, axisX, -0.45);
        rotateBoneInWorldSpace(sForeArmR, axisY, 0.32);

        for (const fName of ['Index1_L_055', 'Middle1_L_058', 'Ring1_L_061', 'Pinky1_L_064']) {
          rotateBoneInWorldSpace(loadedModel.getObjectByName(fName), axisZ, -0.78);
        }
        for (const fName of ['Index1_R_075', 'Middle1_R_078', 'Ring1_R_081', 'Pinky1_R_084']) {
          rotateBoneInWorldSpace(loadedModel.getObjectByName(fName), axisZ, 0.78);
        }
        loadedModel.position.set(0, 0, -0.08);
      } else {
        loadedModel.position.set(0, 0, 0);
      }

      // Ground feet/sneakers cleanly onto plinth top in every museum pose
      loadedModel.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(loadedModel);
      if (Number.isFinite(b.min.y)) {
        loadedModel.position.y -= b.min.y - plinthTopY;
      }

      startOrPokeRender();
    };

    applyPoseCallbackRef.current = applyCharacterPose;

    const loader = new GLTFLoader();
    loader.load(
      exhibit.modelPath,
      (gltf) => {
        if (disposed) {
          gltf.scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh) obj.geometry?.dispose();
          });
          return;
        }

        const model = gltf.scene;
        if (exhibit.id === 'cj_ps2') {
          repairCjModelSkinWeights(model);
        }
        let meshCount = 0;
        let boneCount = 0;
        let triangleCount = 0;

        model.traverse((obj) => {
          if (obj instanceof THREE.Bone) {
            boneCount += 1;
            bindBones.push({ bone: obj, bindQuat: obj.quaternion.clone() });
          }
          if (obj instanceof THREE.Mesh) {
            meshCount += 1;
            obj.castShadow = !isSoftwareGl;
            obj.receiveShadow = !isSoftwareGl;
            obj.frustumCulled = false;
            const geom = obj.geometry;
            if (geom) {
              triangleCount += geom.index
                ? Math.round(geom.index.count / 3)
                : Math.round((geom.attributes.position?.count ?? 0) / 3);
            }
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (m instanceof THREE.MeshStandardMaterial) {
                m.roughness = Math.max(m.roughness, 0.72);
                m.metalness = Math.min(m.metalness, 0.08);
              }
            }
          }
        });

        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const scale = size.y > 0.01 ? exhibit.targetHeight / size.y : 1.0;
        model.scale.setScalar(scale);

        loadedModel = model;
        exhibitHolder.add(model);
        applyCharacterPose(poseIdRef.current);

        setMetrics({
          meshCount,
          boneCount,
          triangleCount,
        });
        if (!isSoftwareGl) {
          renderer.compile(scene, camera);
        }
        controls.update();
        renderer.render(scene, camera);
        setLoadStatus('ready');
        startOrPokeRender();
      },
      undefined,
      () => {
        if (!disposed) {
          setLoadStatus('error');
        }
      }
    );

    const onResize = () => {
      if (disposed || !container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(300, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (!loopRunning) requestRender();
    };
    window.addEventListener('resize', onResize);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
      startOrPokeRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    startOrPokeRender();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      disposeThreeScene(scene);
      renderer.dispose();
      applyPoseCallbackRef.current = null;
      setCameraPresetCallbackRef.current = null;
      setAutoRotateCallbackRef.current = null;
    };
  }, [exhibit]);

  useEffect(() => {
    applyPoseCallbackRef.current?.(poseId);
  }, [poseId]);

  useEffect(() => {
    setAutoRotateCallbackRef.current?.(autoRotate);
  }, [autoRotate]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="museum-modal-title"
      data-testid="character-museum-modal"
      className="fixed inset-0 z-50 bg-[#080a10] text-[#f8f6f0] flex flex-col overflow-hidden"
    >
      {/* Top Bar (3-zone editorial header) */}
      <header className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-[#222836] bg-[#0b0e15] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 text-[#080a10] flex items-center justify-center shrink-0"
            style={{ backgroundColor: exhibit.accentColor }}
          >
            <Landmark className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2
              id="museum-modal-title"
              className="font-display text-2xl font-extrabold uppercase tracking-wider text-[#f8f6f0] truncate"
            >
              3D Character Museum
            </h2>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-[#94a3b8] whitespace-nowrap">
          <span>
            {MUSEUM_EXHIBITS.length}{' '}
            {MUSEUM_EXHIBITS.length === 1 ? 'Exhibit' : 'Exhibits'} on Display
          </span>
          <span aria-hidden="true">·</span>
          <span>Orbit &amp; Inspect</span>
        </div>

        <button
          type="button"
          data-testid="museum-close-btn"
          onClick={() => {
            playUiTick();
            onClose();
          }}
          aria-label="Close 3D Museum"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#161b26] hover:bg-[#1f2636] border border-[#334155] font-mono text-xs uppercase text-[#f8f6f0] cursor-pointer whitespace-nowrap shrink-0"
        >
          <X className="w-4 h-4" />
          <span>Close</span>
        </button>
      </header>

      {/* Main Gallery Split */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row">
        {/* 3D Turntable Stage */}
        <div className="relative flex-1 min-h-[340px] bg-[#0b0e15]">
          <div ref={mountRef} className="w-full h-full" data-testid="museum-3d-canvas-mount" />

          {/* Subtle Top-Left Exhibit Selector Strip */}
          <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-1.5">
            {MUSEUM_EXHIBITS.map((item) => {
              const active = item.id === exhibit.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`museum-select-${item.id}`}
                  onClick={() => {
                    playUiTick();
                    if (item.id === 'sonic_md') {
                      playSonicVoiceClipById('sonic_action_here_we_go');
                    } else {
                      stopSonicKartVoices();
                    }
                    setSelectedId(item.id);
                    setPoseId(item.poses[0].id);
                  }}
                  style={
                    active
                      ? {
                          backgroundColor: item.accentColor,
                          borderColor: item.accentColor,
                          color: '#080a10',
                        }
                      : undefined
                  }
                  className={`px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'font-bold'
                      : 'bg-[#111520]/90 text-[#cbd5e1] border-[#334155] hover:border-[#94a3b8]'
                  }`}
                >
                  {item.name}
                </button>
              );
            })}
          </div>

          {/* Loading / Error / Context Loss Overlay */}
          {(loadStatus !== 'ready' || contextLost) && (
            <div className="absolute inset-0 z-10 flex items-center justify-center pointer-events-none">
              <div className="px-5 py-3 bg-[#10131c]/95 border border-[#334155] font-mono text-xs text-[#e2e8f0]">
                {contextLost
                  ? 'WebGL context paused — restoring gallery stage...'
                  : loadStatus === 'error'
                    ? 'Could not initialize 3D viewport on this device.'
                    : 'Loading 3D exhibit model...'}
              </div>
            </div>
          )}

          {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center max-w-[95vw]">
            <button
              type="button"
              onClick={() => {
                playUiTick();
                setHudCollapsed((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#10131c]/95 border border-b-0 border-[#334155] font-mono text-[11px] text-[#cbd5e1] hover:text-[#f8f6f0] cursor-pointer whitespace-nowrap"
            >
              {hudCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Show Controls</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Hide Controls</span>
                </>
              )}
            </button>

            {!hudCollapsed && (
              <div className="flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 bg-[#10131c]/95 border border-[#334155] shadow-[6px_6px_0px_#05070b]">
                {/* Pose Switcher */}
                <div className="flex items-center gap-1 pr-2 border-r border-[#2a3142]">
                  {exhibit.poses.map((pose) => (
                    <button
                      key={pose.id}
                      type="button"
                      data-testid={`museum-pose-${pose.id}`}
                      onClick={() => {
                        playUiTick();
                        setPoseId(pose.id);
                        if (exhibit.id === 'sonic_md') {
                          playSonicVoiceClipById(
                            pose.id === 'speedstar_seat'
                              ? 'sonic_action_supersonic_speed'
                              : 'sonic_action_here_we_go'
                          );
                        }
                      }}
                      style={
                        poseId === pose.id
                          ? { backgroundColor: exhibit.accentColor, color: '#080a10' }
                          : undefined
                      }
                      className={`px-2.5 py-1.5 text-[11px] font-mono uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        poseId === pose.id
                          ? 'font-bold'
                          : 'bg-[#171c29] text-[#cbd5e1] hover:text-[#f8f6f0]'
                      }`}
                    >
                      {pose.label}
                    </button>
                  ))}
                </div>

                {/* Camera Presets */}
                <div className="flex items-center gap-1 pr-2 border-r border-[#2a3142]">
                  {(
                    [
                      { id: 'full', label: 'Full' },
                      { id: 'portrait', label: 'Portrait' },
                      { id: 'rear', label: 'Rear' },
                    ] as const
                  ).map((cam) => (
                    <button
                      key={cam.id}
                      type="button"
                      data-testid={`museum-cam-${cam.id}`}
                      onClick={() => {
                        playUiTick();
                        setCameraPresetCallbackRef.current?.(cam.id);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#171c29] hover:bg-[#232b3e] text-[11px] font-mono uppercase text-[#cbd5e1] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Camera className="w-3 h-3 text-[#f59e0b]" />
                      <span>{cam.label}</span>
                    </button>
                  ))}
                </div>

                {/* Turntable & Reset */}
                <button
                  type="button"
                  data-testid="museum-autorotate-btn"
                  onClick={() => {
                    playUiTick();
                    setAutoRotate((prev) => !prev);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-mono uppercase border cursor-pointer whitespace-nowrap shrink-0 ${
                    autoRotate
                      ? 'bg-[#1e293b] border-[#f59e0b]/70 text-[#fde047]'
                      : 'bg-[#171c29] border-[#334155] text-[#94a3b8]'
                  }`}
                >
                  <RotateCw className="w-3 h-3" />
                  <span>{autoRotate ? 'Spin On' : 'Spin Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playUiTick();
                    setPoseId(exhibit.poses[0].id);
                    setCameraPresetCallbackRef.current?.('full');
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#171c29] hover:bg-[#232b3e] text-[11px] font-mono uppercase text-[#cbd5e1] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Curatorial Plaque */}
        <aside className="w-full lg:w-[360px] shrink-0 border-t lg:border-t-0 lg:border-l border-[#222836] bg-[#10131c] p-5 sm:p-6 overflow-y-auto flex flex-col justify-between gap-6">
          <div className="space-y-5">
            {/* Unboxed Museum Accession Metadata */}
            <div className="space-y-1">
              <div
                className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-widest"
                style={{ color: exhibit.accentColor }}
              >
                <span>{exhibit.accessionCode}</span>
                <span aria-hidden="true">·</span>
                <span>{exhibit.platformLabel}</span>
              </div>
              <h3 className="font-display text-3xl font-extrabold uppercase tracking-wide text-[#f8f6f0]">
                {exhibit.name}
              </h3>
              <p className="text-xs font-mono uppercase tracking-wider text-[#94a3b8]">
                {exhibit.subtitle}
              </p>
            </div>

            {/* Pull Quote */}
            <blockquote className="py-3 border-y border-[#222836] italic text-base text-[#fde047]">
              {exhibit.quote}
            </blockquote>

            {/* Curatorial Description */}
            <div className="space-y-2.5 text-sm text-[#cbd5e1] leading-relaxed">
              <p>{exhibit.curatorialBio}</p>
              <p className="text-xs text-[#94a3b8]">{exhibit.provenanceNote}</p>
            </div>

            {/* Hairline Accession Specification List */}
            <dl className="border-t border-[#222836] divide-y divide-[#222836] text-xs">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="font-mono uppercase text-[#94a3b8]">Origin</dt>
                <dd className="text-right text-[#f8f6f0]">{exhibit.originGame}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="font-mono uppercase text-[#94a3b8]">Arcade Ride</dt>
                <dd className="text-right text-[#f8f6f0]">{exhibit.vehicleNote}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="font-mono uppercase text-[#94a3b8]">Unlock Status</dt>
                <dd
                  className={`text-right font-mono font-bold ${
                    isCollected ? 'text-[#4ade80]' : 'text-[#f59e0b]'
                  }`}
                >
                  {isCollected
                    ? exhibit.id === 'sonic_md'
                      ? 'Cartridge Collected'
                      : 'PS2 DVD Collected'
                    : 'Find in Hospital Annex'}
                </dd>
              </div>
              {metrics && (
                <>
                  <div className="py-2.5 flex items-center justify-between gap-3 tabular-nums">
                    <dt className="font-mono uppercase text-[#94a3b8]">
                      Geometry
                    </dt>
                    <dd className="text-right font-mono text-[#e2e8f0]">
                      {metrics.triangleCount.toLocaleString('en-US')} tris ·{' '}
                      {metrics.meshCount} meshes
                    </dd>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-3 tabular-nums">
                    <dt className="font-mono uppercase text-[#94a3b8]">
                      Skeleton
                    </dt>
                    <dd className="text-right font-mono text-[#e2e8f0]">
                      {metrics.boneCount} bones
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </div>

          <p className="font-mono text-[11px] text-[#64748b] pt-2 border-t border-[#222836]">
            Drag to orbit 360° · Scroll to zoom · Press H to toggle controls
          </p>
        </aside>
      </div>
    </div>
  );
}
