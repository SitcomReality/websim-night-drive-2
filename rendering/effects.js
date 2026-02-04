export class EffectsSystem {
  constructor() {
    this.jitter = { x: 0, y: 0 };
    this.blurFrames = 0;
    this.blurTimer = 0;
    this.blurInterval = 3 + Math.random() * 4; // blur every 3-7 seconds
    
    // Windshield effects
    this.smudges = this.generateSmudges();
    this.sideRaindrops = [];
  }
  
  generateSmudges() {
    // Random smudges on windshield
    const smudges = [];
    const count = 5 + Math.floor(Math.random() * 10);
    
    for (let i = 0; i < count; i++) {
      smudges.push({
        x: Math.random(),
        y: Math.random(),
        size: 10 + Math.random() * 30,
        opacity: 0.05 + Math.random() * 0.1,
        shape: Math.random() // for variation
      });
    }
    
    return smudges;
  }
  
  update(dt, speed) {
    // Random jitter every frame
    this.jitter.x = (Math.random() - 0.5) * 2;
    this.jitter.y = (Math.random() - 0.5) * 2;
    
    // Occasional blur
    this.blurTimer += dt;
    if (this.blurTimer >= this.blurInterval) {
      this.blurTimer = 0;
      this.blurInterval = 3 + Math.random() * 4;
      this.blurFrames = 2;
    }
    if (this.blurFrames > 0) {
      this.blurFrames--;
    }
    
    // Update side window rain (from movement)
    this.updateSideRain(dt, speed);
  }
  
  updateSideRain(dt, speed) {
    // Side raindrops stream backwards/sideways
    // These are for the side windows visible in the cabin overlay
    const intensity = 0.5; // could be tied to weather
    const spawnRate = 20 * intensity;
    
    const toSpawn = Math.floor(spawnRate * dt + Math.random());
    for (let i = 0; i < toSpawn; i++) {
      this.sideRaindrops.push({
        side: Math.random() > 0.5 ? 'left' : 'right',
        x: Math.random(),
        y: Math.random() * 0.3, // top portion (where side windows are)
        speedX: 0.3 + Math.random() * 0.2,
        speedY: 0.4 + Math.random() * 0.3,
        size: 1 + Math.random(),
        life: 1
      });
    }
    
    // Update
    for (let i = this.sideRaindrops.length - 1; i >= 0; i--) {
      const drop = this.sideRaindrops[i];
      drop.x += drop.speedX * dt * (drop.side === 'left' ? -1 : 1);
      drop.y += drop.speedY * dt;
      drop.life -= dt * 0.5;
      
      if (drop.life <= 0 || drop.x < 0 || drop.x > 1 || drop.y > 1) {
        this.sideRaindrops.splice(i, 1);
      }
    }
  }
  
  shouldBlur() {
    return this.blurFrames > 0;
  }
}