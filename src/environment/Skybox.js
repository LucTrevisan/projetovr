import { PhotoDome, Color3, HemisphericLight, Vector3, DirectionalLight, Color4 } from '@babylonjs/core';
export class SkyboxEnvironment {
    scene;
    dome = null;
    hemiLight = null;
    sunLight = null;
    enabled = true;
    constructor(scene) {
        this.scene = scene;
    }
    async setup() {
        this.scene.clearColor = new Color4(0.06, 0.09, 0.17, 1);
        this.hemiLight = new HemisphericLight('hemi', new Vector3(0, 1, 0), this.scene);
        this.hemiLight.intensity = 0.85;
        this.hemiLight.diffuse = new Color3(0.95, 0.92, 0.88);
        this.hemiLight.groundColor = new Color3(0.3, 0.28, 0.25);
        this.sunLight = new DirectionalLight('sun', new Vector3(-0.4, -1, 0.6), this.scene);
        this.sunLight.intensity = 1.2;
        this.sunLight.diffuse = new Color3(1, 0.97, 0.9);
        await this.loadPhotoDome();
    }
    loadPhotoDome() {
        return new Promise((resolve) => {
            try {
                this.dome = new PhotoDome('escola360', './assets/escola_lab.jpg', { resolution: 32, size: 1000, useDirectMapping: false }, this.scene);
                if (this.dome.mesh) {
                    this.dome.mesh.isPickable = false;
                    this.dome.mesh.getChildMeshes().forEach(m => { m.isPickable = false; });
                }
                // Small delay to ensure texture loads
                setTimeout(() => resolve(), 500);
            }
            catch (e) {
                console.warn('PhotoDome error:', e);
                resolve();
            }
        });
    }
    setVisible(visible) {
        this.enabled = visible;
        if (this.dome?.mesh) {
            this.dome.mesh.setEnabled(visible);
            this.dome.mesh.getChildMeshes().forEach(m => m.setEnabled(visible));
        }
        if (visible) {
            this.scene.clearColor = new Color4(0.06, 0.09, 0.17, 1);
        }
        else {
            this.scene.clearColor = new Color4(0, 0, 0, 0);
        }
    }
    toggle() { this.setVisible(!this.enabled); }
    dispose() {
        this.dome?.dispose();
        this.hemiLight?.dispose();
        this.sunLight?.dispose();
    }
}
