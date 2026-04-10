export class HUD {
    splash = document.getElementById('splash');
    progressFill = document.getElementById('progressFill');
    progressLabel = document.getElementById('progressLabel');
    hudEl = document.getElementById('hud');
    modeScreen = document.getElementById('mode-screen');
    stepPanel = document.getElementById('step-panel');
    tooltip = document.getElementById('tooltip');
    resultScreen = document.getElementById('result-screen');
    statStep = document.getElementById('statStep');
    statTime = document.getElementById('statTime');
    statErrors = document.getElementById('statErrors');
    stepNum = document.getElementById('stepNum');
    stepPart = document.getElementById('stepPart');
    stepAction = document.getElementById('stepAction');
    stepProgress = document.getElementById('stepProgress');
    ttPart = document.getElementById('ttPart');
    ttDesc = document.getElementById('ttDesc');
    ttMat = document.getElementById('ttMat');
    ttNorma = document.getElementById('ttNorma');
    hintTimeout = null;
    timerInterval = null;
    // ── SPLASH ──────────────────────────────────────────────
    setProgress(pct, label) {
        this.progressFill.style.width = `${pct}%`;
        this.progressLabel.textContent = label;
    }
    hideSplash() {
        this.splash.classList.add('hidden');
        setTimeout(() => { this.splash.style.display = 'none'; }, 900);
    }
    // ── MODE SCREEN ──────────────────────────────────────────
    showModeScreen() {
        this.modeScreen.classList.add('visible');
    }
    hideModeScreen() {
        this.modeScreen.classList.remove('visible');
    }
    // ── HUD ──────────────────────────────────────────────────
    showHUD() {
        this.hudEl.classList.add('visible');
    }
    updateStats(step, time, errors) {
        this.statStep.textContent = step;
        this.statTime.textContent = time;
        this.statErrors.textContent = String(errors);
        this.statErrors.style.color = errors > 0 ? '#E8001D' : 'white';
    }
    startTimer(getElapsed, formatTime) {
        if (this.timerInterval)
            clearInterval(this.timerInterval);
        this.timerInterval = window.setInterval(() => {
            this.statTime.textContent = formatTime(getElapsed());
        }, 1000);
    }
    stopTimer() {
        if (this.timerInterval)
            clearInterval(this.timerInterval);
    }
    // ── STEP PANEL ────────────────────────────────────────────
    showStepPanel() {
        this.stepPanel.classList.add('visible');
    }
    hideStepPanel() {
        this.stepPanel.classList.remove('visible');
    }
    updateStepPanel(step, index, total) {
        this.stepNum.textContent = String(index);
        this.stepPart.textContent = step.actionLabel;
        this.stepAction.textContent = step.ferramenta ? `Ferramenta: ${step.ferramenta}` : step.action;
        // Dots de progresso
        this.stepProgress.innerHTML = '';
        for (let i = 1; i <= total; i++) {
            const dot = document.createElement('div');
            dot.className = 'step-dot' + (i < index ? ' done' : i === index ? ' active' : '');
            this.stepProgress.appendChild(dot);
        }
        this.statStep.textContent = `${index}/${total}`;
    }
    // ── TOOLTIP ───────────────────────────────────────────────
    showTooltip(data, x, y) {
        this.ttPart.textContent = data.label;
        this.ttDesc.textContent = data.funcao;
        this.ttMat.textContent = data.material;
        this.ttNorma.textContent = data.norma;
        // Posição segura dentro da janela
        const tw = 280, th = 120;
        const sx = Math.min(x + 16, window.innerWidth - tw - 8);
        const sy = Math.min(y - 16, window.innerHeight - th - 8);
        this.tooltip.style.left = `${sx}px`;
        this.tooltip.style.top = `${Math.max(8, sy)}px`;
        this.tooltip.classList.add('visible');
    }
    hideTooltip() {
        this.tooltip.classList.remove('visible');
    }
    // ── HINT TOAST ────────────────────────────────────────────
    showHint(text) {
        if (this.hintTimeout)
            clearTimeout(this.hintTimeout);
        // Remove toast anterior se existir
        document.getElementById('hint-toast')?.remove();
        const toast = document.createElement('div');
        toast.id = 'hint-toast';
        toast.style.cssText = `
      position: fixed; bottom: 120px; left: 50%; transform: translateX(-50%);
      background: rgba(0,61,165,0.92); color: white; border-radius: 10px;
      padding: 14px 24px; max-width: 480px; text-align: center;
      font-size: 13px; line-height: 1.5; z-index: 30;
      backdrop-filter: blur(8px); border: 1px solid rgba(0,169,224,0.3);
      animation: fadeInUp 0.3s ease;
    `;
        toast.innerHTML = `<strong>💡 Dica:</strong> ${text}`;
        document.body.appendChild(toast);
        this.hintTimeout = window.setTimeout(() => toast.remove(), 6000);
    }
    // ── RESULT SCREEN ─────────────────────────────────────────
    showResult(score, time, errors, steps) {
        this.hideStepPanel();
        this.stopTimer();
        const scoreEl = document.getElementById('resultScore');
        const timeEl = document.getElementById('resultTime');
        const errEl = document.getElementById('resultErrors');
        const stpEl = document.getElementById('resultSteps');
        scoreEl.textContent = String(score);
        timeEl.textContent = time;
        errEl.textContent = String(errors);
        stpEl.textContent = String(steps);
        this.resultScreen.classList.add('visible');
    }
    hideResult() {
        this.resultScreen.classList.remove('visible');
    }
}
