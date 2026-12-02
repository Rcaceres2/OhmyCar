export class OfflineBanner {
  constructor() {
    this.el = null;
  }

  render() {
    this.el = document.createElement('div');
    this.el.className = 'offline-banner';
    this.el.innerHTML = '⚠️ Estás sin conexión. Los datos se guardarán localmente.';
    this.el.style.display = navigator.onLine ? 'none' : 'block';

    this._updateStatus = () => {
      this.el.style.display = navigator.onLine ? 'none' : 'block';
    };

    window.addEventListener('online', this._updateStatus);
    window.addEventListener('offline', this._updateStatus);

    return this.el;
  }

  destroy() {
    window.removeEventListener('online', this._updateStatus);
    window.removeEventListener('offline', this._updateStatus);
    if (this.el) this.el.remove();
    this.el = null;
  }
}
