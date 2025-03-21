import { config } from './config.js';

// FastNoise implementation (Simplex noise optimized for terrain generation)
class FastNoise {
  constructor(seed = Math.random() * 1000) {
    this.seed = seed;
    this.perm = new Uint8Array(512);
    this.grad3 = [
      [1,1,0],[-1,1,0],[1,-1,0],[-1,-1,0],
      [1,0,1],[-1,0,1],[1,0,-1],[-1,0,-1],
      [0,1,1],[0,-1,1],[0,1,-1],[0,-1,-1]
    ];
    
    // Initialize the permutation table
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      p[i] = i;
    }
    
    // Fisher-Yates shuffle
    let n = 256;
    let j, tmp;
    
    // Use deterministic seed
    let random = this.xorshift(seed);
    
    while (n > 0) {
      j = Math.floor(random() * n--);
      tmp = p[n];
      p[n] = p[j];
      p[j] = tmp;
    }
    
    // Copy to perm array
    for (let i = 0; i < 512; i++) {
      this.perm[i] = p[i & 255];
    }
  }
  
  // XORShift for random number generation with seed
  xorshift(seed) {
    let x = seed || 123456789;
    return function() {
      x ^= x << 13;
      x ^= x >> 17;
      x ^= x << 5;
      return (x < 0 ? ~x + 1 : x) % 1000 / 1000;
    };
  }
  
  // Fast 2D simplex noise
  noise2D(x, y) {
    const F2 = 0.366025403; // 0.5 * (Math.sqrt(3) - 1)
    const G2 = 0.211324865; // (3 - Math.sqrt(3)) / 6
    
    // Skew the input space
    const s = (x + y) * F2;
    const i = Math.floor(x + s);
    const j = Math.floor(y + s);
    
    const t = (i + j) * G2;
    const X0 = i - t;
    const Y0 = j - t;
    const x0 = x - X0;
    const y0 = y - Y0;
    
    // Determine which simplex we're in
    let i1, j1;
    if (x0 > y0) {
      i1 = 1; j1 = 0;
    } else {
      i1 = 0; j1 = 1;
    }
    
    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1.0 + 2.0 * G2;
    const y2 = y0 - 1.0 + 2.0 * G2;
    
    // Calculate the contribution from the three corners
    const perm = this.perm;
    const grad3 = this.grad3;
    
    const ii = i & 255;
    const jj = j & 255;
    
    const gi0 = perm[(ii + perm[jj]) & 511] % 12;
    const gi1 = perm[(ii + i1 + perm[(jj + j1) & 255]) & 511] % 12;
    const gi2 = perm[(ii + 1 + perm[(jj + 1) & 255]) & 511] % 12;
    
    // Calculate noise contributions from each corner
    let n0, n1, n2;
    
    let t0 = 0.5 - x0*x0 - y0*y0;
    if (t0 < 0) n0 = 0.0;
    else {
      t0 *= t0;
      n0 = t0 * t0 * this.dot(grad3[gi0], x0, y0);
    }
    
    let t1 = 0.5 - x1*x1 - y1*y1;
    if (t1 < 0) n1 = 0.0;
    else {
      t1 *= t1;
      n1 = t1 * t1 * this.dot(grad3[gi1], x1, y1);
    }
    
    let t2 = 0.5 - x2*x2 - y2*y2;
    if (t2 < 0) n2 = 0.0;
    else {
      t2 *= t2;
      n2 = t2 * t2 * this.dot(grad3[gi2], x2, y2);
    }
    
    // Add contributions from each corner to get the final noise value.
    // The result is scaled to return values in the interval [-1, 1].
    return 70.0 * (n0 + n1 + n2);
  }
  
  dot(g, x, y) {
    return g[0]*x + g[1]*y;
  }
}

export class TerrainGenerator {
  constructor() {
    this.noise = new FastNoise(config.seed);
  }
  
  // Generate a heightmap using fractal brownian motion
  generateHeightmap(width, depth) {
    const heightmap = new Float32Array(width * depth);
    
    // Calculate heights using fbm (fractal brownian motion)
    for (let z = 0; z < depth; z++) {
      for (let x = 0; x < width; x++) {
        const index = z * width + x;
        
        // Real-world coordinates (in km)
        const worldX = (x / width) * config.terrainWidth;
        const worldZ = (z / depth) * config.terrainDepth;
        
        heightmap[index] = this.fbm(worldX * config.noiseScale, worldZ * config.noiseScale);
      }
    }
    
    // Normalize heightmap
    this.normalizeHeightmap(heightmap);
    
    return heightmap;
  }
  
  // Fractal Brownian Motion implementation
  fbm(x, y) {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let maxValue = 0;
    
    for (let i = 0; i < config.octaves; i++) {
      value += amplitude * this.noise.noise2D(x * frequency, y * frequency);
      maxValue += amplitude;
      amplitude *= config.persistence;
      frequency *= config.lacunarity;
    }
    
    return value / maxValue;
  }
  
  // Normalize heightmap values to 0-1 range
  normalizeHeightmap(heightmap) {
    let min = Infinity;
    let max = -Infinity;
    
    // Find min and max
    for (let i = 0; i < heightmap.length; i++) {
      if (heightmap[i] < min) min = heightmap[i];
      if (heightmap[i] > max) max = heightmap[i];
    }
    
    // Normalize
    const range = max - min;
    for (let i = 0; i < heightmap.length; i++) {
      heightmap[i] = (heightmap[i] - min) / range;
    }
    
    return heightmap;
  }
  
  // Generate a new terrain with current config settings
  generateTerrain() {
    this.noise = new FastNoise(config.seed);
    return this.generateHeightmap(config.segmentsX + 1, config.segmentsZ + 1);
  }
}

