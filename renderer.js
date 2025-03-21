import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { config } from './config.js';

export class TerrainRenderer {
  constructor(container) {
    this.container = container;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.terrain = null;
    this.lastTime = 0;
    this.frameCount = 0;
    this.lastFpsUpdate = 0;
    
    this.init();
  }
  
  init() {
    // Create scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky color
    
    // Fog for distance effect
    this.scene.fog = new THREE.FogExp2(0xc8e6f5, 0.00005);  // Reduced fog density for larger terrain
    
    // Create camera
    const aspect = window.innerWidth / window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(60, aspect, 10, 50000);  // Increased far plane from 30000 to 50000
    this.camera.position.set(0, config.cameraHeight, config.cameraDistance);
    this.camera.lookAt(0, 0, 0);
    
    // Create renderer
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(window.devicePixelRatio);
    this.container.appendChild(this.renderer.domElement);
    
    // Create controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 500;  // Increased from 100 for better scale
    this.controls.maxDistance = 20000;  // Increased from 10000 for better visibility of large terrain
    this.controls.maxPolarAngle = Math.PI / 2;
    
    // Add lights
    const ambientLight = new THREE.AmbientLight(0x555555);
    this.scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(1, 1, 1).normalize();
    this.scene.add(directionalLight);
    
    // Handle window resize
    window.addEventListener('resize', () => this.onWindowResize());
    
    // Start animation loop
    this.animate();
  }
  
  createTerrain(heightmap) {
    // Remove existing terrain if it exists
    if (this.terrain) {
      this.scene.remove(this.terrain);
      this.terrain.geometry.dispose();
      this.terrain.material.dispose();
    }
    
    // Create geometry
    const geometry = new THREE.PlaneGeometry(
      config.terrainWidth, 
      config.terrainDepth, 
      config.segmentsX, 
      config.segmentsZ
    );
    
    // Apply heightmap to geometry
    const vertices = geometry.attributes.position.array;
    for (let i = 0; i < vertices.length; i += 3) {
      const x = Math.floor((i / 3) % (config.segmentsX + 1));
      const z = Math.floor((i / 3) / (config.segmentsX + 1));
      const height = heightmap[z * (config.segmentsX + 1) + x];
      
      vertices[i + 1] = height * config.heightScale;
    }
    
    // Update geometry
    geometry.computeVertexNormals();
    
    // Create material with vertex colors based on height
    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      wireframe: config.wireframe
    });
    
    // Apply vertex colors based on height
    const count = vertices.length / 3;
    const colors = new Float32Array(count * 3);
    
    for (let i = 0; i < count; i++) {
      const height = vertices[i * 3 + 1] / config.heightScale;
      let color = new THREE.Color();
      
      if (height < config.waterHeight) {
        color.set(config.waterColor);
      } else if (height < config.sandHeight) {
        color.set(config.sandColor);
      } else if (height < config.grassHeight) {
        color.set(config.grassColor);
      } else if (height < config.rockHeight) {
        color.set(config.rockColor);
      } else {
        color.set(config.snowColor);
      }
      
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    }
    
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    // Create mesh
    this.terrain = new THREE.Mesh(geometry, material);
    this.terrain.rotation.x = -Math.PI / 2; // Rotate to horizontal
    this.scene.add(this.terrain);
    
    // Update display
    document.getElementById('resolution').textContent = 
      `${config.segmentsX + 1}x${config.segmentsZ + 1} (${config.terrainWidth}x${config.terrainDepth} km)`;
  }
  
  updateWireframe(wireframe) {
    if (this.terrain) {
      this.terrain.material.wireframe = wireframe;
    }
  }
  
  updateHeightScale(scale) {
    if (this.terrain) {
      const vertices = this.terrain.geometry.attributes.position.array;
      const heightmap = new Float32Array((config.segmentsX + 1) * (config.segmentsZ + 1));
      
      // Extract normalized heightmap
      for (let i = 0; i < vertices.length; i += 3) {
        const idx = i / 3;
        const x = Math.floor(idx % (config.segmentsX + 1));
        const z = Math.floor(idx / (config.segmentsX + 1));
        
        heightmap[z * (config.segmentsX + 1) + x] = vertices[i + 1] / config.heightScale;
      }
      
      // Apply new scale
      for (let i = 0; i < vertices.length; i += 3) {
        const idx = i / 3;
        const x = Math.floor(idx % (config.segmentsX + 1));
        const z = Math.floor(idx / (config.segmentsX + 1));
        
        vertices[i + 1] = heightmap[z * (config.segmentsX + 1) + x] * scale;
      }
      
      this.terrain.geometry.attributes.position.needsUpdate = true;
      this.terrain.geometry.computeVertexNormals();
    }
  }
  
  onWindowResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
  
  animate(timestamp = 0) {
    requestAnimationFrame((time) => this.animate(time));
    
    // Update controls
    this.controls.update();
    
    // Calculate FPS
    if (timestamp - this.lastFpsUpdate > 500) { // Update every 500ms
      const fps = Math.round((this.frameCount * 1000) / (timestamp - this.lastFpsUpdate));
      document.getElementById('fps').textContent = fps;
      this.lastFpsUpdate = timestamp;
      this.frameCount = 0;
    }
    this.frameCount++;
    
    // Render scene
    this.renderer.render(this.scene, this.camera);
  }
}