import { AbstractMesh, Vector3, Animation, Scene } from '@babylonjs/core'
import type { PumpLoader } from './PumpLoader'

// Direções de explosão por componente (normalizado)
const EXPLODE_DIRECTIONS: Record<string, Vector3> = {
  pump_casing:        new Vector3(0, 0.5, -1),
  pump_coupling:      new Vector3(0, 0.5,  1),
  house_bearing:      new Vector3(-1, 0, 0),
  pump_impeller:      new Vector3(0, 0, 1.5),
  shaft:              new Vector3(0, -0.3, 0),
  support:            new Vector3(0, -1, 0),
  seal_chamber:       new Vector3(0.8, 0.2, 0),
  pump_lantern_ring:  new Vector3(0.6, 0.6, 0),
  pump_packing_set:   new Vector3(1, 0.4, 0),
  pump_packing_gland: new Vector3(1.2, 0, 0),
  wear_ring:          new Vector3(0, 0, 1.2),
  pump_protection:    new Vector3(0, 1.2, 0),
  coupling:           new Vector3(-0.5, 0.5, 0),
  bearing_cover:      new Vector3(-1.2, 0, 0),
  motor_body:         new Vector3(-1.5, 0, 0),
  moteur:             new Vector3(-1.5, 0, 0),
  moteur_wftp2:       new Vector3(-1.5, 0, 0),
  motor:              new Vector3(-1.5, 0, 0),
  drive_coupling:     new Vector3(-0.8, 0, 0),
  coupling_part:      new Vector3(-0.8, 0.3, 0),
  coupling_2:         new Vector3(-0.5, 0.3, 0),
}

const EXPLODE_DISTANCE = 0.45

export class ExplodeController {
  private loader: PumpLoader
  private scene: Scene
  private explodeFactor: number = 0
  private isExploded: boolean = false
  private animating: boolean = false

  constructor(loader: PumpLoader, scene: Scene) {
    this.loader = loader
    this.scene = scene
  }

  /** explodeFactor 0.0 = montado, 1.0 = totalmente explodido */
  async setFactor(target: number, durationMs: number = 800): Promise<void> {
    if (this.animating) return
    this.animating = true

    const from = this.explodeFactor
    const to = Math.max(0, Math.min(1, target))
    const steps = 60
    const dt = durationMs / steps

    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t // easeInOut
      const factor = from + (to - from) * ease

      this.applyFactor(factor)
      await this.delay(dt)
    }

    this.explodeFactor = to
    this.isExploded = to > 0.5
    this.animating = false
  }

  private applyFactor(factor: number) {
    this.loader.pumpMeshes.forEach((pm, key) => {
      const dir = EXPLODE_DIRECTIONS[key] ?? new Vector3(0, 1, 0)
      const offset = dir.scale(EXPLODE_DISTANCE * factor)
      pm.mesh.position.copyFrom(pm.originalPosition).addInPlace(offset)
    })
  }

  toggle() {
    if (this.isExploded) {
      this.setFactor(0)
    } else {
      this.setFactor(1)
    }
  }

  reset() {
    this.explodeFactor = 0
    this.isExploded = false
    this.applyFactor(0)
  }

  /** Highlight de peça isolada: coloca todas as outras semi-transparentes */
  isolateMesh(key: string | null) {
    this.loader.pumpMeshes.forEach((pm, k) => {
      if (key === null) {
        pm.mesh.visibility = 1
      } else if (k === key) {
        pm.mesh.visibility = 1
      } else {
        pm.mesh.visibility = 0.08
      }
    })
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }
}
