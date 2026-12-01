import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  BookOpen,
  Box,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  Pause,
  Play,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { PHENOMENA, type PhenomenonId } from '../data/bookContent';
import { buildPhenomenonScene } from '../three/buildPhenomenonScene';
import {
  buildRealisticDioramaScene,
  getRealistic3DLabels,
} from '../three/buildRealisticDioramaScene';
import { createGeologicalTextures } from '../three/proceduralTextures';
import type { PhenomenonSceneHandle } from '../three/sceneHelpers';
import { soundFx } from '../utils/soundFx';

interface PhenomenonViewer3DProps {
  phenomenonId: PhenomenonId;
  onBackToBook: () => void;
  onQuizMastered: (id: PhenomenonId) => void;
  isMastered: boolean;
}

const ACCENT_STYLES: Record<'amber' | 'sky' | 'crimson' | 'emerald', string> = {
  amber: 'border-amber-400/75 text-amber-50',
  sky: 'border-sky-400/75 text-sky-50',
  crimson: 'border-rose-400/75 text-rose-50',
  emerald: 'border-emerald-400/75 text-emerald-50',
};

const DOT_STYLES: Record<'amber' | 'sky' | 'crimson' | 'emerald', string> = {
  amber: 'bg-amber-400',
  sky: 'bg-sky-400',
  crimson: 'bg-rose-400',
  emerald: 'bg-emerald-400',
};

// Pre-allocated vector outside render loop (zero GC)
const _projVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const PhenomenonViewer3D: React.FC<PhenomenonViewer3DProps> = ({
  phenomenonId,
  onBackToBook,
  onQuizMastered,
  isMastered,
}) => {
  const item = PHENOMENA[phenomenonId];

  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelElsRef = useRef<Record<string, HTMLDivElement | null>>({});

  // Default to photorealistic 3D depth-relief simulation matching the realistic book visuals!
  const [simMode, setSimMode] = useState<'realistic' | 'schematic'>('realistic');
  const [isPlaying, setIsPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [paramValue, setParamValue] = useState<number>(item.parameter.defaultValue);
  const [showLabels, setShowLabels] = useState(true);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [drawerMode, setDrawerMode] = useState<'none' | 'concept' | 'quiz'>('none');
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [webglError, setWebglError] = useState(false);

  const activeLabels = useMemo(
    () => (simMode === 'realistic' ? getRealistic3DLabels(phenomenonId) : item.labels),
    [simMode, phenomenonId, item.labels],
  );

  // Sync mutable state into refs so WebGL canvas NEVER re-initializes on slider/UI clicks
  const stateRef = useRef({
    isPlaying: true,
    speed: 1,
    paramValue: item.parameter.defaultValue,
    showLabels: true,
    cameraGoalPos: null as THREE.Vector3 | null,
    cameraGoalTarget: null as THREE.Vector3 | null,
  });

  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    stateRef.current.speed = speed;
  }, [speed]);

  useEffect(() => {
    stateRef.current.paramValue = paramValue;
  }, [paramValue]);

  useEffect(() => {
    stateRef.current.showLabels = showLabels;
  }, [showLabels]);

  // Reset UI controls whenever phenomenon changes
  useEffect(() => {
    setParamValue(item.parameter.defaultValue);
    stateRef.current.paramValue = item.parameter.defaultValue;
    setSelectedChoice(null);
    setDrawerMode('none');
    setSimMode('realistic');
    setIsPlaying(true);
  }, [item]);

  // Camera view preset handler
  const defaultCamRef = useRef<{ pos: [number, number, number]; target: [number, number, number] }>({
    pos: [0.35, 1.35, 9.15],
    target: [0, -0.08, 0.1],
  });

  const moveCameraTo = (pos: [number, number, number], target: [number, number, number]) => {
    stateRef.current.cameraGoalPos = new THREE.Vector3(...pos);
    stateRef.current.cameraGoalTarget = new THREE.Vector3(...target);
  };

  // Mount & manage the Three.js WebGL scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = simMode === 'realistic' ? 1.08 : 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = 0x0b1220;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.022);

    // Procedural Studio Environment Reflection (RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      120,
    );

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minDistance = 4.4;
    controls.maxDistance = 15.5;

    if (simMode === 'realistic') {
      // Smooth Museum 3D Relief inspection bounds (prevents flipping behind the dark frame back)
      controls.minAzimuthAngle = -Math.PI * 0.34;
      controls.maxAzimuthAngle = Math.PI * 0.34;
      controls.minPolarAngle = Math.PI * 0.24;
      controls.maxPolarAngle = Math.PI * 0.62;
    } else {
      controls.maxPolarAngle = Math.PI * 0.49;
    }

    // Cancel scripted camera transition immediately when user interacts
    const onControlStart = () => {
      stateRef.current.cameraGoalPos = null;
      stateRef.current.cameraGoalTarget = null;
    };
    controls.addEventListener('start', onControlStart);

    // Balanced 3-Point Studio Lighting (Warm Key + Cool Hemisphere Fill + Rim Backlight)
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, simMode === 'realistic' ? 1.15 : 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e2, simMode === 'realistic' ? 1.85 : 2.05);
    keyLight.position.set(5.5, 8.5, 8.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 7;
    keyLight.shadow.camera.bottom = -7;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.8);
    rimLight.position.set(-7.5, 5.0, -5.5);
    scene.add(rimLight);

    // Build either the Photorealistic 3D Depth-Relief Diorama or the 360° Schematic Cutaway
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createGeologicalTextures(maxAniso);
    const sceneHandle: PhenomenonSceneHandle =
      simMode === 'realistic'
        ? buildRealisticDioramaScene(phenomenonId, textures, maxAniso)
        : buildPhenomenonScene(phenomenonId, textures);
    scene.add(sceneHandle.group);

    camera.position.set(...sceneHandle.cameraPosition);
    controls.target.set(...sceneHandle.cameraTarget);
    controls.update();

    defaultCamRef.current = {
      pos: sceneHandle.cameraPosition,
      target: sceneHandle.cameraTarget,
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Handle WebGL context loss gracefully
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => {
      setWebglError(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // Frame loop with software-WebGL afterDraw pacing
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let simElapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateProjectedLabels() {
      const w = container ? container.clientWidth : window.innerWidth;
      const h = container ? container.clientHeight : window.innerHeight;
      const visible = stateRef.current.showLabels;

      for (const lbl of activeLabels) {
        const el = labelElsRef.current[lbl.id];
        if (!el) continue;
        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _projVec.set(lbl.position[0], lbl.position[1], lbl.position[2]);
        _projVec.project(camera);

        if (_projVec.z > 1) {
          el.style.opacity = '0';
          continue;
        }
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        el.style.opacity = '1';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const rawDelta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (stateRef.current.isPlaying) {
        simElapsed += rawDelta * stateRef.current.speed;
      }

      // Smooth exponential camera preset transition
      if (stateRef.current.cameraGoalPos && stateRef.current.cameraGoalTarget) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          stateRef.current.cameraGoalPos.x,
          6,
          rawDelta,
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          stateRef.current.cameraGoalPos.y,
          6,
          rawDelta,
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          stateRef.current.cameraGoalPos.z,
          6,
          rawDelta,
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          stateRef.current.cameraGoalTarget.x,
          6,
          rawDelta,
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          stateRef.current.cameraGoalTarget.y,
          6,
          rawDelta,
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          stateRef.current.cameraGoalTarget.z,
          6,
          rawDelta,
        );

        if (camera.position.distanceTo(stateRef.current.cameraGoalPos) < 0.04) {
          stateRef.current.cameraGoalPos = null;
          stateRef.current.cameraGoalTarget = null;
        }
      }

      sceneHandle.update(simElapsed, rawDelta, stateRef.current.paramValue);
      controls.update();
      renderer.render(scene, camera);
      updateProjectedLabels();

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      sceneHandle.dispose();
      textures.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [phenomenonId, simMode, activeLabels]);

  // Keyboard shortcut H to toggle Cinema / Zen mode
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        onBackToBook();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onBackToBook]);

  const handleSelectQuizOption = (idx: number) => {
    setSelectedChoice(idx);
    const correct = idx === item.quiz.correctIndex;
    soundFx.playQuizFeedback(correct);
    if (correct) {
      onQuizMastered(phenomenonId);
    }
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0B1220] select-none">
      {/* Dedicated Isolated WebGL Canvas Container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Fallback when WebGL unavailable */}
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0B1220] p-6 z-20">
          <div className="max-w-md rounded-xl border border-slate-700 bg-slate-900 p-6 text-center space-y-3">
            <h3 className="text-lg font-bold text-slate-100">تعذّر تشغيل العرض ثلاثي الأبعاد</h3>
            <p className="text-sm text-slate-400">
              يبدو أن تسريع الرسوميات WebGL غير متاح حالياً. يمكنك العودة إلى الكتاب لقراءة الملخص المتحرك.
            </p>
            <button
              onClick={onBackToBook}
              className="px-4 py-2 text-sm font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors"
            >
              العودة إلى الكتاب
            </button>
          </div>
        </div>
      )}

      {/* 3D Projected Arabic Callout Labels with Crisp Pointer Stems */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
        {activeLabels.map((lbl) => (
          <div
            key={lbl.id}
            ref={(el) => {
              labelElsRef.current[lbl.id] = el;
            }}
            style={{ opacity: 0 }}
            className="absolute top-0 left-0 will-change-transform flex flex-col items-center transition-opacity duration-150"
          >
            <div
              className={`px-2.5 py-1 rounded-md bg-[#0F172A]/95 border text-xs font-bold shadow-xl whitespace-nowrap flex items-center gap-1.5 ${ACCENT_STYLES[lbl.accent]}`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${DOT_STYLES[lbl.accent]}`} />
              <span>{lbl.text}</span>
            </div>
            <div className="w-px h-3.5 bg-slate-300/75" />
            <div className={`w-1.5 h-1.5 rounded-full ${DOT_STYLES[lbl.accent]} shadow`} />
          </div>
        ))}
      </div>

      {/* Minimal Top-Right Phenomenon Title & Return Cue (Unobstructed Center) */}
      <div className="pointer-events-none absolute top-4 inset-x-4 z-20 flex items-start justify-between gap-4">
        <div className="pointer-events-auto bg-[#0F172A]/92 border border-slate-700/70 rounded-xl px-4 py-2.5 shadow-xl max-w-xl">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>{item.chapterTitle}</span>
            <span aria-hidden="true">·</span>
            <span>{simMode === 'realistic' ? 'محاكاة واقعية ثلاثية الأبعاد' : 'نموذج تخطيطي 360°'}</span>
            {isMastered && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-400 font-medium">تم الفهم</span>
              </>
            )}
          </div>
          <h2 className="text-base sm:text-lg font-bold text-slate-50 mt-0.5 leading-snug">
            {item.title}
          </h2>
        </div>

        <button
          onClick={onBackToBook}
          className="pointer-events-auto inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A]/92 border border-slate-700/70 text-sm font-semibold text-amber-200 hover:bg-slate-800 hover:text-amber-100 transition-colors shadow-xl whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-4 h-4" />
          <span>العودة إلى الكتاب</span>
        </button>
      </div>

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion, no backdrop-filter over WebGL) */}
      <div
        className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-30 w-[min(960px,95vw)] transition-transform duration-300 ease-out ${
          dockCollapsed ? 'translate-y-[calc(100%-26px)]' : 'translate-y-0'
        }`}
      >
        {/* Collapse / Expand Handle */}
        <div className="flex justify-center mb-1.5">
          <button
            onClick={() => setDockCollapsed((c) => !c)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg rounded-b-md bg-[#0F172A]/95 border border-slate-700/80 text-xs font-medium text-slate-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="w-3.5 h-3.5" />
                <span>إظهار أدوات التحكم</span>
              </>
            ) : (
              <>
                <ChevronDown className="w-3.5 h-3.5" />
                <span>إخفاء الأدوات</span>
              </>
            )}
          </button>
        </div>

        {/* Expandable Concept Explanation or Mini-Quiz Drawer */}
        {!dockCollapsed && drawerMode !== 'none' && (
          <div className="mb-2 rounded-xl bg-[#0F172A]/96 border border-slate-700/80 p-4 sm:p-5 shadow-2xl text-slate-100 max-h-[42vh] overflow-y-auto">
            {drawerMode === 'concept' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-amber-300">الخلاصة العلمية للظاهرة</h3>
                  <p className="text-sm text-slate-200 leading-relaxed">{item.definition}</p>
                  <ul className="space-y-1.5 pt-1">
                    {item.keyPoints.map((pt, idx) => (
                      <li key={idx} className="text-xs sm:text-sm text-slate-300 leading-relaxed flex items-start gap-2">
                        <span className="text-amber-400 font-bold mt-0.5">•</span>
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5 border-t md:border-t-0 md:border-r border-slate-700/70 pt-3 md:pt-0 md:pr-5">
                  <h3 className="text-sm font-bold text-sky-300">ماذا تلاحظ في المحاكاة ثلاثية الأبعاد؟</h3>
                  <ol className="space-y-2">
                    {item.steps.map((st, idx) => (
                      <li key={idx} className="text-xs sm:text-sm text-slate-200 leading-relaxed flex items-start gap-2.5">
                        <span className="font-mono-num text-xs font-bold text-amber-300 mt-0.5 shrink-0">
                          0{idx + 1}.
                        </span>
                        <span>{st}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-amber-300">اختبر فهمك السريع</h3>
                  <span className="text-xs text-slate-400">اختر الإجابة الصحيحة لتأكيد فهم الظاهرة</span>
                </div>
                <p className="text-sm sm:text-base font-semibold text-white">{item.quiz.question}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {item.quiz.options.map((opt, idx) => {
                    const isPicked = selectedChoice === idx;
                    const isRight = idx === item.quiz.correctIndex;
                    let cls =
                      'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-amber-400/60 hover:bg-slate-800';
                    if (selectedChoice !== null) {
                      if (isRight) {
                        cls = 'border-emerald-500 bg-emerald-950/70 text-emerald-100';
                      } else if (isPicked) {
                        cls = 'border-rose-500 bg-rose-950/70 text-rose-100';
                      } else {
                        cls = 'border-slate-800 bg-slate-900/60 text-slate-500';
                      }
                    }
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSelectQuizOption(idx)}
                        className={`text-right p-3 rounded-lg border text-xs sm:text-sm font-medium transition-colors cursor-pointer flex items-start gap-2 ${cls}`}
                      >
                        {selectedChoice !== null && isRight && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        )}
                        {selectedChoice !== null && isPicked && !isRight && (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        )}
                        <span>{opt}</span>
                      </button>
                    );
                  })}
                </div>
                {selectedChoice !== null && (
                  <p
                    className={`text-xs sm:text-sm font-medium pt-1 ${
                      selectedChoice === item.quiz.correctIndex ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {selectedChoice === item.quiz.correctIndex
                      ? item.quiz.explanation
                      : 'حاول مرة أخرى! راقب الحركة في المجسم ثلاثي الأبعاد أو اقرأ الملخص ثم أعد الاختيار.'}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Main Horizontal Control Dock */}
        <div className="rounded-xl bg-[#0F172A]/95 border border-slate-700/80 px-4 py-3 shadow-2xl space-y-3">
          {/* Top Row: Interactive Parameter Slider */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center justify-between sm:justify-start gap-3 shrink-0">
              <label htmlFor="geo-param-slider" className="text-xs sm:text-sm font-semibold text-slate-100 whitespace-nowrap">
                {item.parameter.label}
              </label>
              <span className="font-mono-num text-xs sm:text-sm font-bold text-amber-300 whitespace-nowrap">
                {paramValue} {item.parameter.unit}
              </span>
            </div>

            <div className="flex-1 flex items-center gap-3">
              <span className="hidden md:inline text-[11px] text-slate-400 whitespace-nowrap">
                {item.parameter.lowHint}
              </span>
              <input
                id="geo-param-slider"
                type="range"
                min={item.parameter.min}
                max={item.parameter.max}
                step={item.parameter.step}
                value={paramValue}
                onChange={(e) => setParamValue(Number(e.target.value))}
                className="geo-slider w-full"
              />
              <span className="hidden md:inline text-[11px] text-slate-400 whitespace-nowrap">
                {item.parameter.highHint}
              </span>
            </div>
          </div>

          {/* Bottom Row: Playback, Mode Switch, Labels, Camera Views, and Educational Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل الحركة'}</span>
              </button>

              {/* Speed Segmented Control */}
              <div className="flex items-center bg-slate-800/90 rounded-lg p-0.5 border border-slate-700/70">
                {[0.5, 1, 1.75].map((sp) => (
                  <button
                    key={sp}
                    onClick={() => setSpeed(sp)}
                    className={`px-2 py-1 text-[11px] font-mono-num font-medium rounded-md transition-colors cursor-pointer ${
                      speed === sp
                        ? 'bg-slate-600 text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {sp}×
                  </button>
                ))}
              </div>

              {/* Realistic 3D Relief vs 360 Schematic Mode Switcher */}
              <div className="flex items-center bg-slate-800/90 rounded-lg p-0.5 border border-slate-700/70">
                <button
                  onClick={() => setSimMode('realistic')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    simMode === 'realistic'
                      ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>محاكاة واقعية 3D</span>
                </button>
                <button
                  onClick={() => setSimMode('schematic')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    simMode === 'schematic'
                      ? 'bg-sky-500/25 text-sky-200 border border-sky-400/50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Box className="w-3.5 h-3.5" />
                  <span>تخطيطي 360°</span>
                </button>
              </div>

              <button
                onClick={() => setShowLabels((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showLabels
                    ? 'border-sky-500/60 bg-sky-950/60 text-sky-200'
                    : 'border-slate-700 bg-slate-800/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span>التسميات</span>
              </button>

              <button
                onClick={() => moveCameraTo(defaultCamRef.current.pos, defaultCamRef.current.target)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-slate-800/70 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="إعادة ضبط الكاميرا"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إعادة الكاميرا</span>
              </button>
            </div>

            {/* Concept & Quick Quiz Buttons */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => setDrawerMode((m) => (m === 'concept' ? 'none' : 'concept'))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  drawerMode === 'concept'
                    ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                    : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-500'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>شرح مبسط</span>
              </button>

              <button
                onClick={() => setDrawerMode((m) => (m === 'quiz' ? 'none' : 'quiz'))}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  drawerMode === 'quiz'
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:border-slate-500'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>اختبر فهمك</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
