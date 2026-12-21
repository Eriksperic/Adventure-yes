// Low-resolution render target, then a nearest-neighbour upscale with 15-bit colour and ordered dithering.
import * as THREE from 'three';
import { globals } from './material.js';

export class PS1Renderer {
  constructor(canvas, { height = 240 } = {}) {
    this.canvas = canvas;
    this.internalHeight = height;
    this.settings = { dither: 1, brightness: 1 };
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.setPixelRatio(1);
    this.target = new THREE.WebGLRenderTarget(4, 4, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
    this.postMaterial = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false,
      uniforms: { tScene: { value: this.target.texture }, uSize: { value: new THREE.Vector2() }, uDither: { value: 1 }, uBrightness: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene; uniform vec2 uSize; uniform float uDither; uniform float uBrightness; varying vec2 vUv;
        float bayer(vec2 p){ int x=int(mod(p.x,4.0)), y=int(mod(p.y,4.0)); int i=y*4+x;
          int m[16]; m[0]=0;m[1]=8;m[2]=2;m[3]=10;m[4]=12;m[5]=4;m[6]=14;m[7]=6;m[8]=3;m[9]=11;m[10]=1;m[11]=9;m[12]=15;m[13]=7;m[14]=13;m[15]=5;
          return float(m[i])/16.0 - 0.5; }
        void main(){ vec2 px=floor(vUv*uSize); vec3 c=texture2D(tScene,(px+0.5)/uSize).rgb*uBrightness;
          c = floor(c*31.0 + 0.5 + bayer(px)*uDither)/31.0; gl_FragColor=vec4(clamp(c,0.0,1.0),1.0); }`,
    });
    this.postScene = new THREE.Scene();
    this.postScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial));
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.resize();
  }

  get aspect() { return this.width / this.height; }

  resize() {
    const w = this.canvas.clientWidth || 960, h = this.canvas.clientHeight || 432;
    this.height = this.internalHeight;
    this.width = Math.max(2, Math.round((this.internalHeight * w) / h / 2) * 2);
    this.renderer.setSize(w, h, false);
    this.target.setSize(this.width, this.height);
    globals.uResolution.value.set(this.width, this.height);
    this.postMaterial.uniforms.uSize.value.set(this.width, this.height);
  }

  render(scene, camera) {
    this.postMaterial.uniforms.uDither.value = this.settings.dither;
    this.postMaterial.uniforms.uBrightness.value = this.settings.brightness;
    this.renderer.setRenderTarget(this.target);
    this.renderer.render(scene, camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }
}
