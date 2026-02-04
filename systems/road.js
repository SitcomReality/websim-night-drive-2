import { NoiseGenerator, lerp } from '../utils/math.js';

export class RoadSystem {
  constructor() {
    this.curveNoise = new NoiseGenerator(Math.random() * 1000);
    this.slopeNoise = new NoiseGenerator(Math.random() * 1000);
    
    this.laneWidth = 3.5; // meters
    this.lanes = 2; // per direction
    
    // Road shape parameters
    this.curveIntensity = 0.3;
    this.slopeIntensity = 0.2;
    this.curveFrequency = 0.003; // per meter
    this.slopeFrequency = 0.002;
    
    // Marking properties
    this.centerLinePattern = [6, 3]; // dash, gap in meters
    this.edgeLinePattern = [100, 0]; // solid
  }
  
  init(biome) {
    this.lastBiomeName = null;
    // Adjust road parameters based on biome
    this.updateBiomeSettings(biome);
  }
  
  updateBiomeSettings(biome) {
    if (biome.name === this.lastBiomeName) return;
    this.lastBiomeName = biome.name;

    if (biome.name === 'highway') {
      this.curveIntensity = 0.2;
      this.lanes = 2;
    } else if (biome.name === 'suburban') {
      this.curveIntensity = 0.4;
      this.lanes = 1;
    } else if (biome.name === 'rural') {
      this.curveIntensity = 0.5;
      this.lanes = 1;
    }
  }
  
  update(distance, biome) {
    this.updateBiomeSettings(biome);
  }
  
  // Get curve offset at distance (in screen space, -1 to 1)
  getCurveAt(distance) {
    return this.curveNoise.octaveNoise(distance * this.curveFrequency) * 2 - 1;
  }
  
  // Get slope at distance (-1 uphill, 0 flat, 1 downhill from viewer perspective)
  getSlopeAt(distance) {
    return this.slopeNoise.octaveNoise(distance * this.slopeFrequency) * 2 - 1;
  }
  
  // Get road curve delta (rate of change) for lighting calculations
  getCurveDeltaAt(distance) {
    const epsilon = 1;
    const c1 = this.getCurveAt(distance);
    const c2 = this.getCurveAt(distance + epsilon);
    return (c2 - c1) / epsilon;
  }
  
  getRenderData(currentDistance) {
    // Generate points for rendering
    const points = [];
    const viewDistance = 200; // meters ahead to render
    const step = 2; // sample every N meters
    
    for (let d = 0; d < viewDistance; d += step) {
      const worldDist = currentDistance + d;
      points.push({
        distance: d,
        curve: this.getCurveAt(worldDist) * this.curveIntensity,
        slope: this.getSlopeAt(worldDist) * this.slopeIntensity,
        curveDelta: this.getCurveDeltaAt(worldDist),
        markings: this.getMarkingsAt(worldDist)
      });
    }
    
    return {
      points,
      laneWidth: this.laneWidth,
      lanes: this.lanes
    };
  }
  
  getMarkingsAt(distance) {
    const markings = [];
    
    // Center line (dashed)
    const [centerDash, centerGap] = this.centerLinePattern;
    const centerPeriod = centerDash + centerGap;
    const centerPhase = distance % centerPeriod;
    const centerVisible = centerPhase < centerDash;
    
    markings.push({
      type: 'center',
      visible: centerVisible,
      offset: 0
    });
    
    // Edge lines (solid)
    const roadWidth = this.laneWidth * this.lanes;
    markings.push({
      type: 'edge',
      visible: true,
      offset: -roadWidth
    });
    markings.push({
      type: 'edge',
      visible: true,
      offset: roadWidth
    });
    
    return markings;
  }
}