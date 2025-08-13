// Background particles with precise technical lines
export class BackgroundParticles {
  /**
   * @param {HTMLCanvasElement} canvas
   */
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.animationId = null;
    this.dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    this.theme = document.documentElement.classList.contains('dark') ? 'dark' : 'light';

    this.visibilityHandler = () => {
      if (document.hidden) this.stop();
      else this.start();
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(document.documentElement);

    this.resize();
  }

  setTheme(theme) {
    this.theme = theme;
  }

  destroy() {
    this.stop();
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    this.resizeObserver.disconnect();
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.canvas.width = Math.floor(width * this.dpr);
    this.canvas.height = Math.floor(height * this.dpr);
    this.canvas.style.width = width + 'px';
    this.canvas.style.height = height + 'px';
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    // Density-based particle count
    const density = 0.00012; // particles per pixel (more visible)
    const target = Math.max(40, Math.min(220, Math.floor(width * height * density)));
    if (this.particles.length > target) this.particles = this.particles.slice(0, target);
    while (this.particles.length < target) this.particles.push(this.createParticle(width, height));
  }

  createParticle(width, height) {
    const speedMin = 0.035; // slightly slower for clarity
    const speedMax = 0.22;
    const angle = Math.random() * Math.PI * 2;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    return {
      x: Math.random() * width,
      y: Math.random() * height,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    };
  }

  step() {
    const ctx = this.ctx;
    const width = this.canvas.width / this.dpr;
    const height = this.canvas.height / this.dpr;

    ctx.clearRect(0, 0, width, height);

    // Use accent-tinted lines for higher contrast
    const stroke = this.theme === 'dark' ? 'rgba(56,189,248,0.35)' : 'rgba(2,132,199,0.28)';
    const point = this.theme === 'dark' ? 'rgba(56,189,248,0.65)' : 'rgba(2,132,199,0.6)';
    const maxDist = 160;

    // Move
    for (const p of this.particles) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < -20) p.x = width + 20;
      if (p.x > width + 20) p.x = -20;
      if (p.y < -20) p.y = height + 20;
      if (p.y > height + 20) p.y = -20;
    }

    // Lines
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = stroke;
    for (let i = 0; i < this.particles.length; i++) {
      const a = this.particles[i];
      for (let j = i + 1; j < this.particles.length; j++) {
        const b = this.particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < maxDist * maxDist) {
          const alpha = 1 - Math.sqrt(d2) / maxDist;
          ctx.globalAlpha = Math.max(0.15, alpha);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;

    // Points
    ctx.fillStyle = point;
    for (const p of this.particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }

    this.animationId = requestAnimationFrame(() => this.step());
  }

  start() {
    if (this.animationId) return;
    this.animationId = requestAnimationFrame(() => this.step());
  }

  stop() {
    if (this.animationId) cancelAnimationFrame(this.animationId);
    this.animationId = null;
  }
}


