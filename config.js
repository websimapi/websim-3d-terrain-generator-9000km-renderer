// Configuration parameters for the terrain generator
export const config = {
  // Terrain dimensions (in km for the simulation)
  terrainWidth: 9000,
  terrainDepth: 9000,
  
  // Rendering parameters
  segmentsX: 255,
  segmentsZ: 255,
  
  // Scale factors
  heightScale: 1200,
  
  // Noise parameters
  noiseScale: 0.00005,
  octaves: 6,
  persistence: 0.5,
  lacunarity: 2.0,
  seed: Math.random() * 1000,
  
  // Camera settings
  cameraHeight: 5000,
  cameraDistance: 10000,
  cameraFar: 100000,
  
  // Rendering settings
  wireframe: false,
  
  // Colors
  waterColor: 0x0077be,
  sandColor: 0xc2b280,
  grassColor: 0x567d46,
  rockColor: 0x8b8989,
  snowColor: 0xfffafa,
  
  // Heights for different terrain types (normalized 0-1)
  waterHeight: 0.2,
  sandHeight: 0.3,
  grassHeight: 0.6,
  rockHeight: 0.8
};