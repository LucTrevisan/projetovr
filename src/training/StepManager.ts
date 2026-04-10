import type { Scene } from '@babylonjs/core'
import stepsData from './steps.json'

export type AppMode = 'livre' | 'avaliacao' | 'demo'

export interface Step {
  id: number
  meshKey: string
  action: string
  actionLabel: string
  hint: string
  audio: string
  torque: string | null
  ferramenta: string
}

export interface StepResult {
  stepId: number
  meshKey: string
  startTime: number
  endTime?: number
  errors: number
  completed: boolean
}

export class StepManager {
  private steps: Step[]
  private currentIndex: number = 0
  private mode: AppMode = 'livre'
  private startTime: number = 0
  private errorCount: number = 0
  private completedSteps: Set<number> = new Set()
  private results: StepResult[] = []
  private demoTimer: number | null = null
  private scene: Scene

  // Callbacks
  public onStepChange?: (step: Step, index: number, total: number) => void
  public onStepComplete?: (step: Step) => void
  public onError?: (step: Step) => void
  public onComplete?: (results: StepResult[], totalTime: number, score: number) => void
  public onHint?: (hint: string) => void

  constructor(scene: Scene) {
    this.scene = scene
    this.steps = stepsData.steps as Step[]
  }

  get currentStep(): Step {
    return this.steps[this.currentIndex]
  }

  get totalSteps(): number {
    return this.steps.length
  }

  get isComplete(): boolean {
    return this.currentIndex >= this.steps.length
  }

  get elapsedSeconds(): number {
    if (this.startTime === 0) return 0
    return Math.floor((Date.now() - this.startTime) / 1000)
  }

  get totalErrors(): number {
    return this.errorCount
  }

  setMode(mode: AppMode) {
    this.mode = mode
  }

  start() {
    this.currentIndex = 0
    this.errorCount = 0
    this.completedSteps.clear()
    this.results = []
    this.startTime = Date.now()

    this.steps.forEach(s => {
      this.results.push({ stepId: s.id, meshKey: s.meshKey, startTime: Date.now(), errors: 0, completed: false })
    })

    if (this.mode === 'demo') {
      this.runDemo()
    } else {
      this.notifyStepChange()
    }
  }

  /** Chamado quando o usuário interage com uma peça */
  tryInteract(meshKey: string): 'correct' | 'wrong' | 'free' | 'done' {
    if (this.isComplete) return 'done'

    if (this.mode === 'livre') {
      return 'free'
    }

    const current = this.currentStep
    if (meshKey === current.meshKey) {
      this.completeCurrentStep()
      return 'correct'
    } else {
      this.registerError()
      return 'wrong'
    }
  }

  private completeCurrentStep() {
    const result = this.results[this.currentIndex]
    result.endTime = Date.now()
    result.completed = true
    this.completedSteps.add(this.currentStep.id)

    this.onStepComplete?.(this.currentStep)

    this.currentIndex++

    if (this.isComplete) {
      const totalTime = this.elapsedSeconds
      const score = this.calculateScore()
      this.onComplete?.(this.results, totalTime, score)
    } else {
      this.notifyStepChange()
    }
  }

  private registerError() {
    this.errorCount++
    const result = this.results[this.currentIndex]
    if (result) result.errors++
    this.onError?.(this.currentStep)

    // após 2 erros no mesmo passo, oferece dica
    if (result && result.errors >= 2) {
      this.onHint?.(this.currentStep.hint)
    }
  }

  showHint() {
    if (!this.isComplete) {
      this.onHint?.(this.currentStep.hint)
    }
  }

  isStepCompleted(meshKey: string): boolean {
    const step = this.steps.find(s => s.meshKey === meshKey)
    return step ? this.completedSteps.has(step.id) : false
  }

  isCurrentStep(meshKey: string): boolean {
    if (this.mode === 'livre') return false
    return !this.isComplete && this.currentStep.meshKey === meshKey
  }

  private notifyStepChange() {
    if (!this.isComplete) {
      this.onStepChange?.(this.currentStep, this.currentIndex + 1, this.steps.length)
    }
  }

  private async runDemo() {
    for (let i = 0; i < this.steps.length; i++) {
      this.currentIndex = i
      this.notifyStepChange()
      await this.delay(3500)
      this.completeCurrentStep()
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  private calculateScore(): number {
    const maxErrors = this.steps.length * 3
    const errorPenalty = Math.min(this.errorCount / maxErrors, 1)
    const timeBonus = Math.max(0, 1 - this.elapsedSeconds / 600) * 10
    return Math.round(Math.max(0, (1 - errorPenalty) * 90 + timeBonus))
  }

  exportReport(studentName: string = 'Aluno') {
    const report = {
      simulador: 'Bomba Centrífuga VR — SENAI António Adolphe Lobbe',
      versao: '1.0.0',
      aluno: studentName,
      data: new Date().toISOString(),
      modo: this.mode,
      tempo_segundos: this.elapsedSeconds,
      tempo_formatado: this.formatTime(this.elapsedSeconds),
      erros_totais: this.errorCount,
      score: this.calculateScore(),
      passos: this.results.map((r, i) => ({
        numero: i + 1,
        componente: this.steps[i]?.meshKey,
        descricao: this.steps[i]?.actionLabel,
        concluido: r.completed,
        erros: r.errors,
        tempo_segundos: r.endTime ? Math.floor((r.endTime - r.startTime) / 1000) : null
      }))
    }

    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `relatorio_bomba_${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  formatTime(secs: number): string {
    const m = Math.floor(secs / 60).toString().padStart(2, '0')
    const s = (secs % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }

  reset() {
    this.currentIndex = 0
    this.errorCount = 0
    this.completedSteps.clear()
    this.results = []
    this.startTime = 0
    if (this.demoTimer) clearTimeout(this.demoTimer)
  }
}
