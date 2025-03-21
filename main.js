import { TerrainGenerator } from './terrainGenerator.js';
import { TerrainRenderer } from './renderer.js';
import { config } from './config.js';

// Initialize terrain generator and renderer
const container = document.getElementById('terrain-container');
const terrainGenerator = new TerrainGenerator();
const renderer = new TerrainRenderer(container);

// Generate initial terrain
const heightmap = terrainGenerator.generateTerrain();
renderer.createTerrain(heightmap);

// UI Controls
document.getElementById('regenerate').addEventListener('click', () => {
  config.seed = Math.random() * 1000;
  const heightmap = terrainGenerator.generateTerrain();
  renderer.createTerrain(heightmap);
});

document.getElementById('heightScale').addEventListener('input', (event) => {
  const scale = parseInt(event.target.value);
  config.heightScale = scale;
  renderer.updateHeightScale(scale);
});

document.getElementById('detailLevel').addEventListener('input', (event) => {
  const detail = parseInt(event.target.value);
  config.octaves = detail;
  const heightmap = terrainGenerator.generateTerrain();
  renderer.createTerrain(heightmap);
});

document.getElementById('wireframe').addEventListener('change', (event) => {
  config.wireframe = event.target.checked;
  renderer.updateWireframe(config.wireframe);
});

// Initialize UI controls to match config values
document.getElementById('heightScale').value = config.heightScale;
document.getElementById('detailLevel').value = config.octaves;
document.getElementById('wireframe').checked = config.wireframe;

