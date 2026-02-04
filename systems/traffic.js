export class TrafficSystem {
  constructor(roadSystem) {
    this.road = roadSystem;
    this.vehicles = [];
    this.spawnTimer = 0;
    this.spawnInterval = 5; // base seconds between spawns
    
    this.densityMultiplier = 1.0;
    this.speedMultiplier = 1.0;
  }
  
  update(dt, currentDistance, biome) {
    const baseDensity = biome.traffic?.density || 0.5;
    const density = baseDensity * this.densityMultiplier;
    
    this.spawnInterval = density > 0 ? 3 / density : Infinity; // higher density = shorter interval
    
    this.spawnTimer += dt;
    
    // Spawn new vehicles
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;
      this.spawnVehicle(currentDistance, biome);
    }
    
    // Update existing vehicles
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const vehicle = this.vehicles[i];
      
      // Move vehicle (it's moving toward us + we're moving forward)
      vehicle.distance -= dt * vehicle.speed;
      
      // Remove if passed
      if (vehicle.distance < -10) {
        this.vehicles.splice(i, 1);
      }
    }
  }
  
  spawnVehicle(currentDistance, biome) {
    const [minSpeed, maxSpeed] = biome.traffic?.speed || [0.8, 1.2];
    const baseSpeed = 30; // m/s
    
    const speedFactor = minSpeed + Math.random() * (maxSpeed - minSpeed);
    
    const vehicle = {
      distance: 250 + Math.random() * 50, // spawn far ahead
      speed: baseSpeed * speedFactor * this.speedMultiplier,
      lane: Math.random() > 0.5 ? -1 : 1, // which lane (-1 left, 1 right from our perspective)
      
      // Headlight properties (variations)
      headlightColor: this.randomHeadlightColor(),
      headlightIntensity: 0.7 + Math.random() * 0.3,
      headlightHeight: 0.6 + Math.random() * 0.4, // 0-1 normalized
      headlightSpacing: 1.6 + Math.random() * 0.4, // meters apart
      
      // Vehicle silhouette (when close)
      type: Math.random() > 0.7 ? 'truck' : 'car'
    };
    
    this.vehicles.push(vehicle);
  }
  
  randomHeadlightColor() {
    const colors = [
      { r: 255, g: 250, b: 230 }, // warm white
      { r: 255, g: 255, b: 255 }, // pure white
      { r: 240, g: 248, b: 255 }, // cool white
      { r: 255, g: 248, b: 220 }  // soft white
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }
  
  getRenderData() {
    return this.vehicles.map(v => ({
      ...v,
      // Calculate curve-aware brightness
      curveFactor: this.calculateCurveFactor(v.distance)
    }));
  }
  
  calculateCurveFactor(distance) {
    // Vehicles turning away from us should dim
    const curveDelta = this.road.getCurveDeltaAt(distance);
    // Negative delta means turning away (right turn from our perspective dims right lane)
    return Math.max(0.3, 1 - Math.abs(curveDelta) * 20);
  }
}