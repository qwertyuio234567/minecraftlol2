/**
 * Perlin Noise Implementation with Precise Numerical Calculations
 * Based on Ken Perlin's improved noise algorithm (2002)
 */

export class PerlinNoise {
  private permutation: number[];
  private p: number[];

  constructor(seed: number = 0) {
    this.permutation = this.generatePermutation(seed);
    this.p = new Array(512);
    for (let i = 0; i < 512; i++) {
      this.p[i] = this.permutation[i & 255];
    }
  }

  private generatePermutation(seed: number): number[] {
    const perm: number[] = [];
    for (let i = 0; i < 256; i++) {
      perm[i] = i;
    }
    // Fisher-Yates shuffle with seeded random
    const seededRandom = this.createSeededRandom(seed);
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(seededRandom() * (i + 1));
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
    return perm;
  }

  private createSeededRandom(seed: number): () => number {
    return () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
  }

  // Fade function: 6t^5 - 15t^4 + 10t^3
  // This provides smooth interpolation with zero first and second derivatives at 0 and 1
  private fade(t: number): number {
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
  }

  // Linear interpolation
  private lerp(t: number, a: number, b: number): number {
    return a + t * (b - a);
  }

  // Gradient function using bit manipulation for efficiency
  // Returns dot product of gradient vector and distance vector
  private grad(hash: number, x: number, y: number, z: number): number {
    const h = hash & 15;
    // Convert 4 bits of hash to 12 gradient directions
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  // 2D gradient function
  private grad2D(hash: number, x: number, y: number): number {
    const h = hash & 7;
    const u = h < 4 ? x : y;
    const v = h < 4 ? y : x;
    return ((h & 1) !== 0 ? -u : u) + ((h & 2) !== 0 ? -2.0 * v : 2.0 * v);
  }

  // 3D Perlin Noise
  noise3D(x: number, y: number, z: number): number {
    // Find unit cube containing point
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;

    // Find relative position in cube
    x -= Math.floor(x);
    y -= Math.floor(y);
    z -= Math.floor(z);

    // Compute fade curves
    const u = this.fade(x);
    const v = this.fade(y);
    const w = this.fade(z);

    // Hash coordinates of 8 cube corners
    const A = this.p[X] + Y;
    const AA = this.p[A] + Z;
    const AB = this.p[A + 1] + Z;
    const B = this.p[X + 1] + Y;
    const BA = this.p[B] + Z;
    const BB = this.p[B + 1] + Z;

    // Blend results from 8 corners of cube
    const result = this.lerp(w,
      this.lerp(v,
        this.lerp(u,
          this.grad(this.p[AA], x, y, z),
          this.grad(this.p[BA], x - 1, y, z)
        ),
        this.lerp(u,
          this.grad(this.p[AB], x, y - 1, z),
          this.grad(this.p[BB], x - 1, y - 1, z)
        )
      ),
      this.lerp(v,
        this.lerp(u,
          this.grad(this.p[AA + 1], x, y, z - 1),
          this.grad(this.p[BA + 1], x - 1, y, z - 1)
        ),
        this.lerp(u,
          this.grad(this.p[AB + 1], x, y - 1, z - 1),
          this.grad(this.p[BB + 1], x - 1, y - 1, z - 1)
        )
      )
    );

    // Normalize to [0, 1]
    return (result + 1.0) / 2.0;
  }

  // 2D Perlin Noise (optimized for terrain generation)
  noise2D(x: number, y: number): number {
    // Find unit square containing point
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;

    // Find relative position in square
    x -= Math.floor(x);
    y -= Math.floor(y);

    // Compute fade curves
    const u = this.fade(x);
    const v = this.fade(y);

    // Hash coordinates of 4 square corners
    const A = this.p[X] + Y;
    const B = this.p[X + 1] + Y;

    // Blend results from 4 corners
    const result = this.lerp(v,
      this.lerp(u,
        this.grad2D(this.p[A], x, y),
        this.grad2D(this.p[B], x - 1, y)
      ),
      this.lerp(u,
        this.grad2D(this.p[A + 1], x, y - 1),
        this.grad2D(this.p[B + 1], x - 1, y - 1)
      )
    );

    // Normalize to [0, 1]
    return (result / 2.0 + 0.5);
  }

  // Fractal Brownian Motion - combines multiple octaves for more natural terrain
  fbm2D(x: number, y: number, octaves: number = 6, lacunarity: number = 2.0, persistence: number = 0.5): number {
    let total = 0;
    let frequency = 1.0;
    let amplitude = 1.0;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      total += this.noise2D(x * frequency, y * frequency) * amplitude;
      maxValue += amplitude;
      amplitude *= persistence;
      frequency *= lacunarity;
    }

    return total / maxValue;
  }

  // Ridged noise for mountain-like features
  ridgedNoise2D(x: number, y: number, octaves: number = 6): number {
    let total = 0;
    let frequency = 1.0;
    let amplitude = 1.0;
    let maxValue = 0;

    for (let i = 0; i < octaves; i++) {
      let noise = this.noise2D(x * frequency, y * frequency);
      // Invert and create ridges
      noise = 1.0 - Math.abs(noise * 2.0 - 1.0);
      noise = noise * noise; // Sharpen ridges
      total += noise * amplitude;
      maxValue += amplitude;
      amplitude *= 0.5;
      frequency *= 2.0;
    }

    return total / maxValue;
  }
}

// Create default noise instance
export const perlinNoise = new PerlinNoise(12345);
