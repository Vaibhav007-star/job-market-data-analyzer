import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const EXP_IDX = { 'Entry-level': -1.5, 'Mid-level': -0.5, Senior: 0.5, Executive: 1.5 };
const EXP_COLORS = { 'Entry-level': 0x22d3ee, 'Mid-level': 0x34d399, Senior: 0xf59e0b, Executive: 0xa78bfa };

export class CompLandscape3D {
  constructor(container, onHover) {
    this.container = container;
    this.onHover = onHover;
    this.pickables = [];
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();

    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch (e) {
      container.innerHTML = '<div style="display:grid;place-items:center;height:100%;color:var(--text-muted)">WebGL unavailable.</div>';
      return;
    }

    const w = container.clientWidth || 480;
    const h = container.clientHeight || 340;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 200);
    this.camera.position.set(5.4, 4.0, 5.4);
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.prepend(this.renderer.domElement);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.85));
    const dir = new THREE.DirectionalLight(0xffffff, 0.65);
    dir.position.set(4, 8, 5);
    this.scene.add(dir);

    this.scene.add(new THREE.GridHelper(7, 14, 0x334155, 0x1e293b));
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.renderer.domElement.addEventListener('pointermove', (e) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.raycaster.setFromCamera(this.pointer, this.camera);
      const hits = this.raycaster.intersectObjects(this.pickables, false);
      if (hits.length > 0) this.onHover(hits[0].object.userData.label);
    });

    this.animate();
  }

  renderBars(items) {
    if (!this.renderer) return;
    while (this.group.children.length > 0) {
      const o = this.group.children.pop();
      o.geometry?.dispose();
      o.material?.dispose();
    }
    this.pickables = [];

    const cats = [...new Set(items.map((x) => x.category))];
    const maxSal = Math.max(...items.map((x) => x.avg_salary), 1);

    items.forEach((d) => {
      const cIdx = cats.indexOf(d.category);
      const x = (cIdx - (cats.length - 1) / 2) * 0.6;
      const z = EXP_IDX[d.exp] ?? 0;
      const h = Math.max(0.1, (d.avg_salary / maxSal) * 2.8);

      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, h, 0.24),
        new THREE.MeshStandardMaterial({ color: EXP_COLORS[d.exp] || 0x22d3ee, roughness: 0.35 })
      );
      mesh.position.set(x, h / 2, z);
      mesh.userData = { label: `${d.category} · ${d.exp} (${d.setting}) · $${d.avg_salary.toLocaleString()} (${d.count} roles)` };
      this.group.add(mesh);
      this.pickables.push(mesh);
    });
  }

  animate() {
    if (!this.renderer) return;
    requestAnimationFrame(() => this.animate());
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
