import * as THREE from 'three';
import { BlockType } from './blocks';

const TEXTURE_SIZE = 16;
const ATLAS_SIZE = 16; // 16x16 grid of textures

// Texture indices in the atlas (row, col)
export interface TextureIndex {
  top: [number, number];
  side: [number, number];
  bottom: [number, number];
}

export const BLOCK_TEXTURES: Record<BlockType, TextureIndex> = {
  [BlockType.AIR]: { top: [0, 0], side: [0, 0], bottom: [0, 0] },
  [BlockType.GRASS]: { top: [0, 0], side: [0, 1], bottom: [0, 2] },
  [BlockType.DIRT]: { top: [0, 2], side: [0, 2], bottom: [0, 2] },
  [BlockType.STONE]: { top: [0, 3], side: [0, 3], bottom: [0, 3] },
  [BlockType.SAND]: { top: [0, 4], side: [0, 4], bottom: [0, 4] },
  [BlockType.WATER]: { top: [0, 5], side: [0, 5], bottom: [0, 5] },
  [BlockType.WOOD]: { top: [0, 6], side: [0, 7], bottom: [0, 6] },
  [BlockType.LEAVES]: { top: [0, 8], side: [0, 8], bottom: [0, 8] },
  [BlockType.SNOW]: { top: [0, 9], side: [0, 10], bottom: [0, 2] },
  [BlockType.BEDROCK]: { top: [0, 11], side: [0, 11], bottom: [0, 11] },
  [BlockType.COAL_ORE]: { top: [0, 12], side: [0, 12], bottom: [0, 12] },
  [BlockType.IRON_ORE]: { top: [0, 13], side: [0, 13], bottom: [0, 13] },
  [BlockType.GOLD_ORE]: { top: [0, 14], side: [0, 14], bottom: [0, 14] },
  [BlockType.DIAMOND_ORE]: { top: [0, 15], side: [0, 15], bottom: [0, 15] },
  // New blocks - row 1
  [BlockType.LAVA]: { top: [1, 0], side: [1, 0], bottom: [1, 0] },
  [BlockType.NETHERRACK]: { top: [1, 1], side: [1, 1], bottom: [1, 1] },
  [BlockType.NETHER_BRICK]: { top: [1, 2], side: [1, 2], bottom: [1, 2] },
  [BlockType.SOUL_SAND]: { top: [1, 3], side: [1, 3], bottom: [1, 3] },
  [BlockType.GLOWSTONE]: { top: [1, 4], side: [1, 4], bottom: [1, 4] },
  [BlockType.OBSIDIAN]: { top: [1, 5], side: [1, 5], bottom: [1, 5] },
  [BlockType.NETHER_PORTAL]: { top: [1, 6], side: [1, 6], bottom: [1, 6] },
  [BlockType.NETHER_QUARTZ_ORE]: { top: [1, 7], side: [1, 7], bottom: [1, 7] },
};

// Seeded random for consistent textures
function seededRandom(seed: number): () => number {
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

function drawPixel(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, g: number, b: number, a: number = 255) {
  ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
  ctx.fillRect(x, y, 1, 1);
}

function varyColor(base: [number, number, number], variance: number, rand: () => number): [number, number, number] {
  return [
    Math.max(0, Math.min(255, base[0] + (rand() - 0.5) * variance)),
    Math.max(0, Math.min(255, base[1] + (rand() - 0.5) * variance)),
    Math.max(0, Math.min(255, base[2] + (rand() - 0.5) * variance)),
  ];
}

function fillWithNoise(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  baseColor: [number, number, number],
  variance: number,
  seed: number
) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const [r, g, b] = varyColor(baseColor, variance, rand);
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
}

function drawOreTexture(
  ctx: CanvasRenderingContext2D,
  x: number, y: number,
  oreColor: [number, number, number],
  seed: number,
  baseColor: [number, number, number] = [128, 128, 128]
) {
  // Stone base
  fillWithNoise(ctx, x, y, baseColor, 30, seed);
  
  // Ore spots
  const rand = seededRandom(seed + 1000);
  const oreSpots = 6 + Math.floor(rand() * 4);
  
  for (let i = 0; i < oreSpots; i++) {
    const ox = Math.floor(rand() * 14) + 1;
    const oy = Math.floor(rand() * 14) + 1;
    const [r, g, b] = varyColor(oreColor, 20, rand);
    drawPixel(ctx, x + ox, y + oy, r, g, b);
    
    // Sometimes make clusters
    if (rand() > 0.5) {
      const dx = Math.floor(rand() * 3) - 1;
      const dy = Math.floor(rand() * 3) - 1;
      if (ox + dx > 0 && ox + dx < 15 && oy + dy > 0 && oy + dy < 15) {
        drawPixel(ctx, x + ox + dx, y + oy + dy, r, g, b);
      }
    }
  }
}

function drawGrassTop(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const baseGreen: [number, number, number] = [89, 168, 60];
      const darkGreen: [number, number, number] = [65, 140, 40];
      const base = rand() > 0.3 ? baseGreen : darkGreen;
      const [r, g, b] = varyColor(base, 15, rand);
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
}

function drawGrassSide(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  
  // Dirt base
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const isDirt = py > 3 || (py > 1 && rand() > 0.5);
      if (isDirt) {
        const [r, g, b] = varyColor([134, 96, 67], 20, rand);
        drawPixel(ctx, x + px, y + py, r, g, b);
      } else {
        const [r, g, b] = varyColor([89, 168, 60], 15, rand);
        drawPixel(ctx, x + px, y + py, r, g, b);
      }
    }
  }
}

function drawDirt(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const base: [number, number, number] = rand() > 0.2 ? [134, 96, 67] : [100, 70, 45];
      const [r, g, b] = varyColor(base, 20, rand);
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
}

function drawStone(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const shade = rand() > 0.3 ? 128 : (rand() > 0.5 ? 110 : 140);
      const [r, g, b] = varyColor([shade, shade, shade], 15, rand);
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
}

function drawSand(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const [r, g, b] = varyColor([219, 198, 123], 25, rand);
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
}

function drawWater(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const wave = Math.sin(px * 0.5 + py * 0.3) * 15;
      const [r, g, b] = varyColor([59, 139, 219], 10, rand);
      drawPixel(ctx, x + px, y + py, r + wave, g + wave, b + wave, 200);
    }
  }
}

function drawWoodTop(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  const cx = TEXTURE_SIZE / 2;
  const cy = TEXTURE_SIZE / 2;
  
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const dist = Math.sqrt((px - cx) ** 2 + (py - cy) ** 2);
      const ring = Math.floor(dist / 2) % 2;
      const base: [number, number, number] = ring === 0 ? [180, 144, 90] : [139, 105, 20];
      
      // Outer bark
      if (dist > 6) {
        const [r, g, b] = varyColor([107, 77, 10], 15, rand);
        drawPixel(ctx, x + px, y + py, r, g, b);
      } else {
        const [r, g, b] = varyColor(base, 15, rand);
        drawPixel(ctx, x + px, y + py, r, g, b);
      }
    }
  }
}

function drawWoodSide(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const stripe = Math.floor(px / 3) % 2;
      const base: [number, number, number] = stripe === 0 ? [139, 105, 20] : [107, 77, 10];
      const [r, g, b] = varyColor(base, 15, rand);
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
}

function drawLeaves(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const isHole = rand() > 0.85;
      if (isHole) {
        drawPixel(ctx, x + px, y + py, 0, 0, 0, 0);
      } else {
        const base: [number, number, number] = rand() > 0.5 ? [45, 122, 45] : [60, 150, 60];
        const [r, g, b] = varyColor(base, 20, rand);
        drawPixel(ctx, x + px, y + py, r, g, b, 240);
      }
    }
  }
}

function drawSnowTop(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const sparkle = rand() > 0.95 ? 20 : 0;
      const [r, g, b] = varyColor([250 + sparkle, 250 + sparkle, 255], 8, rand);
      drawPixel(ctx, x + px, y + py, Math.min(255, r), Math.min(255, g), Math.min(255, b));
    }
  }
}

function drawSnowSide(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const isSnow = py < 4 || (py < 6 && rand() > 0.5);
      if (isSnow) {
        const [r, g, b] = varyColor([250, 250, 255], 8, rand);
        drawPixel(ctx, x + px, y + py, r, g, b);
      } else {
        const [r, g, b] = varyColor([134, 96, 67], 20, rand);
        drawPixel(ctx, x + px, y + py, r, g, b);
      }
    }
  }
}

function drawBedrock(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      const shade = 20 + Math.floor(rand() * 40);
      drawPixel(ctx, x + px, y + py, shade, shade, shade);
    }
  }
}

// ========== NEW NETHER BLOCK TEXTURES ==========

function drawLava(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      // Animated lava effect with layers of orange/red/yellow
      const wave1 = Math.sin(px * 0.4 + py * 0.3) * 30;
      const wave2 = Math.cos(px * 0.3 - py * 0.4) * 20;
      const brightness = wave1 + wave2 + rand() * 20;
      
      const r = Math.min(255, Math.max(180, 255 + brightness * 0.5));
      const g = Math.min(180, Math.max(50, 100 + brightness));
      const b = Math.max(0, 20 + brightness * 0.3);
      
      drawPixel(ctx, x + px, y + py, r, g, b, 230);
    }
  }
  
  // Add bright spots (hot spots)
  for (let i = 0; i < 8; i++) {
    const hx = Math.floor(rand() * 14) + 1;
    const hy = Math.floor(rand() * 14) + 1;
    drawPixel(ctx, x + hx, y + hy, 255, 255, 100, 255);
    drawPixel(ctx, x + hx + 1, y + hy, 255, 200, 50, 255);
  }
}

function drawNetherrack(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      // Dark red with variation
      const base: [number, number, number] = rand() > 0.4 ? [107, 32, 32] : [80, 25, 25];
      const [r, g, b] = varyColor(base, 20, rand);
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
  
  // Add darker cracks
  for (let i = 0; i < 6; i++) {
    const cx = Math.floor(rand() * 14) + 1;
    const cy = Math.floor(rand() * 14) + 1;
    drawPixel(ctx, x + cx, y + cy, 40, 15, 15);
    drawPixel(ctx, x + cx + 1, y + cy, 50, 20, 20);
  }
}

function drawNetherBrick(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  
  // Dark brick base
  ctx.fillStyle = '#2d1515';
  ctx.fillRect(x, y, TEXTURE_SIZE, TEXTURE_SIZE);
  
  // Brick pattern
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const bx = col * 4 + (row % 2) * 2;
      const by = row * 4;
      
      // Brick color with variation
      const shade = 45 + Math.floor(rand() * 20);
      ctx.fillStyle = `rgb(${shade}, ${Math.floor(shade * 0.4)}, ${Math.floor(shade * 0.4)})`;
      ctx.fillRect(x + (bx % 16), y + by, 3, 3);
    }
  }
  
  // Mortar lines (darker)
  ctx.fillStyle = '#1a0a0a';
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(x, y + i * 4, TEXTURE_SIZE, 1);
  }
}

function drawSoulSand(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      // Brown-gray sand
      const base: [number, number, number] = [74, 60, 49];
      const [r, g, b] = varyColor(base, 15, rand);
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
  
  // Add "faces" - dark spots that look like screaming faces
  for (let i = 0; i < 3; i++) {
    const fx = 2 + Math.floor(rand() * 10);
    const fy = 2 + Math.floor(rand() * 10);
    // Eyes
    drawPixel(ctx, x + fx, y + fy, 30, 20, 15);
    drawPixel(ctx, x + fx + 2, y + fy, 30, 20, 15);
    // Mouth
    drawPixel(ctx, x + fx + 1, y + fy + 2, 25, 15, 10);
  }
}

function drawGlowstone(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      // Warm glowing yellow-orange
      const glow = Math.sin(px * 0.5) * Math.cos(py * 0.5) * 20;
      const r = Math.min(255, 220 + glow + rand() * 20);
      const g = Math.min(255, 180 + glow + rand() * 15);
      const b = Math.max(50, 80 + rand() * 30);
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
  
  // Add bright crystal spots
  for (let i = 0; i < 10; i++) {
    const gx = Math.floor(rand() * 14) + 1;
    const gy = Math.floor(rand() * 14) + 1;
    drawPixel(ctx, x + gx, y + gy, 255, 255, 200);
  }
}

function drawObsidian(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      // Very dark purple-black
      const purpleShift = (Math.sin(px * 0.3 + py * 0.2) + 1) * 10;
      const r = 15 + Math.floor(rand() * 10) + purpleShift;
      const g = 10 + Math.floor(rand() * 8);
      const b = 24 + Math.floor(rand() * 15) + purpleShift;
      drawPixel(ctx, x + px, y + py, r, g, b);
    }
  }
  
  // Add subtle purple highlights
  for (let i = 0; i < 5; i++) {
    const ox = Math.floor(rand() * 14) + 1;
    const oy = Math.floor(rand() * 14) + 1;
    drawPixel(ctx, x + ox, y + oy, 40, 20, 60);
  }
}

function drawNetherPortal(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  const rand = seededRandom(seed);
  for (let py = 0; py < TEXTURE_SIZE; py++) {
    for (let px = 0; px < TEXTURE_SIZE; px++) {
      // Swirling purple portal effect
      const wave = Math.sin(px * 0.5 + py * 0.7) * 40;
      const spiral = Math.cos(px * 0.3 - py * 0.5) * 30;
      
      const r = Math.min(200, Math.max(80, 139 + wave * 0.5));
      const g = Math.max(0, 20 + spiral * 0.3);
      const b = Math.min(255, Math.max(150, 255 + wave));
      
      drawPixel(ctx, x + px, y + py, r, g, b, 180);
    }
  }
  
  // Add bright purple streaks
  for (let i = 0; i < 6; i++) {
    const px = Math.floor(rand() * 14) + 1;
    const py = Math.floor(rand() * 14) + 1;
    drawPixel(ctx, x + px, y + py, 200, 100, 255, 220);
  }
}

function drawNetherQuartzOre(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number) {
  // Netherrack base with quartz spots
  drawOreTexture(ctx, x, y, [232, 221, 208], seed, [107, 32, 32]);
}

export function createTextureAtlas(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_SIZE * TEXTURE_SIZE;
  canvas.height = ATLAS_SIZE * TEXTURE_SIZE;
  const ctx = canvas.getContext('2d')!;
  
  // Clear with transparent
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  // Draw each texture
  const textures = BLOCK_TEXTURES;
  
  // Row 0 - Original blocks
  // Grass top (0, 0)
  drawGrassTop(ctx, textures[BlockType.GRASS].top[1] * TEXTURE_SIZE, textures[BlockType.GRASS].top[0] * TEXTURE_SIZE, 1);
  
  // Grass side (0, 1)
  drawGrassSide(ctx, textures[BlockType.GRASS].side[1] * TEXTURE_SIZE, textures[BlockType.GRASS].side[0] * TEXTURE_SIZE, 2);
  
  // Dirt (0, 2)
  drawDirt(ctx, textures[BlockType.DIRT].top[1] * TEXTURE_SIZE, textures[BlockType.DIRT].top[0] * TEXTURE_SIZE, 3);
  
  // Stone (0, 3)
  drawStone(ctx, textures[BlockType.STONE].top[1] * TEXTURE_SIZE, textures[BlockType.STONE].top[0] * TEXTURE_SIZE, 4);
  
  // Sand (0, 4)
  drawSand(ctx, textures[BlockType.SAND].top[1] * TEXTURE_SIZE, textures[BlockType.SAND].top[0] * TEXTURE_SIZE, 5);
  
  // Water (0, 5)
  drawWater(ctx, textures[BlockType.WATER].top[1] * TEXTURE_SIZE, textures[BlockType.WATER].top[0] * TEXTURE_SIZE, 6);
  
  // Wood top (0, 6)
  drawWoodTop(ctx, textures[BlockType.WOOD].top[1] * TEXTURE_SIZE, textures[BlockType.WOOD].top[0] * TEXTURE_SIZE, 7);
  
  // Wood side (0, 7)
  drawWoodSide(ctx, textures[BlockType.WOOD].side[1] * TEXTURE_SIZE, textures[BlockType.WOOD].side[0] * TEXTURE_SIZE, 8);
  
  // Leaves (0, 8)
  drawLeaves(ctx, textures[BlockType.LEAVES].top[1] * TEXTURE_SIZE, textures[BlockType.LEAVES].top[0] * TEXTURE_SIZE, 9);
  
  // Snow top (0, 9)
  drawSnowTop(ctx, textures[BlockType.SNOW].top[1] * TEXTURE_SIZE, textures[BlockType.SNOW].top[0] * TEXTURE_SIZE, 10);
  
  // Snow side (0, 10)
  drawSnowSide(ctx, textures[BlockType.SNOW].side[1] * TEXTURE_SIZE, textures[BlockType.SNOW].side[0] * TEXTURE_SIZE, 11);
  
  // Bedrock (0, 11)
  drawBedrock(ctx, textures[BlockType.BEDROCK].top[1] * TEXTURE_SIZE, textures[BlockType.BEDROCK].top[0] * TEXTURE_SIZE, 12);
  
  // Coal ore (0, 12)
  drawOreTexture(ctx, textures[BlockType.COAL_ORE].top[1] * TEXTURE_SIZE, textures[BlockType.COAL_ORE].top[0] * TEXTURE_SIZE, [40, 40, 40], 13);
  
  // Iron ore (0, 13)
  drawOreTexture(ctx, textures[BlockType.IRON_ORE].top[1] * TEXTURE_SIZE, textures[BlockType.IRON_ORE].top[0] * TEXTURE_SIZE, [216, 175, 147], 14);
  
  // Gold ore (0, 14)
  drawOreTexture(ctx, textures[BlockType.GOLD_ORE].top[1] * TEXTURE_SIZE, textures[BlockType.GOLD_ORE].top[0] * TEXTURE_SIZE, [252, 238, 75], 15);
  
  // Diamond ore (0, 15)
  drawOreTexture(ctx, textures[BlockType.DIAMOND_ORE].top[1] * TEXTURE_SIZE, textures[BlockType.DIAMOND_ORE].top[0] * TEXTURE_SIZE, [74, 237, 217], 16);
  
  // Row 1 - New Nether blocks
  // Lava (1, 0)
  drawLava(ctx, textures[BlockType.LAVA].top[1] * TEXTURE_SIZE, textures[BlockType.LAVA].top[0] * TEXTURE_SIZE, 17);
  
  // Netherrack (1, 1)
  drawNetherrack(ctx, textures[BlockType.NETHERRACK].top[1] * TEXTURE_SIZE, textures[BlockType.NETHERRACK].top[0] * TEXTURE_SIZE, 18);
  
  // Nether Brick (1, 2)
  drawNetherBrick(ctx, textures[BlockType.NETHER_BRICK].top[1] * TEXTURE_SIZE, textures[BlockType.NETHER_BRICK].top[0] * TEXTURE_SIZE, 19);
  
  // Soul Sand (1, 3)
  drawSoulSand(ctx, textures[BlockType.SOUL_SAND].top[1] * TEXTURE_SIZE, textures[BlockType.SOUL_SAND].top[0] * TEXTURE_SIZE, 20);
  
  // Glowstone (1, 4)
  drawGlowstone(ctx, textures[BlockType.GLOWSTONE].top[1] * TEXTURE_SIZE, textures[BlockType.GLOWSTONE].top[0] * TEXTURE_SIZE, 21);
  
  // Obsidian (1, 5)
  drawObsidian(ctx, textures[BlockType.OBSIDIAN].top[1] * TEXTURE_SIZE, textures[BlockType.OBSIDIAN].top[0] * TEXTURE_SIZE, 22);
  
  // Nether Portal (1, 6)
  drawNetherPortal(ctx, textures[BlockType.NETHER_PORTAL].top[1] * TEXTURE_SIZE, textures[BlockType.NETHER_PORTAL].top[0] * TEXTURE_SIZE, 23);
  
  // Nether Quartz Ore (1, 7)
  drawNetherQuartzOre(ctx, textures[BlockType.NETHER_QUARTZ_ORE].top[1] * TEXTURE_SIZE, textures[BlockType.NETHER_QUARTZ_ORE].top[0] * TEXTURE_SIZE, 24);
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  
  return texture;
}

export function getUVsForFace(blockType: BlockType, face: 'top' | 'side' | 'bottom'): [number, number, number, number] {
  const textureIndex = BLOCK_TEXTURES[blockType][face];
  const u = textureIndex[1] / ATLAS_SIZE;
  const v = 1 - (textureIndex[0] + 1) / ATLAS_SIZE;
  const uSize = 1 / ATLAS_SIZE;
  const vSize = 1 / ATLAS_SIZE;
  
  return [u, v, uSize, vSize];
}
