import { LayerManager } from './layers.js';
import { lerp } from '../utils/math.js';

export class Renderer {
  constructor() {
    this.layers = new LayerManager();
    this.bloomPasses = 2; // reduced for performance
  }
  
  render(data) {
    const { road, traffic, environment, weather, effects, timeOfDay } = data;
    const jitter = effects.jitter;
    
    // Apply jitter to all layers
    this.layers.ctxWorld.save();
    this.layers.ctxWorld.translate(jitter.x, jitter.y);
    
    // 1. Render world layer
    this.renderWorld(road, traffic, environment, weather, timeOfDay);
    
    this.layers.ctxWorld.restore();
    
    // 2. Render weather layer (additive rain dots)
    this.layers.clear(this.layers.ctxWeather, true);
    if (weather.raindrops.length > 0) {
      this.renderWeatherLayer(weather, effects);
    }
    
    // 3. Render windshield layer (smudges, effects)
    this.layers.clear(this.layers.ctxWindshield, true);
    this.renderWindshieldLayer(effects, weather);
    
    // 4. Apply blur if needed
    if (effects.shouldBlur()) {
      this.applyBlur();
    }
  }
  
  renderWorld(road, traffic, environment, weather, timeOfDay) {
    const ctx = this.layers.ctxWorld;
    const w = this.layers.width;
    const h = this.layers.height;
    
    this.layers.clear(ctx);
    
    // Sky gradient (very dark)
    const sky = weather.sky;
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, `rgb(${sky.r}, ${sky.g}, ${sky.b})`);
    gradient.addColorStop(1, `rgb(${Math.floor(sky.r * 0.3)}, ${Math.floor(sky.g * 0.3)}, ${Math.floor(sky.b * 0.3)})`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    
    // Render in perspective order (back to front)
    
    // 1. Environment features (far to near)
    this.renderEnvironment(ctx, environment, road, w, h);
    
    // 2. Road
    this.renderRoad(ctx, road, w, h);
    
    // 3. Traffic
    this.renderTraffic(ctx, traffic, road, w, h);
    
    // 4. Apply glow/bloom
    this.applyGlow(ctx, w, h);
  }
  
  renderRoad(ctx, road, w, h) {
    const points = road.points;
    if (points.length < 2) return;
    
    const horizon = h * 0.4; // horizon line (raised for more verticality)
    
    // Draw road surface (very subtle)
    ctx.fillStyle = 'rgba(20, 20, 20, 0.3)';
    ctx.beginPath();
    
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const screenPos = this.projectPoint(p, road, w, h, horizon);
      
      if (i === 0) {
        ctx.moveTo(screenPos.left, screenPos.y);
      } else {
        ctx.lineTo(screenPos.left, screenPos.y);
      }
    }
    
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i];
      const screenPos = this.projectPoint(p, road, w, h, horizon);
      ctx.lineTo(screenPos.right, screenPos.y);
    }
    
    ctx.closePath();
    ctx.fill();
    
    // Draw road markings (glowing lines)
    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      
      const pos1 = this.projectPoint(p1, road, w, h, horizon);
      const pos2 = this.projectPoint(p2, road, w, h, horizon);
      
      // Draw each marking
      for (const marking of p1.markings) {
        if (!marking.visible) continue;
        
        const x1 = lerp(pos1.left, pos1.right, (marking.offset + road.laneWidth * road.lanes) / (road.laneWidth * road.lanes * 2));
        const x2 = lerp(pos2.left, pos2.right, (marking.offset + road.laneWidth * road.lanes) / (road.laneWidth * road.lanes * 2));
        
        const brightness = marking.type === 'center' ? 100 : 80;
        const width = Math.max(1, pos1.width * 0.05);
        
        ctx.strokeStyle = `rgb(${brightness}, ${brightness}, ${brightness})`;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(x1, pos1.y);
        ctx.lineTo(x2, pos2.y);
        ctx.stroke();
      }
    }
  }
  
  projectPoint(point, road, w, h, horizon) {
    const distance = point.distance;
    const curve = point.curve;
    const slope = point.slope;
    
    // Perspective scaling - increased coefficient for stronger depth/speed sensation
    const scale = 1 / (1 + distance * 0.025);
    
    // Calculate Y to utilize full screen height
    // We want the road to start near the bottom (1.0h) when close (distance=0)
    // and converge to the horizon (0.4h) when far.
    // 0.6h is the visual span from horizon to bottom.
    const y = horizon + (slope * 150 + h * 0.6) * scale;
    
    const roadWidth = road.laneWidth * road.lanes * 2;
    // Width scales with screen width now for better mobile adaptation
    const perspectiveWidth = roadWidth * scale * (w * 0.05);
    
    const centerX = w / 2 + curve * w * 0.5 * scale;
    
    return {
      y,
      left: centerX - perspectiveWidth,
      right: centerX + perspectiveWidth,
      centerX,
      width: perspectiveWidth * 2,
      scale
    };
  }
  
  renderTraffic(ctx, traffic, road, w, h) {
    const horizon = h * 0.4;
    
    // Sort by distance (far to near)
    const sorted = [...traffic].sort((a, b) => b.distance - a.distance);
    
    for (const vehicle of sorted) {
      const roadPoint = road.points.find(p => Math.abs(p.distance - vehicle.distance) < 1);
      if (!roadPoint) continue;
      
      const pos = this.projectPoint(roadPoint, road, w, h, horizon);
      const scale = pos.scale;
      
      // Calculate lane offset
      const laneOffset = vehicle.lane * road.laneWidth * scale * 15;
      const x = pos.centerX + laneOffset;
      
      // Headlights
      const spacing = vehicle.headlightSpacing * scale * 10;
      const y = pos.y - vehicle.headlightHeight * 30 * scale;
      
      const size = Math.max(2, scale * 40);
      const intensity = vehicle.headlightIntensity * vehicle.curveFactor;
      
      // Draw two headlights
      this.drawGlow(ctx, x - spacing, y, size, vehicle.headlightColor, intensity);
      this.drawGlow(ctx, x + spacing, y, size, vehicle.headlightColor, intensity);
      
      // Silhouette when close
      if (vehicle.distance < 30) {
        const width = scale * (vehicle.type === 'truck' ? 80 : 60);
        const height = scale * (vehicle.type === 'truck' ? 60 : 40);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(x - width / 2, y - height / 2, width, height);
      }
    }
  }
  
  renderEnvironment(ctx, environment, road, w, h) {
    const horizon = h * 0.4;
    
    // Sort features by distance (far to near)
    const sorted = [...environment].sort((a, b) => b.relativeDistance - a.relativeDistance);
    
    for (const feature of sorted) {
      if (feature.relativeDistance < 0 || feature.relativeDistance > 250) continue;
      
      const roadPoint = road.points.find(p => Math.abs(p.distance - feature.relativeDistance) < 2);
      if (!roadPoint) continue;
      
      const pos = this.projectPoint(roadPoint, road, w, h, horizon);
      const scale = pos.scale;
      
      // Calculate screen position
      const lateralOffset = feature.offset * scale * 15;
      const x = pos.centerX + lateralOffset;
      const y = pos.y;
      
      if (feature.type === 'lightpole') {
        this.renderLightpole(ctx, x, y, scale, feature);
      } else if (feature.type === 'tree') {
        this.renderTree(ctx, x, y, scale, feature);
      } else if (feature.type === 'building') {
        this.renderBuilding(ctx, x, y, scale, feature);
      }
    }
  }
  
  renderLightpole(ctx, x, y, scale, feature) {
    const height = feature.height * scale * 8;
    const glowSize = feature.glowSize * scale * 3;
    
    // Pole (thin black line)
    ctx.strokeStyle = '#000';
    ctx.lineWidth = Math.max(1, scale * 2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - height);
    ctx.stroke();
    
    // Light glow at top
    this.drawGlow(ctx, x, y - height, glowSize, feature.glowColor, feature.glowIntensity);
  }
  
  renderTree(ctx, x, y, scale, feature) {
    const height = feature.height * feature.scale * scale * 10;
    const width = height * 0.6;
    
    // Simple triangle silhouette
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - width / 2, y - height);
    ctx.lineTo(x + width / 2, y - height);
    ctx.closePath();
    ctx.fill();
  }
  
  renderBuilding(ctx, x, y, scale, feature) {
    const height = feature.height * feature.scale * scale * 5;
    const width = feature.width * feature.scale * scale * 3;
    
    // Rectangle silhouette
    ctx.fillStyle = '#000';
    ctx.fillRect(x - width / 2, y - height, width, height);
    
    // Windows (small glowing dots)
    if (feature.windows) {
      const windowSize = Math.max(1, scale * 3);
      const rows = Math.floor(height / (windowSize * 3));
      const cols = Math.floor(width / (windowSize * 3));
      
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (Math.random() > 0.7) continue; // not all windows lit
          
          const wx = x - width / 2 + (c + 0.5) * (width / cols);
          const wy = y - height + (r + 0.5) * (height / rows);
          
          ctx.fillStyle = 'rgba(255, 240, 200, 0.3)';
          ctx.fillRect(wx - windowSize / 2, wy - windowSize / 2, windowSize, windowSize);
        }
      }
    }
  }
  
  drawGlow(ctx, x, y, size, color, intensity = 1) {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
    gradient.addColorStop(0, `rgba(${color.r}, ${color.g}, ${color.b}, ${intensity})`);
    gradient.addColorStop(0.5, `rgba(${color.r}, ${color.g}, ${color.b}, ${intensity * 0.3})`);
    gradient.addColorStop(1, `rgba(${color.r}, ${color.g}, ${color.b}, 0)`);
    
    ctx.fillStyle = gradient;
    ctx.fillRect(x - size, y - size, size * 2, size * 2);
  }
  
  applyGlow(ctx, w, h) {
    // Simple bloom: draw scene again with blur and additive blending
    ctx.globalCompositeOperation = 'lighter';
    ctx.filter = 'blur(8px)';
    ctx.globalAlpha = 0.3;
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.globalAlpha = 1;
    ctx.filter = 'none';
    ctx.globalCompositeOperation = 'source-over';
  }
  
  renderWeatherLayer(weather, effects) {
    const ctx = this.layers.ctxWeather;
    const w = this.layers.width;
    const h = this.layers.height;
    
    // Rain dots (only visible against dark background)
    ctx.fillStyle = 'rgba(150, 150, 200, 0.3)';
    for (const drop of weather.raindrops) {
      const x = drop.x * w;
      const y = drop.y * h;
      const size = drop.size;
      
      ctx.fillRect(x, y, size, size * 2);
    }
  }
  
  renderWindshieldLayer(effects, weather) {
    const ctx = this.layers.ctxWindshield;
    const w = this.layers.width;
    const h = this.layers.height;
    
    // Smudges (dim glow-blocking areas)
    for (const smudge of effects.smudges) {
      const x = smudge.x * w;
      const y = smudge.y * h;
      const size = smudge.size;
      
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, size);
      gradient.addColorStop(0, `rgba(0, 0, 0, ${smudge.opacity})`);
      gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
      
      ctx.fillStyle = gradient;
      ctx.fillRect(x - size, y - size, size * 2, size * 2);
    }
    
    // Side window rain streaks
    for (const drop of effects.sideRaindrops) {
      const alpha = drop.life * 0.2;
      ctx.fillStyle = `rgba(100, 100, 150, ${alpha})`;
      
      const x = drop.x * w;
      const y = drop.y * h;
      
      // Streak
      ctx.fillRect(x, y, drop.size, drop.size * 3);
    }
  }
  
  applyBlur() {
    const ctx = this.layers.ctxWorld;
    const w = this.layers.width;
    const h = this.layers.height;
    
    ctx.filter = 'blur(2px)';
    ctx.drawImage(ctx.canvas, 0, 0);
    ctx.filter = 'none';
  }
}