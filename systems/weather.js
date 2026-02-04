export class WeatherSystem {
  constructor() {
    this.conditions = [
      { name: 'clear_night', sky: { r: 5, g: 5, b: 15 }, ambient: 0.05 },
      { name: 'rainy_night', sky: { r: 10, g: 10, b: 20 }, ambient: 0.03, rain: true },
      { name: 'stormy', sky: { r: 15, g: 15, b: 25 }, ambient: 0.02, rain: true, rainIntensity: 1.5 },
      { name: 'foggy_night', sky: { r: 20, g: 20, b: 30 }, ambient: 0.08, fog: true }
    ];
    
    this.current = null;
    this.timeOfDay = 'night'; // for now, always night
    this.raindrops = [];
    
    this.rainMultiplier = 1.0;
  }
  
  init() {
    // Start with random weather
    const idx = Math.floor(Math.random() * this.conditions.length);
    this.current = { ...this.conditions[idx] };
  }

  setCondition(name) {
    const condition = this.conditions.find(c => c.name === name);
    if (condition) {
      this.current = { ...condition };
    }
  }
  
  update(dt, time) {
    // Update rain
    if (this.current.rain) {
      this.updateRain(dt);
    } else {
      this.raindrops = [];
    }
    
    // Could transition weather here based on time
    // For now, weather stays constant
  }
  
  updateRain(dt) {
    const baseIntensity = this.current.rainIntensity || 1.0;
    const intensity = baseIntensity * this.rainMultiplier;
    const spawnRate = 150 * intensity; // drops per second
    
    // Spawn new raindrops
    const toSpawn = Math.floor(spawnRate * dt + Math.random());
    for (let i = 0; i < toSpawn; i++) {
      this.raindrops.push({
        x: Math.random(),
        y: Math.random(),
        speed: 0.8 + Math.random() * 0.4,
        size: 1 + Math.random() * 2,
        brightness: 0.3 + Math.random() * 0.4
      });
    }
    
    // Update existing drops
    for (let i = this.raindrops.length - 1; i >= 0; i--) {
      const drop = this.raindrops[i];
      drop.y += drop.speed * dt;
      
      if (drop.y > 1) {
        this.raindrops.splice(i, 1);
      }
    }
  }
  
  getRenderData() {
    return {
      condition: this.current,
      raindrops: this.raindrops,
      sky: this.current.sky,
      ambient: this.current.ambient,
      fog: this.current.fog || false
    };
  }
}