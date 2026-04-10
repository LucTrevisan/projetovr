import {
  Scene, SceneLoader, AbstractMesh, Vector3,
  PBRMaterial, Color3, MeshBuilder, StandardMaterial, Color4
} from '@babylonjs/core'
import '@babylonjs/loaders/glTF'

// Mapeamento de palavras-chave no nome do mesh para a chave do componentes.json
const MESH_KEY_MAP: Record<string, string> = {
  'pump_casing':        'pump_casing',
  'pump_coupling':      'pump_coupling',
  'house_bearing':      'house_bearing',
  'pump_impeller':      'pump_impeller',
  'shaft':              'shaft',
  'support':            'support',
  'seal_chamber':       'seal_chamber',
  'pump_lantern_ring':  'pump_lantern_ring',
  'pump_packing_set':   'pump_packing_set',
  'pump_packing_gland': 'pump_packing_gland',
  'wear_ring':          'wear_ring',
  'pump_protection':    'pump_protection',
  'coupling':           'coupling',
  'bearing_cover':      'bearing_cover',
  'motor_body':         'motor_body',
  'moteur':             'moteur',
  'moteur_wftp2':       'moteur_wftp2',
  'motor':              'motor',
  'drive_coupling':     'drive_coupling',
  'coupling_part':      'coupling_part',
  'coupling_2':         'coupling_2',
}

export interface ComponentData {
  label: string
  en: string
  desc: string
  funcao: string
  material: string
  norma: string
  torque: string
  ferramenta: string
  intervalo: string
  grupo: string
  pbr?: { r: number; g: number; b: number; metallic: number; roughness: number }
}

export interface PumpMesh {
  mesh: AbstractMesh
  key: string
  data: ComponentData
  originalPosition: Vector3
  originalRotation: Vector3
}

export class PumpLoader {
  private scene: Scene
  private componentes: Record<string, ComponentData> = {}
  public pumpMeshes: Map<string, PumpMesh> = new Map()
  public rootMesh: AbstractMesh | null = null
  public allMeshes: AbstractMesh[] = []

  public onProgress?: (pct: number, label: string) => void

  constructor(scene: Scene) {
    this.scene = scene
  }

  async load(): Promise<void> {
    // 1. Carrega JSON de componentes
    this.onProgress?.(5, 'Carregando dados técnicos…')
    const resp = await fetch('./assets/componentes.json')
    this.componentes = await resp.json()

    // 2. Carrega o GLB
    this.onProgress?.(15, 'Carregando modelo 3D da bomba…')
    const result = await SceneLoader.ImportMeshAsync(
      '', './assets/', 'bomba.glb', this.scene,
      (evt) => {
        if (evt.lengthComputable) {
          const pct = 15 + (evt.loaded / evt.total) * 60
          this.onProgress?.(pct, 'Carregando geometria 3D…')
        }
      }
    )

    this.onProgress?.(78, 'Processando materiais PBR…')
    this.allMeshes = result.meshes

    // 3. Encontra o root e centraliza
    this.rootMesh = result.meshes[0]

    // Calcula bounding box do conjunto todo para centralizar
    let minY = Infinity
    result.meshes.forEach(m => {
      if (m.getBoundingInfo) {
        const bi = m.getBoundingInfo()
        if (bi.boundingBox.minimumWorld.y < minY) minY = bi.boundingBox.minimumWorld.y
      }
    })

    if (this.rootMesh) {
      this.rootMesh.position.y -= minY
    }

    // 4. Mapeia meshes → componentes e aplica PBR
    this.onProgress?.(85, 'Aplicando materiais industriais…')
    result.meshes.forEach(mesh => {
      if (!mesh.name || mesh.name === '__root__') return

      const key = this.resolveKey(mesh.name)
      if (!key) return

      const data = this.componentes[key]
      if (!data) return

      // Aplica PBR se definido no JSON
      if (data.pbr && mesh.material) {
        try {
          const mat = mesh.material as PBRMaterial
          if (mat.albedoColor !== undefined) {
            mat.albedoColor = new Color3(data.pbr.r, data.pbr.g, data.pbr.b)
            mat.metallic  = data.pbr.metallic
            mat.roughness = data.pbr.roughness
          }
        } catch (_) {}
      }

      mesh.isPickable = true
      mesh.checkCollisions = false

      const pm: PumpMesh = {
        mesh,
        key,
        data,
        originalPosition: mesh.position.clone(),
        originalRotation: mesh.rotation.clone()
      }

      // Se já existe, guarda apenas o principal (evita duplicatas de sub-meshes)
      if (!this.pumpMeshes.has(key)) {
        this.pumpMeshes.set(key, pm)
      }
    })

    this.onProgress?.(100, 'Pronto!')
  }

  /** Resolve nome do mesh para chave do JSON — tolerante a variações de nome */
  private resolveKey(meshName: string): string | null {
    const lower = meshName.toLowerCase()

    // Match exato
    for (const key of Object.keys(MESH_KEY_MAP)) {
      if (lower === key || lower.startsWith(key)) return MESH_KEY_MAP[key]
    }

    // Match parcial (nome contém a chave)
    for (const key of Object.keys(MESH_KEY_MAP)) {
      if (lower.includes(key)) return MESH_KEY_MAP[key]
    }

    return null
  }

  getMeshByKey(key: string): AbstractMesh | undefined {
    return this.pumpMeshes.get(key)?.mesh
  }

  getDataByKey(key: string): ComponentData | undefined {
    return this.componentes[key]
  }

  /** Retorna a chave dado um mesh */
  getKeyByMesh(mesh: AbstractMesh): string | null {
    for (const [key, pm] of this.pumpMeshes) {
      if (pm.mesh === mesh || pm.mesh.getChildMeshes().includes(mesh as any)) return key
    }
    return null
  }

  resetPositions() {
    this.pumpMeshes.forEach(pm => {
      pm.mesh.position.copyFrom(pm.originalPosition)
      pm.mesh.rotation.copyFrom(pm.originalRotation)
      pm.mesh.visibility = 1
    })
  }
}
