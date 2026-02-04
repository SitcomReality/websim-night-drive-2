// Layer management for the multi-canvas setup
export class LayerManager {
  constructor() {
    this.world = document.getElementById('world');
    this.weather = document.getElementById('weather');
    this.windshield = document.getElementById('windshield');
    
    this.ctxWorld = this.world.getContext('2d', { alpha: false });
    this.ctxWeather = this.weather.getContext('2d', { alpha: true });
    this.ctxWindshield = this.windshield.getContext('2d', { alpha: true });
    
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  
  resize() {
    const dpr = Math.min(window.devicePixelRatio, 2); // cap at 2x for performance
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    [this.world, this.weather, this.windshield].forEach(canvas => {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
      
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
    });
    
    this.width = width;
    this.height = height;
  }
  
  clear(ctx, alpha = false) {
    if (alpha) {
      ctx.clearRect(0, 0, this.width, this.height);
    } else {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, this.width, this.height);
    }
  }
}