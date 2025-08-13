// Tiny canvas-based line chart for live WPM
export class WpmChart {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.data = [];
    this.maxPoints = 60;
    this.theme = 'light';
    this.resizeObserver = new ResizeObserver(() => this.draw());
    this.resizeObserver.observe(this.canvas);
  }
  setMaxPoints(n) {
    this.maxPoints = Math.max(1, Number(n) || 60);
    if (this.data.length > this.maxPoints) this.data = this.data.slice(-this.maxPoints);
    this.draw();
  }

  setTheme(theme) {
    this.theme = theme;
    this.draw();
  }

  reset() {
    this.data = [];
    this.draw();
  }

  push(value) {
    if (typeof value !== 'number' || Number.isNaN(value)) value = 0;
    this.data.push(value);
    if (this.data.length > this.maxPoints) this.data.shift();
    this.draw();
  }

  draw() {
    const ctx = this.ctx;
    const { width, height } = this.canvas;
    ctx.clearRect(0, 0, width, height);

    // Grid
    ctx.strokeStyle = this.theme === 'dark' ? 'rgba(148,163,184,0.2)' : 'rgba(100,116,139,0.15)';
    ctx.lineWidth = 1;
    const rows = 4;
    for (let i = 1; i < rows; i++) {
      const y = (height / rows) * i;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    if (this.data.length === 0) return;

    const maxVal = Math.max(40, Math.max(...this.data));
    const stepX = width / Math.max(this.maxPoints - 1, 1);

    // Area background
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    const color = this.theme === 'dark' ? '56,189,248' : '2,132,199';
    gradient.addColorStop(0, `rgba(${color},0.25)`);
    gradient.addColorStop(1, `rgba(${color},0)`);

    ctx.beginPath();
    this.data.forEach((val, idx) => {
      const x = idx * stepX;
      const y = height - (val / maxVal) * (height - 8) - 4;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo((this.data.length - 1) * stepX, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fillStyle = gradient;
    ctx.fill();

    // Stroke line
    ctx.beginPath();
    this.data.forEach((val, idx) => {
      const x = idx * stepX;
      const y = height - (val / maxVal) * (height - 8) - 4;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = this.theme === 'dark' ? '#38bdf8' : '#0284c7';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}


