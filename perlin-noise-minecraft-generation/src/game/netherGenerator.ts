import { PerlinNoise } from '../utils/perlin';
import { BlockType } from './blocks';

export interface NetherConfig {
  seed: number;
  chunkSize: number;
  worldHeight: number;
  lavaLevel: number;
}

export const DEFAULT_NETHER_CONFIG: NetherConfig = {
  seed: 12345,
  chunkSize: 16,
  worldHeight: 256, // Taller for bigger caves
  lavaLevel: 32, // Classic Minecraft Nether lava ocean level
};

// Far Lands configuration for Nether
const FAR_LANDS_START = 30000000;
const FAR_LANDS_FULL = 31000000;

export class NetherGenerator {
  private config: NetherConfig;
  
  // Main terrain noises
  private terrainNoise: PerlinNoise;
  private terrainNoise2: PerlinNoise;
  private terrainNoise3: PerlinNoise;
  
  // Cave noises (Nether is mostly caves)
  private caveNoise: PerlinNoise;
  private caveNoise2: PerlinNoise;
  private caveNoise3: PerlinNoise;
  
  // Feature noises
  private soulSandNoise: PerlinNoise;
  private glowstoneNoise: PerlinNoise;
  private glowstoneClusterNoise: PerlinNoise;
  private lavaFallNoise: PerlinNoise;
  private fortressNoise: PerlinNoise;
  private pillarNoise: PerlinNoise;
  private gravelNoise: PerlinNoise;
  
  // Far lands
  private farLandsNoise: PerlinNoise;

  constructor(config: Partial<NetherConfig> = {}) {
    this.config = { ...DEFAULT_NETHER_CONFIG, ...config };
    
    // Initialize noise generators with different seeds for variety
    this.terrainNoise = new PerlinNoise(this.config.seed);
    this.terrainNoise2 = new PerlinNoise(this.config.seed + 50);
    this.terrainNoise3 = new PerlinNoise(this.config.seed + 75);
    
    this.caveNoise = new PerlinNoise(this.config.seed + 100);
    this.caveNoise2 = new PerlinNoise(this.config.seed + 150);
    this.caveNoise3 = new PerlinNoise(this.config.seed + 175);
    
    this.soulSandNoise = new PerlinNoise(this.config.seed + 200);
    this.glowstoneNoise = new PerlinNoise(this.config.seed + 300);
    this.glowstoneClusterNoise = new PerlinNoise(this.config.seed + 350);
    this.lavaFallNoise = new PerlinNoise(this.config.seed + 400);
    this.fortressNoise = new PerlinNoise(this.config.seed + 500);
    this.pillarNoise = new PerlinNoise(this.config.seed + 600);
    this.gravelNoise = new PerlinNoise(this.config.seed + 700);
    
    this.farLandsNoise = new PerlinNoise(this.config.seed + 800);
  }
  
  // Get Far Lands intensity (0 = normal, 1 = full Far Lands)
  getFarLandsIntensity(x: number, z: number): number {
    const distance = Math.sqrt(x * x + z * z);
    if (distance < FAR_LANDS_START) return 0;
    if (distance > FAR_LANDS_FULL) return 1;
    return (distance - FAR_LANDS_START) / (FAR_LANDS_FULL - FAR_LANDS_START);
  }

  getBlock(x: number, y: number, z: number): BlockType {
    const { worldHeight, lavaLevel } = this.config;
    
    // === BEDROCK LAYERS ===
    // Bottom bedrock (0-4 blocks, random pattern)
    if (y <= 0) return BlockType.BEDROCK;
    if (y <= 4) {
      const bedrockChance = this.terrainNoise.noise2D(x * 0.5, z * 0.5);
      if (bedrockChance > (y - 1) * 0.3 - 0.2) {
        return BlockType.BEDROCK;
      }
    }
    
    // Top bedrock ceiling (124-127, random pattern)
    if (y >= worldHeight - 1) return BlockType.BEDROCK;
    if (y >= worldHeight - 5) {
      const bedrockChance = this.terrainNoise.noise2D(x * 0.5 + 1000, z * 0.5 + 1000);
      if (bedrockChance > (worldHeight - y - 1) * 0.3 - 0.2) {
        return BlockType.BEDROCK;
      }
    }
    
    // === FAR LANDS ===
    const farLandsIntensity = this.getFarLandsIntensity(x, z);
    if (farLandsIntensity > 0) {
      return this.getFarLandsBlock(x, y, z, farLandsIntensity);
    }
    
    // === MAIN NETHER TERRAIN ===
    // The Nether is essentially a giant cave with netherrack walls, floor, and ceiling
    
    // Calculate floor and ceiling heights - make them further apart for BIGGER caves
    const floorHeight = this.getFloorHeight(x, z);
    const ceilingHeight = this.getCeilingHeight(x, z);
    
    // Check if we're in the solid parts (floor or ceiling)
    const inFloor = y <= floorHeight;
    const inCeiling = y >= ceilingHeight;
    
    // === LAVA OCEAN ===
    // Below lava level is always lava (unless solid netherrack)
    if (y <= lavaLevel && !inFloor) {
      return BlockType.LAVA;
    }
    
    // === FLOOR TERRAIN ===
    if (inFloor) {
      return this.getFloorBlock(x, y, z, floorHeight);
    }
    
    // === CEILING TERRAIN ===
    if (inCeiling) {
      return this.getCeilingBlock(x, y, z, ceilingHeight);
    }
    
    // === OPEN CAVE AREA (between floor and ceiling) ===
    // This is mostly air, but can contain:
    // - Netherrack pillars
    // - Lava falls
    // - Glowstone clusters hanging from ceiling
    // - Nether fortress structures
    
    // Check for netherrack pillars (tall structures connecting floor to ceiling)
    if (this.isNetherrackPillar(x, y, z, floorHeight, ceilingHeight)) {
      return BlockType.NETHERRACK;
    }
    
    // Check for lava falls (lava streaming down from ceiling)
    if (this.isLavaFall(x, y, z, ceilingHeight)) {
      return BlockType.LAVA;
    }
    
    // Check for glowstone clusters hanging from ceiling
    if (this.isGlowstoneCluster(x, y, z, ceilingHeight)) {
      return BlockType.GLOWSTONE;
    }
    
    // Check for Nether fortress structures
    const fortressBlock = this.getFortressBlock(x, y, z);
    if (fortressBlock !== null) {
      return fortressBlock;
    }
    
    // Everything else in the cave is air
    return BlockType.AIR;
  }
  
  // Generate Far Lands block (chaotic terrain at extreme distances)
  private getFarLandsBlock(x: number, y: number, z: number, intensity: number): BlockType {
    const { lavaLevel } = this.config;
    
    // Chaotic noise combination
    const noise1 = this.farLandsNoise.noise3D(x * 0.02, y * 0.02, z * 0.02);
    const noise2 = this.farLandsNoise.noise3D(x * 0.05, y * 0.05, z * 0.05);
    const wallNoise = Math.sin(x * 0.03 + noise1) * Math.cos(z * 0.03 + noise2);
    
    // Stacking effect (classic Far Lands look)
    const stackNoise = Math.sin(y * 0.1 + noise1 * 5);
    const chaos = (wallNoise + stackNoise * 0.5) * intensity;
    
    // Create chaotic terrain
    if (Math.abs(chaos) > 0.3) {
      // Deep areas get lava
      if (y < lavaLevel && noise2 < 0) {
        return BlockType.LAVA;
      }
      return BlockType.NETHERRACK;
    }
    
    // Lava at the bottom
    if (y <= lavaLevel) {
      return BlockType.LAVA;
    }
    
    return BlockType.AIR;
  }
  
  // Calculate floor height at position - BIGGER caves = lower floor
  private getFloorHeight(x: number, z: number): number {
    // Multiple octaves for natural-looking terrain
    const scale1 = 0.008; // Larger scale for more gradual terrain
    const scale2 = 0.02;
    const scale3 = 0.06;
    
    const noise1 = this.terrainNoise.noise2D(x * scale1, z * scale1) * 30;
    const noise2 = this.terrainNoise2.noise2D(x * scale2, z * scale2) * 15;
    const noise3 = this.terrainNoise3.noise2D(x * scale3, z * scale3) * 8;
    
    // Soul sand valleys are lower - create deep valleys
    const soulValley = this.soulSandNoise.noise2D(x * 0.015, z * 0.015);
    const valleyDepth = soulValley > 0.25 ? (soulValley - 0.25) * 25 : 0;
    
    // Create massive open areas with very low floors
    const openArea = this.caveNoise2.noise2D(x * 0.005, z * 0.005);
    const openAreaBonus = openArea > 0.4 ? (openArea - 0.4) * 30 : 0;
    
    const baseHeight = 40; // Lower base for more room
    return Math.floor(Math.max(this.config.lavaLevel + 3, baseHeight + noise1 + noise2 + noise3 - valleyDepth - openAreaBonus));
  }
  
  // Calculate ceiling height at position - BIGGER caves = higher ceiling
  private getCeilingHeight(x: number, z: number): number {
    const scale1 = 0.006; // Larger scale for smoother ceiling
    const scale2 = 0.015;
    
    const noise1 = this.terrainNoise.noise2D(x * scale1 + 500, z * scale1 + 500) * 25;
    const noise2 = this.terrainNoise2.noise2D(x * scale2 + 500, z * scale2 + 500) * 15;
    
    // Create massive domed caverns
    const domeNoise = this.caveNoise3.noise2D(x * 0.004, z * 0.004);
    const domeBonus = domeNoise > 0.3 ? (domeNoise - 0.3) * 50 : 0;
    
    const baseHeight = 180; // Much higher ceiling for MASSIVE caves
    return Math.floor(Math.min(this.config.worldHeight - 10, baseHeight + noise1 + Math.abs(noise2) + domeBonus));
  }
  
  // Get block for floor terrain
  private getFloorBlock(x: number, y: number, z: number, floorHeight: number): BlockType {
    // Soul sand in valleys
    const soulValue = this.soulSandNoise.noise2D(x * 0.02, z * 0.02);
    if (soulValue > 0.3 && y >= floorHeight - 3 && y <= floorHeight) {
      return BlockType.SOUL_SAND;
    }
    
    // Nether gravel patches
    const gravelValue = this.gravelNoise.noise2D(x * 0.05, z * 0.05);
    if (gravelValue > 0.6 && y >= floorHeight - 2 && y <= floorHeight) {
      return BlockType.NETHERRACK; // Could be gravel if we had that block
    }
    
    // Cave systems within the floor
    const caveValue = this.getCaveValue(x, y, z);
    if (caveValue > 0.6 && y > this.config.lavaLevel + 2) {
      // Lava pools in floor caves
      if (y <= this.config.lavaLevel + 5 && caveValue > 0.7) {
        return BlockType.LAVA;
      }
      return BlockType.AIR;
    }
    
    return BlockType.NETHERRACK;
  }
  
  // Get block for ceiling terrain
  private getCeilingBlock(x: number, y: number, z: number, ceilingHeight: number): BlockType {
    // Glowstone embedded in ceiling
    const glowValue = this.glowstoneNoise.noise3D(x * 0.1, y * 0.1, z * 0.1);
    const clusterValue = this.glowstoneClusterNoise.noise2D(x * 0.03, z * 0.03);
    
    if (glowValue > 0.55 && clusterValue > 0.4 && y < ceilingHeight + 4) {
      return BlockType.GLOWSTONE;
    }
    
    // Small caves in ceiling
    const caveValue = this.getCaveValue(x, y, z);
    if (caveValue > 0.65) {
      return BlockType.AIR;
    }
    
    return BlockType.NETHERRACK;
  }
  
  // Get cave noise value (used for both floor and ceiling caves)
  private getCaveValue(x: number, y: number, z: number): number {
    const noise1 = this.caveNoise.noise3D(x * 0.05, y * 0.05, z * 0.05);
    const noise2 = this.caveNoise2.noise3D(x * 0.1, y * 0.1, z * 0.1);
    const noise3 = this.caveNoise3.noise3D(x * 0.02, y * 0.02, z * 0.02);
    
    return (noise1 + noise2 * 0.5 + noise3 * 0.3) / 1.8;
  }
  
  // Check if position is a netherrack pillar
  private isNetherrackPillar(x: number, y: number, z: number, _floorHeight: number, _ceilingHeight: number): boolean {
    // Pillars are tall netherrack structures
    const pillarValue = this.pillarNoise.noise2D(x * 0.08, z * 0.08);
    
    if (pillarValue > 0.65) {
      // Pillar exists here
      const pillarRadius = this.pillarNoise.noise2D(x * 0.3, z * 0.3);
      
      // Check if within pillar radius (make pillars thicker)
      if (pillarRadius > 0.2) {
        // Pillars go from floor to ceiling with some gaps
        const gapNoise = this.pillarNoise.noise3D(x * 0.1, y * 0.05, z * 0.1);
        if (gapNoise < 0.3) {
          return true;
        }
      }
    }
    
    return false;
  }
  
  // Check if position is a lava fall
  private isLavaFall(x: number, y: number, z: number, ceilingHeight: number): boolean {
    // Lava falls stream down from the ceiling
    const lavaFallValue = this.lavaFallNoise.noise2D(x * 0.1, z * 0.1);
    
    if (lavaFallValue > 0.75) {
      // This is a lava fall location
      // Make it stream from ceiling down to lava level
      if (y <= ceilingHeight && y >= this.config.lavaLevel) {
        // Add some variation to the fall
        const streamNoise = this.lavaFallNoise.noise3D(x * 0.2, y * 0.02, z * 0.2);
        if (streamNoise > 0) {
          return true;
        }
      }
    }
    
    return false;
  }
  
  // Check if position is a glowstone cluster
  private isGlowstoneCluster(x: number, y: number, z: number, ceilingHeight: number): boolean {
    // Glowstone clusters hang from the ceiling like stalactites
    const distanceFromCeiling = ceilingHeight - y;
    
    // Only within 10 blocks of ceiling
    if (distanceFromCeiling < 0 || distanceFromCeiling > 10) return false;
    
    // Cluster locations
    const clusterX = this.glowstoneClusterNoise.noise2D(x * 0.04, z * 0.04);
    const clusterZ = this.glowstoneClusterNoise.noise2D(x * 0.04 + 100, z * 0.04 + 100);
    
    if (clusterX > 0.5 && clusterZ > 0.3) {
      // Inside a cluster area
      // Shape the cluster like a stalactite
      const clusterNoise = this.glowstoneNoise.noise3D(x * 0.15, y * 0.15, z * 0.15);
      const sizeAtDepth = 1 - (distanceFromCeiling / 10);
      
      if (clusterNoise > 0.3 - sizeAtDepth * 0.3) {
        return true;
      }
    }
    
    return false;
  }
  
  // Get Nether fortress block (returns null if not in fortress)
  private getFortressBlock(x: number, y: number, z: number): BlockType | null {
    // Fortresses spawn in a grid pattern
    const fortressSpacing = 200;
    const fortressX = Math.floor(x / fortressSpacing);
    const fortressZ = Math.floor(z / fortressSpacing);
    
    // Check if this grid cell has a fortress
    const fortressCheck = this.fortressNoise.noise2D(fortressX * 1000, fortressZ * 1000);
    if (fortressCheck < 0.3) return null; // No fortress in this cell
    
    // Local position within fortress
    const localX = ((x % fortressSpacing) + fortressSpacing) % fortressSpacing;
    const localZ = ((z % fortressSpacing) + fortressSpacing) % fortressSpacing;
    
    // Fortress center
    const centerX = fortressSpacing / 2;
    const centerZ = fortressSpacing / 2;
    
    // Distance from center
    const distFromCenter = Math.sqrt(
      Math.pow(localX - centerX, 2) + 
      Math.pow(localZ - centerZ, 2)
    );
    
    // Fortress is roughly 80 blocks in radius
    if (distFromCenter > 80) return null;
    
    // Fortress is built on specific Y levels
    const fortressY = 50; // Base level of fortress
    
    // Only generate fortress structures at appropriate heights
    if (y < fortressY - 5 || y > fortressY + 25) return null;
    
    // Corridor pattern
    const corridorX = Math.abs(localX - centerX) % 16;
    const corridorZ = Math.abs(localZ - centerZ) % 16;
    
    // Walls (2 blocks thick)
    const isWall = corridorX < 2 || corridorX > 14 || corridorZ < 2 || corridorZ > 14;
    
    // Floor levels
    const isFloor = (y === fortressY) || (y === fortressY + 10) || (y === fortressY + 20);
    
    // Ceiling
    const isCeiling = (y === fortressY + 4) || (y === fortressY + 14) || (y === fortressY + 24);
    
    // Main structure
    if (isWall || isFloor || isCeiling) {
      // Add some decay/holes
      const decayNoise = this.fortressNoise.noise3D(x * 0.1, y * 0.1, z * 0.1);
      if (decayNoise > 0.7) return null; // Hole in structure
      
      return BlockType.NETHER_BRICK;
    }
    
    return null;
  }

  // Get terrain height for spawning
  getTerrainHeight(x: number, z: number): number {
    const floorHeight = this.getFloorHeight(x, z);
    
    // Find the actual top of solid ground
    for (let y = floorHeight + 10; y >= this.config.lavaLevel; y--) {
      const block = this.getBlock(x, y, z);
      const blockAbove = this.getBlock(x, y + 1, z);
      
      if (block !== BlockType.AIR && block !== BlockType.LAVA && 
          (blockAbove === BlockType.AIR || blockAbove === BlockType.LAVA)) {
        return y;
      }
    }
    
    return floorHeight;
  }
}
