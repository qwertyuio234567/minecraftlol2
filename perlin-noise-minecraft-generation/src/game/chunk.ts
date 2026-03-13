import * as THREE from 'three';
import { BlockType, BLOCK_TRANSPARENT } from './blocks';
import { BLOCK_TEXTURES } from './textureAtlas';

const ATLAS_SIZE = 16;

// Common interface for all world generators
export interface IWorldGenerator {
  getBlock(x: number, y: number, z: number): BlockType;
  getTerrainHeight(x: number, z: number): number;
  shouldPlaceTree?(x: number, z: number): boolean;
}

export class Chunk {
  public blocks: Uint8Array;
  public mesh: THREE.Mesh | null = null;
  public readonly chunkX: number;
  public readonly chunkZ: number;
  public readonly size: number;
  public readonly height: number;
  
  // Occlusion culling properties
  public isVisible: boolean = true;
  public lastVisibilityCheck: number = 0;
  public boundingBox: THREE.Box3 | null = null;
  public distanceToCamera: number = 0;
  public faceCount: number = 0;
  public isEmpty: boolean = false;
  
  // Track min/max block heights for better culling
  public minBlockY: number = 0;
  public maxBlockY: number = 0;

  constructor(chunkX: number, chunkZ: number, size: number, height: number) {
    this.chunkX = chunkX;
    this.chunkZ = chunkZ;
    this.size = size;
    this.height = height;
    this.blocks = new Uint8Array(size * height * size);
  }

  private getIndex(x: number, y: number, z: number): number {
    return x + z * this.size + y * this.size * this.size;
  }

  getBlock(x: number, y: number, z: number): BlockType {
    if (x < 0 || x >= this.size || y < 0 || y >= this.height || z < 0 || z >= this.size) {
      return BlockType.AIR;
    }
    return this.blocks[this.getIndex(x, y, z)];
  }

  setBlock(x: number, y: number, z: number, type: BlockType): void {
    if (x < 0 || x >= this.size || y < 0 || y >= this.height || z < 0 || z >= this.size) {
      return;
    }
    this.blocks[this.getIndex(x, y, z)] = type;
  }

  generate(generator: IWorldGenerator): void {
    const worldOffsetX = this.chunkX * this.size;
    const worldOffsetZ = this.chunkZ * this.size;
    
    // Track min/max block heights for occlusion culling
    this.minBlockY = this.height;
    this.maxBlockY = 0;
    let hasBlocks = false;

    // Generate terrain
    for (let x = 0; x < this.size; x++) {
      for (let z = 0; z < this.size; z++) {
        for (let y = 0; y < this.height; y++) {
          const worldX = worldOffsetX + x;
          const worldZ = worldOffsetZ + z;
          const block = generator.getBlock(worldX, y, worldZ);
          this.setBlock(x, y, z, block);
          
          // Track height bounds for non-air blocks
          if (block !== BlockType.AIR) {
            hasBlocks = true;
            if (y < this.minBlockY) this.minBlockY = y;
            if (y > this.maxBlockY) this.maxBlockY = y;
          }
        }
      }
    }
    
    this.isEmpty = !hasBlocks;
    if (this.isEmpty) {
      this.minBlockY = 0;
      this.maxBlockY = 0;
    }

    // Generate trees
    for (let x = 2; x < this.size - 2; x++) {
      for (let z = 2; z < this.size - 2; z++) {
        const worldX = worldOffsetX + x;
        const worldZ = worldOffsetZ + z;

        if (generator.shouldPlaceTree && generator.shouldPlaceTree(worldX, worldZ)) {
          const terrainHeight = generator.getTerrainHeight(worldX, worldZ);
          if (terrainHeight > 32 && terrainHeight < this.height - 8) {
            this.placeTree(x, terrainHeight + 1, z);
            // Update max height for trees
            this.maxBlockY = Math.max(this.maxBlockY, terrainHeight + 8);
          }
        }
      }
    }
  }

  private placeTree(x: number, y: number, z: number): void {
    const trunkHeight = 4 + Math.floor(Math.random() * 3);

    // Place trunk
    for (let dy = 0; dy < trunkHeight; dy++) {
      this.setBlock(x, y + dy, z, BlockType.WOOD);
    }

    // Place leaves
    const leafStart = y + trunkHeight - 2;
    const leafEnd = y + trunkHeight + 1;

    for (let ly = leafStart; ly <= leafEnd; ly++) {
      const radius = ly === leafEnd ? 1 : 2;
      for (let lx = -radius; lx <= radius; lx++) {
        for (let lz = -radius; lz <= radius; lz++) {
          if (Math.abs(lx) === radius && Math.abs(lz) === radius) continue;
          const bx = x + lx;
          const bz = z + lz;
          if (bx >= 0 && bx < this.size && bz >= 0 && bz < this.size) {
            if (this.getBlock(bx, ly, bz) === BlockType.AIR) {
              this.setBlock(bx, ly, bz, BlockType.LEAVES);
            }
          }
        }
      }
    }
  }

  buildMesh(
    getNeighborBlock: (x: number, y: number, z: number) => BlockType,
    material: THREE.Material
  ): THREE.Mesh {
    const positions: number[] = [];
    const uvs: number[] = [];
    const normals: number[] = [];
    const indices: number[] = [];

    let vertexIndex = 0;

    const addFace = (
      x: number, y: number, z: number,
      face: 'top' | 'bottom' | 'front' | 'back' | 'left' | 'right',
      blockType: BlockType
    ) => {
      let normal: [number, number, number];
      let vertices: [number, number, number][];
      let faceType: 'top' | 'side' | 'bottom';
      
      // UV coordinates for this face from the atlas
      let faceUvs: [number, number][];

      // Vertices are defined counter-clockwise when looking at the face from outside
      switch (face) {
        case 'top':
          faceType = 'top';
          normal = [0, 1, 0];
          vertices = [
            [x, y + 1, z + 1],
            [x + 1, y + 1, z + 1],
            [x + 1, y + 1, z],
            [x, y + 1, z],
          ];
          faceUvs = [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ];
          break;
        case 'bottom':
          faceType = 'bottom';
          normal = [0, -1, 0];
          vertices = [
            [x, y, z],
            [x + 1, y, z],
            [x + 1, y, z + 1],
            [x, y, z + 1],
          ];
          faceUvs = [
            [0, 1],
            [1, 1],
            [1, 0],
            [0, 0],
          ];
          break;
        case 'front': // +Z face
          faceType = 'side';
          normal = [0, 0, 1];
          vertices = [
            [x, y, z + 1],
            [x + 1, y, z + 1],
            [x + 1, y + 1, z + 1],
            [x, y + 1, z + 1],
          ];
          faceUvs = [
            [1, 1],
            [0, 1],
            [0, 0],
            [1, 0],
          ];
          break;
        case 'back': // -Z face
          faceType = 'side';
          normal = [0, 0, -1];
          vertices = [
            [x + 1, y, z],
            [x, y, z],
            [x, y + 1, z],
            [x + 1, y + 1, z],
          ];
          faceUvs = [
            [1, 1],
            [0, 1],
            [0, 0],
            [1, 0],
          ];
          break;
        case 'left': // -X face
          faceType = 'side';
          normal = [-1, 0, 0];
          vertices = [
            [x, y, z],
            [x, y, z + 1],
            [x, y + 1, z + 1],
            [x, y + 1, z],
          ];
          faceUvs = [
            [1, 1],
            [0, 1],
            [0, 0],
            [1, 0],
          ];
          break;
        case 'right': // +X face
          faceType = 'side';
          normal = [1, 0, 0];
          vertices = [
            [x + 1, y, z + 1],
            [x + 1, y, z],
            [x + 1, y + 1, z],
            [x + 1, y + 1, z + 1],
          ];
          faceUvs = [
            [1, 1],
            [0, 1],
            [0, 0],
            [1, 0],
          ];
          break;
      }

      // Get texture coordinates from atlas
      const textureIndex = BLOCK_TEXTURES[blockType][faceType];
      const atlasU = textureIndex[1] / ATLAS_SIZE;
      const atlasV = 1 - (textureIndex[0] + 1) / ATLAS_SIZE;
      const uvSize = 1 / ATLAS_SIZE;

      for (let i = 0; i < vertices.length; i++) {
        const vertex = vertices[i];
        positions.push(vertex[0], vertex[1], vertex[2]);
        normals.push(normal[0], normal[1], normal[2]);
        
        // Map local UV to atlas position
        const u = atlasU + faceUvs[i][0] * uvSize;
        const v = atlasV + faceUvs[i][1] * uvSize;
        uvs.push(u, v);
      }

      // Two triangles: 0-1-2 and 0-2-3 (counter-clockwise)
      indices.push(
        vertexIndex, vertexIndex + 1, vertexIndex + 2,
        vertexIndex, vertexIndex + 2, vertexIndex + 3
      );
      vertexIndex += 4;
    };

    const worldOffsetX = this.chunkX * this.size;
    const worldOffsetZ = this.chunkZ * this.size;

    for (let x = 0; x < this.size; x++) {
      for (let y = 0; y < this.height; y++) {
        for (let z = 0; z < this.size; z++) {
          const block = this.getBlock(x, y, z);
          if (block === BlockType.AIR) continue;

          const isTransparent = BLOCK_TRANSPARENT[block];

          // Check each face
          const checkNeighbor = (nx: number, ny: number, nz: number) => {
            let neighborBlock: BlockType;
            if (nx >= 0 && nx < this.size && nz >= 0 && nz < this.size && ny >= 0 && ny < this.height) {
              neighborBlock = this.getBlock(nx, ny, nz);
            } else {
              neighborBlock = getNeighborBlock(worldOffsetX + nx, ny, worldOffsetZ + nz);
            }
            return BLOCK_TRANSPARENT[neighborBlock] && (!isTransparent || neighborBlock !== block);
          };

          if (checkNeighbor(x, y + 1, z)) addFace(x, y, z, 'top', block);
          if (checkNeighbor(x, y - 1, z)) addFace(x, y, z, 'bottom', block);
          if (checkNeighbor(x, y, z + 1)) addFace(x, y, z, 'front', block);
          if (checkNeighbor(x, y, z - 1)) addFace(x, y, z, 'back', block);
          if (checkNeighbor(x - 1, y, z)) addFace(x, y, z, 'left', block);
          if (checkNeighbor(x + 1, y, z)) addFace(x, y, z, 'right', block);
        }
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setIndex(indices);
    
    // Track face count for debugging
    this.faceCount = indices.length / 3;
    
    // Check if chunk is empty (no visible faces)
    if (this.faceCount === 0) {
      this.isEmpty = true;
      this.mesh = null;
      return null as any;
    }
    
    // Compute bounding box for frustum culling
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.position.set(worldOffsetX, 0, worldOffsetZ);
    
    // Enable frustum culling
    this.mesh.frustumCulled = true;
    
    // Store bounding box for occlusion testing
    this.boundingBox = new THREE.Box3();
    this.boundingBox.setFromObject(this.mesh);
    
    // Set render order based on distance (closer = higher priority)
    this.mesh.renderOrder = 0;

    return this.mesh;
  }

  dispose(): void {
    if (this.mesh) {
      this.mesh.geometry.dispose();
    }
  }
}
