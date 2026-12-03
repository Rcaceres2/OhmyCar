import { formGroup } from './ui.js';

export const field = (labelText, control, opts = {}) =>
  formGroup(labelText, control, { error: true, ...opts });

export function showErrors(form, errors) {
  form.querySelectorAll('.form-group').forEach((group) => {
    group.classList.remove('has-error');
    const error = group.querySelector('.form-error');
    if (error) error.textContent = '';
  });
  Object.entries(errors || {}).forEach(([name, message]) => {
    const input = form.querySelector(`[name="${name}"]`);
    if (!input) return;
    const group = input.closest('.form-group');
    if (!group) return;
    group.classList.add('has-error');
    const error = group.querySelector('.form-error');
    if (error) error.textContent = message;
  });
}
