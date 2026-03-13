import * as THREE from 'three';

// Create a canvas texture for mobs
function createMobTexture(
  width: number,
  height: number,
  drawFunction: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  
  drawFunction(ctx, width, height);
  
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.colorSpace = THREE.SRGBColorSpace;
  
  return texture;
}

// Generate noise variation
function varyColor(baseColor: string, amount: number = 20): string {
  const r = parseInt(baseColor.slice(1, 3), 16);
  const g = parseInt(baseColor.slice(3, 5), 16);
  const b = parseInt(baseColor.slice(5, 7), 16);
  
  const vary = () => Math.floor((Math.random() - 0.5) * amount);
  
  const nr = Math.max(0, Math.min(255, r + vary()));
  const ng = Math.max(0, Math.min(255, g + vary()));
  const nb = Math.max(0, Math.min(255, b + vary()));
  
  return `rgb(${nr},${ng},${nb})`;
}

// ============ PIG TEXTURES ============
export function createPigBodyTexture(): THREE.CanvasTexture {
  return createMobTexture(32, 32, (ctx, w, h) => {
    // Base pink color with variations
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = varyColor('#F4A4B0', 15);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    
    // Add some spots
    for (let i = 0; i < 5; i++) {
      const sx = Math.floor(Math.random() * w);
      const sy = Math.floor(Math.random() * h);
      ctx.fillStyle = '#E8949E';
      ctx.fillRect(sx, sy, 3, 3);
    }
  });
}

export function createPigFaceTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base pink
    ctx.fillStyle = '#F4A4B0';
    ctx.fillRect(0, 0, w, h);
    
    // Add texture
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.7) {
          ctx.fillStyle = varyColor('#F4A4B0', 10);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // Eyes (black with white highlight)
    ctx.fillStyle = '#000000';
    ctx.fillRect(3, 4, 3, 3);
    ctx.fillRect(10, 4, 3, 3);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(4, 5, 1, 1);
    ctx.fillRect(11, 5, 1, 1);
    
    // Snout area
    ctx.fillStyle = '#E88A96';
    ctx.fillRect(5, 9, 6, 5);
    
    // Nostrils
    ctx.fillStyle = '#333333';
    ctx.fillRect(6, 11, 2, 2);
    ctx.fillRect(10, 11, 2, 2);
  });
}

// ============ COW TEXTURES ============
export function createCowBodyTexture(): THREE.CanvasTexture {
  return createMobTexture(32, 32, (ctx, w, h) => {
    // Base dark brown
    ctx.fillStyle = '#4A3728';
    ctx.fillRect(0, 0, w, h);
    
    // Add texture variation
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.6) {
          ctx.fillStyle = varyColor('#4A3728', 15);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // White patches
    const patches = [
      { x: 2, y: 5, w: 8, h: 10 },
      { x: 18, y: 12, w: 10, h: 8 },
      { x: 8, y: 20, w: 12, h: 8 },
    ];
    
    for (const patch of patches) {
      for (let py = patch.y; py < patch.y + patch.h; py++) {
        for (let px = patch.x; px < patch.x + patch.w; px++) {
          if (px < w && py < h) {
            ctx.fillStyle = varyColor('#F5F5F5', 10);
            ctx.fillRect(px, py, 1, 1);
          }
        }
      }
    }
  });
}

export function createCowFaceTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base brown
    ctx.fillStyle = '#4A3728';
    ctx.fillRect(0, 0, w, h);
    
    // White patch on face
    ctx.fillStyle = '#F5F5F5';
    ctx.fillRect(4, 0, 8, 8);
    
    // Eyes
    ctx.fillStyle = '#000000';
    ctx.fillRect(2, 4, 3, 3);
    ctx.fillRect(11, 4, 3, 3);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(3, 5, 1, 1);
    ctx.fillRect(12, 5, 1, 1);
    
    // Nose/muzzle
    ctx.fillStyle = '#E8D4C4';
    ctx.fillRect(4, 10, 8, 6);
    
    // Nostrils
    ctx.fillStyle = '#333333';
    ctx.fillRect(5, 12, 2, 2);
    ctx.fillRect(9, 12, 2, 2);
  });
}

// ============ SHEEP TEXTURES ============
export function createSheepWoolTexture(): THREE.CanvasTexture {
  return createMobTexture(32, 32, (ctx, w, h) => {
    // Base wool color
    ctx.fillStyle = '#F5F5DC';
    ctx.fillRect(0, 0, w, h);
    
    // Fluffy wool texture
    for (let y = 0; y < h; y += 2) {
      for (let x = 0; x < w; x += 2) {
        const shade = Math.random() * 30;
        ctx.fillStyle = `rgb(${245 - shade}, ${245 - shade}, ${220 - shade})`;
        ctx.beginPath();
        ctx.arc(x + 1, y + 1, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    
    // Add some darker spots for depth
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = '#E0E0C0';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

export function createSheepFaceTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base skin color
    ctx.fillStyle = '#E8D4C4';
    ctx.fillRect(0, 0, w, h);
    
    // Add texture
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.8) {
          ctx.fillStyle = varyColor('#E8D4C4', 8);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // Eyes
    ctx.fillStyle = '#000000';
    ctx.fillRect(3, 5, 3, 3);
    ctx.fillRect(10, 5, 3, 3);
    
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(4, 6, 1, 1);
    ctx.fillRect(11, 6, 1, 1);
    
    // Nose
    ctx.fillStyle = '#555555';
    ctx.fillRect(6, 10, 4, 3);
  });
}

// ============ CHICKEN TEXTURES ============
export function createChickenBodyTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base white with feather texture
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const feather = Math.sin(x * 0.8) * Math.cos(y * 0.8) * 15;
        const base = 245 - Math.abs(feather);
        ctx.fillStyle = `rgb(${base}, ${base}, ${base})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });
}

export function createChickenFaceTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base white
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    
    // Eyes
    ctx.fillStyle = '#000000';
    ctx.fillRect(3, 5, 2, 2);
    ctx.fillRect(11, 5, 2, 2);
    
    // Orange beak
    ctx.fillStyle = '#FFA500';
    ctx.fillRect(6, 9, 4, 3);
    ctx.fillRect(7, 12, 2, 2);
    
    // Red comb on top
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(6, 0, 4, 4);
    ctx.fillRect(5, 2, 2, 2);
    ctx.fillRect(9, 2, 2, 2);
  });
}

// ============ ZOMBIE TEXTURES ============
export function createZombieHeadTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base green zombie skin
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = varyColor('#5A9A4A', 20);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    
    // Darker patches (decay)
    for (let i = 0; i < 5; i++) {
      const px = Math.floor(Math.random() * w);
      const py = Math.floor(Math.random() * h);
      ctx.fillStyle = '#3A6A2A';
      ctx.fillRect(px, py, 2, 2);
    }
    
    // Eyes (zombie eyes)
    ctx.fillStyle = '#000000';
    ctx.fillRect(3, 5, 4, 4);
    ctx.fillRect(9, 5, 4, 4);
    
    // Glowing pupils
    ctx.fillStyle = '#00FF00';
    ctx.fillRect(4, 6, 2, 2);
    ctx.fillRect(10, 6, 2, 2);
    
    // Mouth
    ctx.fillStyle = '#2A4A1A';
    ctx.fillRect(5, 11, 6, 3);
    
    // Teeth
    ctx.fillStyle = '#AAAAAA';
    ctx.fillRect(6, 11, 1, 2);
    ctx.fillRect(8, 11, 1, 2);
    ctx.fillRect(10, 11, 1, 2);
  });
}

export function createZombieBodyTexture(): THREE.CanvasTexture {
  return createMobTexture(32, 32, (ctx, w, h) => {
    // Torn shirt (cyan/teal like Minecraft)
    ctx.fillStyle = '#00AAAA';
    ctx.fillRect(0, 0, w, h);
    
    // Add wear and tear
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.7) {
          ctx.fillStyle = varyColor('#00AAAA', 25);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // Torn holes showing zombie skin
    const tears = [
      { x: 5, y: 15, w: 4, h: 6 },
      { x: 22, y: 8, w: 5, h: 5 },
      { x: 12, y: 25, w: 6, h: 4 },
    ];
    
    for (const tear of tears) {
      for (let ty = tear.y; ty < tear.y + tear.h; ty++) {
        for (let tx = tear.x; tx < tear.x + tear.w; tx++) {
          if (tx < w && ty < h && Math.random() > 0.3) {
            ctx.fillStyle = varyColor('#5A9A4A', 15);
            ctx.fillRect(tx, ty, 1, 1);
          }
        }
      }
    }
  });
}

export function createZombiePantsTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Dark blue pants
    ctx.fillStyle = '#2A2A6A';
    ctx.fillRect(0, 0, w, h);
    
    // Add wear
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.75) {
          ctx.fillStyle = varyColor('#2A2A6A', 20);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // Tears showing zombie leg
    ctx.fillStyle = '#5A9A4A';
    ctx.fillRect(2, 10, 3, 4);
    ctx.fillRect(10, 5, 4, 3);
  });
}

export function createZombieArmTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 32, (ctx, w, h) => {
    // Top half - shirt sleeve
    ctx.fillStyle = '#00AAAA';
    ctx.fillRect(0, 0, w, h / 2);
    
    // Bottom half - zombie arm
    for (let y = h / 2; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = varyColor('#5A9A4A', 15);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    
    // Add some detail
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.85) {
          ctx.fillStyle = '#3A6A2A';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  });
}

// ============ SKELETON TEXTURES ============
export function createSkeletonHeadTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Skull base
    ctx.fillStyle = '#E8E8E0';
    ctx.fillRect(0, 0, w, h);
    
    // Bone texture
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.7) {
          ctx.fillStyle = varyColor('#E8E8E0', 12);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // Eye sockets (black holes)
    ctx.fillStyle = '#000000';
    ctx.fillRect(2, 4, 5, 5);
    ctx.fillRect(9, 4, 5, 5);
    
    // Red glowing eyes
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(3, 5, 3, 3);
    ctx.fillRect(10, 5, 3, 3);
    
    ctx.fillStyle = '#FF6666';
    ctx.fillRect(4, 6, 1, 1);
    ctx.fillRect(11, 6, 1, 1);
    
    // Nose hole
    ctx.fillStyle = '#333333';
    ctx.fillRect(6, 9, 4, 3);
    ctx.fillStyle = '#000000';
    ctx.fillRect(7, 10, 2, 2);
    
    // Teeth
    ctx.fillStyle = '#CCCCCC';
    ctx.fillRect(3, 13, 2, 3);
    ctx.fillRect(6, 13, 2, 3);
    ctx.fillRect(9, 13, 2, 3);
    ctx.fillRect(12, 13, 2, 3);
    
    // Gaps between teeth
    ctx.fillStyle = '#333333';
    ctx.fillRect(5, 13, 1, 3);
    ctx.fillRect(8, 13, 1, 3);
    ctx.fillRect(11, 13, 1, 3);
  });
}

export function createSkeletonBoneTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Bone white
    ctx.fillStyle = '#E8E8E0';
    ctx.fillRect(0, 0, w, h);
    
    // Bone texture/cracks
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.8) {
          ctx.fillStyle = varyColor('#D8D8D0', 15);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // Some cracks
    ctx.strokeStyle = '#AAAAAA';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(3, 2);
    ctx.lineTo(5, 8);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(12, 5);
    ctx.lineTo(10, 12);
    ctx.stroke();
  });
}

export function createSkeletonRibTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Dark background (hollow)
    ctx.fillStyle = '#222222';
    ctx.fillRect(0, 0, w, h);
    
    // Ribs
    ctx.fillStyle = '#E8E8E0';
    for (let i = 0; i < 4; i++) {
      const y = 2 + i * 4;
      ctx.fillRect(1, y, 14, 2);
    }
    
    // Center spine
    ctx.fillRect(7, 0, 2, h);
  });
}

// ============ SPIDER TEXTURES ============
export function createSpiderBodyTexture(): THREE.CanvasTexture {
  return createMobTexture(32, 32, (ctx, w, h) => {
    // Dark brown/black spider body
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = varyColor('#2A2020', 15);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    
    // Add some hair/texture
    for (let i = 0; i < 30; i++) {
      const px = Math.floor(Math.random() * w);
      const py = Math.floor(Math.random() * h);
      ctx.fillStyle = '#1A1010';
      ctx.fillRect(px, py, 1, 2);
    }
    
    // Some lighter patches
    for (let i = 0; i < 10; i++) {
      const px = Math.floor(Math.random() * w);
      const py = Math.floor(Math.random() * h);
      ctx.fillStyle = '#3A3030';
      ctx.fillRect(px, py, 2, 2);
    }
  });
}

export function createSpiderFaceTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Dark base
    ctx.fillStyle = '#2A2020';
    ctx.fillRect(0, 0, w, h);
    
    // Add texture
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.7) {
          ctx.fillStyle = varyColor('#2A2020', 10);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // Multiple red eyes (Minecraft spider has 8 eyes in 2 rows)
    ctx.fillStyle = '#FF0000';
    // Top row - 4 small eyes
    ctx.fillRect(2, 3, 2, 2);
    ctx.fillRect(5, 2, 2, 2);
    ctx.fillRect(9, 2, 2, 2);
    ctx.fillRect(12, 3, 2, 2);
    
    // Bottom row - 4 eyes
    ctx.fillRect(2, 6, 2, 2);
    ctx.fillRect(5, 7, 2, 2);
    ctx.fillRect(9, 7, 2, 2);
    ctx.fillRect(12, 6, 2, 2);
    
    // Eye highlights
    ctx.fillStyle = '#FF6666';
    ctx.fillRect(2, 3, 1, 1);
    ctx.fillRect(5, 2, 1, 1);
    ctx.fillRect(9, 2, 1, 1);
    ctx.fillRect(12, 3, 1, 1);
    
    // Fangs
    ctx.fillStyle = '#111111';
    ctx.fillRect(5, 11, 2, 4);
    ctx.fillRect(9, 11, 2, 4);
    
    ctx.fillStyle = '#333333';
    ctx.fillRect(5, 11, 1, 3);
    ctx.fillRect(9, 11, 1, 3);
  });
}

export function createSpiderLegTexture(): THREE.CanvasTexture {
  return createMobTexture(8, 16, (ctx, w, h) => {
    // Dark leg
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = varyColor('#1A1010', 10);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    
    // Leg segments (joints)
    ctx.fillStyle = '#3A2020';
    ctx.fillRect(0, 4, w, 2);
    ctx.fillRect(0, 10, w, 2);
    
    // Hair texture
    for (let i = 0; i < 5; i++) {
      const px = Math.floor(Math.random() * w);
      const py = Math.floor(Math.random() * h);
      ctx.fillStyle = '#0A0808';
      ctx.fillRect(px, py, 1, 1);
    }
  });
}

// ============ WOLF TEXTURES ============
export function createWolfBodyTexture(): THREE.CanvasTexture {
  return createMobTexture(32, 32, (ctx, w, h) => {
    // Base gray fur
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const fur = Math.sin(x * 0.3) * Math.cos(y * 0.4) * 10;
        ctx.fillStyle = varyColor('#AAAAAA', 20);
        const r = 170 + fur + (Math.random() - 0.5) * 20;
        const g = 170 + fur + (Math.random() - 0.5) * 20;
        const b = 175 + fur + (Math.random() - 0.5) * 20;
        ctx.fillStyle = `rgb(${Math.floor(r)}, ${Math.floor(g)}, ${Math.floor(b)})`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    
    // Add darker streaks for fur texture
    for (let i = 0; i < 15; i++) {
      const fx = Math.floor(Math.random() * w);
      const fy = Math.floor(Math.random() * h);
      ctx.fillStyle = '#888888';
      ctx.fillRect(fx, fy, 1, 2);
    }
  });
}

export function createWolfFaceTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base gray
    ctx.fillStyle = '#AAAAAA';
    ctx.fillRect(0, 0, w, h);
    
    // Add fur texture
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.6) {
          ctx.fillStyle = varyColor('#AAAAAA', 15);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // White muzzle area
    ctx.fillStyle = '#E0E0E0';
    ctx.fillRect(4, 8, 8, 6);
    
    // Eyes (amber/yellow)
    ctx.fillStyle = '#000000';
    ctx.fillRect(3, 4, 3, 3);
    ctx.fillRect(10, 4, 3, 3);
    
    ctx.fillStyle = '#DDA520'; // Amber
    ctx.fillRect(4, 5, 2, 2);
    ctx.fillRect(11, 5, 2, 2);
    
    // White eye highlights
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(4, 5, 1, 1);
    ctx.fillRect(11, 5, 1, 1);
    
    // Nose
    ctx.fillStyle = '#222222';
    ctx.fillRect(6, 10, 4, 3);
    
    // Mouth
    ctx.fillStyle = '#333333';
    ctx.fillRect(7, 13, 2, 2);
  });
}

export function createWolfEarTexture(): THREE.CanvasTexture {
  return createMobTexture(8, 8, (ctx, w, h) => {
    // Gray outer
    ctx.fillStyle = '#999999';
    ctx.fillRect(0, 0, w, h);
    
    // Pink inner ear
    ctx.fillStyle = '#DDAAAA';
    ctx.fillRect(2, 2, 4, 4);
  });
}

export function createWolfTailTexture(): THREE.CanvasTexture {
  return createMobTexture(8, 16, (ctx, w, h) => {
    // Base gray
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        ctx.fillStyle = varyColor('#AAAAAA', 15);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    
    // White tip
    ctx.fillStyle = '#E8E8E8';
    ctx.fillRect(2, h - 4, 4, 4);
  });
}

export function createAngryWolfFaceTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base gray
    ctx.fillStyle = '#999999'; // Slightly darker when angry
    ctx.fillRect(0, 0, w, h);
    
    // Add fur texture
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.6) {
          ctx.fillStyle = varyColor('#999999', 15);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // White muzzle area
    ctx.fillStyle = '#D0D0D0';
    ctx.fillRect(4, 8, 8, 6);
    
    // Angry eyes (red)
    ctx.fillStyle = '#000000';
    ctx.fillRect(2, 3, 4, 4);
    ctx.fillRect(10, 3, 4, 4);
    
    ctx.fillStyle = '#FF0000'; // Red when angry
    ctx.fillRect(3, 4, 3, 3);
    ctx.fillRect(11, 4, 3, 3);
    
    // Eyebrows (angry)
    ctx.fillStyle = '#333333';
    ctx.fillRect(2, 2, 4, 1);
    ctx.fillRect(10, 2, 4, 1);
    
    // Nose
    ctx.fillStyle = '#222222';
    ctx.fillRect(6, 10, 4, 3);
    
    // Snarling mouth showing teeth
    ctx.fillStyle = '#222222';
    ctx.fillRect(4, 13, 8, 3);
    
    ctx.fillStyle = '#FFFFFF'; // Teeth
    ctx.fillRect(5, 13, 2, 2);
    ctx.fillRect(9, 13, 2, 2);
  });
}

// Tamed wolf has hearts in eyes and happy expression
export function createTamedWolfFaceTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base gray
    ctx.fillStyle = '#BBBBBB'; // Slightly lighter when happy
    ctx.fillRect(0, 0, w, h);
    
    // Add fur texture
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (Math.random() > 0.6) {
          ctx.fillStyle = varyColor('#BBBBBB', 15);
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
    
    // White muzzle area
    ctx.fillStyle = '#E8E8E8';
    ctx.fillRect(4, 8, 8, 6);
    
    // Happy eyes (closed, curved)
    ctx.fillStyle = '#000000';
    // Left eye - curved happy
    ctx.fillRect(2, 5, 4, 1);
    ctx.fillRect(3, 4, 2, 1);
    // Right eye - curved happy
    ctx.fillRect(10, 5, 4, 1);
    ctx.fillRect(11, 4, 2, 1);
    
    // Nose
    ctx.fillStyle = '#222222';
    ctx.fillRect(6, 10, 4, 3);
    
    // Happy tongue sticking out
    ctx.fillStyle = '#FF6B6B';
    ctx.fillRect(6, 13, 4, 3);
    ctx.fillRect(7, 14, 2, 2);
  });
}

// ============ CREEPER TEXTURES ============
export function createCreeperFaceTexture(): THREE.CanvasTexture {
  return createMobTexture(16, 16, (ctx, w, h) => {
    // Base green with mottled texture
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const noise = Math.sin(x * 0.5) * Math.cos(y * 0.5) * 20;
        const g = Math.floor(200 + noise);
        ctx.fillStyle = `rgb(0, ${g}, 0)`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    
    // Add darker spots
    for (let i = 0; i < 10; i++) {
      const px = Math.floor(Math.random() * w);
      const py = Math.floor(Math.random() * h);
      ctx.fillStyle = '#006600';
      ctx.fillRect(px, py, 2, 2);
    }
    
    // Iconic creeper face
    // Eyes
    ctx.fillStyle = '#000000';
    ctx.fillRect(2, 3, 4, 4);
    ctx.fillRect(10, 3, 4, 4);
    
    // Mouth - the iconic sad creeper face
    ctx.fillRect(6, 8, 4, 2);
    ctx.fillRect(5, 10, 2, 4);
    ctx.fillRect(9, 10, 2, 4);
    ctx.fillRect(4, 14, 3, 2);
    ctx.fillRect(9, 14, 3, 2);
  });
}

export function createCreeperBodyTexture(): THREE.CanvasTexture {
  return createMobTexture(32, 32, (ctx, w, h) => {
    // Base green with mottled pattern
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const noise = Math.sin(x * 0.4 + y * 0.3) * Math.cos(y * 0.4 - x * 0.2) * 25;
        const g = Math.floor(180 + noise);
        ctx.fillStyle = `rgb(0, ${g}, 0)`;
        ctx.fillRect(x, y, 1, 1);
      }
    }
    
    // Darker patches
    for (let i = 0; i < 15; i++) {
      const px = Math.floor(Math.random() * w);
      const py = Math.floor(Math.random() * h);
      const size = 2 + Math.floor(Math.random() * 3);
      ctx.fillStyle = '#005500';
      ctx.fillRect(px, py, size, size);
    }
    
    // Even darker spots
    for (let i = 0; i < 8; i++) {
      const px = Math.floor(Math.random() * w);
      const py = Math.floor(Math.random() * h);
      ctx.fillStyle = '#003300';
      ctx.fillRect(px, py, 2, 2);
    }
  });
}

// ============ TEXTURE CACHE ============
interface MobTextures {
  pig: { body: THREE.Material; face: THREE.Material; snout: THREE.Material };
  cow: { body: THREE.Material; face: THREE.Material; horn: THREE.Material; white: THREE.Material };
  sheep: { wool: THREE.Material; face: THREE.Material; skin: THREE.Material };
  chicken: { body: THREE.Material; face: THREE.Material; beak: THREE.Material; comb: THREE.Material };
  wolf: { body: THREE.Material; face: THREE.Material; ear: THREE.Material; tail: THREE.Material; angryFace: THREE.Material; tamedFace: THREE.Material };
  zombie: { head: THREE.Material; body: THREE.Material; pants: THREE.Material; arm: THREE.Material };
  skeleton: { head: THREE.Material; bone: THREE.Material; rib: THREE.Material; dark: THREE.Material; bow: THREE.Material };
  creeper: { face: THREE.Material; body: THREE.Material };
  spider: { body: THREE.Material; face: THREE.Material; leg: THREE.Material };
}

let cachedTextures: MobTextures | null = null;

export function getMobTextures(): MobTextures {
  if (cachedTextures) return cachedTextures;
  
  cachedTextures = {
    pig: {
      body: new THREE.MeshLambertMaterial({ map: createPigBodyTexture() }),
      face: new THREE.MeshLambertMaterial({ map: createPigFaceTexture() }),
      snout: new THREE.MeshLambertMaterial({ color: 0xE88A96 }),
    },
    cow: {
      body: new THREE.MeshLambertMaterial({ map: createCowBodyTexture() }),
      face: new THREE.MeshLambertMaterial({ map: createCowFaceTexture() }),
      horn: new THREE.MeshLambertMaterial({ color: 0xCCCCAA }),
      white: new THREE.MeshLambertMaterial({ color: 0xFFFFFF }),
    },
    sheep: {
      wool: new THREE.MeshLambertMaterial({ map: createSheepWoolTexture() }),
      face: new THREE.MeshLambertMaterial({ map: createSheepFaceTexture() }),
      skin: new THREE.MeshLambertMaterial({ color: 0xE8D4C4 }),
    },
    chicken: {
      body: new THREE.MeshLambertMaterial({ map: createChickenBodyTexture() }),
      face: new THREE.MeshLambertMaterial({ map: createChickenFaceTexture() }),
      beak: new THREE.MeshLambertMaterial({ color: 0xFFA500 }),
      comb: new THREE.MeshLambertMaterial({ color: 0xFF0000 }),
    },
    wolf: {
      body: new THREE.MeshLambertMaterial({ map: createWolfBodyTexture() }),
      face: new THREE.MeshLambertMaterial({ map: createWolfFaceTexture() }),
      ear: new THREE.MeshLambertMaterial({ map: createWolfEarTexture() }),
      tail: new THREE.MeshLambertMaterial({ map: createWolfTailTexture() }),
      angryFace: new THREE.MeshLambertMaterial({ map: createAngryWolfFaceTexture() }),
      tamedFace: new THREE.MeshLambertMaterial({ map: createTamedWolfFaceTexture() }),
    },
    zombie: {
      head: new THREE.MeshLambertMaterial({ map: createZombieHeadTexture() }),
      body: new THREE.MeshLambertMaterial({ map: createZombieBodyTexture() }),
      pants: new THREE.MeshLambertMaterial({ map: createZombiePantsTexture() }),
      arm: new THREE.MeshLambertMaterial({ map: createZombieArmTexture() }),
    },
    skeleton: {
      head: new THREE.MeshLambertMaterial({ map: createSkeletonHeadTexture() }),
      bone: new THREE.MeshLambertMaterial({ map: createSkeletonBoneTexture() }),
      rib: new THREE.MeshLambertMaterial({ map: createSkeletonRibTexture() }),
      dark: new THREE.MeshLambertMaterial({ color: 0x222222 }),
      bow: new THREE.MeshLambertMaterial({ color: 0x8B4513 }),
    },
    creeper: {
      face: new THREE.MeshLambertMaterial({ map: createCreeperFaceTexture() }),
      body: new THREE.MeshLambertMaterial({ map: createCreeperBodyTexture() }),
    },
    spider: {
      body: new THREE.MeshLambertMaterial({ map: createSpiderBodyTexture() }),
      face: new THREE.MeshLambertMaterial({ map: createSpiderFaceTexture() }),
      leg: new THREE.MeshLambertMaterial({ map: createSpiderLegTexture() }),
    },
  };
  
  return cachedTextures;
}
