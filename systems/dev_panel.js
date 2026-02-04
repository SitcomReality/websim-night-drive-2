import GUI from 'https://esm.sh/lil-gui';

export class DevPanel {
  constructor(app) {
    this.app = app;
    this.gui = new GUI({ title: 'Sim Control' });
    
    // Ensure GUI is visible on top of overlays
    this.gui.domElement.parentElement.style.zIndex = '9999';
    
    // Default width adjustment for mobile
    if (window.innerWidth < 500) {
        this.gui.close();
        this.gui.domElement.style.width = '250px';
    }

    this.setupSimulation();
    this.setupEnvironment();
    this.setupWeather();
    this.setupTraffic();
    this.setupRoad();
  }

  setupSimulation() {
    const folder = this.gui.addFolder('General');
    folder.add(this.app, 'speed', 0, 150).name('Speed (m/s)');
    
    // Add time/distance monitor
    const monitor = { distance: 0 };
    folder.add(monitor, 'distance').name('Distance').listen().disable();
    
    // Update monitor in loop
    this.app.onUpdate = () => {
        monitor.distance = Math.floor(this.app.distance);
    };
  }

  setupEnvironment() {
    const folder = this.gui.addFolder('Biome');
    const biomeSys = this.app.biome;
    const biomes = ['highway', 'suburban', 'rural'];
    
    const config = {
        mode: 'Auto',
        current: biomeSys.current.name
    };

    folder.add(config, 'mode', ['Auto', 'Manual']).onChange(val => {
        biomeSys.autoChange = (val === 'Auto');
    });

    folder.add(config, 'current', biomes).name('Force Biome').onChange(val => {
        config.mode = 'Manual';
        biomeSys.autoChange = false;
        biomeSys.forceBiome(val);
        // Force update UI if possible, or just let the user see the change
    });
    
    // Update the dropdown if auto changes it
    const originalUpdate = biomeSys.update.bind(biomeSys);
    biomeSys.update = (dist) => {
        originalUpdate(dist);
        if (biomeSys.current.name !== config.current && biomeSys.autoChange) {
            config.current = biomeSys.current.name;
        }
    };
    
    // Listen to changes for the dropdown
    folder.controllers.find(c => c.property === 'current').listen();
    folder.controllers.find(c => c.property === 'mode').listen();
  }

  setupWeather() {
    const folder = this.gui.addFolder('Weather');
    const weather = this.app.weather;
    
    const weatherTypes = weather.conditions.map(c => c.name);
    const config = { type: weather.current.name };

    folder.add(config, 'type', weatherTypes).name('Condition').onChange(val => {
        weather.setCondition(val);
    });

    folder.add(weather, 'rainMultiplier', 0, 5).name('Rain Amount');
    
    // Listen for updates
    const originalUpdate = weather.update.bind(weather);
    weather.update = (dt, time) => {
        originalUpdate(dt, time);
        if (weather.current.name !== config.type) {
            config.type = weather.current.name;
        }
    };
    folder.controllers[0].listen();
  }

  setupTraffic() {
    const folder = this.gui.addFolder('Traffic');
    const traffic = this.app.traffic;
    
    folder.add(traffic, 'densityMultiplier', 0, 10).name('Density');
    folder.add(traffic, 'speedMultiplier', 0.1, 3.0).name('Speed Scale');
  }

  setupRoad() {
    const folder = this.gui.addFolder('Road');
    const road = this.app.road;
    
    folder.add(road, 'curveIntensity', 0, 1.5).name('Curve Amt').listen();
    folder.add(road, 'slopeIntensity', 0, 1.5).name('Slope Amt').listen();
    folder.add(road, 'laneWidth', 2, 8).name('Lane Width').listen();
    folder.add(road, 'lanes', 1, 4, 1).name('Lanes').listen();
  }
}