// =============================================================================
// sky.js — the 10-minute DAY AND NIGHT cycle, used in the lobby and in matches.
//
// Everyone's clock is based on real time, so all players see the same time of
// day without sending anything over the network.
// The void has stars above AND below, because the islands float in space.
// =============================================================================
BB.Sky = class {
  constructor(scene, opts = {}) {
    this.scene = scene;
    this.extent = opts.extent || 40;
    this.NIGHT = new THREE.Color(0x181540);
    this.DAY = new THREE.Color(0x9cc6f0);
    this.DUSK = new THREE.Color(0xc98a86);   // sunrise and sunset
    this.SUN_LOW = new THREE.Color(0xffa45c); this.SUN_HIGH = new THREE.Color(0xfff1dd);
    this.col = this.DAY.clone();
    scene.background = this.col;
    scene.fog = new THREE.Fog(this.col, opts.fogNear || 120, opts.fogFar || 320);

    this.hemi = new THREE.HemisphereLight(0xdce4ff, 0x4a3c34, 0.6);   // soft daylight from above, warm bounce from the ground
    scene.add(this.hemi);
    // The sun casts shadows. Its shadow box follows the camera's target.
    const sun = this.sun = new THREE.DirectionalLight(0xfff1dd, 1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const sc = sun.shadow.camera, e = this.extent;
    sc.left = -e; sc.right = e; sc.top = e; sc.bottom = -e; sc.near = 1; sc.far = 400;
    sun.shadow.bias = -0.0012;
    scene.add(sun); scene.add(sun.target);
    this.moon = new THREE.DirectionalLight(0x8fa8ff, 0.25);
    scene.add(this.moon);

    // The sky itself: a huge ball around you. It is deep blue above, lighter at the horizon,
    // and warm around the sun when the sun is low. The graphics card works out the colors.
    this.skyU = { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, edge: { value: this.col }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, dusk: { value: 0 }, day: { value: 1 } };
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 vDir;\nvoid main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 top, low, edge, glow, sunDir; uniform float dusk, day; varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir); float s = max(dot(d, sunDir), 0.0);
          vec3 c = d.y > 0.0 ? mix(edge, top, pow(min(d.y * 1.3, 1.0), 0.6)) : mix(edge, low, smoothstep(0.0, 0.7, -d.y));
          c = mix(c, glow, dusk * pow(s, 3.0) * pow(1.0 - abs(d.y), 3.0) * 0.85);   // the colored band at sunrise and sunset
          c += glow * day * (pow(s, 24.0) * 0.16 + pow(s, 220.0) * 0.3);              // a soft shine around the sun
          c += fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) / 255.0 - 0.002;   // hides stripes
          gl_FragColor = vec4(c, 1.0);
        }` }));
    this.dome.renderOrder = -10; this.dome.frustumCulled = false;
    scene.add(this.dome);

    // Stars: dots on a huge sphere all around (above and below).
    const pts = [];
    let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 1600; i++) {
      const t = r() * Math.PI * 2, p = Math.acos(2 * r() - 1), R = 900 + r() * 100;
      pts.push(R * Math.sin(p) * Math.cos(t), R * Math.cos(p), R * Math.sin(p) * Math.sin(t));
    }
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    this.starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false, transparent: true });
    this.stars = new THREE.Points(sg, this.starMat);
    scene.add(this.stars);

    // Sun and moon discs.
    const disc = (r, c, o) => new THREE.Mesh(new THREE.CircleGeometry(r, 32), new THREE.MeshBasicMaterial({ color: c, fog: false, transparent: o < 1, opacity: o, depthWrite: false }));
    this.sunG = new THREE.Group();
    this.sunG.add(disc(38, 0xfff2a8, 1));
    const ring = disc(60, 0xffd86a, 0.3); ring.position.z = -1; this.sunG.add(ring);
    this.moonG = new THREE.Group();
    this.moonG.add(disc(28, 0xe8ecff, 1));
    [[-8, 6, 7], [9, -4, 5], [3, 10, 4]].forEach(v => { const c = disc(v[2], 0xc4cae6, 1); c.position.set(v[0], v[1], 0.5); this.moonG.add(c); });
    scene.add(this.sunG); scene.add(this.moonG);

    this.c2 = new THREE.Color();   // only for calculating
    this.night = 0;        // 0 = full day, 1 = full night (others read this)
    this.beams = [];       // Beacon beam materials, brighter at night
    this.lamps = [];       // point lights that switch on at night
  }

  // FIREFLIES: little glowing dots that drift over the grass at night.
  // areas = [{ x, z, r }] (circles to fill), n = how many per area.
  addFireflies(areas, n) {
    const base = [];
    let s = 11; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (const A of areas) for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * A.r;
      base.push({ x: A.x + Math.cos(a) * d, y: 1.2 + r() * 2.8, z: A.z + Math.sin(a) * d, ph: r() * 100, sp: 0.4 + r() * 0.6 });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(base.length * 3), 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(base.length * 3), 3));
    const mat = new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: true });
    this.flies = { pts: new THREE.Points(g, mat), base };
    this.flies.pts.frustumCulled = false;
    this.scene.add(this.flies.pts);
  }
  updateFlies(night) {
    const F = this.flies, t = performance.now() / 1000;
    F.pts.visible = night > 0.2;
    if (!F.pts.visible) return;
    const pos = F.pts.geometry.attributes.position, col = F.pts.geometry.attributes.color;
    F.base.forEach((b, i) => {
      // Each one wanders in slow loops and blinks on and off.
      const u = t * b.sp + b.ph;
      pos.setXYZ(i, b.x + Math.sin(u * 0.7) * 1.6 + Math.sin(u * 1.9) * 0.4, b.y + Math.sin(u * 1.3) * 0.5, b.z + Math.cos(u * 0.6) * 1.6);
      const glow = night * Math.max(0, Math.sin(u * 2.3)) ** 2;
      col.setXYZ(i, 0.85 * glow, 1.0 * glow, 0.35 * glow);
    });
    pos.needsUpdate = true; col.needsUpdate = true;
  }

  // Time of day from 0 to 1 (0 = 6:00 sunrise, 0.25 = noon, 0.5 = 18:00, 0.75 = midnight).
  static timeOfDay() {
    const L = BB.CONFIG.DAY_LENGTH_S * 1000;
    return ((Date.now() % L) / L + (BB.timeOffset || 0)) % 1;
  }
  static clockText() {
    const tod = BB.Sky.timeOfDay(), hr = (6 + tod * 24) % 24, hh = Math.floor(hr), mm = Math.floor((hr - hh) * 60);
    const day = Math.sin(tod * Math.PI * 2) > 0;
    return (day ? 'Day' : 'Night') + ' · ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }

  update(camera, focus) {
    const tod = BB.Sky.timeOfDay();
    const a = tod * Math.PI * 2, sx = Math.cos(a), sy = Math.sin(a);
    const f = Math.max(0, Math.min(1, sy * 2.2 + 0.25));   // how "day" it is
    this.night = 1 - f;
    const dusk = Math.max(0, 1 - Math.abs(sy - 0.05) / 0.35);   // 1 = the sun is right at the horizon
    this.col.copy(this.NIGHT).lerp(this.DAY, f).lerp(this.DUSK, dusk * 0.45);
    const U = this.skyU;
    U.top.value.setHex(0x070614).lerp(this.c2.setHex(0x3f7fd6), f);
    U.low.value.setHex(0x05040f).lerp(this.c2.setHex(0x5f95d8), f);
    U.glow.value.copy(this.SUN_HIGH).lerp(this.SUN_LOW, Math.min(1, dusk * 1.3));
    U.dusk.value = dusk; U.day.value = Math.min(1, Math.max(0, sy * 4 + 0.6)); U.sunDir.value.set(sx, sy, 0.27).normalize();
    this.scene.fog.color.copy(this.col);
    const dist = 150;
    this.sun.position.set(focus.x + sx * dist, focus.y + sy * dist, focus.z + dist * 0.3);
    this.sun.target.position.copy(focus);
    this.sun.intensity = Math.min(1, Math.max(0, sy) * 1.7) * 0.62;
    this.sun.color.copy(this.SUN_HIGH).lerp(this.SUN_LOW, dusk);   // warm light when the sun is low
    this.sun.castShadow = sy > 0.05;
    this.moon.position.set(focus.x - sx * dist, focus.y - sy * dist, focus.z - dist * 0.3);
    this.moon.intensity = Math.max(0, -sy) * 0.4;
    this.hemi.intensity = 0.38 + 0.16 * f;
    this.starMat.opacity = 1 - f;
    for (const m of this.beams) m.opacity = (m.userData.base || 1) * (0.25 + 0.3 * (1 - f));
    for (const l of this.lamps) l.intensity = (l.userData.base || 1) * (0.15 + 0.85 * (1 - f));
    // Lantern light on blocks: faint by day, strong at night.
    if (BB._blockLight) BB._blockLight.value = 0.1 + 0.7 * (1 - f);
    if (this.flies) this.updateFlies(1 - f);
    const cp = camera.position;
    this.sunG.position.set(cp.x + sx * 800, cp.y + sy * 800, cp.z + 220); this.sunG.lookAt(cp); this.sunG.visible = sy > -0.15;
    this.moonG.position.set(cp.x - sx * 800, cp.y - sy * 800, cp.z - 220); this.moonG.lookAt(cp); this.moonG.visible = sy < 0.15;
    this.stars.position.copy(cp); this.dome.position.copy(cp);
  }
};
