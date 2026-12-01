const chartInstances = new Map();

export class ChartCard {
  constructor({ id, title }) {
    this.id = id;
    this.title = title;
    this.el = null;
    this.canvas = null;
  }

  render() {
    const card = document.createElement('div');
    card.className = 'card chart-card';
    
    card.innerHTML = `
      <h3 class="chart-card__title"></h3>
      <div class="chart-card__canvas-wrap">
        <canvas></canvas>
      </div>
    `;
    
    card.querySelector('.chart-card__title').textContent = this.title;
    
    this.el = card;
    this.canvas = card.querySelector('canvas');
    return card;
  }

  draw(config) {
    const prev = chartInstances.get(this.canvas);
    if (prev) {
      prev.destroy();
      chartInstances.delete(this.canvas);
    }
    
    if (!config) return;

    const chart = new Chart(this.canvas, config);
    chartInstances.set(this.canvas, chart);
  }

  destroy() {
    const prev = chartInstances.get(this.canvas);
    if (prev) {
      prev.destroy();
      chartInstances.delete(this.canvas);
    }
    if (this.el) this.el.remove();
    
    this.el = null;
    this.canvas = null;
  }
}
