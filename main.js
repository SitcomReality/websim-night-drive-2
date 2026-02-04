import { Renderer } from './rendering/renderer.js';
import { RoadSystem } from './systems/road.js';
import { TrafficSystem } from './systems/traffic.js';
import { EnvironmentSystem } from './systems/environment.js';
import { WeatherSystem } from './systems/weather.js';
import { BiomeSystem } from './systems/biome.js';
import { EffectsSystem } from './rendering/effects.js';
import { DevPanel } from './systems/dev_panel.js';

class NightDrive {
  constructor() {
    this.renderer = new Renderer();
    this.road = new RoadSystem();
    this.traffic = new TrafficSystem(this.road);
    this.environment = new EnvironmentSystem(this.road);
    this.weather = new WeatherSystem();
    this.biome = new BiomeSystem();
    this.effects = new EffectsSystem();
    
    this.time = 0;
    this.speed = 25; // units per second
    this.distance = 0; // total distance traveled
    
    this.init();
  }
  
  init() {
    // Initialize systems
    this.biome.init();
    this.road.init(this.biome.current);
    this.environment.init(this.biome.current);
    this.weather.init();
    
    // Dev Panel
    this.devPanel = new DevPanel(this);

    // Start loop
    this.lastTime = performance.now();
    this.loop();
  }
  
  loop() {
    if (this.onUpdate) this.onUpdate();
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1); // cap at 100ms
    this.lastTime = now;
    
    this.update(dt);
    this.render();
    
    requestAnimationFrame(() => this.loop());
  }
  
  update(dt) {
    this.time += dt;
    this.distance += this.speed * dt;
    
    // Update biome (may transition zones)
    this.biome.update(this.distance);
    
    // Update all systems
    this.road.update(this.distance, this.biome.current);
    this.traffic.update(dt, this.distance, this.biome.current);
    this.environment.update(this.distance, this.biome.current);
    this.weather.update(dt, this.time);
    this.effects.update(dt, this.speed);
  }
  
  render() {
    const roadData = this.road.getRenderData(this.distance);
    const trafficData = this.traffic.getRenderData();
    const envData = this.environment.getRenderData(this.distance);
    const weatherData = this.weather.getRenderData();
    
    this.renderer.render({
      road: roadData,
      traffic: trafficData,
      environment: envData,
      weather: weatherData,
      effects: this.effects,
      timeOfDay: this.weather.timeOfDay
    });
  }
}

// Start the experience
new NightDrive();