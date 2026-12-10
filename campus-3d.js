(function () {
  const tileZoom = 19;
  const tileSize = 256;
  const groundSize = 54;
  const campusCenter = { lat: 5.5961513, lon: -0.2235271 };

  function tilePoint(lat, lon) {
    const scale = 2 ** tileZoom;
    const latitude = THREE.MathUtils.degToRad(lat);
    const x = ((lon + 180) / 360) * scale;
    const y = ((1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2) * scale;
    return { x, y, tileX: Math.floor(x), tileY: Math.floor(y) };
  }

  function loadImage(path) {
    return new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = path;
    });
  }

  function cropTexture(image, crop, size) {
    const canvas = document.createElement("canvas");
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, crop.x, crop.y, crop.width, crop.height, 0, 0, size.width, size.height);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 8;
    return texture;
  }

  async function createGroundTexture() {
    const center = tilePoint(campusCenter.lat, campusCenter.lon);
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = tileSize * 3;
    const context = canvas.getContext("2d");
    context.fillStyle = "#d8dfd3";
    context.fillRect(0, 0, canvas.width, canvas.height);
    let loadedCount = 0;
    const tiles = [];

    for (let row = -1; row <= 1; row += 1) {
      for (let column = -1; column <= 1; column += 1) {
        tiles.push(new Promise((resolve) => {
          const image = new Image();
          image.crossOrigin = "anonymous";
          image.onload = () => {
            const x = canvas.width / 2 + column * tileSize - (center.x % 1) * tileSize;
            const y = canvas.height / 2 + row * tileSize - (center.y % 1) * tileSize;
            context.drawImage(image, x, y, tileSize, tileSize);
            loadedCount += 1;
            resolve();
          };
          image.onerror = resolve;
          image.src = `https://tile.openstreetmap.org/${tileZoom}/${center.tileX + column}/${center.tileY + row}.png`;
        }));
      }
    }

    await Promise.all(tiles);
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    texture.anisotropy = 8;
    return { texture, loadedCount };
  }

  function makeMaterial(color, roughness = 0.88) {
    return new THREE.MeshStandardMaterial({ color, roughness });
  }

  function addBox(parent, dimensions, position, material, castShadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...dimensions), material);
    mesh.position.set(...position);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function makeGate(signTexture) {
    const gate = new THREE.Group();
    const concrete = makeMaterial("#f0eee5");
    const blue = makeMaterial("#1686ac");
    const deepBlue = makeMaterial("#0e476f");
    const yellow = makeMaterial("#e9bd36", 0.67);
    const road = makeMaterial("#666966", 0.96);
    const white = makeMaterial("#fffdf5");
    const gateWidth = 12.4;

    addBox(gate, [gateWidth, 0.92, 0.92], [0, 5.03, 0], concrete);
    addBox(gate, [gateWidth, 0.15, 0.98], [0, 5.58, 0], blue);
    addBox(gate, [9.25, 1.86, 0.035], [0, 4.98, 0.49], new THREE.MeshBasicMaterial({ map: signTexture }));

    [-5.55, 5.55].forEach((x) => {
      addBox(gate, [1.32, 4.9, 1.1], [x, 2.47, 0], blue);
      addBox(gate, [0.94, 4.12, 0.12], [x, 2.48, 0.61], concrete);
      addBox(gate, [0.94, 0.32, 0.14], [x, 0.17, 0.61], deepBlue);
      for (let stripe = 0; stripe < 3; stripe += 1) {
        addBox(gate, [1.17, 0.075, 0.035], [x, 3.3 + stripe * 0.24, 0.69], white, false);
      }
    });

    [-2.7, 2.7].forEach((x) => {
      addBox(gate, [0.36, 4.0, 0.42], [x, 2.0, 0.15], concrete);
      addBox(gate, [0.54, 0.11, 0.58], [x, 4.06, 0.15], white);
    });

    [-4.33, 4.33].forEach((x) => {
      addBox(gate, [2.05, 0.25, 0.38], [x, 0.14, 0.85], blue);
      addBox(gate, [2.05, 0.55, 0.09], [x, 0.47, 0.87], yellow);
      for (let slat = 0; slat < 5; slat += 1) {
        addBox(gate, [2.05, 0.035, 0.11], [x, 0.28 + slat * 0.085, 0.94], yellow, false);
      }
    });

    addBox(gate, [6.8, 0.09, 1.2], [0, 0.02, 2.15], road, false);
    addBox(gate, [9.0, 0.16, 0.32], [-8.0, 0.08, 0.85], blue);
    addBox(gate, [9.0, 0.16, 0.32], [8.0, 0.08, 0.85], blue);

    const approach = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 24), road);
    approach.rotation.x = -Math.PI / 2;
    approach.position.set(0, -0.025, 12.2);
    approach.receiveShadow = true;
    gate.add(approach);

    const centerLine = makeMaterial("#d0c8a9", 1);
    for (let index = 0; index < 5; index += 1) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 1.1), centerLine);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, -0.006, 5 + index * 2.8);
      gate.add(dash);
    }

    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 4.25), makeMaterial("#082c57", 0.72));
    sign.position.set(-7.3, 2.13, 1.03);
    gate.add(sign);

    return gate;
  }

  function addTree(scene, x, z, scale = 1) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.12 * scale, 0.8 * scale, 7), makeMaterial("#72533b"));
    trunk.position.set(x, 0.4 * scale, z);
    trunk.castShadow = true;
    scene.add(trunk);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58 * scale, 1), makeMaterial("#4d7651", 1));
    crown.position.set(x, 1.15 * scale, z);
    crown.castShadow = true;
    scene.add(crown);
  }

  window.createCampusScene = function (host, status) {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#c9d8df");
    scene.fog = new THREE.Fog("#c9d8df", 95, 190);

    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 240);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.82;
    renderer.domElement.className = "campus-canvas";
    renderer.domElement.setAttribute("aria-label", "Three-dimensional GCTU main entrance model");
    host.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xfff9ec, 0x677469, 1.05));
    const sunlight = new THREE.DirectionalLight(0xffefcf, 1.45);
    sunlight.position.set(-13, 21, 12);
    sunlight.castShadow = true;
    sunlight.shadow.mapSize.set(1536, 1536);
    sunlight.shadow.camera.left = -24;
    sunlight.shadow.camera.right = 24;
    sunlight.shadow.camera.top = 24;
    sunlight.shadow.camera.bottom = -24;
    scene.add(sunlight);

    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0xc3c5bc, roughness: 1, metalness: 0 });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(groundSize, groundSize), groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.1;
    ground.receiveShadow = true;
    scene.add(ground);

    const signPhotoPromise = loadImage("assets/Screenshot%202026-11-14%20011710.png");
    const sidePhotoPromise = loadImage("assets/Screenshot%202026-11-14%20011739.png");
    const entrance = new THREE.Group();
    entrance.name = "Photo-based GCTU main entrance model";
    scene.add(entrance);
    addTree(scene, -9.1, 2.5, 1.2);
    addTree(scene, 9.2, 1.8, 1.0);
    addTree(scene, -11.2, 7.5, 0.85);
    addTree(scene, 11.6, 8.5, 1.1);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.075;
    controls.enablePan = false;
    controls.minDistance = 6;
    controls.maxDistance = 55;
    controls.minPolarAngle = 0.32;
    controls.maxPolarAngle = 1.44;
    controls.target.set(0, 2.4, 0);
    camera.position.set(0.6, 6.4, 16.8);

    function resize() {
      const width = Math.max(1, host.clientWidth);
      const height = Math.max(1, host.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host);

    Promise.all([signPhotoPromise, sidePhotoPromise, createGroundTexture()]).then(([signPhoto, sidePhoto, groundResult]) => {
      if (signPhoto) {
        const signTexture = cropTexture(signPhoto, { x: 0, y: 223, width: 570, height: 128 }, { width: 1024, height: 230 });
        const gate = makeGate(signTexture);
        entrance.add(gate);
      } else {
        entrance.add(makeGate(new THREE.Texture()));
      }

      if (sidePhoto) {
        const sideTexture = cropTexture(sidePhoto, { x: 0, y: 8, width: 247, height: 775 }, { width: 320, height: 1024 });
        const sideSign = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 4.1), new THREE.MeshBasicMaterial({ map: sideTexture }));
        sideSign.position.set(-7.45, 2.2, 1.08);
        entrance.add(sideSign);
      }

      groundMaterial.map = groundResult.texture;
      groundMaterial.needsUpdate = true;
      status.hidden = true;
      if (groundResult.loadedCount === 0) {
        status.hidden = false;
        status.textContent = "Entrance model ready · map tiles unavailable";
      }
    }).catch(() => {
      status.hidden = false;
      status.textContent = "Entrance model ready · some photos unavailable";
    });

    function focusEntrance() {
      controls.target.set(0, 2.35, 0.15);
      camera.position.set(0.55, 5.8, 14.8);
      controls.update();
    }

    function resetView() {
      controls.target.set(0, 2.4, 0);
      camera.position.set(0.6, 6.4, 16.8);
      controls.update();
    }

    focusEntrance();
    function animate() {
      controls.update();
      renderer.render(scene, camera);
      requestAnimationFrame(animate);
    }
    animate();

    const api = { scene, camera, controls, renderer, focusEntrance, resetView };
    window.gctuCampus3D = api;
    return api;
  };
})();