import { Modal } from './Modal.js';

export function confirmDialog({ title = 'Confirmar', message = '', confirmText = 'Confirmar', cancelText = 'Cancelar', danger = false }) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };
    
    const msgNode = document.createElement('p');
    msgNode.textContent = message;

    const modal = new Modal({
      title,
      content: msgNode,
      onClose: () => finish(false),
    });
    
    modal.open();
    
    const footer = document.createElement('div');
    const btnCancel = document.createElement('button');
    btnCancel.className = 'btn btn-secondary';
    btnCancel.textContent = cancelText;
    
    const btnConfirm = document.createElement('button');
    btnConfirm.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
    btnConfirm.textContent = confirmText;

    footer.appendChild(btnCancel);
    footer.appendChild(btnConfirm);
    
    const modalFooter = modal.el.querySelector('.modal__footer');
    modalFooter.appendChild(footer);

    btnCancel.addEventListener('click', () => modal.close());
    btnConfirm.addEventListener('click', () => { finish(true); modal.close(); });
  });
}
