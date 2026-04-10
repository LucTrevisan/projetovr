import { Engine, Scene, ArcRotateCamera, Vector3, PointerEventTypes } from '@babylonjs/core';
import { PumpLoader } from './pump/PumpLoader';
import { ExplodeController } from './pump/ExplodeController';
import { HighlightSystem } from './pump/HighlightSystem';
import { SkyboxEnvironment } from './environment/Skybox';
import { StepManager } from './training/StepManager';
import { HUD } from './ui/HUD';
class SimuladorApp {
    engine;
    scene;
    camera;
    loader;
    explode;
    highlight;
    skybox;
    steps;
    hud;
    completedKeys = new Set();
    hoveredKey = null;
    isExplodedState = false;
    async init() {
        const canvas = document.getElementById('renderCanvas');
        this.hud = new HUD();
        // Engine
        this.engine = new Engine(canvas, true, {
            preserveDrawingBuffer: true,
            stencil: true,
        });
        this.engine.setHardwareScalingLevel(1.0);
        // Scene
        this.scene = new Scene(this.engine);
        // Camera
        this.camera = new ArcRotateCamera('cam', -Math.PI / 4, Math.PI / 3, 2.5, Vector3.Zero(), this.scene);
        this.camera.attachControl(canvas, true);
        this.camera.lowerRadiusLimit = 0.4;
        this.camera.upperRadiusLimit = 6;
        this.camera.wheelDeltaPercentage = 0.01;
        this.camera.minZ = 0.01;
        // Skybox
        this.hud.setProgress(5, 'Preparando ambiente do laboratório SENAI…');
        this.skybox = new SkyboxEnvironment(this.scene);
        await this.skybox.setup();
        // Pump model
        this.loader = new PumpLoader(this.scene);
        this.loader.onProgress = (pct, lbl) => this.hud.setProgress(pct, lbl);
        await this.loader.load();
        // Systems
        this.explode = new ExplodeController(this.loader, this.scene);
        this.highlight = new HighlightSystem(this.scene, this.loader);
        this.steps = new StepManager(this.scene);
        this.wireStepCallbacks();
        this.wirePointerEvents();
        window.simApp = this;
        this.engine.runRenderLoop(() => this.scene.render());
        window.addEventListener('resize', () => this.engine.resize());
        setTimeout(() => {
            this.hud.hideSplash();
            this.hud.showHUD();
            this.hud.showModeScreen();
        }, 700);
    }
    wireStepCallbacks() {
        this.steps.onStepChange = (step, idx, total) => {
            this.hud.updateStepPanel(step, idx, total);
            this.hud.showStepPanel();
            this.highlight.setActiveStep(step.meshKey, this.completedKeys);
            this.hud.updateStats(`${idx}/${total}`, this.steps.formatTime(this.steps.elapsedSeconds), this.steps.totalErrors);
        };
        this.steps.onStepComplete = (step) => {
            this.completedKeys.add(step.meshKey);
            this.highlight.setState(step.meshKey, 'completed');
            this.showFeedback('✅ Correto!', '#27c93f');
        };
        this.steps.onError = () => {
            this.showFeedback('❌ Peça incorreta — tente novamente', '#E8001D');
            const cur = this.steps.currentStep;
            this.hud.updateStats(`${this.steps['currentIndex'] + 1}/${this.steps.totalSteps}`, this.steps.formatTime(this.steps.elapsedSeconds), this.steps.totalErrors);
        };
        this.steps.onHint = (hint) => this.hud.showHint(hint);
        this.steps.onComplete = (_results, totalTime, score) => {
            this.highlight.clearAll();
            this.hud.showResult(score, this.steps.formatTime(totalTime), this.steps.totalErrors, this.steps.totalSteps);
        };
    }
    wirePointerEvents() {
        this.scene.onPointerObservable.add((info) => {
            if (info.type === PointerEventTypes.POINTERMOVE) {
                const pick = info.pickInfo;
                if (pick?.hit && pick.pickedMesh) {
                    const key = this.loader.getKeyByMesh(pick.pickedMesh);
                    if (key && key !== this.hoveredKey) {
                        if (this.hoveredKey)
                            this.highlight.hoverOff(this.hoveredKey);
                        this.hoveredKey = key;
                        this.highlight.hoverOn(key);
                        const data = this.loader.getDataByKey(key);
                        if (data)
                            this.hud.showTooltip(data, info.event.clientX, info.event.clientY);
                    }
                }
                else {
                    if (this.hoveredKey) {
                        this.highlight.hoverOff(this.hoveredKey);
                        this.hoveredKey = null;
                    }
                    this.hud.hideTooltip();
                }
                return;
            }
            if (info.type === PointerEventTypes.POINTERDOWN) {
                const pick = info.pickInfo;
                if (!pick?.hit || !pick.pickedMesh)
                    return;
                const key = this.loader.getKeyByMesh(pick.pickedMesh);
                if (!key)
                    return;
                const result = this.steps.tryInteract(key);
                if (result === 'correct') {
                    this.highlight.setState(key, 'completed');
                }
                else if (result === 'wrong') {
                    this.highlight.setState(key, 'error');
                }
                else if (result === 'free') {
                    this.explode.isolateMesh(key);
                    setTimeout(() => this.explode.isolateMesh(null), 3000);
                }
            }
        });
    }
    // Public API for HTML buttons
    setMode(mode) {
        this.hud.hideModeScreen();
        this.completedKeys.clear();
        this.highlight.clearAll();
        this.steps.setMode(mode);
        this.steps.start();
        this.hud.startTimer(() => this.steps.elapsedSeconds, (s) => this.steps.formatTime(s));
        if (mode === 'livre') {
            this.hud.updateStepPanel({ id: 0, meshKey: '', action: 'explorar', actionLabel: 'Clique em qualquer peça para explorar', hint: '', audio: '', torque: null, ferramenta: 'Modo livre — sem restrições' }, 0, this.steps.totalSteps);
            this.hud.showStepPanel();
        }
    }
    toggleExplode() {
        this.isExplodedState = !this.isExplodedState;
        this.explode.setFactor(this.isExplodedState ? 1 : 0);
    }
    showHint() { this.steps.showHint(); }
    restart() {
        this.hud.hideResult();
        this.hud.hideStepPanel();
        this.hud.stopTimer();
        this.completedKeys.clear();
        this.highlight.clearAll();
        this.steps.reset();
        this.explode.reset();
        this.loader.resetPositions();
        this.hud.showModeScreen();
    }
    async toggleVR() {
        if (!navigator.xr) {
            alert('WebXR não disponível neste contexto. Acesse via HTTPS com o Meta Quest Pro.');
            return;
        }
        const ok = await navigator.xr.isSessionSupported('immersive-vr').catch(() => false);
        if (!ok) {
            alert('Modo VR imersivo não suportado. Use o Meta Quest Pro.');
            return;
        }
        await this.scene.createDefaultXRExperienceAsync({
            uiOptions: { sessionMode: 'immersive-vr' },
            optionalFeatures: true,
        });
    }
    exportReport() { this.steps.exportReport('Aluno SENAI'); }
    showFeedback(text, color) {
        const el = document.createElement('div');
        el.style.cssText = `position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);
      background:${color}22;border:2px solid ${color};color:white;padding:16px 32px;
      border-radius:10px;font-size:18px;font-weight:600;z-index:40;pointer-events:none;
      animation:feedbackPop 0.15s ease;`;
        el.textContent = text;
        document.body.appendChild(el);
        setTimeout(() => el.remove(), 1300);
    }
}
// Global animations
const style = document.createElement('style');
style.textContent = `
  @keyframes feedbackPop {
    from { transform:translate(-50%,-50%) scale(0.75); opacity:0 }
    to   { transform:translate(-50%,-50%) scale(1); opacity:1 }
  }
  @keyframes fadeInUp {
    from { transform:translateX(-50%) translateY(14px); opacity:0 }
    to   { transform:translateX(-50%) translateY(0); opacity:1 }
  }
`;
document.head.appendChild(style);
const app = new SimuladorApp();
app.init().catch(console.error);
