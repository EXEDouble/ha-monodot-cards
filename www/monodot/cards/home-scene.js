// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 Ahmed Allouch Beghiel (@itsmedd)
import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';

const VIEWS = { '3d': { elev: 52, az: [32], fov: 38 }, top: { elev: 90, az: [0, 90], fov: 10 } };

export function createScene(container) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, 1, 0.05, 500);
  const ctr = new OrbitControls(cam, renderer.domElement);
  ctr.enableDamping = true;
  ctr.screenSpacePanning = true;
  ctr.maxPolarAngle = Math.PI * 0.49;

  const hemi = new THREE.HemisphereLight(0xffffff, 0x202020, 0.55);
  const sun = new THREE.DirectionalLight(0xffffff, 1.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(hemi, sun, sun.target);

  const markerMat = new THREE.MeshBasicMaterial({ color: 0xd71921, depthTest: false });
  const marker = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), markerMat);
  marker.renderOrder = 10;
  marker.visible = false;
  scene.add(marker);

  const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  let model = null, box = null, cutAt = null, cur = '3d', anim = null, raf = 0, frameCb = null, touched = false;

  function load(url) {
    return new Promise((resolve, reject) => new GLTFLoader().load(url, gltf => {
      model = gltf.scene;
      model.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = o.receiveShadow = true;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { m.side = THREE.DoubleSide; m.shadowSide = THREE.BackSide; m.clipShadows = true; });
      });
      scene.add(model);
      box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3()), r = size.length() / 2;
      sun.position.set(c.x + r * 0.9, box.max.y + r * 1.3, c.z + r * 0.7);
      sun.target.position.copy(c);
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.1, far: r * 4 });
      sun.shadow.camera.updateProjectionMatrix();
      marker.scale.setScalar(Math.max(0.04, r * 0.012));
      ctr.minDistance = r * 0.2;
      ctr.maxDistance = r * 8;
      setCut(cutAt);
      frame(true);
      resolve({ size: size.toArray(), min: box.min.toArray(), max: box.max.toArray() });
    }, undefined, reject));
  }

  function setCut(height) {
    cutAt = height;
    renderer.clippingPlanes = box && height ? [cutPlane] : [];
    if (box) cutPlane.constant = box.min.y + height;
  }

  function frame(now) {
    if (!box) return;
    const V = VIEWS[cur], elev = THREE.MathUtils.degToRad(V.elev);
    cam.fov = V.fov;
    cam.updateProjectionMatrix();
    const top = cutAt ? Math.min(box.max.y, box.min.y + cutAt) : box.max.y;
    const c = new THREE.Vector3((box.min.x + box.max.x) / 2, box.min.y, (box.min.z + box.max.z) / 2);
    const corners = [box.min.x, box.max.x].flatMap(x => [box.min.z, box.max.z].flatMap(z => [box.min.y, top].map(y => new THREE.Vector3(x, y, z))));
    const probe = cam.clone(), v = new THREE.Vector3();
    const best = V.az.map(deg => {
      const az = THREE.MathUtils.degToRad(deg);
      const dir = new THREE.Vector3(Math.sin(az) * Math.cos(elev) + 0.001 * Math.sin(az), Math.sin(elev), Math.cos(az) * Math.cos(elev) + 0.001 * Math.cos(az));
      const fits = d => {
        probe.position.copy(dir).multiplyScalar(d).add(c);
        probe.lookAt(c);
        probe.updateMatrixWorld();
        return corners.every(p => { v.copy(p).project(probe); return v.z < 1 && Math.abs(v.x) < 0.88 && Math.abs(v.y) < 0.86; });
      };
      let lo = 0.1, hi = box.getSize(v).length() * 40;
      for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
      return { dir, d: hi };
    }).sort((a, b) => a.d - b.d)[0];
    ctr.maxDistance = Math.max(ctr.maxDistance, best.d * 2);
    anim = { p0: cam.position.clone(), t0: ctr.target.clone(), p1: best.dir.multiplyScalar(best.d).add(c), t1: c, s: performance.now(), ms: now ? 1 : 900 };
  }

  const ro = new ResizeObserver(() => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    if (!touched) frame(true);
  });
  ro.observe(container);
  ctr.addEventListener('start', () => { touched = true; });

  function loop(t) {
    raf = requestAnimationFrame(loop);
    if (anim) {
      let k = Math.min(1, (t - anim.s) / anim.ms);
      k = k < 0.5 ? 4 * k * k * k : 1 - ((-2 * k + 2) ** 3) / 2;
      cam.position.lerpVectors(anim.p0, anim.p1, k);
      ctr.target.lerpVectors(anim.t0, anim.t1, k);
      if (k >= 1) anim = null;
    }
    ctr.update();
    renderer.render(scene, cam);
    frameCb?.();
  }
  raf = requestAnimationFrame(loop);

  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2(), tmp = new THREE.Vector3();

  return {
    canvas: renderer.domElement,
    load,
    setCut(height) { setCut(height); frame(); },
    view(name) { cur = VIEWS[name] ? name : '3d'; touched = false; frame(); },
    setDark(dark) {
      hemi.intensity = dark ? 0.28 : 0.55;
      sun.intensity = dark ? 0.12 : 1.5;
      renderer.toneMappingExposure = dark ? 1.15 : 0.95;
    },
    mark(p) { marker.visible = !!p; if (p) marker.position.set(...p); },
    pick(clientX, clientY) {
      if (!model) return null;
      const r = renderer.domElement.getBoundingClientRect();
      v2.set((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(v2, cam);
      const hit = ray.intersectObject(model, true).find(h => !cutAt || h.point.y <= cutPlane.constant + 1e-4);
      return hit ? hit.point.toArray() : null;
    },
    project(p) {
      tmp.set(...p).project(cam);
      return { x: (tmp.x + 1) / 2 * container.clientWidth, y: (1 - tmp.y) / 2 * container.clientHeight, visible: tmp.z < 1 };
    },
    onFrame(cb) { frameCb = cb; },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ctr.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
