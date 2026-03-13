import * as THREE from 'three';
import { Chunk } from './chunk';
import { WorldGenerator, DEFAULT_CONFIG, WorldConfig } from './worldGenerator';
import { NetherGenerator } from './netherGenerator';
import { BlockType, ItemType, InventoryItemType, isPlaceableBlock } from './blocks';
import { createTextureAtlas } from './textureAtlas';
import { EntityManager } from './entities';
import { DayNightCycle, TimeOfDay } from './dayNightCycle';

export interface InventorySlot {
  blockType: InventoryItemType | null;  // Can be BlockType or ItemType
  count: number;
}

export const MAX_STACK_SIZE = 64;
export const HOTBAR_SIZE = 9;
export const INVENTORY_ROWS = 3;
export const INVENTORY_COLS = 9;
export const TOTAL_INVENTORY_SIZE = HOTBAR_SIZE + (INVENTORY_ROWS * INVENTORY_COLS); // 36 slots

export type Dimension = 'overworld' | 'nether';

export interface GameState {
  inventory: InventorySlot[];
  selectedSlot: number;
  inventoryOpen: boolean;
  debugInfo: { x: number; y: number; z: number; chunks: number; entities: number; visibleChunks: number; culledChunks: number };
  timeOfDay: {
    hours: number;
    isDay: boolean;
    isNight: boolean;
  };
  health: number;
  maxHealth: number;
  dimension: Dimension;
  portalProgress: number; // 0-1, how close to teleporting
  inLava: boolean;
  inWater: boolean;
  inFarLands: boolean;
  farLandsIntensity: number;
}

export class GameEngine {
  private scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private chunks: Map<string, Chunk> = new Map();
  private generator: WorldGenerator;
  private netherGenerator: NetherGenerator;
  private config: WorldConfig;
  private currentDimension: Dimension = 'overworld';

  // Texture atlas material
  private blockMaterial: THREE.MeshLambertMaterial;

  // Player state
  private playerPosition: THREE.Vector3;
  private spawnPosition: THREE.Vector3;
  private playerVelocity: THREE.Vector3 = new THREE.Vector3();
  private cameraRotation: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 };
  
  // Health system
  private health: number = 20;
  private maxHealth: number = 20;
  private lastDamageTime: number = 0;
  private invulnerabilityTime: number = 0.5; // seconds
  
  // Portal system
  private portalCooldown: number = 0;
  private inPortalTime: number = 0;
  private portalTeleportTime: number = 3; // seconds to teleport
  private lastFallY: number = 0;
  
  // Controls
  private keys: Set<string> = new Set();
  private isPointerLocked: boolean = false;
  private onGround: boolean = false;

  // Rendering
  private renderDistance: number = 4;
  private lastChunkX: number = Infinity;
  private lastChunkZ: number = Infinity;
  
  // Occlusion culling
  private frustum: THREE.Frustum = new THREE.Frustum();
  private projScreenMatrix: THREE.Matrix4 = new THREE.Matrix4();
  private visibleChunks: number = 0;
  private culledChunks: number = 0;
  private lastOcclusionUpdate: number = 0;
  private occlusionUpdateInterval: number = 0.05; // Update every 50ms
  
  // Cheat mode properties (public for UI access)
  public godMode: boolean = false;
  public flyMode: boolean = false;
  public noClip: boolean = false;
  public speedMultiplier: number = 1;
  public seed: number;

  // Fluid simulation - water is fast, lava is slow
  private waterUpdateInterval: number = 0.25; // Water spreads every 0.25 seconds (fast)
  private lavaUpdateInterval: number = 1.5; // Lava spreads every 1.5 seconds (slow like Minecraft)
  private lastWaterUpdate: number = 0;
  private lastLavaUpdate: number = 0;

  // Entity system
  private entityManager: EntityManager;

  // Day/night cycle
  private dayNightCycle: DayNightCycle;
  private currentTimeOfDay: TimeOfDay | null = null;

  // Block interaction
  private raycaster: THREE.Raycaster;
  private highlightMesh: THREE.Mesh;
  private maxReach: number = 5;
  private targetBlock: { x: number; y: number; z: number } | null = null;
  private targetNormal: { x: number; y: number; z: number } | null = null;

  // Inventory - 36 slots total (9 hotbar + 27 main inventory)
  private inventory: InventorySlot[] = [];
  private selectedSlot: number = 0;
  private inventoryOpen: boolean = false;
  private onStateChange: ((state: GameState) => void) | null = null;

  constructor(canvas: HTMLCanvasElement, seed?: number) {
    this.seed = seed ?? DEFAULT_CONFIG.seed;
    this.config = { ...DEFAULT_CONFIG, seed: this.seed };
    this.generator = new WorldGenerator(this.config);
    this.netherGenerator = new NetherGenerator({ seed: this.config.seed });

    // Setup Three.js
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky blue
    this.scene.fog = new THREE.Fog(0x87ceeb, 50, 150);

    this.camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 500);
    
    // Find a good spawn point
    const spawnX = 0;
    const spawnZ = 0;
    const spawnY = this.generator.getTerrainHeight(spawnX, spawnZ) + 3;
    this.playerPosition = new THREE.Vector3(spawnX, spawnY, spawnZ);
    this.spawnPosition = this.playerPosition.clone();
    this.lastFallY = spawnY;
    this.camera.position.copy(this.playerPosition);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Create texture atlas material
    const textureAtlas = createTextureAtlas();
    this.blockMaterial = new THREE.MeshLambertMaterial({
      map: textureAtlas,
      side: THREE.FrontSide,
      alphaTest: 0.5,
    });

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambientLight);

    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(100, 200, 50);
    this.scene.add(directionalLight);

    // Initialize fluid timers
    this.lastWaterUpdate = 0;
    this.lastLavaUpdate = 0;

    // Setup raycaster for block interaction
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = this.maxReach;

    // Create highlight mesh for targeted block
    const highlightGeometry = new THREE.BoxGeometry(1.01, 1.01, 1.01);
    const highlightMaterial = new THREE.MeshBasicMaterial({
      color: 0x000000,
      wireframe: true,
      transparent: true,
      opacity: 0.5,
    });
    this.highlightMesh = new THREE.Mesh(highlightGeometry, highlightMaterial);
    this.highlightMesh.visible = false;
    this.scene.add(this.highlightMesh);

    // Initialize inventory with starting items
    this.initializeInventory();

    // Event listeners
    this.setupEventListeners(canvas);

    // Generate initial chunks
    this.updateChunks();

    // Initialize entity manager and spawn initial entities
    this.entityManager = new EntityManager(this.scene);
    this.entityManager.spawnInitialEntities(
      this.playerPosition,
      (x: number, z: number) => this.generator.getTerrainHeight(x, z)
    );

    // Initialize day/night cycle
    this.dayNightCycle = new DayNightCycle(this.scene);
    this.dayNightCycle.setDayLength(600); // 10 minutes per day
  }

  private initializeInventory(): void {
    // Create 36 empty slots (9 hotbar + 27 main inventory)
    this.inventory = Array(TOTAL_INVENTORY_SIZE).fill(null).map(() => ({ blockType: null, count: 0 }));
    
    // Give player obsidian in hotbar for building nether portal
    this.inventory[0] = { blockType: BlockType.OBSIDIAN, count: 64 }; // For building nether portal!
    this.inventory[1] = { blockType: BlockType.DIRT, count: 64 };
    this.inventory[2] = { blockType: BlockType.STONE, count: 64 };
    this.inventory[3] = { blockType: ItemType.BONE, count: 16 }; // Bones for taming wolves!
    
    // Rest in MAIN INVENTORY (slots 9+)
    this.inventory[9] = { blockType: BlockType.WOOD, count: 64 };
    this.inventory[10] = { blockType: BlockType.GRASS, count: 64 };
    this.inventory[11] = { blockType: BlockType.SAND, count: 64 };
    this.inventory[12] = { blockType: BlockType.GLOWSTONE, count: 32 };
    this.inventory[13] = { blockType: BlockType.NETHERRACK, count: 32 };
    this.inventory[14] = { blockType: BlockType.LEAVES, count: 32 };
    this.inventory[15] = { blockType: BlockType.SNOW, count: 32 };
    this.inventory[16] = { blockType: BlockType.COAL_ORE, count: 16 };
    this.inventory[17] = { blockType: BlockType.DIAMOND_ORE, count: 8 };
  }
  
  // Move or swap items between slots
  moveItem(fromSlot: number, toSlot: number): void {
    if (fromSlot < 0 || fromSlot >= TOTAL_INVENTORY_SIZE) return;
    if (toSlot < 0 || toSlot >= TOTAL_INVENTORY_SIZE) return;
    if (fromSlot === toSlot) return;
    
    const fromItem = this.inventory[fromSlot];
    const toItem = this.inventory[toSlot];
    
    // If same block type and can stack
    if (fromItem.blockType !== null && 
        toItem.blockType === fromItem.blockType && 
        toItem.count < MAX_STACK_SIZE) {
      // Stack as many as possible
      const canAdd = MAX_STACK_SIZE - toItem.count;
      const toAdd = Math.min(canAdd, fromItem.count);
      toItem.count += toAdd;
      fromItem.count -= toAdd;
      if (fromItem.count <= 0) {
        fromItem.blockType = null;
        fromItem.count = 0;
      }
    } else {
      // Swap items
      this.inventory[fromSlot] = toItem;
      this.inventory[toSlot] = fromItem;
    }
    
    this.notifyStateChange();
  }

  setStateChangeCallback(callback: (state: GameState) => void): void {
    this.onStateChange = callback;
    this.notifyStateChange();
  }

  private notifyStateChange(): void {
    if (this.onStateChange) {
      const timeInfo = this.currentTimeOfDay || this.dayNightCycle.getTimeOfDay();
      const farLandsIntensity = this.currentDimension === 'overworld' 
        ? this.generator.getFarLandsIntensity(this.playerPosition.x, this.playerPosition.z)
        : 0;
      this.onStateChange({
        inventory: [...this.inventory],
        selectedSlot: this.selectedSlot,
        inventoryOpen: this.inventoryOpen,
        debugInfo: this.getDebugInfo(),
        timeOfDay: {
          hours: timeInfo.hours,
          isDay: timeInfo.isDay,
          isNight: timeInfo.isNight,
        },
        health: this.health,
        maxHealth: this.maxHealth,
        dimension: this.currentDimension,
        portalProgress: this.inPortalTime / this.portalTeleportTime,
        inLava: this.isInLava(),
        inWater: this.isInWater(),
        inFarLands: farLandsIntensity > 0,
        farLandsIntensity: farLandsIntensity,
      });
    }
  }
  
  toggleInventory(): void {
    this.inventoryOpen = !this.inventoryOpen;
    this.notifyStateChange();
  }
  
  isInventoryOpen(): boolean {
    return this.inventoryOpen;
  }

  // Fluid simulation - spread water/lava to adjacent blocks
  // Water spreads faster than lava
  private updateFluids(dt: number): void {
    const px = Math.floor(this.playerPosition.x);
    const py = Math.floor(this.playerPosition.y);
    const pz = Math.floor(this.playerPosition.z);
    const radius = 12; // Only update fluids near player
    
    this.lastWaterUpdate += dt;
    this.lastLavaUpdate += dt;
    
    const updateWater = this.lastWaterUpdate >= this.waterUpdateInterval;
    const updateLava = this.lastLavaUpdate >= this.lavaUpdateInterval;
    
    if (updateWater) this.lastWaterUpdate = 0;
    if (updateLava) this.lastLavaUpdate = 0;
    
    // Only update if needed
    if (!updateWater && !updateLava) return;
    
    const waterToSpread: { x: number; y: number; z: number }[] = [];
    const lavaToSpread: { x: number; y: number; z: number }[] = [];
    const obsidianToCreate: { x: number; y: number; z: number }[] = [];
    
    // Find fluid blocks that should spread
    for (let x = px - radius; x <= px + radius; x++) {
      for (let y = Math.max(1, py - radius); y <= Math.min(this.config.worldHeight - 1, py + radius); y++) {
        for (let z = pz - radius; z <= pz + radius; z++) {
          const block = this.getBlockAt(x, y, z);
          
          // Update water (fast spreading)
          if (block === BlockType.WATER && updateWater) {
            // Check adjacent blocks for spreading - DOWN first, then horizontal
            const downBlock = this.getBlockAt(x, y - 1, z);
            
            // Always try to flow down first
            if (downBlock === BlockType.AIR) {
              waterToSpread.push({ x, y: y - 1, z });
            } else if (downBlock === BlockType.LAVA) {
              obsidianToCreate.push({ x, y: y - 1, z });
            }
            
            // If can't go down or already flowing down, spread horizontally
            if (downBlock !== BlockType.AIR) {
              const horizontalNeighbors = [
                { dx: 1, dz: 0 },
                { dx: -1, dz: 0 },
                { dx: 0, dz: 1 },
                { dx: 0, dz: -1 },
              ];
              
              for (const { dx, dz } of horizontalNeighbors) {
                const nx = x + dx;
                const nz = z + dz;
                const neighborBlock = this.getBlockAt(nx, y, nz);
                
                if (neighborBlock === BlockType.AIR) {
                  waterToSpread.push({ x: nx, y, z: nz });
                } else if (neighborBlock === BlockType.LAVA) {
                  obsidianToCreate.push({ x: nx, y, z: nz });
                }
              }
            }
          }
          
          // Update lava (slow spreading like Minecraft)
          if (block === BlockType.LAVA && updateLava) {
            // Check adjacent blocks for spreading - DOWN first, then horizontal
            const downBlock = this.getBlockAt(x, y - 1, z);
            
            // Always try to flow down first
            if (downBlock === BlockType.AIR) {
              lavaToSpread.push({ x, y: y - 1, z });
            } else if (downBlock === BlockType.WATER) {
              obsidianToCreate.push({ x, y: y - 1, z });
            }
            
            // If can't go down, spread horizontally (lava spreads slower horizontally)
            if (downBlock !== BlockType.AIR) {
              const horizontalNeighbors = [
                { dx: 1, dz: 0 },
                { dx: -1, dz: 0 },
                { dx: 0, dz: 1 },
                { dx: 0, dz: -1 },
              ];
              
              for (const { dx, dz } of horizontalNeighbors) {
                const nx = x + dx;
                const nz = z + dz;
                const neighborBlock = this.getBlockAt(nx, y, nz);
                
                if (neighborBlock === BlockType.AIR) {
                  lavaToSpread.push({ x: nx, y, z: nz });
                } else if (neighborBlock === BlockType.WATER) {
                  obsidianToCreate.push({ x: nx, y, z: nz });
                }
              }
            }
          }
        }
      }
    }
    
    // Apply water spreading (fast, many updates per tick)
    const maxWaterUpdates = 50;
    for (let i = 0; i < Math.min(waterToSpread.length, maxWaterUpdates); i++) {
      const { x, y, z } = waterToSpread[i];
      if (this.getBlockAt(x, y, z) === BlockType.AIR) {
        this.setBlockAt(x, y, z, BlockType.WATER);
      }
    }
    
    // Apply lava spreading (slow, fewer updates per tick - like real Minecraft)
    const maxLavaUpdates = 8;
    for (let i = 0; i < Math.min(lavaToSpread.length, maxLavaUpdates); i++) {
      const { x, y, z } = lavaToSpread[i];
      if (this.getBlockAt(x, y, z) === BlockType.AIR) {
        this.setBlockAt(x, y, z, BlockType.LAVA);
      }
    }
    
    // Create obsidian where water and lava meet
    for (const { x, y, z } of obsidianToCreate) {
      this.setBlockAt(x, y, z, BlockType.OBSIDIAN);
    }
  }

  private setupEventListeners(canvas: HTMLCanvasElement): void {
    // Keyboard
    const handleKeyDown = (e: KeyboardEvent) => {
      this.keys.add(e.code);
      
      // Prevent default for game controls
      if (['Space', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      
      // Jump (only on ground, not in water/lava - those use swimming)
      if (e.code === 'Space' && this.onGround && !this.isInLava() && !this.isInWater()) {
        this.playerVelocity.y = 9;
        this.onGround = false;
      }

      // Hotbar selection (1-9 keys)
      if (e.code.startsWith('Digit')) {
        const digit = parseInt(e.code.replace('Digit', ''));
        if (digit >= 1 && digit <= 9) {
          this.selectedSlot = digit - 1;
          this.notifyStateChange();
        }
      }
      
      // Toggle inventory with E key
      if (e.code === 'KeyE') {
        this.toggleInventory();
        if (this.inventoryOpen) {
          document.exitPointerLock();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    // Mouse - click to lock pointer
    canvas.addEventListener('click', () => {
      if (!this.isPointerLocked) {
        canvas.requestPointerLock();
      }
    });

    // Mouse buttons for block interaction
    canvas.addEventListener('mousedown', (e: MouseEvent) => {
      if (!this.isPointerLocked) return;
      
      if (e.button === 0) {
        // Left click - break block
        this.breakBlock();
      } else if (e.button === 2) {
        // Right click - place block
        this.placeBlock();
      }
    });

    // Prevent context menu
    canvas.addEventListener('contextmenu', (e: Event) => {
      e.preventDefault();
    });

    // Mouse wheel for hotbar selection
    canvas.addEventListener('wheel', (e: WheelEvent) => {
      if (!this.isPointerLocked) return;
      e.preventDefault();
      
      if (e.deltaY > 0) {
        this.selectedSlot = (this.selectedSlot + 1) % HOTBAR_SIZE;
      } else {
        this.selectedSlot = (this.selectedSlot - 1 + HOTBAR_SIZE) % HOTBAR_SIZE;
      }
      this.notifyStateChange();
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = document.pointerLockElement === canvas;
    });

    // Mouse movement for camera rotation
    const handleMouseMove = (e: MouseEvent) => {
      if (!this.isPointerLocked) return;

      const sensitivity = 0.003;
      this.cameraRotation.yaw -= e.movementX * sensitivity;
      this.cameraRotation.pitch -= e.movementY * sensitivity;
      
      this.cameraRotation.pitch = Math.max(
        -Math.PI / 2 + 0.1,
        Math.min(Math.PI / 2 - 0.1, this.cameraRotation.pitch)
      );
    };

    document.addEventListener('mousemove', handleMouseMove);

    // Window resize
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  private breakBlock(): void {
    // First, try to attack an entity
    const cameraDirection = new THREE.Vector3(0, 0, -1);
    cameraDirection.applyQuaternion(this.camera.quaternion);
    
    // Try to attack an entity (left click = attack)
    const result = this.entityManager.attackEntityAt(
      this.camera.position,
      cameraDirection,
      4,
      5, // damage
      true // isFromPlayer - so tamed wolves know to attack this target
    );
    
    if (result) {
      // If the entity was killed, collect drops (drops are returned from attackEntityAt)
      if (result.killed && result.drops.length > 0) {
        console.log('Mob killed! Drops:', result.drops);
        for (const drop of result.drops) {
          for (let i = 0; i < drop.count; i++) {
            this.addToInventory(drop.itemType);
          }
        }
      }
      
      this.notifyStateChange();
      return;
    }
    
    if (!this.targetBlock) return;

    const { x, y, z } = this.targetBlock;
    const block = this.getBlockAt(x, y, z);
    
    // Can't break bedrock or air
    if (block === BlockType.BEDROCK || block === BlockType.AIR) return;

    // Set block to air
    this.setBlockAt(x, y, z, BlockType.AIR);

    // Add block to inventory
    this.addToInventory(block);
    this.notifyStateChange();
  }

  private placeBlock(): void {
    const slot = this.inventory[this.selectedSlot];
    if (!slot || slot.blockType === null || slot.count <= 0) return;
    
    // Check if we're trying to tame a wolf with a bone (RIGHT CLICK)
    if (slot.blockType === ItemType.BONE) {
      const cameraDirection = new THREE.Vector3(0, 0, -1);
      cameraDirection.applyQuaternion(this.camera.quaternion);
      
      const tamedWolf = this.entityManager.tryTameWolf(
        this.camera.position,
        cameraDirection,
        4,
        this.playerPosition
      );
      
      if (tamedWolf) {
        // Successfully tamed! Use a bone
        slot.count--;
        if (slot.count <= 0) {
          slot.blockType = null;
          slot.count = 0;
        }
        console.log('🐺 Wolf tamed! It will now follow you!');
        this.notifyStateChange();
        return;
      }
      // If we didn't find a wolf to tame, do nothing (bones can't be placed)
      return;
    }
    
    // Check if this is a placeable block (not an item like bones, meat, etc.)
    if (!isPlaceableBlock(slot.blockType)) return;
    
    if (!this.targetBlock || !this.targetNormal) return;

    // Calculate position for new block
    const newX = this.targetBlock.x + this.targetNormal.x;
    const newY = this.targetBlock.y + this.targetNormal.y;
    const newZ = this.targetBlock.z + this.targetNormal.z;

    // Check if position is valid (not inside player)
    const playerBlockX = Math.floor(this.playerPosition.x);
    const playerBlockY = Math.floor(this.playerPosition.y);
    const playerBlockZ = Math.floor(this.playerPosition.z);

    // Check player collision (player occupies 2 blocks vertically)
    if (
      newX === playerBlockX && newZ === playerBlockZ &&
      (newY === playerBlockY || newY === playerBlockY + 1)
    ) {
      return; // Can't place block inside player
    }

    // Check if target is empty
    if (this.getBlockAt(newX, newY, newZ) !== BlockType.AIR) return;

    // Place block
    this.setBlockAt(newX, newY, newZ, slot.blockType);

    // Remove from inventory
    slot.count--;
    if (slot.count <= 0) {
      slot.blockType = null;
      slot.count = 0;
    }
    this.notifyStateChange();
  }

  private addToInventory(itemType: InventoryItemType): void {
    // Don't add air or water (as blocks)
    if (itemType === BlockType.AIR || itemType === BlockType.WATER) return;

    // First, try to add to existing stack (that's not full)
    for (const slot of this.inventory) {
      if (slot.blockType === itemType && slot.count < MAX_STACK_SIZE) {
        slot.count++;
        return;
      }
    }
    
    // If no existing stack, find an empty slot
    for (const slot of this.inventory) {
      if (slot.blockType === null || slot.count === 0) {
        slot.blockType = itemType;
        slot.count = 1;
        return;
      }
    }
    
    // Inventory full - item is lost
  }

  private setBlockAt(x: number, y: number, z: number, blockType: BlockType): void {
    const chunkX = Math.floor(x / this.config.chunkSize);
    const chunkZ = Math.floor(z / this.config.chunkSize);
    const chunk = this.chunks.get(this.getChunkKey(chunkX, chunkZ));

    if (chunk) {
      const localX = ((x % this.config.chunkSize) + this.config.chunkSize) % this.config.chunkSize;
      const localZ = ((z % this.config.chunkSize) + this.config.chunkSize) % this.config.chunkSize;
      chunk.setBlock(localX, y, localZ, blockType);
      
      // Rebuild mesh for this chunk
      this.rebuildChunkMesh(chunkX, chunkZ);

      // Also rebuild neighboring chunks if block is on edge
      if (localX === 0) this.rebuildChunkMesh(chunkX - 1, chunkZ);
      if (localX === this.config.chunkSize - 1) this.rebuildChunkMesh(chunkX + 1, chunkZ);
      if (localZ === 0) this.rebuildChunkMesh(chunkX, chunkZ - 1);
      if (localZ === this.config.chunkSize - 1) this.rebuildChunkMesh(chunkX, chunkZ + 1);
    }
  }

  private rebuildChunkMesh(chunkX: number, chunkZ: number): void {
    const chunk = this.chunks.get(this.getChunkKey(chunkX, chunkZ));
    if (!chunk) return;

    // Remove old mesh
    if (chunk.mesh) {
      this.scene.remove(chunk.mesh);
      chunk.dispose();
    }

    // Build new mesh
    const getNeighborBlock = (x: number, y: number, z: number): BlockType => {
      const neighborChunkX = Math.floor(x / this.config.chunkSize);
      const neighborChunkZ = Math.floor(z / this.config.chunkSize);
      const neighborChunk = this.chunks.get(this.getChunkKey(neighborChunkX, neighborChunkZ));
      
      if (neighborChunk) {
        const localX = ((x % this.config.chunkSize) + this.config.chunkSize) % this.config.chunkSize;
        const localZ = ((z % this.config.chunkSize) + this.config.chunkSize) % this.config.chunkSize;
        return neighborChunk.getBlock(localX, y, localZ);
      }
      
      return this.generator.getBlock(x, y, z);
    };

    chunk.buildMesh(getNeighborBlock, this.blockMaterial);
    if (chunk.mesh) {
      this.scene.add(chunk.mesh);
    }
  }

  private updateRaycast(): void {
    // Update raycaster from camera
    const direction = new THREE.Vector3(0, 0, -1);
    direction.applyQuaternion(this.camera.quaternion);
    this.raycaster.set(this.camera.position, direction);

    // Get all chunk meshes (only visible ones for performance)
    const meshes: THREE.Object3D[] = [];
    for (const chunk of this.chunks.values()) {
      if (chunk.mesh && chunk.isVisible) {
        meshes.push(chunk.mesh);
      }
    }

    const intersects = this.raycaster.intersectObjects(meshes);

    if (intersects.length > 0) {
      const hit = intersects[0];
      const point = hit.point;
      const normal = hit.face?.normal;

      if (normal) {
        // Calculate block position (move slightly into the block)
        const blockX = Math.floor(point.x - normal.x * 0.5);
        const blockY = Math.floor(point.y - normal.y * 0.5);
        const blockZ = Math.floor(point.z - normal.z * 0.5);

        this.targetBlock = { x: blockX, y: blockY, z: blockZ };
        this.targetNormal = { 
          x: Math.round(normal.x), 
          y: Math.round(normal.y), 
          z: Math.round(normal.z) 
        };

        // Update highlight
        this.highlightMesh.position.set(blockX + 0.5, blockY + 0.5, blockZ + 0.5);
        this.highlightMesh.visible = true;
      }
    } else {
      this.targetBlock = null;
      this.targetNormal = null;
      this.highlightMesh.visible = false;
    }
  }
  
  // Occlusion culling - hide chunks that are not visible
  private updateOcclusionCulling(dt: number): void {
    this.lastOcclusionUpdate += dt;
    if (this.lastOcclusionUpdate < this.occlusionUpdateInterval) return;
    this.lastOcclusionUpdate = 0;
    
    // Update frustum from camera
    this.camera.updateMatrixWorld();
    this.projScreenMatrix.multiplyMatrices(
      this.camera.projectionMatrix,
      this.camera.matrixWorldInverse
    );
    this.frustum.setFromProjectionMatrix(this.projScreenMatrix);
    
    this.visibleChunks = 0;
    this.culledChunks = 0;
    
    const playerY = this.playerPosition.y;
    
    for (const chunk of this.chunks.values()) {
      if (!chunk.mesh) {
        chunk.isVisible = false;
        continue;
      }
      
      // Calculate distance to chunk center
      const chunkCenterX = chunk.chunkX * this.config.chunkSize + this.config.chunkSize / 2;
      const chunkCenterZ = chunk.chunkZ * this.config.chunkSize + this.config.chunkSize / 2;
      const dx = chunkCenterX - this.playerPosition.x;
      const dz = chunkCenterZ - this.playerPosition.z;
      chunk.distanceToCamera = Math.sqrt(dx * dx + dz * dz);
      
      // Distance culling - hide very far chunks
      const maxDistance = this.renderDistance * this.config.chunkSize * 1.5;
      if (chunk.distanceToCamera > maxDistance) {
        chunk.isVisible = false;
        chunk.mesh.visible = false;
        this.culledChunks++;
        continue;
      }
      
      // Height-based culling - if player is above/below chunk's block range
      if (chunk.maxBlockY > 0) {
        // If player is way above the highest block in chunk, might not need to render
        if (playerY > chunk.maxBlockY + 50 && chunk.distanceToCamera > this.config.chunkSize * 2) {
          // But still show if looking down
          const lookingDown = this.cameraRotation.pitch < -0.5;
          if (!lookingDown) {
            chunk.isVisible = false;
            chunk.mesh.visible = false;
            this.culledChunks++;
            continue;
          }
        }
      }
      
      // Frustum culling - check if chunk is in view
      if (chunk.boundingBox) {
        if (!this.frustum.intersectsBox(chunk.boundingBox)) {
          chunk.isVisible = false;
          chunk.mesh.visible = false;
          this.culledChunks++;
          continue;
        }
      }
      
      // Chunk is visible
      chunk.isVisible = true;
      chunk.mesh.visible = true;
      this.visibleChunks++;
      
      // Set render order based on distance (closer chunks render first)
      chunk.mesh.renderOrder = Math.floor(chunk.distanceToCamera);
    }
  }

  private getChunkKey(chunkX: number, chunkZ: number): string {
    return `${chunkX},${chunkZ}`;
  }

  private updateChunks(): void {
    const currentChunkX = Math.floor(this.playerPosition.x / this.config.chunkSize);
    const currentChunkZ = Math.floor(this.playerPosition.z / this.config.chunkSize);

    if (currentChunkX === this.lastChunkX && currentChunkZ === this.lastChunkZ) {
      return;
    }

    this.lastChunkX = currentChunkX;
    this.lastChunkZ = currentChunkZ;

    const neededChunks = new Set<string>();

    for (let dx = -this.renderDistance; dx <= this.renderDistance; dx++) {
      for (let dz = -this.renderDistance; dz <= this.renderDistance; dz++) {
        const chunkX = currentChunkX + dx;
        const chunkZ = currentChunkZ + dz;
        neededChunks.add(this.getChunkKey(chunkX, chunkZ));
      }
    }

    // Remove far chunks
    for (const [key, chunk] of this.chunks) {
      if (!neededChunks.has(key)) {
        if (chunk.mesh) {
          this.scene.remove(chunk.mesh);
        }
        chunk.dispose();
        this.chunks.delete(key);
      }
    }

    // Create new chunks
    for (const key of neededChunks) {
      if (!this.chunks.has(key)) {
        const [x, z] = key.split(',').map(Number);
        this.loadChunk(x, z);
      }
    }
  }

  private loadChunk(chunkX: number, chunkZ: number): void {
    const chunk = new Chunk(chunkX, chunkZ, this.config.chunkSize, this.config.worldHeight);
    const generator = this.currentDimension === 'overworld' ? this.generator : this.netherGenerator;
    chunk.generate(generator);

    const getNeighborBlock = (x: number, y: number, z: number): BlockType => {
      const neighborChunkX = Math.floor(x / this.config.chunkSize);
      const neighborChunkZ = Math.floor(z / this.config.chunkSize);
      const neighborChunk = this.chunks.get(this.getChunkKey(neighborChunkX, neighborChunkZ));
      
      if (neighborChunk) {
        const localX = ((x % this.config.chunkSize) + this.config.chunkSize) % this.config.chunkSize;
        const localZ = ((z % this.config.chunkSize) + this.config.chunkSize) % this.config.chunkSize;
        return neighborChunk.getBlock(localX, y, localZ);
      }
      
      return this.generator.getBlock(x, y, z);
    };

    chunk.buildMesh(getNeighborBlock, this.blockMaterial);
    
    if (chunk.mesh) {
      this.scene.add(chunk.mesh);
    }
    
    this.chunks.set(this.getChunkKey(chunkX, chunkZ), chunk);
  }

  private getBlockAt(x: number, y: number, z: number): BlockType {
    const chunkX = Math.floor(x / this.config.chunkSize);
    const chunkZ = Math.floor(z / this.config.chunkSize);
    const chunk = this.chunks.get(this.getChunkKey(chunkX, chunkZ));

    if (chunk) {
      const localX = ((Math.floor(x) % this.config.chunkSize) + this.config.chunkSize) % this.config.chunkSize;
      const localZ = ((Math.floor(z) % this.config.chunkSize) + this.config.chunkSize) % this.config.chunkSize;
      return chunk.getBlock(localX, Math.floor(y), localZ);
    }

    return this.generator.getBlock(Math.floor(x), Math.floor(y), Math.floor(z));
  }

  private checkCollision(position: THREE.Vector3, radius: number = 0.25): boolean {
    const checkHeights = [0.1, 0.8, 1.5];
    const offsets = [
      [-radius, -radius],
      [radius, -radius],
      [-radius, radius],
      [radius, radius],
      [0, 0],
    ];

    for (const height of checkHeights) {
      for (const [ox, oz] of offsets) {
        const block = this.getBlockAt(
          position.x + ox,
          position.y + height,
          position.z + oz
        );
        // Allow passing through water, lava, leaves, and portal blocks
        if (block !== BlockType.AIR && 
            block !== BlockType.WATER && 
            block !== BlockType.LAVA &&
            block !== BlockType.LEAVES &&
            block !== BlockType.NETHER_PORTAL) {
          return true;
        }
      }
    }

    return false;
  }
  
  // Check if player is in lava
  private isInLava(): boolean {
    const blockAtFeet = this.getBlockAt(this.playerPosition.x, this.playerPosition.y, this.playerPosition.z);
    const blockAtBody = this.getBlockAt(this.playerPosition.x, this.playerPosition.y + 1, this.playerPosition.z);
    return blockAtFeet === BlockType.LAVA || blockAtBody === BlockType.LAVA;
  }
  
  // Check if player is in water
  private isInWater(): boolean {
    const blockAtFeet = this.getBlockAt(this.playerPosition.x, this.playerPosition.y, this.playerPosition.z);
    const blockAtBody = this.getBlockAt(this.playerPosition.x, this.playerPosition.y + 1, this.playerPosition.z);
    return blockAtFeet === BlockType.WATER || blockAtBody === BlockType.WATER;
  }

  update(deltaTime: number): void {
    const dt = Math.min(deltaTime, 0.05);
    
    // Check if player is in lava or water
    const inLava = this.isInLava();
    const inWater = this.isInWater();
    
    // Movement speed with multiplier
    let moveSpeed = 6 * this.speedMultiplier;
    if (inLava && !this.flyMode) {
      moveSpeed = 1.5 * this.speedMultiplier; // Very slow in lava
    } else if (inWater && !this.flyMode) {
      moveSpeed = 3 * this.speedMultiplier; // Slower in water
    }
    
    const forward = new THREE.Vector3(0, 0, -1);
    const right = new THREE.Vector3(1, 0, 0);
    
    forward.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.cameraRotation.yaw);
    right.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.cameraRotation.yaw);
    
    const moveDirection = new THREE.Vector3(0, 0, 0);

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
      moveDirection.add(forward);
    }
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
      moveDirection.sub(forward);
    }
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) {
      moveDirection.sub(right);
    }
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) {
      moveDirection.add(right);
    }

    if (moveDirection.length() > 0) {
      moveDirection.normalize();
    }

    const newPosition = this.playerPosition.clone();
    
    // Fly mode - move in camera direction, no gravity
    if (this.flyMode) {
      const flySpeed = moveSpeed * 2;
      newPosition.x += moveDirection.x * flySpeed * dt;
      newPosition.z += moveDirection.z * flySpeed * dt;
      
      // Up/down with Space/Shift
      if (this.keys.has('Space')) {
        newPosition.y += flySpeed * dt;
      }
      if (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) {
        newPosition.y -= flySpeed * dt;
      }
      
      // No collision in fly mode (or check noClip)
      if (!this.noClip && this.checkCollision(newPosition)) {
        newPosition.copy(this.playerPosition);
      }
      
      this.playerPosition.copy(newPosition);
      this.lastFallY = newPosition.y;
    } else {
      // Normal movement
      const moveX = moveDirection.x * moveSpeed * dt;
      const moveZ = moveDirection.z * moveSpeed * dt;
      
      newPosition.x += moveX;
      if (!this.noClip && this.checkCollision(newPosition)) {
        newPosition.x = this.playerPosition.x;
      }

      newPosition.z += moveZ;
      if (!this.noClip && this.checkCollision(newPosition)) {
        newPosition.z = this.playerPosition.z;
      }

      // Lava physics - bobbing up and down, slow sinking
      if (inLava) {
        // Lava makes you float but you slowly sink
        this.playerVelocity.y -= 5 * dt; // Reduced gravity in lava
        this.playerVelocity.y = Math.max(this.playerVelocity.y, -2); // Slow terminal velocity in lava
        
        // Add bobbing effect
        const bobAmount = Math.sin(performance.now() / 500) * 0.3;
        this.playerVelocity.y += bobAmount * dt * 10;
        
        // Allow jumping out of lava (swim up)
        if (this.keys.has('Space')) {
          this.playerVelocity.y = 3;
        }
      } else if (inWater) {
        // Water physics - slower falling, can swim up
        this.playerVelocity.y -= 8 * dt;
        this.playerVelocity.y = Math.max(this.playerVelocity.y, -5);
        
        // Swim up
        if (this.keys.has('Space')) {
          this.playerVelocity.y = 4;
        }
      } else {
        // Normal gravity
        this.playerVelocity.y -= 25 * dt;
        this.playerVelocity.y = Math.max(this.playerVelocity.y, -50);
      }
      
      newPosition.y += this.playerVelocity.y * dt;

    // Ground collision
    this.onGround = false;
    const feetY = newPosition.y - 0.1;
    const radius = 0.25;
    const groundCheckPoints = [
      [newPosition.x, newPosition.z],
      [newPosition.x - radius, newPosition.z - radius],
      [newPosition.x + radius, newPosition.z - radius],
      [newPosition.x - radius, newPosition.z + radius],
      [newPosition.x + radius, newPosition.z + radius],
    ];

    for (const [checkX, checkZ] of groundCheckPoints) {
      const groundBlock = this.getBlockAt(checkX, feetY, checkZ);
      if (groundBlock !== BlockType.AIR && groundBlock !== BlockType.WATER && this.playerVelocity.y <= 0) {
        newPosition.y = Math.floor(feetY) + 1;
        this.playerVelocity.y = 0;
        this.onGround = true;
        break;
      }
    }

    // Ceiling collision
    const headY = newPosition.y + 1.7;
    for (const [checkX, checkZ] of groundCheckPoints) {
      const ceilingBlock = this.getBlockAt(checkX, headY, checkZ);
      if (ceilingBlock !== BlockType.AIR && ceilingBlock !== BlockType.WATER && this.playerVelocity.y > 0) {
        this.playerVelocity.y = 0;
        break;
      }
    }

    // Prevent falling through the world
    if (newPosition.y < -10) {
      this.respawn();
      return;
    }

    this.playerPosition.copy(newPosition);
    } // Close the else block for normal (non-fly) mode
    
    // Fall damage calculation (no fall damage in water or lava)
    if (this.onGround && !inLava && !inWater && this.lastFallY - newPosition.y > 3) {
      const fallDamage = Math.floor(this.lastFallY - newPosition.y - 3);
      if (fallDamage > 0) {
        this.takeDamage(fallDamage);
      }
    }
    if (this.onGround || this.playerVelocity.y > 0 || inWater || inLava) {
      this.lastFallY = newPosition.y;
    }
    
    // Lava damage - continuous damage while in lava
    if (inLava) {
      this.takeDamage(1); // Lava does 1 damage per tick (more frequent)
    }
    
    // Portal check (only if not dead)
    if (this.health > 0) {
      this.checkPortal(dt);
    }
    
    // Decrease portal cooldown
    if (this.portalCooldown > 0) {
      this.portalCooldown -= dt;
    }

    // Update camera
    this.camera.position.set(
      this.playerPosition.x,
      this.playerPosition.y + 1.6,
      this.playerPosition.z
    );

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.cameraRotation.yaw;
    this.camera.rotation.x = this.cameraRotation.pitch;

    // Update fluid simulation (water and lava have different speeds)
    this.updateFluids(dt);

    // Update raycast for block targeting
    this.updateRaycast();

    // Update chunks
    this.updateChunks();
    
    // Update occlusion culling
    this.updateOcclusionCulling(dt);

    // Update day/night cycle
    this.currentTimeOfDay = this.dayNightCycle.update(dt, this.playerPosition);

    // Update entities with time of day for spawning
    // Pass isNether to prevent spawning in the Nether
    const isNether = this.currentDimension === 'nether';
    this.entityManager.update(
      dt,
      this.playerPosition,
      (x: number, y: number, z: number) => this.getBlockAt(x, y, z),
      (x: number, z: number) => this.generator.getTerrainHeight(x, z),
      this.currentTimeOfDay.isNight,
      isNether
    );
    
    // Check for creeper explosions
    this.entityManager.checkCreeperExplosions(
      this.playerPosition,
      (position: THREE.Vector3, radius: number) => this.handleExplosion(position, radius)
    );
    
    // Update tamed wolves (make them follow player and attack hostiles)
    this.entityManager.updateTamedWolves(this.playerPosition);

    // Update state
    this.notifyStateChange();
  }
  
  private takeDamage(amount: number): void {
    const now = performance.now() / 1000;
    if (now - this.lastDamageTime < this.invulnerabilityTime) return;
    
    this.lastDamageTime = now;
    this.health = Math.max(0, this.health - amount);
    
    if (this.health <= 0) {
      // Player died - will respawn on next update
      setTimeout(() => this.respawn(), 2000);
    }
    
    this.notifyStateChange();
  }
  
  private respawn(): void {
    const generator = this.currentDimension === 'overworld' ? this.generator : this.netherGenerator;
    const spawnY = generator.getTerrainHeight(this.spawnPosition.x, this.spawnPosition.z) + 3;
    
    this.playerPosition.copy(this.spawnPosition);
    this.playerPosition.y = spawnY;
    this.playerVelocity.set(0, 0, 0);
    this.health = this.maxHealth;
    this.lastFallY = spawnY;
    this.notifyStateChange();
  }
  
  private checkPortal(dt: number): void {
    if (this.portalCooldown > 0) return;
    
    const px = Math.floor(this.playerPosition.x);
    const py = Math.floor(this.playerPosition.y);
    const pz = Math.floor(this.playerPosition.z);
    
    // Check if player is standing in a portal block
    const blockAtFeet = this.getBlockAt(px, py, pz);
    const blockAtBody = this.getBlockAt(px, py + 1, pz);
    
    const inPortal = blockAtFeet === BlockType.NETHER_PORTAL || blockAtBody === BlockType.NETHER_PORTAL;
    
    if (inPortal) {
      this.inPortalTime += dt;
      
      // Show portal progress (could add visual feedback here)
      console.log(`Portal: ${(this.inPortalTime / this.portalTeleportTime * 100).toFixed(0)}%`);
      
      if (this.inPortalTime >= this.portalTeleportTime) {
        this.switchDimension();
        this.inPortalTime = 0;
        this.portalCooldown = 5; // 5 second cooldown after teleport
      }
    } else {
      this.inPortalTime = 0;
      
      // Try to create a portal if player built one nearby
      this.tryCreatePortal();
    }
  }
  
  private tryCreatePortal(): void {
    // Check for a complete obsidian frame around the player
    // Minimum portal is 4 wide x 5 tall (2x3 interior)
    
    // Check frame along X axis (portal faces Z direction)
    const checkFrameX = (startX: number, startY: number, z: number): boolean => {
      // Check 4 wide (X), 5 tall (Y) portal frame
      for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 4; x++) {
          const worldX = startX + x;
          const worldY = startY + y;
          
          // Frame edges need obsidian (left, right columns and top, bottom rows)
          const isEdge = x === 0 || x === 3 || y === 0 || y === 4;
          
          if (isEdge) {
            if (this.getBlockAt(worldX, worldY, z) !== BlockType.OBSIDIAN) {
              return false;
            }
          } else {
            // Interior should be air or already portal
            const interior = this.getBlockAt(worldX, worldY, z);
            if (interior !== BlockType.AIR && interior !== BlockType.NETHER_PORTAL) {
              return false;
            }
          }
        }
      }
      return true;
    };
    
    // Check frame along Z axis (portal faces X direction)
    const checkFrameZ = (x: number, startY: number, startZ: number): boolean => {
      // Check 4 wide (Z), 5 tall (Y) portal frame
      for (let y = 0; y < 5; y++) {
        for (let z = 0; z < 4; z++) {
          const worldZ = startZ + z;
          const worldY = startY + y;
          
          // Frame edges need obsidian
          const isEdge = z === 0 || z === 3 || y === 0 || y === 4;
          
          if (isEdge) {
            if (this.getBlockAt(x, worldY, worldZ) !== BlockType.OBSIDIAN) {
              return false;
            }
          } else {
            // Interior should be air or already portal
            const interior = this.getBlockAt(x, worldY, worldZ);
            if (interior !== BlockType.AIR && interior !== BlockType.NETHER_PORTAL) {
              return false;
            }
          }
        }
      }
      return true;
    };
    
    const fillPortalX = (startX: number, startY: number, z: number): void => {
      console.log(`Activating portal at X=${startX}, Y=${startY}, Z=${z}`);
      for (let y = 1; y <= 3; y++) {
        for (let x = 1; x <= 2; x++) {
          this.setBlockAt(startX + x, startY + y, z, BlockType.NETHER_PORTAL);
        }
      }
    };
    
    const fillPortalZ = (x: number, startY: number, startZ: number): void => {
      console.log(`Activating portal at X=${x}, Y=${startY}, Z=${startZ}`);
      for (let y = 1; y <= 3; y++) {
        for (let z = 1; z <= 2; z++) {
          this.setBlockAt(x, startY + y, startZ + z, BlockType.NETHER_PORTAL);
        }
      }
    };
    
    // Search nearby for portal frames
    const px = Math.floor(this.playerPosition.x);
    const py = Math.floor(this.playerPosition.y);
    const pz = Math.floor(this.playerPosition.z);
    
    // Check in a 10 block radius around player
    for (let dx = -10; dx <= 10; dx++) {
      for (let dy = -5; dy <= 5; dy++) {
        for (let dz = -10; dz <= 10; dz++) {
          // Check X-aligned portal (portal plane perpendicular to Z)
          if (checkFrameX(px + dx, py + dy, pz + dz)) {
            fillPortalX(px + dx, py + dy, pz + dz);
            return;
          }
          // Check Z-aligned portal (portal plane perpendicular to X)
          if (checkFrameZ(px + dx, py + dy, pz + dz)) {
            fillPortalZ(px + dx, py + dy, pz + dz);
            return;
          }
        }
      }
    }
  }
  
  private switchDimension(): void {
    // Clear all chunks
    for (const [key, chunk] of this.chunks) {
      if (chunk.mesh) {
        this.scene.remove(chunk.mesh);
      }
      chunk.dispose();
      this.chunks.delete(key);
    }
    
    // Switch dimension
    this.currentDimension = this.currentDimension === 'overworld' ? 'nether' : 'overworld';
    
    // Update sky color based on dimension
    if (this.currentDimension === 'nether') {
      this.scene.background = new THREE.Color(0x330000); // Dark red
      this.scene.fog = new THREE.Fog(0x330000, 30, 100);
    } else {
      this.scene.background = new THREE.Color(0x87ceeb); // Sky blue
      this.scene.fog = new THREE.Fog(0x87ceeb, 50, 150);
    }
    
    // Get appropriate generator
    const generator = this.currentDimension === 'overworld' ? this.generator : this.netherGenerator;
    
    // Spawn at safe location
    const spawnY = generator.getTerrainHeight(
      Math.floor(this.playerPosition.x),
      Math.floor(this.playerPosition.z)
    ) + 3;
    
    this.playerPosition.y = spawnY;
    this.lastFallY = spawnY;
    this.playerVelocity.set(0, 0, 0);
    
    // Force chunk reload
    this.lastChunkX = Infinity;
    this.lastChunkZ = Infinity;
    this.updateChunks();
    
    // Respawn entities (only in Overworld - Nether has no mobs)
    this.entityManager.clearAllEntities();
    if (this.currentDimension === 'overworld') {
      this.entityManager.spawnInitialEntities(
        this.playerPosition,
        (x: number, z: number) => generator.getTerrainHeight(x, z)
      );
    }
    // Note: In the Nether, no entities spawn - it's a desolate dimension
    
    this.notifyStateChange();
  }
  
  private handleExplosion(center: THREE.Vector3, radius: number): void {
    // Destroy blocks in a sphere around the explosion center
    const radiusSq = radius * radius;
    
    for (let x = Math.floor(center.x - radius); x <= Math.ceil(center.x + radius); x++) {
      for (let y = Math.floor(center.y - radius); y <= Math.ceil(center.y + radius); y++) {
        for (let z = Math.floor(center.z - radius); z <= Math.ceil(center.z + radius); z++) {
          // Calculate distance from center
          const dx = x - center.x;
          const dy = y - center.y;
          const dz = z - center.z;
          const distSq = dx * dx + dy * dy + dz * dz;
          
          if (distSq <= radiusSq) {
            const block = this.getBlockAt(x, y, z);
            // Don't destroy bedrock
            if (block !== BlockType.BEDROCK && block !== BlockType.AIR) {
              this.setBlockAt(x, y, z, BlockType.AIR);
            }
          }
        }
      }
    }
    
    // Damage player if too close
    const playerDist = this.playerPosition.distanceTo(center);
    if (playerDist < radius) {
      // Knockback player
      const knockback = new THREE.Vector3();
      knockback.subVectors(this.playerPosition, center).normalize();
      knockback.multiplyScalar(10);
      this.playerVelocity.add(knockback);
    }
  }

  render(): void {
    this.renderer.render(this.scene, this.camera);
  }

  getPlayerPosition(): THREE.Vector3 {
    return this.playerPosition.clone();
  }

  getDebugInfo(): { x: number; y: number; z: number; chunks: number; entities: number; visibleChunks: number; culledChunks: number } {
    return {
      x: Math.round(this.playerPosition.x * 100) / 100,
      y: Math.round(this.playerPosition.y * 100) / 100,
      z: Math.round(this.playerPosition.z * 100) / 100,
      chunks: this.chunks.size,
      entities: this.entityManager.getEntityCount(),
      visibleChunks: this.visibleChunks,
      culledChunks: this.culledChunks,
    };
  }

  getInventory(): InventorySlot[] {
    return this.inventory;
  }

  getSelectedSlot(): number {
    return this.selectedSlot;
  }
  
  // ============ CHEAT METHODS ============
  
  toggleFlyMode(): void {
    this.flyMode = !this.flyMode;
    if (this.flyMode) {
      this.playerVelocity.set(0, 0, 0);
    }
    this.notifyStateChange();
  }
  
  setHealth(value: number): void {
    this.health = Math.max(0, Math.min(value, this.maxHealth));
    this.notifyStateChange();
  }
  
  getHealth(): number {
    return this.health;
  }
  
  setMaxHealth(value: number): void {
    this.maxHealth = value;
    this.health = Math.min(this.health, this.maxHealth);
    this.notifyStateChange();
  }
  
  setTime(time: number): void {
    this.dayNightCycle.setTime(time);
    this.notifyStateChange();
  }
  
  getTime(): number {
    return this.dayNightCycle.getTime();
  }
  
  teleportTo(x: number, y: number, z: number): void {
    this.playerPosition.set(x, y, z);
    this.playerVelocity.set(0, 0, 0);
    this.lastFallY = y;
    this.notifyStateChange();
  }
  
  teleportUp(amount: number): void {
    this.playerPosition.y += amount;
    this.playerVelocity.set(0, 0, 0);
    this.lastFallY = this.playerPosition.y;
    this.notifyStateChange();
  }
  
  teleportToSpawn(): void {
    const generator = this.currentDimension === 'overworld' ? this.generator : this.netherGenerator;
    const y = generator.getTerrainHeight(this.spawnPosition.x, this.spawnPosition.z) + 3;
    this.playerPosition.copy(this.spawnPosition);
    this.playerPosition.y = y;
    this.playerVelocity.set(0, 0, 0);
    this.lastFallY = y;
    this.notifyStateChange();
  }
  
  goToNether(): void {
    if (this.currentDimension !== 'nether') {
      this.switchDimension();
    }
  }
  
  goToOverworld(): void {
    if (this.currentDimension !== 'overworld') {
      this.switchDimension();
    }
  }
  
  getDimension(): Dimension {
    return this.currentDimension;
  }
  
  fillInventory(): void {
    const blockTypes = [
      BlockType.DIRT, BlockType.STONE, BlockType.GRASS, BlockType.SAND,
      BlockType.WOOD, BlockType.LEAVES, BlockType.SNOW, BlockType.COAL_ORE,
      BlockType.IRON_ORE, BlockType.GOLD_ORE, BlockType.DIAMOND_ORE,
      BlockType.OBSIDIAN, BlockType.GLOWSTONE, BlockType.NETHERRACK,
      BlockType.NETHER_BRICK, BlockType.SOUL_SAND
    ];
    
    for (let i = 0; i < Math.min(blockTypes.length, TOTAL_INVENTORY_SIZE); i++) {
      this.inventory[i] = { blockType: blockTypes[i], count: 64 };
    }
    this.notifyStateChange();
  }
  
  clearInventory(): void {
    this.inventory = Array(TOTAL_INVENTORY_SIZE).fill(null).map(() => ({ blockType: null, count: 0 }));
    this.notifyStateChange();
  }
  
  giveItem(itemType: InventoryItemType, count: number = 64): void {
    for (let i = 0; i < count; i++) {
      this.addToInventory(itemType);
    }
    this.notifyStateChange();
  }
  
  killAllEntities(): void {
    this.entityManager.clearAllEntities();
    this.notifyStateChange();
  }
  
  spawnAnimals(count: number = 20): void {
    const generator = this.currentDimension === 'overworld' ? this.generator : this.netherGenerator;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 5 + Math.random() * 15;
      const x = this.playerPosition.x + Math.cos(angle) * distance;
      const z = this.playerPosition.z + Math.sin(angle) * distance;
      const y = generator.getTerrainHeight(x, z) + 1;
      
      const types = ['pig', 'cow', 'sheep', 'chicken', 'wolf'];
      const type = types[Math.floor(Math.random() * types.length)];
      
      // Import EntityType dynamically
      const entityType = type === 'pig' ? 'pig' : type === 'cow' ? 'cow' : type === 'sheep' ? 'sheep' : type === 'chicken' ? 'chicken' : 'wolf';
      this.entityManager.spawnEntity(entityType as any, new THREE.Vector3(x, y, z));
    }
    this.notifyStateChange();
  }
  
  spawnMonsters(count: number = 20): void {
    const generator = this.currentDimension === 'overworld' ? this.generator : this.netherGenerator;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 10 + Math.random() * 20;
      const x = this.playerPosition.x + Math.cos(angle) * distance;
      const z = this.playerPosition.z + Math.sin(angle) * distance;
      const y = generator.getTerrainHeight(x, z) + 1;
      
      const types = ['zombie', 'skeleton', 'creeper', 'spider'];
      const type = types[Math.floor(Math.random() * types.length)];
      
      this.entityManager.spawnEntity(type as any, new THREE.Vector3(x, y, z));
    }
    this.notifyStateChange();
  }
  
  spawnWolves(count: number = 5): void {
    const generator = this.currentDimension === 'overworld' ? this.generator : this.netherGenerator;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const distance = 3 + Math.random() * 10;
      const x = this.playerPosition.x + Math.cos(angle) * distance;
      const z = this.playerPosition.z + Math.sin(angle) * distance;
      const y = generator.getTerrainHeight(x, z) + 1;
      
      this.entityManager.spawnEntity('wolf' as any, new THREE.Vector3(x, y, z));
    }
    this.notifyStateChange();
  }
  
  getEntityCount(): number {
    return this.entityManager.getEntityCount();
  }
}
