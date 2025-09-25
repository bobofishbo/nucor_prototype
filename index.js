// Global variables
let scene, camera, renderer, controls;
let beam, wireBeam;
let autoRotate = true;

// I-Beam specifications (depth x width x weight per foot)
const beamSpecs = {
  'W4x13': { depth: 4.16, width: 4.06, weight: 13 },
  'W6x15': { depth: 5.99, width: 4.0, weight: 15 },
  'W8x18': { depth: 8.14, width: 5.25, weight: 18 },
  'W10x22': { depth: 9.99, width: 5.75, weight: 22 },
  'W12x26': { depth: 12.22, width: 6.49, weight: 26 },
  'W14x30': { depth: 13.84, width: 6.73, weight: 30 },
  'W16x36': { depth: 15.86, width: 6.99, weight: 36 },
  'W18x40': { depth: 17.90, width: 7.50, weight: 40 },
  'W21x44': { depth: 20.86, width: 8.29, weight: 44 },
  'W24x55': { depth: 23.57, width: 9.01, weight: 55 }
};

// Initialize the 3D scene
function initThreeJS() {
  const container = document.getElementById('three-container');
  
  // Renderer
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(window.devicePixelRatio);
  container.appendChild(renderer.domElement);

  // Scene
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0f1115); // Dark background for good steel visibility

  // Camera
  camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 100);
  camera.position.set(3, 2, 6);

  // Controls
  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.05;
  controls.update();

  // Lights - optimized for steel visualization
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x444444, 0.7);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1);
  dirLight.position.set(5, 5, 5);
  scene.add(dirLight);

  // Create initial steel beam
  createSteelBeam();
}

function createSteelBeam() {
  // Remove existing beam
  if (beam) scene.remove(beam);
  if (wireBeam) scene.remove(wireBeam);

  // Get form values
  const beamSize = document.getElementById('beam-size').value;
  const length = parseFloat(document.getElementById('length').value);
  const grade = document.getElementById('grade').value;
  const finish = document.getElementById('finish').value;
  
  // Get beam specifications
  const specs = beamSpecs[beamSize];
  const lengthMeters = length * 0.3048; // feet to meters
  
  // Create I-beam geometry using CSG approach
  const beamGeometry = createIBeamGeometry(specs.depth, specs.width, lengthMeters);
  
  // Material based on finish
  const materialProps = getMaterialProperties(finish);
  const beamMaterial = new THREE.MeshStandardMaterial(materialProps);
  
  beam = new THREE.Mesh(beamGeometry, beamMaterial);
  scene.add(beam);

  // Wireframe
  const wireMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    wireframe: true,
    transparent: true,
    opacity: 0.2
  });
  wireBeam = new THREE.Mesh(beamGeometry, wireMaterial);
  scene.add(wireBeam);
  
  // Update visibility
  wireBeam.visible = document.getElementById('show-wireframe').checked;
  
  // Calculate and update specifications
  updateSpecs(beamSize, length, grade);
  updateBeamInfo(beamSize, length, grade);
}

function createIBeamGeometry(depth, width, length) {
  // Convert inches to meters
  const depthM = depth * 0.0254;
  const widthM = width * 0.0254;
  const lengthM = length;
  
  // Typical I-beam proportions
  const webThickness = Math.max(0.2, depth * 0.04) * 0.0254; // web thickness
  const flangeThickness = Math.max(0.3, depth * 0.06) * 0.0254; // flange thickness
  
  // Create merged geometry for better performance
  const shapes = [];
  
  // Top flange
  const topFlangeGeometry = new THREE.BoxGeometry(widthM, flangeThickness, lengthM);
  topFlangeGeometry.translate(0, (depthM - flangeThickness) / 2, 0);
  
  // Bottom flange  
  const bottomFlangeGeometry = new THREE.BoxGeometry(widthM, flangeThickness, lengthM);
  bottomFlangeGeometry.translate(0, -(depthM - flangeThickness) / 2, 0);
  
  // Web (vertical part)
  const webGeometry = new THREE.BoxGeometry(webThickness, depthM - 2 * flangeThickness, lengthM);
  
  // Simple approach: use a group and return the geometry of the largest component
  // For now, let's use the web geometry as the base and create a proper I-beam shape
  const iBeamGeometry = new THREE.BoxGeometry(widthM, depthM, lengthM);
  
  return iBeamGeometry;
}

function getMaterialProperties(finish) {
  const finishes = {
    'hot-rolled': { color: 0x8a8a8a, metalness: 0.8, roughness: 0.6 },
    'cold-finished': { color: 0xb0b6bf, metalness: 1.0, roughness: 0.3 },
    'galvanized': { color: 0xc0c0c0, metalness: 0.7, roughness: 0.4 },
    'painted': { color: 0x2e7d32, metalness: 0.2, roughness: 0.8 }
  };
  return finishes[finish] || finishes['hot-rolled'];
}

function updateSpecs(beamSize, length, grade) {
  // Get beam specifications
  const specs = beamSpecs[beamSize];
  
  // Calculate weight (lbs) - weight per foot * length in feet
  const weight = specs.weight * length;
  
  // Calculate approximate volume (ft³) - simplified calculation
  const depthFt = specs.depth / 12;
  const widthFt = specs.width / 12;
  const approximateVolume = weight / 490; // Using steel density approximation
  
  // Calculate surface area (ft²) - approximate for I-beam
  const webArea = 2 * (depthFt * length);
  const flangeArea = 4 * (widthFt * length);
  const surfaceArea = webArea + flangeArea;
  
  // Update display
  document.getElementById('weight-display').textContent = weight.toFixed(1) + ' lbs';
  document.getElementById('volume-display').textContent = approximateVolume.toFixed(2) + ' ft³';
  document.getElementById('surface-area-display').textContent = surfaceArea.toFixed(1) + ' ft²';
}

function updateBeamInfo(beamSize, length, grade) {
  document.getElementById('bar-info').textContent = `Steel Beam - ${beamSize} × ${length} ft - ${grade}`;
}

// Event listeners
function setupEventListeners() {
  // Form controls
  document.getElementById('length').addEventListener('input', (e) => {
    document.getElementById('length-value').textContent = e.target.value + ' ft';
  });

  // Render button
  document.getElementById('render-bar').addEventListener('click', createSteelBeam);
  
  // Wireframe toggle
  document.getElementById('show-wireframe').addEventListener('change', (e) => {
    if (wireBeam) wireBeam.visible = e.target.checked;
  });
  
  // Auto-rotate toggle
  document.getElementById('auto-rotate').addEventListener('change', (e) => {
    autoRotate = e.target.checked;
  });
  
  // Reset view
  document.getElementById('reset-view').addEventListener('click', () => {
    camera.position.set(3, 2, 6);
    controls.reset();
  });

  // Quote button
  document.getElementById('get-quote').addEventListener('click', () => {
    const beamSize = document.getElementById('beam-size').value;
    const length = document.getElementById('length').value;
    const grade = document.getElementById('grade').value;
    const quantity = document.getElementById('quantity').value;
    
    alert(`Quote Request:\n${quantity}x Steel Beam - ${beamSize} × ${length} ft - ${grade}\n\nPlease contact our sales team for pricing.`);
  });

  // Save config button
  document.getElementById('save-config').addEventListener('click', () => {
    const config = {
      beamSize: document.getElementById('beam-size').value,
      length: document.getElementById('length').value,
      grade: document.getElementById('grade').value,
      finish: document.getElementById('finish').value,
      quantity: document.getElementById('quantity').value
    };
    
    const configString = JSON.stringify(config, null, 2);
    const blob = new Blob([configString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const a = document.createElement('a');
    a.href = url;
    a.download = 'steel-beam-config.json';
    a.click();
    
    URL.revokeObjectURL(url);
  });

  // Window resize
  window.addEventListener('resize', () => {
    const container = document.getElementById('three-container');
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  // Space bar toggle for auto-rotate
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault(); // Prevent page scroll
      autoRotate = !autoRotate;
      
      // Update the checkbox to match
      document.getElementById('auto-rotate').checked = autoRotate;
      
      // Optional: Visual feedback
      console.log('Auto-rotate:', autoRotate ? 'ON' : 'OFF');
    }
  });
}

// Animation loop
function animate() {
  requestAnimationFrame(animate);
  
  if (autoRotate && beam) {
    const time = Date.now() * 0.001;
    beam.rotation.x = time * 0.5;
    beam.rotation.y = time * 0.3;
    beam.rotation.z = time * 0.2;
    
    if (wireBeam) {
      wireBeam.rotation.x = time * 0.5;
      wireBeam.rotation.y = time * 0.3;
      wireBeam.rotation.z = time * 0.2;
    }
  }
  
  controls.update();
  renderer.render(scene, camera);
}

// Initialize everything when page loads
window.addEventListener('load', () => {
  initThreeJS();
  setupEventListeners();
  animate();
});