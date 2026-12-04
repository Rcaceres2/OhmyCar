import { Modal } from './Modal.js';

export function confirmDialog({
  title = 'Confirmar',
  message = '',
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  danger = false,
  requireText = null,
}) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      resolve(value);
    };

    // Creamos el mensaje como un nodo de texto para evitar XSS
    const content = document.createElement('div');
    const msgNode = document.createElement('p');
    msgNode.textContent = message;
    content.appendChild(msgNode);

    let input = null;
    if (requireText) {
      const group = document.createElement('div');
      group.className = 'form-group confirm-dialog__field';
      input = document.createElement('input');
      input.type = 'text';
      input.placeholder = requireText;
      input.setAttribute('aria-label', `Escribe ${requireText} para confirmar`);
      input.autocomplete = 'off';
      group.appendChild(input);
      content.appendChild(group);
    }

    const modal = new Modal({
      title,
      content,
      onClose: () => finish(false),
    });

    modal.open();

    // Usamos textContent indirectamente creando los botones de forma segura
    const footer = document.createElement('div');
    const btnCancel = document.createElement('button');
    btnCancel.className = 'btn btn-secondary';
    btnCancel.textContent = cancelText;

    const btnConfirm = document.createElement('button');
    btnConfirm.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
    btnConfirm.textContent = confirmText;

    if (input) {
      btnConfirm.disabled = true;
      input.addEventListener('input', () => {
        btnConfirm.disabled = input.value.trim() !== requireText;
      });
      input.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && input.value.trim() === requireText) {
          event.preventDefault();
          finish(true);
          modal.close();
        }
      });
    }

    footer.appendChild(btnCancel);
    footer.appendChild(btnConfirm);
    
    // Insertamos los botones en el footer del modal
    const modalFooter = modal.el.querySelector('.modal__footer');
    modalFooter.appendChild(footer);

    btnCancel.addEventListener('click', () => modal.close());
    btnConfirm.addEventListener('click', () => { finish(true); modal.close(); });

    if (input) input.focus();
  });
}

