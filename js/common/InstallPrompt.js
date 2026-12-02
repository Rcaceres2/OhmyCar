import { showToast } from './Toast.js';
const PROMPT_READY_EVENT = 'ohm:installprompt-ready';
let capturedPrompt = null;

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault(); // Evitamos el banner automático del navegador
    capturedPrompt = event;
    window.dispatchEvent(new Event(PROMPT_READY_EVENT));
  });
}

export class InstallPrompt {
  constructor() {
    this.deferredPrompt = null;
    this.el = null;
    this.btnInstall = null;
    this.onPromptReady = () => this.showButton();
  }

  render() {
    this.el = document.createElement('div');
    this.el.className = 'install-prompt';

    this.btnInstall = document.createElement('button');
    this.btnInstall.className = 'btn btn-primary';
    this.btnInstall.textContent = '📲 Instalar App';
    this.btnInstall.style.display = 'none';

    this.el.appendChild(this.btnInstall);

    this.bindEvents();
    if (capturedPrompt) this.showButton();
    return this.el;
  }

  showButton() {
    this.deferredPrompt = capturedPrompt;
    if (this.btnInstall) this.btnInstall.style.display = 'inline-block';
  }

  bindEvents() {
    window.addEventListener(PROMPT_READY_EVENT, this.onPromptReady);

    this.onInstallClick = async () => {
      if (!this.deferredPrompt) return;

      this.deferredPrompt.prompt();
      const { outcome } = await this.deferredPrompt.userChoice;

      if (outcome === 'accepted') {
        showToast('¡Gracias por instalar OhMyCar!', 'success');
      } else {
        showToast('Instalación cancelada', 'info');
      }

      // Ya no se puede volver a usar el prompt
      this.deferredPrompt = null;
      capturedPrompt = null;
      this.btnInstall.style.display = 'none';
    };

    this.onAppInstalled = () => {
      this.btnInstall.style.display = 'none';
      showToast('OhMyCar instalada correctamente', 'success');
    };

    this.btnInstall.addEventListener('click', this.onInstallClick);
    window.addEventListener('appinstalled', this.onAppInstalled);
  }

  destroy() {
    window.removeEventListener(PROMPT_READY_EVENT, this.onPromptReady);
    if (this.onInstallClick) this.btnInstall?.removeEventListener('click', this.onInstallClick);
    if (this.onAppInstalled) window.removeEventListener('appinstalled', this.onAppInstalled);
    if (this.el) {
      this.el.remove();
    }
    this.el = null;
    this.deferredPrompt = null;
  }
}
