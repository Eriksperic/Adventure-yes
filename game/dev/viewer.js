// Shared helper for dev pages: puts a Group in front of a PS1 camera.
//   ?yaw=0.6&pitch=0.25&dist=3&height=0.6  (orbit around [0,height,0])   or   ?cam=x,y,z&look=yaw,pitch  (free camera)
import * as THREE from 'three';
import { LightRig, globals } from '../js/ps1/material.js';
import { PS1Renderer } from '../js/ps1/renderer.js';

export const params = new URLSearchParams(location.search);
const num = (k, d) => (params.has(k) ? Number(params.get(k)) : d);

export function createViewer({ rig = new LightRig({ ambient: 0x8a7a78, fogColor: 0xe6cdb4, fogNear: 6, fogFar: 20 }) } = {}) {
  const canvas = document.querySelector('canvas') ?? document.body.appendChild(document.createElement('canvas'));
  Object.assign(document.body.style, { margin: 0, background: '#000' });
  Object.assign(canvas.style, { width: '100vw', height: '100vh', display: 'block', imageRendering: 'pixelated' });
  if (!rig.lights.length) rig.addLight({ id: 'key', position: [1.5, 2.4, 2.5], color: 0xffe0b0, intensity: 0.9, radius: 7 });
  const ps1 = new PS1Renderer(canvas), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, ps1.aspect, 0.05, 60);
  scene.background = rig.uniforms.uFogColor.value;
  camera.rotation.order = 'YXZ';
  const updates = [];
  const place = (t) => {
    if (params.has('cam')) {
      camera.position.set(...params.get('cam').split(',').map(Number));
      const [yaw, pitch = 0] = (params.get('look') ?? '0,0').split(',').map(Number);
      camera.rotation.set(pitch, yaw, 0);
    } else {
      const yaw = num('yaw', 0.6) + (params.has('spin') ? t : 0), pitch = num('pitch', 0.25), dist = num('dist', 3), y = num('height', 0.6);
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, y + Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
      camera.lookAt(0, y, 0);
    }
  };
  let last = performance.now();
  ps1.renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    globals.uTime.value = now / 1000;
    place(now / 1000);
    for (const f of updates) f(dt, now / 1000);
    rig.update();
    ps1.render(scene, camera);
  });
  return { ps1, scene, camera, rig, onUpdate: (f) => updates.push(f) };
}
