// リジュームマスター — 見出しの背後で、動画のコマが漂う 3D の演出（three.js）
// ・WebGL が無い / 視差効果を減らす設定 / 画面外 / 別タブ のときは動かさない
// ・クリックや選択のじゃまをしないよう pointer-events は none
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const host = document.getElementById('hero3d');
if (host && window.WebGLRenderingContext) {
  const base = host.dataset.base || '';
  const files = ['surf.jpg', 'sunset.jpg', 'sunset2.jpg', 'city.jpg', 'dog.jpg', 'mountain.jpg'];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setClearAlpha(0);
  host.appendChild(renderer.domElement);

  // 漂うコマ（少しずつ奥へ、少しずつ傾けて）
  const group = new THREE.Group();
  scene.add(group);

  const loader = new THREE.TextureLoader();
  const cards = files.map((file, index) => {
    const texture = loader.load(base + 'img/' + file);
    texture.colorSpace = THREE.SRGBColorSpace;
    const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.5 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.5), material);
    mesh.position.set(-2.6 + index * 1.05, 1.1 - index * 0.42, -index * 0.9);
    mesh.rotation.set(0, 0.22, -0.03);
    group.add(mesh);
    return { mesh, phase: index * 0.9, drift: 0.05 + index * 0.012 };
  });

  // うっすらした色の光（アイコンのシアンとローズ）
  const glow = (color, x, y, z, size) => {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color(color) } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `
          varying vec2 vUv; uniform vec3 uColor;
          void main(){
            float d = distance(vUv, vec2(0.5));
            float a = smoothstep(0.5, 0.0, d) * 0.28;
            gl_FragColor = vec4(uColor, a);
          }`,
      })
    );
    mesh.position.set(x, y, z);
    scene.add(mesh);
    return mesh;
  };
  glow(0x4fa3c4, -2.4, 1.0, -4, 9);
  glow(0xbe6a9c, 2.6, -1.2, -5, 11);

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  window.addEventListener('pointermove', (event) => {
    pointer.tx = (event.clientX / window.innerWidth - 0.5) * 2;
    pointer.ty = (event.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  const resize = () => {
    const { width, height } = host.getBoundingClientRect();
    if (width < 2 || height < 2) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };
  resize();
  window.addEventListener('resize', resize, { passive: true });

  let visible = true;
  new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; })
    .observe(host);

  const clock = new THREE.Clock();
  const frame = () => {
    if (document.hidden || !visible) return;
    const time = clock.getElapsedTime();
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    group.rotation.y = 0.12 + pointer.x * 0.12;
    group.rotation.x = -pointer.y * 0.06;
    for (const card of cards) {
      card.mesh.position.y += Math.sin(time * card.drift * 6 + card.phase) * 0.0016;
      card.mesh.rotation.z = -0.03 + Math.sin(time * 0.3 + card.phase) * 0.012;
    }
    renderer.render(scene, camera);
  };

  if (reduced) {
    // 動かさず、1枚だけ描く
    setTimeout(() => renderer.render(scene, camera), 400);
  } else {
    renderer.setAnimationLoop(frame);
  }
}
