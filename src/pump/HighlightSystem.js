import { HighlightLayer, Color3 } from '@babylonjs/core';
export class HighlightSystem {
    scene;
    loader;
    hl;
    states = new Map();
    pulseTime = 0;
    errorTimers = new Map();
    constructor(scene, loader) {
        this.scene = scene;
        this.loader = loader;
        this.hl = new HighlightLayer('hl', scene, { isStroke: true });
        this.hl.innerGlow = false;
        this.hl.blurHorizontalSize = 0.5;
        this.hl.blurVerticalSize = 0.5;
        // Pulso da HighlightLayer
        scene.onBeforeRenderObservable.add(() => {
            this.pulseTime += scene.getEngine().getDeltaTime() * 0.003;
            const pulse = 0.6 + 0.4 * Math.sin(this.pulseTime * 3);
            this.hl.blurHorizontalSize = 0.3 + pulse * 0.5;
            this.hl.blurVerticalSize = 0.3 + pulse * 0.5;
        });
    }
    setState(key, state) {
        const prev = this.states.get(key);
        if (prev === state)
            return;
        this.states.set(key, state);
        this.applyState(key, state);
    }
    applyState(key, state) {
        const pm = this.loader.pumpMeshes.get(key);
        if (!pm)
            return;
        const mesh = pm.mesh;
        this.hl.removeMesh(mesh);
        mesh.getChildMeshes().forEach(c => this.hl.removeMesh(c));
        const addHL = (color, intensity) => {
            try {
                this.hl.addMesh(mesh, color, false);
            }
            catch (_) { }
            mesh.getChildMeshes().forEach(c => {
                try {
                    this.hl.addMesh(c, color, false);
                }
                catch (_) { }
            });
        };
        switch (state) {
            case 'active':
                addHL(new Color3(0.94, 0.62, 0.15), 1); // âmbar
                // Raio-X: demais ficam translúcidas
                this.loader.pumpMeshes.forEach((other, k) => {
                    if (k !== key && this.states.get(k) !== 'completed') {
                        other.mesh.visibility = 0.12;
                    }
                });
                break;
            case 'completed':
                addHL(new Color3(0.39, 0.6, 0.13), 1); // verde
                pm.mesh.visibility = 0.6;
                break;
            case 'error':
                addHL(new Color3(0.89, 0.29, 0.29), 1); // vermelho
                // Limpa após 1.5s
                const timer = window.setTimeout(() => {
                    if (this.states.get(key) === 'error') {
                        this.setState(key, 'normal');
                    }
                }, 1500);
                this.errorTimers.set(key, timer);
                break;
            case 'hover':
                addHL(new Color3(0, 0.67, 0.88), 0.7); // azul ciano
                break;
            case 'normal':
            default:
                pm.mesh.visibility = 1;
                // Restaura todos se não houver peça ativa
                const hasActive = [...this.states.values()].some(s => s === 'active');
                if (!hasActive) {
                    this.loader.pumpMeshes.forEach(other => { other.mesh.visibility = 1; });
                }
                break;
        }
    }
    /** Marca peça ativa do passo atual e coloca as demais em raio-X */
    setActiveStep(activeKey, completedKeys) {
        this.loader.pumpMeshes.forEach((_, key) => {
            if (key === activeKey) {
                this.setState(key, 'active');
            }
            else if (completedKeys.has(key)) {
                this.setState(key, 'completed');
            }
            else {
                this.setState(key, 'normal');
            }
        });
    }
    clearAll() {
        this.states.clear();
        this.hl.removeAllMeshes();
        this.loader.pumpMeshes.forEach(pm => { pm.mesh.visibility = 1; });
    }
    hoverOn(key) {
        const current = this.states.get(key);
        if (current !== 'active' && current !== 'completed' && current !== 'error') {
            this.setState(key, 'hover');
        }
    }
    hoverOff(key) {
        const current = this.states.get(key);
        if (current === 'hover') {
            this.setState(key, 'normal');
        }
    }
}
