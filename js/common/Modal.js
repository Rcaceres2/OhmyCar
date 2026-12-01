export class Modal {
  constructor({ title, content, onClose } = {}) {
    this.title = title || '';
    this.content = content || '';
    this.onClose = onClose;
    this.el = null;
    this.previousFocus = null;
    this._keyHandler = this._onKeyDown.bind(this);
  }

  open() {
    this.previousFocus = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', this.title);
    overlay.innerHTML = `
      <div class="modal">
        <div class="modal__header">
          <h2 class="modal__title"></h2>
          <button class="btn-icon" data-close aria-label="Cerrar">✕</button>
        </div>
        <div class="modal__body"></div>
        <div class="modal__footer"></div>
      </div>`;
    
    overlay.querySelector('.modal__title').textContent = this.title;
    const body = overlay.querySelector('.modal__body');
    if (typeof this.content === 'string') body.innerHTML = this.content;
    else if (this.content instanceof Node) body.appendChild(this.content);
    overlay.querySelector('[data-close]').addEventListener('click', () => this.close());
    overlay.addEventListener('click', (e) => { if (e.target === overlay) this.close(); });
    document.body.appendChild(overlay);
    this.el = overlay;
    document.addEventListener('keydown', this._keyHandler);
    const focusable = overlay.querySelector('input, select, textarea, button:not([data-close])');
    (focusable || overlay.querySelector('[data-close]')).focus();
    return overlay;
  }

  setFooter(html) { this.el.querySelector('.modal__footer').innerHTML = html; }
  getBody() { return this.el.querySelector('.modal__body'); }

  close() {
    document.removeEventListener('keydown', this._keyHandler);
    if (this.el) this.el.remove();
    this.el = null;
    if (this.previousFocus && this.previousFocus.focus) this.previousFocus.focus();
    if (this.onClose) this.onClose();
  }

  _onKeyDown(e) {
    if (e.key === 'Escape') { this.close(); return; }
    if (e.key !== 'Tab' || !this.el) return;
    const focusables = this.el.querySelectorAll('input, select, textarea, button, [href], [tabindex]:not([tabindex="-1"])');
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  destroy() { this.close(); }
}
