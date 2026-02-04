export class EnvironmentSystem {
  constructor(roadSystem) {
    this.road = roadSystem;
    this.features = [];
    this.nextPoleDistance = 0;
    
    // Feature type variations
    this.treeVariations = 7;
    this.buildingVariations = 3;
  }
  
  init(biome) {
    this.updateBiomeSettings(biome);
  }
  
  updateBiomeSettings(biome) {
    this.biomeSettings = biome.environment || {};
  }
  
  update(currentDistance, biome) {
    this.updateBiomeSettings(biome);
    
    // Remove features that are behind us
    this.features = this.features.filter(f => f.distance > currentDistance - 50);
    
    // Generate features ahead
    this.generateFeatures(currentDistance);
  }
  
  generateFeatures(currentDistance) {
    const viewDistance = 300;
    const maxDistance = currentDistance + viewDistance;
    
    // Find furthest feature
    let furthest = currentDistance;
    for (const f of this.features) {
      if (f.distance > furthest) furthest = f.distance;
    }
    
    // Generate from furthest to maxDistance
    for (let d = Math.ceil(furthest); d < maxDistance; d += 1) {
      // Lightpoles
      if (this.biomeSettings.lightpoles && d >= this.nextPoleDistance) {
        this.addLightpole(d);
        this.nextPoleDistance = d + this.biomeSettings.lightpoleSpacing;
      }
      
      // Trees (probabilistic)
      if (this.biomeSettings.trees && Math.random() < this.biomeSettings.trees.density * 0.1) {
        this.addTree(d);
      }
      
      // Buildings (probabilistic)
      if (this.biomeSettings.buildings && Math.random() < this.biomeSettings.buildings.density * 0.01) {
        this.addBuilding(d);
      }
    }
  }
  
  addLightpole(distance) {
    const side = Math.random() > 0.5 ? -1 : 1;
    const offset = side * (this.road.laneWidth * this.road.lanes + 2); // just past road edge
    
    this.features.push({
      type: 'lightpole',
      distance,
      offset,
      height: 8,
      glowSize: 20,
      glowIntensity: 0.8,
      glowColor: { r: 255, g: 240, b: 200 }
    });
  }
  
  addTree(distance) {
    const [minDist, maxDist] = this.biomeSettings.trees.distance;
    const side = Math.random() > 0.5 ? -1 : 1;
    const offset = side * (this.road.laneWidth * this.road.lanes + minDist + Math.random() * (maxDist - minDist));
    
    const variation = Math.floor(Math.random() * this.treeVariations);
    const scale = 0.7 + Math.random() * 0.6;
    
    this.features.push({
      type: 'tree',
      distance,
      offset,
      variation,
      scale,
      height: 4 + Math.random() * 8
    });
  }
  
  addBuilding(distance) {
    const [minDist, maxDist] = this.biomeSettings.buildings.distance;
    const side = Math.random() > 0.5 ? -1 : 1;
    const offset = side * (this.road.laneWidth * this.road.lanes + minDist + Math.random() * (maxDist - minDist));
    
    const variation = Math.floor(Math.random() * this.buildingVariations);
    const scale = 0.8 + Math.random() * 0.4;
    
    this.features.push({
      type: 'building',
      distance,
      offset,
      variation,
      scale,
      height: 8 + Math.random() * 20,
      width: 10 + Math.random() * 30,
      windows: Math.random() > 0.3 // some buildings have lit windows
    });
  }
  
  getRenderData(currentDistance) {
    // Return features relative to current position
    return this.features.map(f => ({
      ...f,
      relativeDistance: f.distance - currentDistance
    }));
  }
}