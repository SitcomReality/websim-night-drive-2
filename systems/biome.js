export class BiomeSystem {
  constructor() {
    this.biomes = [
      {
        name: 'highway',
        length: [400, 800],
        traffic: { density: 0.7, speed: [1.0, 1.3] },
        environment: {
          lightpoles: true,
          lightpoleSpacing: 40,
          trees: { density: 0.3, distance: [20, 60] },
          buildings: { density: 0.1, distance: [40, 120] },
          fences: true
        }
      },
      {
        name: 'suburban',
        length: [300, 600],
        traffic: { density: 0.5, speed: [0.9, 1.1] },
        environment: {
          lightpoles: true,
          lightpoleSpacing: 50,
          trees: { density: 0.5, distance: [15, 50] },
          buildings: { density: 0.3, distance: [30, 80] },
          fences: true
        }
      },
      {
        name: 'rural',
        length: [600, 1200],
        traffic: { density: 0.2, speed: [0.8, 1.2] },
        environment: {
          lightpoles: false,
          trees: { density: 0.7, distance: [10, 40] },
          buildings: { density: 0.05, distance: [60, 200] },
          fences: false
        }
      }
    ];
    
    this.current = null;
    this.currentStart = 0;
    this.currentLength = 0;
    this.nextBiome = null;
    
    this.autoChange = true;
  }
  
  init() {
    this.selectNewBiome();
  }
  
  selectNewBiome() {
    // Pick random biome (could be weighted)
    const idx = Math.floor(Math.random() * this.biomes.length);
    this.current = { ...this.biomes[idx] };
    
    // Random length within range
    const [min, max] = this.current.length;
    this.currentLength = min + Math.random() * (max - min);
  }

  forceBiome(name) {
    const biome = this.biomes.find(b => b.name === name);
    if (biome) {
      this.current = { ...biome };
      this.currentStart = -99999; // prevent immediate transition
      this.currentLength = Infinity; // stay in this biome
    }
  }
  
  update(distance) {
    if (this.autoChange && distance - this.currentStart >= this.currentLength) {
      // Transition to new biome
      this.currentStart = distance;
      this.selectNewBiome();
    }
  }
}