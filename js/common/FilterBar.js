export class FilterBar {
  constructor({ fields = [], onChange } = {}) {
    this.fields = fields;
    this.onChange = onChange || (() => {});
    this.values = {};
    this.el = null;
  }

  render() {
    const bar = document.createElement('div');
    bar.className = 'filter-bar';
    for (const f of this.fields) {
      const group = document.createElement('div');
      group.className = 'form-group';
      const label = document.createElement('label');
      label.textContent = f.label;
      label.setAttribute('for', `filter-${f.name}`);
      let input;
      if (f.type === 'select') {
        input = document.createElement('select');
        input.id = `filter-${f.name}`;
        const optAll = document.createElement('option');
        optAll.value = '';
        optAll.textContent = f.allLabel || 'Todos';
        input.appendChild(optAll);
        (f.options || []).forEach((o) => {
          const opt = document.createElement('option');
          opt.value = o.value;
          opt.textContent = o.label;
          input.appendChild(opt);
        });
      } else {
        input = document.createElement('input');
        input.type = f.type || 'text';
        input.id = `filter-${f.name}`;
        if (f.placeholder) input.placeholder = f.placeholder;
      }
      if (this.values[f.name] != null) input.value = this.values[f.name];
      input.addEventListener('input', () => {
        this.values[f.name] = input.value;
        this.onChange(this.values);
      });
      group.appendChild(label);
      group.appendChild(input);
      bar.appendChild(group);
    }
    this.el = bar;
    return bar;
  }

  destroy() { if (this.el) this.el.remove(); this.el = null; }
}
