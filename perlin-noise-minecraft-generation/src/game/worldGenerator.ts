import { PerlinNoise } from '../utils/perlin';
import { BlockType } from './blocks';

export type Dimension = 'overworld' | 'nether';

export interface WorldConfig {
  chunkSize: number;
  worldHeight: number;
  seaLevel: number;
  seed: number;
}

export const DEFAULT_CONFIG: WorldConfig = {
  chunkSize: 16,
  worldHeight: 64,
  seaLevel: 32,
  seed: 42,
};

// Far Lands configuration (at 30 million blocks like Minecraft's world border)
const FAR_LANDS_START = 30000000; // 30 million - Distance from origin where Far Lands begin
const FAR_LANDS_FULL = 31000000; // 31 million - Distance where Far Lands are fully developed
const FAR_LANDS_EXTREME = 32000000; // 32 million - Distance where extreme chaos begins

// Village structure interface
export interface VillageInfo {
  centerX: number;
  centerZ: number;
  size: number; // radius of village
  hasVillage: boolean;
}

export class WorldGenerator {
  private noise: PerlinNoise;
  private caveNoise: PerlinNoise;
  private oreNoise: PerlinNoise;
  private lavaNoise: PerlinNoise;
  private farLandsNoise: PerlinNoise;
  private farLandsNoise2: PerlinNoise;
  private villageNoise: PerlinNoise;
  private config: WorldConfig;
  
  // Village cache
  private villageCache: Map<string, VillageInfo> = new Map();

  constructor(config: WorldConfig = DEFAULT_CONFIG) {
    this.config = config;
    this.noise = new PerlinNoise(config.seed);
    this.caveNoise = new PerlinNoise(config.seed + 1);
    this.oreNoise = new PerlinNoise(config.seed + 2);
    this.lavaNoise = new PerlinNoise(config.seed + 3);
    this.farLandsNoise = new PerlinNoise(config.seed + 100);
    this.farLandsNoise2 = new PerlinNoise(config.seed + 101);
    this.villageNoise = new PerlinNoise(config.seed + 200);
  }

  /**
   * Calculate Far Lands intensity based on distance from origin
   * Returns 0 for normal terrain, 1 for full Far Lands
   */
  getFarLandsIntensity(worldX: number, worldZ: number): number {
    const distance = Math.sqrt(worldX * worldX + worldZ * worldZ);
    
    if (distance < FAR_LANDS_START) return 0;
    if (distance > FAR_LANDS_FULL) return Math.min(1 + (distance - FAR_LANDS_FULL) / (FAR_LANDS_EXTREME - FAR_LANDS_FULL), 2);
    
    return (distance - FAR_LANDS_START) / (FAR_LANDS_FULL - FAR_LANDS_START);
  }

  /**
   * Check if we're in the Far Lands
   */
  isInFarLands(worldX: number, worldZ: number): boolean {
    return this.getFarLandsIntensity(worldX, worldZ) > 0;
  }

  /**
   * Generate Far Lands terrain - creates the iconic wall-like structures
   */
  getFarLandsHeight(worldX: number, worldZ: number, intensity: number): number {
    // The Far Lands are characterized by extreme vertical walls
    // caused by precision errors in the original Minecraft
    
    // Create wall-like structures using sine waves with noise
    const wallScale = 0.02;
    const wallNoise = this.farLandsNoise.noise2D(worldX * wallScale, worldZ * wallScale);
    const wallNoise2 = this.farLandsNoise2.noise2D(worldX * wallScale * 0.7, worldZ * wallScale * 0.7);
    
    // Create the characteristic "stacked" appearance
    const stackScale = 0.05;
    const stackNoise = Math.sin(worldX * stackScale + wallNoise * 10) * 
                       Math.cos(worldZ * stackScale + wallNoise2 * 10);
    
    // Create vertical pillars/walls
    const pillarScale = 0.03;
    const pillarX = Math.sin(worldX * pillarScale * (1 + wallNoise)) * 0.5 + 0.5;
    const pillarZ = Math.sin(worldZ * pillarScale * (1 + wallNoise2)) * 0.5 + 0.5;
    const pillarStrength = pillarX * pillarZ;
    
    // Chaotic height variation
    const chaosScale = 0.1;
    const chaos = this.farLandsNoise.fbm2D(
      worldX * chaosScale + stackNoise * 5,
      worldZ * chaosScale + stackNoise * 5,
      6, 2.0, 0.6
    );
    
    // Calculate base height
    let height = this.config.seaLevel;
    
    // Add wall-like structures that get taller with intensity
    const maxWallHeight = this.config.worldHeight - 5;
    const wallHeight = pillarStrength * maxWallHeight * intensity;
    
    // Add stacking effect
    const stackingEffect = Math.abs(stackNoise) * 20 * intensity;
    
    // Add chaotic variation
    const chaoticHeight = chaos * 30 * intensity;
    
    height += wallHeight + stackingEffect + chaoticHeight;
    
    // At extreme distances, create the "corner Far Lands" effect
    if (intensity > 1) {
      const extremeIntensity = intensity - 1;
      const extremeNoise = this.farLandsNoise.noise2D(worldX * 0.001, worldZ * 0.001);
      const extremeWall = Math.sin(worldX * 0.1) * Math.sin(worldZ * 0.1);
      height += extremeWall * maxWallHeight * extremeIntensity * extremeNoise;
    }
    
    return Math.floor(Math.max(1, Math.min(this.config.worldHeight - 1, height)));
  }

  /**
   * Check if there should be a Far Lands cave/hole
   */
  hasFarLandsCave(worldX: number, worldY: number, worldZ: number, intensity: number): boolean {
    if (intensity <= 0) return false;
    
    // Far Lands have characteristic horizontal holes/caves
    const holeScale = 0.08;
    const holeNoise = this.farLandsNoise.noise3D(
      worldX * holeScale,
      worldY * holeScale * 2, // Stretched vertically
      worldZ * holeScale
    );
    
    // More holes at higher intensity
    const threshold = 0.7 - (intensity * 0.2);
    return holeNoise > threshold;
  }

  /**
   * Generate terrain height using multiple octaves of Perlin noise
   * Uses precise floating point calculations for smooth terrain
   * Includes Far Lands distortion at extreme distances
   */
  getTerrainHeight(worldX: number, worldZ: number): number {
    // Check for Far Lands
    const farLandsIntensity = this.getFarLandsIntensity(worldX, worldZ);
    
    if (farLandsIntensity >= 1) {
      // Full Far Lands - use only Far Lands generation
      return this.getFarLandsHeight(worldX, worldZ, farLandsIntensity);
    }
    
    const scale = 0.01; // Base scale for terrain features
    
    // Base continent shape (large scale features)
    const continentNoise = this.noise.fbm2D(
      worldX * scale * 0.5,
      worldZ * scale * 0.5,
      4, // octaves
      2.0, // lacunarity
      0.5 // persistence
    );

    // Mountain ridges
    const mountainNoise = this.noise.ridgedNoise2D(
      worldX * scale * 0.8,
      worldZ * scale * 0.8,
      4
    );

    // Detail noise for local variation
    const detailNoise = this.noise.fbm2D(
      worldX * scale * 2.0,
      worldZ * scale * 2.0,
      6,
      2.0,
      0.5
    );

    // Combine noises with precise weighting
    // Base height influenced by continent shape
    let height = this.config.seaLevel;
    
    // Add continental features (±15 blocks)
    height += (continentNoise - 0.5) * 30;
    
    // Add mountains where continent is high
    const mountainFactor = Math.max(0, continentNoise - 0.5) * 2;
    height += mountainNoise * mountainFactor * 20;
    
    // Add fine detail (±5 blocks)
    height += (detailNoise - 0.5) * 10;
    
    // Blend with Far Lands if in transition zone
    if (farLandsIntensity > 0) {
      const farLandsHeight = this.getFarLandsHeight(worldX, worldZ, farLandsIntensity);
      height = height * (1 - farLandsIntensity) + farLandsHeight * farLandsIntensity;
    }

    // Clamp to valid range
    return Math.floor(Math.max(1, Math.min(this.config.worldHeight - 1, height)));
  }

  /**
   * Determine biome based on noise values
   */
  getBiome(worldX: number, worldZ: number): 'plains' | 'desert' | 'mountains' | 'forest' | 'snow' {
    const temperatureScale = 0.005;
    const humidityScale = 0.007;

    const temperature = this.noise.fbm2D(
      worldX * temperatureScale + 1000,
      worldZ * temperatureScale + 1000,
      3,
      2.0,
      0.5
    );

    const humidity = this.noise.fbm2D(
      worldX * humidityScale + 2000,
      worldZ * humidityScale + 2000,
      3,
      2.0,
      0.5
    );

    const height = this.getTerrainHeight(worldX, worldZ);

    // High altitude = snow biome
    if (height > this.config.seaLevel + 20) {
      return 'snow';
    }

    // Hot and dry = desert
    if (temperature > 0.6 && humidity < 0.4) {
      return 'desert';
    }

    // Cold = snow
    if (temperature < 0.3) {
      return 'snow';
    }

    // Humid = forest
    if (humidity > 0.55) {
      return 'forest';
    }

    // Mountains based on terrain variation
    const mountainCheck = this.noise.ridgedNoise2D(
      worldX * 0.01,
      worldZ * 0.01,
      2
    );
    if (mountainCheck > 0.6) {
      return 'mountains';
    }

    return 'plains';
  }

  /**
   * Check if there should be a cave at this position
   */
  hasCave(worldX: number, worldY: number, worldZ: number): boolean {
    if (worldY < 5 || worldY > this.config.seaLevel + 10) return false;

    const scale = 0.05;
    const caveValue = this.caveNoise.noise3D(
      worldX * scale,
      worldY * scale,
      worldZ * scale
    );

    // Cave threshold with depth-based adjustment
    const depthFactor = 1 - (worldY / this.config.worldHeight);
    const threshold = 0.55 + depthFactor * 0.1;

    return caveValue > threshold;
  }

  /**
   * Get ore type at position (if any)
   */
  getOre(worldX: number, worldY: number, worldZ: number): BlockType | null {
    const scale = 0.1;
    const oreValue = this.oreNoise.noise3D(
      worldX * scale,
      worldY * scale,
      worldZ * scale
    );

    // Different ores at different depths with precise thresholds
    if (worldY < 16 && oreValue > 0.85) {
      // Diamond - very rare, deep only
      return BlockType.DIAMOND_ORE;
    } else if (worldY < 32 && oreValue > 0.82) {
      // Gold - rare
      return BlockType.GOLD_ORE;
    } else if (worldY < 48 && oreValue > 0.78) {
      // Iron - uncommon
      return BlockType.IRON_ORE;
    } else if (oreValue > 0.75) {
      // Coal - common
      return BlockType.COAL_ORE;
    }

    return null;
  }

  /**
   * Check if there should be lava at this position
   */
  hasLava(worldX: number, worldY: number, worldZ: number): boolean {
    // Lava only spawns deep underground (below Y=15)
    if (worldY > 15 || worldY < 2) return false;

    const scale = 0.08;
    const lavaValue = this.lavaNoise.noise3D(
      worldX * scale,
      worldY * scale * 0.5,
      worldZ * scale
    );

    // Lava pools - rarer threshold
    return lavaValue > 0.75;
  }

  /**
   * Check if there should be obsidian at this position (forms where lava meets water level underground)
   */
  hasObsidian(worldX: number, worldY: number, worldZ: number): boolean {
    // Obsidian forms at the edges of lava pools
    if (worldY > 16 || worldY < 2) return false;

    // Check if this is adjacent to a lava block
    const scale = 0.08;
    const lavaValue = this.lavaNoise.noise3D(
      worldX * scale,
      worldY * scale * 0.5,
      worldZ * scale
    );

    // Edge of lava pool (between 0.70 and 0.75)
    return lavaValue > 0.70 && lavaValue <= 0.75;
  }

  /**
   * Generate block at world coordinates
   */
  getBlock(worldX: number, worldY: number, worldZ: number): BlockType {
    const terrainHeight = this.getTerrainHeight(worldX, worldZ);
    const biome = this.getBiome(worldX, worldZ);
    const farLandsIntensity = this.getFarLandsIntensity(worldX, worldZ);

    // Bedrock at bottom
    if (worldY === 0) {
      return BlockType.BEDROCK;
    }

    // Far Lands special generation
    if (farLandsIntensity > 0) {
      // Air above terrain in Far Lands
      if (worldY > terrainHeight) {
        return BlockType.AIR;
      }
      
      // Far Lands caves/holes
      if (this.hasFarLandsCave(worldX, worldY, worldZ, farLandsIntensity)) {
        // Lava in deep Far Lands caves
        if (worldY < 15 && farLandsIntensity > 0.5) {
          const lavaChance = this.farLandsNoise.noise3D(worldX * 0.1, worldY * 0.1, worldZ * 0.1);
          if (lavaChance > 0.7) {
            return BlockType.LAVA;
          }
        }
        return BlockType.AIR;
      }
      
      // Surface blocks in Far Lands are chaotic
      if (worldY === terrainHeight) {
        const surfaceNoise = this.farLandsNoise.noise2D(worldX * 0.1, worldZ * 0.1);
        if (surfaceNoise > 0.7) {
          return BlockType.GRASS;
        } else if (surfaceNoise > 0.5) {
          return BlockType.DIRT;
        } else if (surfaceNoise > 0.3) {
          return BlockType.STONE;
        } else if (surfaceNoise > 0.1) {
          return BlockType.SAND;
        } else {
          return BlockType.SNOW;
        }
      }
      
      // Near surface in Far Lands
      if (worldY > terrainHeight - 3) {
        const layerNoise = this.farLandsNoise.noise3D(worldX * 0.05, worldY * 0.1, worldZ * 0.05);
        if (layerNoise > 0.6) {
          return BlockType.DIRT;
        } else if (layerNoise > 0.3) {
          return BlockType.STONE;
        }
      }
      
      // Deep Far Lands - mostly stone with ore veins
      const oreChance = this.farLandsNoise.noise3D(worldX * 0.08, worldY * 0.08, worldZ * 0.08);
      if (oreChance > 0.9 && worldY < 20) {
        return BlockType.DIAMOND_ORE;
      } else if (oreChance > 0.85 && worldY < 30) {
        return BlockType.GOLD_ORE;
      } else if (oreChance > 0.8 && worldY < 40) {
        return BlockType.IRON_ORE;
      } else if (oreChance > 0.75) {
        return BlockType.COAL_ORE;
      }
      
      return BlockType.STONE;
    }

    // Normal terrain generation below
    
    // Check for village structures first
    const villageBlock = this.getVillageBlock(worldX, worldY, worldZ);
    if (villageBlock !== null) {
      return villageBlock;
    }
    
    // Air above terrain
    if (worldY > terrainHeight) {
      // Water at sea level
      if (worldY <= this.config.seaLevel && biome !== 'desert') {
        return BlockType.WATER;
      }
      return BlockType.AIR;
    }

    // Check for caves
    if (this.hasCave(worldX, worldY, worldZ)) {
      // Fill cave floor with lava in deep caves
      if (this.hasLava(worldX, worldY, worldZ)) {
        return BlockType.LAVA;
      }
      return BlockType.AIR;
    }

    // Check for underground lava pools
    if (this.hasLava(worldX, worldY, worldZ)) {
      return BlockType.LAVA;
    }

    // Check for obsidian at lava pool edges
    if (this.hasObsidian(worldX, worldY, worldZ)) {
      return BlockType.OBSIDIAN;
    }

    // Surface block based on biome
    if (worldY === terrainHeight) {
      switch (biome) {
        case 'desert':
          return BlockType.SAND;
        case 'snow':
          return BlockType.SNOW;
        default:
          return BlockType.GRASS;
      }
    }

    // Subsurface layers
    if (worldY > terrainHeight - 4) {
      if (biome === 'desert') {
        return BlockType.SAND;
      }
      return BlockType.DIRT;
    }

    // Check for ores in stone layer
    const ore = this.getOre(worldX, worldY, worldZ);
    if (ore) {
      return ore;
    }

    return BlockType.STONE;
  }

  /**
   * Check if a tree should be placed here
   */
  shouldPlaceTree(worldX: number, worldZ: number): boolean {
    const biome = this.getBiome(worldX, worldZ);
    if (biome === 'desert' || biome === 'snow') return false;

    const terrainHeight = this.getTerrainHeight(worldX, worldZ);
    if (terrainHeight <= this.config.seaLevel) return false;

    // Use noise for tree placement
    const treeNoise = this.noise.noise2D(worldX * 0.5, worldZ * 0.5);
    const threshold = biome === 'forest' ? 0.7 : 0.85;

    return treeNoise > threshold;
  }
  
  /**
   * Check if there's a village at this grid position
   * Villages spawn in a grid pattern every 100 blocks (made much closer!)
   */
  getVillageInfo(worldX: number, worldZ: number): VillageInfo {
    const gridSize = 100; // Village grid spacing (reduced from 256 to 100)
    const gridX = Math.floor(worldX / gridSize);
    const gridZ = Math.floor(worldZ / gridSize);
    const cacheKey = `${gridX},${gridZ}`;
    
    // Check cache
    if (this.villageCache.has(cacheKey)) {
      return this.villageCache.get(cacheKey)!;
    }
    
    // Determine if this grid cell has a village
    const villageCheck = this.villageNoise.noise2D(gridX * 1000, gridZ * 1000);
    const hasVillage = villageCheck > 0.2; // ~40% of grid cells have villages (increased from 0.3)
    
    if (!hasVillage) {
      const info: VillageInfo = { centerX: 0, centerZ: 0, size: 0, hasVillage: false };
      this.villageCache.set(cacheKey, info);
      return info;
    }
    
    // Village center is offset within the grid cell
    const offsetX = this.villageNoise.noise2D(gridX * 100, gridZ * 100) * 0.4 + 0.5;
    const offsetZ = this.villageNoise.noise2D(gridX * 100 + 50, gridZ * 100 + 50) * 0.4 + 0.5;
    
    const centerX = gridX * gridSize + offsetX * gridSize;
    const centerZ = gridZ * gridSize + offsetZ * gridSize;
    
    // Village size varies (radius 30-50 blocks) - made bigger!
    const sizeNoise = this.villageNoise.noise2D(gridX * 500, gridZ * 500);
    const size = 30 + sizeNoise * 20;
    
    const info: VillageInfo = { centerX, centerZ, size, hasVillage: true };
    this.villageCache.set(cacheKey, info);
    return info;
  }
  
  /**
   * Check if a position is in a village and get village block
   */
  getVillageBlock(worldX: number, worldY: number, worldZ: number): BlockType | null {
    // Check nearby grid cells for villages
    const gridSize = 100; // Match the new grid size
    const gridX = Math.floor(worldX / gridSize);
    const gridZ = Math.floor(worldZ / gridSize);
    
    // Check this cell and adjacent cells
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const checkGridX = gridX + dx;
        const checkGridZ = gridZ + dz;
        const cacheKey = `${checkGridX},${checkGridZ}`;
        
        let villageInfo: VillageInfo;
        if (this.villageCache.has(cacheKey)) {
          villageInfo = this.villageCache.get(cacheKey)!;
        } else {
          // Calculate village info for this cell
          const villageCheck = this.villageNoise.noise2D(checkGridX * 1000, checkGridZ * 1000);
          if (villageCheck <= 0.3) {
            this.villageCache.set(cacheKey, { centerX: 0, centerZ: 0, size: 0, hasVillage: false });
            continue;
          }
          
          const offsetX = this.villageNoise.noise2D(checkGridX * 100, checkGridZ * 100) * 0.4 + 0.5;
          const offsetZ = this.villageNoise.noise2D(checkGridX * 100 + 50, checkGridZ * 100 + 50) * 0.4 + 0.5;
          const centerX = checkGridX * gridSize + offsetX * gridSize;
          const centerZ = checkGridZ * gridSize + offsetZ * gridSize;
          const sizeNoise = this.villageNoise.noise2D(checkGridX * 500, checkGridZ * 500);
          const size = 20 + sizeNoise * 20;
          
          villageInfo = { centerX, centerZ, size, hasVillage: true };
          this.villageCache.set(cacheKey, villageInfo);
        }
        
        if (!villageInfo.hasVillage) continue;
        
        // Check if this position is within the village
        const distToCenter = Math.sqrt(
          Math.pow(worldX - villageInfo.centerX, 2) + 
          Math.pow(worldZ - villageInfo.centerZ, 2)
        );
        
        if (distToCenter <= villageInfo.size) {
          // We're inside a village - generate village structures
          return this.getVillageStructureBlock(
            worldX, worldY, worldZ,
            villageInfo.centerX, villageInfo.centerZ, villageInfo.size
          );
        }
      }
    }
    
    return null; // Not in a village
  }
  
  /**
   * Generate village structures (houses, paths, wells)
   */
  private getVillageStructureBlock(
    worldX: number, worldY: number, worldZ: number,
    centerX: number, centerZ: number, villageSize: number
  ): BlockType | null {
    const terrainHeight = this.getTerrainHeight(worldX, worldZ);
    
    // Don't generate village below sea level
    if (terrainHeight <= this.config.seaLevel) return null;
    
    // Local position relative to village center
    const localX = worldX - centerX;
    const localZ = worldZ - centerZ;
    const distFromCenter = Math.sqrt(localX * localX + localZ * localZ);
    
    // === VILLAGE PATHS ===
    // Paths radiate from center
    const pathAngle = Math.atan2(localZ, localX);
    // Main paths at 0, 90, 180, 270 degrees
    const angleToPath = Math.abs(Math.sin(pathAngle * 2));
    const isOnPath = angleToPath < 0.15 && distFromCenter > 3;
    
    if (isOnPath && worldY === terrainHeight) {
      // Path blocks
      const pathType = this.villageNoise.noise2D(worldX * 0.5, worldZ * 0.5);
      return pathType > 0 ? BlockType.DIRT : BlockType.STONE;
    }
    
    // === WELL IN CENTER ===
    if (distFromCenter < 3) {
      // Well structure
      if (worldY === terrainHeight && distFromCenter > 1.5) {
        return BlockType.STONE; // Well rim
      }
      if (worldY < terrainHeight && worldY > terrainHeight - 4 && distFromCenter < 1.5) {
        return BlockType.WATER; // Water in well
      }
      if (worldY < terrainHeight && distFromCenter >= 1.5 && distFromCenter < 2) {
        return BlockType.STONE; // Well walls
      }
    }
    
    // === HOUSES ===
    // Houses are placed in a pattern around the center
    const houseGridSize = 12; // Space between houses
    const houseLocalX = ((localX % houseGridSize) + houseGridSize) % houseGridSize - houseGridSize/2;
    const houseLocalZ = ((localZ % houseGridSize) + houseGridSize) % houseGridSize - houseGridSize/2;
    
    // Check if there should be a house here
    const houseGridIdX = Math.floor((localX + villageSize) / houseGridSize);
    const houseGridIdZ = Math.floor((localZ + villageSize) / houseGridSize);
    const houseCheck = this.villageNoise.noise2D(houseGridIdX * 50 + centerX, houseGridIdZ * 50 + centerZ);
    
    if (houseCheck > 0.2 && distFromCenter > 5 && distFromCenter < villageSize - 2) {
      // There's a house in this grid cell
      const houseWidth = 5;
      const houseDepth = 5;
      const houseHeight = 4;
      
      // Check if we're inside the house bounds
      if (Math.abs(houseLocalX) <= houseWidth/2 && Math.abs(houseLocalZ) <= houseDepth/2) {
        const relY = worldY - terrainHeight;
        
        if (relY >= 0 && relY <= houseHeight) {
          // Floor
          if (relY === 0) {
            return BlockType.WOOD;
          }
          
          // Walls
          const isWallX = Math.abs(houseLocalX) > houseWidth/2 - 1;
          const isWallZ = Math.abs(houseLocalZ) > houseDepth/2 - 1;
          
          if ((isWallX || isWallZ) && relY < houseHeight) {
            // Door
            if (Math.abs(houseLocalX) < 1 && houseLocalZ > houseDepth/2 - 1 && relY < 2) {
              return BlockType.AIR; // Door opening
            }
            // Windows
            if (relY === 2 && !isWallZ && Math.abs(houseLocalX) > 1) {
              return BlockType.AIR; // Window
            }
            return BlockType.WOOD; // Wall
          }
          
          // Roof (simple flat for now)
          if (relY === houseHeight) {
            return BlockType.WOOD;
          }
          
          // Inside is air
          return BlockType.AIR;
        }
      }
    }
    
    return null; // No village block here
  }
  
  /**
   * Check if villagers should spawn at this position
   */
  shouldSpawnVillager(worldX: number, worldZ: number): boolean {
    const gridSize = 100; // Match the new grid size
    const gridX = Math.floor(worldX / gridSize);
    const gridZ = Math.floor(worldZ / gridSize);
    
    // Check all nearby villages
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const info = this.getVillageInfo(
          (gridX + dx) * gridSize + gridSize/2,
          (gridZ + dz) * gridSize + gridSize/2
        );
        
        if (info.hasVillage) {
          const dist = Math.sqrt(
            Math.pow(worldX - info.centerX, 2) +
            Math.pow(worldZ - info.centerZ, 2)
          );
          
          if (dist < info.size) {
            // Inside village - chance to spawn villager
            const villagerNoise = this.villageNoise.noise2D(worldX * 0.3, worldZ * 0.3);
            return villagerNoise > 0.7; // ~15% chance per valid position
          }
        }
      }
    }
    
    return false;
  }
}
