import * as THREE from 'three';

export interface TimeOfDay {
  hours: number;       // 0-24
  dayProgress: number; // 0-1 (0 = midnight, 0.5 = noon)
  isDay: boolean;
  isDawn: boolean;
  isDusk: boolean;
  isNight: boolean;
  sunAngle: number;
  lightIntensity: number;
  ambientIntensity: number;
  skyColor: THREE.Color;
  fogColor: THREE.Color;
  sunColor: THREE.Color;
}

export class DayNightCycle {
  private time: number = 0.25; // Start at sunrise (6 AM = 0.25)
  private dayLengthSeconds: number = 600; // 10 minutes real time = 1 day
  
  // Celestial bodies
  private sunMesh: THREE.Mesh;
  private moonMesh: THREE.Mesh;
  private starField: THREE.Points;
  private celestialPivot: THREE.Object3D;
  
  // Lighting
  private sunLight: THREE.DirectionalLight;
  private moonLight: THREE.DirectionalLight;
  private ambientLight: THREE.AmbientLight;
  
  // Scene reference
  private scene: THREE.Scene;
  
  constructor(scene: THREE.Scene) {
    this.scene = scene;
    
    // Create celestial pivot (rotates to simulate day/night)
    this.celestialPivot = new THREE.Object3D();
    scene.add(this.celestialPivot);
    
    // Create sun
    this.sunMesh = this.createSun();
    this.sunMesh.position.set(0, 0, -200);
    this.celestialPivot.add(this.sunMesh);
    
    // Create moon
    this.moonMesh = this.createMoon();
    this.moonMesh.position.set(0, 0, 200);
    this.celestialPivot.add(this.moonMesh);
    
    // Create stars
    this.starField = this.createStars();
    scene.add(this.starField);
    
    // Create sun directional light
    this.sunLight = new THREE.DirectionalLight(0xffffff, 0.8);
    this.sunLight.position.set(0, 0, -1);
    this.celestialPivot.add(this.sunLight);
    
    // Create moon directional light
    this.moonLight = new THREE.DirectionalLight(0x8888ff, 0.2);
    this.moonLight.position.set(0, 0, 1);
    this.celestialPivot.add(this.moonLight);
    
    // Ambient light
    this.ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(this.ambientLight);
    
    // Remove existing lights
    const existingLights = scene.children.filter(
      child => (child instanceof THREE.DirectionalLight || child instanceof THREE.AmbientLight) && 
               child !== this.sunLight && 
               child !== this.moonLight && 
               child !== this.ambientLight
    );
    existingLights.forEach(light => scene.remove(light));
  }
  
  private createSun(): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(15, 32, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0xFFFF00,
      fog: false,
    });
    
    // Add glow effect
    const glowGeometry = new THREE.SphereGeometry(18, 32, 32);
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: 0xFFAA00,
      transparent: true,
      opacity: 0.3,
      fog: false,
    });
    
    const sun = new THREE.Mesh(geometry, material);
    const glow = new THREE.Mesh(glowGeometry, glowMaterial);
    sun.add(glow);
    
    return sun;
  }
  
  private createMoon(): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(12, 32, 32);
    
    // Create moon texture with craters
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d')!;
    
    // Base moon color
    ctx.fillStyle = '#E8E8D0';
    ctx.fillRect(0, 0, 64, 64);
    
    // Add craters
    const craters = [
      { x: 20, y: 15, r: 8 },
      { x: 45, y: 25, r: 6 },
      { x: 15, y: 40, r: 7 },
      { x: 40, y: 45, r: 9 },
      { x: 30, y: 30, r: 5 },
      { x: 50, y: 50, r: 4 },
    ];
    
    for (const crater of craters) {
      ctx.fillStyle = '#C8C8B0';
      ctx.beginPath();
      ctx.arc(crater.x, crater.y, crater.r, 0, Math.PI * 2);
      ctx.fill();
      
      // Darker inner crater
      ctx.fillStyle = '#A8A890';
      ctx.beginPath();
      ctx.arc(crater.x + 1, crater.y + 1, crater.r * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    
    const texture = new THREE.CanvasTexture(canvas);
    texture.magFilter = THREE.NearestFilter;
    
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      fog: false,
    });
    
    return new THREE.Mesh(geometry, material);
  }
  
  private createStars(): THREE.Points {
    const starCount = 2000;
    const positions = new Float32Array(starCount * 3);
    const sizes = new Float32Array(starCount);
    
    for (let i = 0; i < starCount; i++) {
      // Random position on a sphere
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 300;
      
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);
      
      sizes[i] = Math.random() * 2 + 0.5;
    }
    
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));
    
    const material = new THREE.PointsMaterial({
      color: 0xFFFFFF,
      size: 1,
      sizeAttenuation: false,
      fog: false,
      transparent: true,
    });
    
    return new THREE.Points(geometry, material);
  }
  
  update(deltaTime: number, playerPosition: THREE.Vector3): TimeOfDay {
    // Update time (cycles from 0 to 1)
    this.time += deltaTime / this.dayLengthSeconds;
    if (this.time >= 1) this.time -= 1;
    
    // Calculate time of day info
    const timeInfo = this.getTimeOfDay();
    
    // Rotate celestial bodies
    this.celestialPivot.rotation.x = this.time * Math.PI * 2;
    
    // Keep celestial system centered on player
    this.celestialPivot.position.copy(playerPosition);
    this.starField.position.copy(playerPosition);
    
    // Update sun properties
    (this.sunMesh.material as THREE.MeshBasicMaterial).color.copy(timeInfo.sunColor);
    
    // Update lighting
    this.sunLight.intensity = timeInfo.lightIntensity;
    this.sunLight.color.copy(timeInfo.sunColor);
    
    this.moonLight.intensity = timeInfo.isNight ? 0.3 : 0;
    
    this.ambientLight.intensity = timeInfo.ambientIntensity;
    this.ambientLight.color.copy(timeInfo.skyColor);
    
    // Update sky and fog
    this.scene.background = timeInfo.skyColor;
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.copy(timeInfo.fogColor);
    }
    
    // Update star visibility
    (this.starField.material as THREE.PointsMaterial).opacity = timeInfo.isNight ? 1 : 
      (timeInfo.isDawn || timeInfo.isDusk) ? 0.3 : 0;
    
    return timeInfo;
  }
  
  getTimeOfDay(): TimeOfDay {
    const hours = this.time * 24;
    
    // Day phases
    // 0.00 = midnight (0:00)
    // 0.25 = sunrise (6:00)
    // 0.50 = noon (12:00)
    // 0.75 = sunset (18:00)
    
    const isDawn = this.time >= 0.2 && this.time < 0.3;
    const isDay = this.time >= 0.25 && this.time < 0.75;
    const isDusk = this.time >= 0.7 && this.time < 0.8;
    const isNight = !isDay;
    
    // Calculate sun angle (0 at horizon, 1 at zenith)
    let sunAngle: number;
    if (isDay) {
      // Sun rises from 0.25 to 0.5, sets from 0.5 to 0.75
      if (this.time < 0.5) {
        sunAngle = (this.time - 0.25) / 0.25; // 0 to 1
      } else {
        sunAngle = 1 - (this.time - 0.5) / 0.25; // 1 to 0
      }
    } else {
      sunAngle = 0;
    }
    
    // Light intensity
    let lightIntensity: number;
    let ambientIntensity: number;
    
    if (isDay && !isDawn && !isDusk) {
      lightIntensity = 0.8 + sunAngle * 0.2;
      ambientIntensity = 0.5 + sunAngle * 0.2;
    } else if (isDawn) {
      const dawnProgress = (this.time - 0.2) / 0.1;
      lightIntensity = dawnProgress * 0.6;
      ambientIntensity = 0.2 + dawnProgress * 0.3;
    } else if (isDusk) {
      const duskProgress = 1 - (this.time - 0.7) / 0.1;
      lightIntensity = duskProgress * 0.6;
      ambientIntensity = 0.2 + duskProgress * 0.3;
    } else {
      // Night
      lightIntensity = 0;
      ambientIntensity = 0.15;
    }
    
    // Sky colors
    let skyColor: THREE.Color;
    let fogColor: THREE.Color;
    let sunColor: THREE.Color;
    
    if (isDawn) {
      const t = (this.time - 0.2) / 0.1;
      skyColor = new THREE.Color().lerpColors(
        new THREE.Color(0x1a1a2e), // Night blue
        new THREE.Color(0xff7f50), // Orange sunrise
        t * 0.5
      );
      if (t > 0.5) {
        skyColor.lerpColors(
          new THREE.Color(0xff7f50),
          new THREE.Color(0x87ceeb), // Day blue
          (t - 0.5) * 2
        );
      }
      fogColor = skyColor.clone();
      sunColor = new THREE.Color(0xff6600);
    } else if (isDusk) {
      const t = (this.time - 0.7) / 0.1;
      skyColor = new THREE.Color().lerpColors(
        new THREE.Color(0x87ceeb), // Day blue
        new THREE.Color(0xff4500), // Red sunset
        t * 0.5
      );
      if (t > 0.5) {
        skyColor.lerpColors(
          new THREE.Color(0xff4500),
          new THREE.Color(0x1a1a2e), // Night blue
          (t - 0.5) * 2
        );
      }
      fogColor = skyColor.clone();
      sunColor = new THREE.Color(0xff4500);
    } else if (isDay) {
      skyColor = new THREE.Color(0x87ceeb);
      fogColor = new THREE.Color(0x87ceeb);
      sunColor = new THREE.Color(0xffffcc);
    } else {
      // Night
      skyColor = new THREE.Color(0x0a0a1a);
      fogColor = new THREE.Color(0x0a0a1a);
      sunColor = new THREE.Color(0xffff00);
    }
    
    return {
      hours,
      dayProgress: this.time,
      isDay,
      isDawn,
      isDusk,
      isNight,
      sunAngle,
      lightIntensity,
      ambientIntensity,
      skyColor,
      fogColor,
      sunColor,
    };
  }
  
  setTime(time: number): void {
    this.time = time % 1;
  }
  
  getTime(): number {
    return this.time;
  }
  
  // Set day length in real-world seconds
  setDayLength(seconds: number): void {
    this.dayLengthSeconds = seconds;
  }
}
