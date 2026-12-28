// The look: three-colour comic print. Light is reduced to flat colour + halftone dots + flat shade,
// with ink outlines. Everything is built from code, there are no image or model files.
const Art = (() => {
  const T = THREE, C = h => new T.Color(h);
  // a and b are the light and dark squares: always between Bone (near white) and ink (near black), so both armies stand out on both.
  const ERA_PALS = [[0,1,2,3],[4,5],[6,7],[8,9],[10,11]], PAL = [
    { name: 'Vermilion', sky: '#ff5533', sky2: '#ff7247', sun: '#ffe08a', shade: '#4a1560', a: '#f7ab84', b: '#b23a22', block: '#fff1dc', acc: '#2338ff', ink: '#3d2c94' },
    { name: 'Cobalt', sky: '#2a3dff', sky2: '#4458ff', sun: '#ffe14a', shade: '#0f1470', a: '#93b0ff', b: '#2c46c4', block: '#ffe14a', acc: '#ff4d6d', ink: '#37206e' },
    { name: 'Bubblegum', sky: '#ff78b2', sky2: '#ff93c2', sun: '#fff3a3', shade: '#0b4f66', a: '#ff9fc6', b: '#b23a74', block: '#35ccb6', acc: '#ffd400', ink: '#1f3a6e' },
    { name: 'Marigold', sky: '#ffbe12', sky2: '#ffcd45', sun: '#ff4f36', shade: '#6d1640', a: '#f6bb48', b: '#a4551a', block: '#ff6a4d', acc: '#1d4ed8', ink: '#4a2470' },
    // later eras. "glow" is the light their machines give off
    { name: 'Verdigris', sky: '#1f9e94', sky2: '#2fb3a7', sun: '#ffd9a0', shade: '#3a1230', a: '#eaa870', b: '#8c4a26', block: '#d0703c', acc: '#ffd23a', ink: '#432472' },
    { name: 'Boiler', sky: '#d9502e', sky2: '#e8683f', sun: '#a8f0e2', shade: '#1d2b57', a: '#dcb480', b: '#80532f', block: '#2f9a92', acc: '#ffd23a', ink: '#322a86' },
    { name: 'Chrome', sky: '#d3dcff', sky2: '#e4eaff', sun: '#ff4d2e', shade: '#2c3566', a: '#a3b9ea', b: '#4a66b0', block: '#e6ebff', acc: '#ff4d2e', ink: '#2a2c78', glow: '#ff4d2e' },
    { name: 'Acid', sky: '#c2f02c', sky2: '#d2fb52', sun: '#ffffff', shade: '#123a3a', a: '#86d2ba', b: '#1f7867', block: '#e9eef5', acc: '#ff3d7f', ink: '#223a78', glow: '#ff3d7f' },
    { name: 'Signal', sky: '#3d10ad', sky2: '#4b19c4', sun: '#ff3dbb', shade: '#12063a', a: '#62bce2', b: '#1d5f9e', block: '#3a24a0', acc: '#2ff3ff', ink: '#3a1a86', glow: '#2ff3ff' },
    { name: 'Relay', sky: '#00507a', sky2: '#006494', sun: '#2ff3ff', shade: '#04122e', a: '#f794cf', b: '#9c3080', block: '#16508c', acc: '#ff3dbb', ink: '#2a2a92', glow: '#ff3dbb' },
    { name: 'Void', sky: '#180b30', sky2: '#24113f', sun: '#ffffff', shade: '#07030f', a: '#b8a0ea', b: '#5c42aa', block: '#38235f', acc: '#ff2e63', ink: '#1e123e', glow: '#ff2e63' },
    { name: 'Blank', sky: '#ece4ff', sky2: '#f8f4ff', sun: '#180b30', shade: '#3b1a78', a: '#c8a8ff', b: '#7638d6', block: '#2a1846', acc: '#7a2cff', ink: '#26124e', glow: '#ffc21a' }
  ];
  const BONE = '#fff6e6', INK = '#17121f', cell = { value: 9 };
  const fog = { value: C('#ff5533') }, fogR = { value: new T.Vector2(60, 320) }, res = { value: new T.Vector2(1, 1) };

  // ---- materials
  const PATTERN = {
    plain: '',
    // weapons and arms: each part brings its own colours, a negative red means "use the owner's"
    paint: 'if(vL.r>-.5){ lit=vL; shd=vS; }',
    // big checker with ink joints, used on floors and the board
    check: `vec2 g=vWP.xz/uTile+uOff; vec2 id=floor(g); lit=mod(id.x+id.y,2.)<.5?uLit:uLit2; vec2 e=min(fract(g),1.-fract(g))*uTile; vec2 w=fwidth(g)*uTile;
      vec2 l2=(1.-smoothstep(vec2(uLine),uLine+w*1.5+.001,e))*(1.-smoothstep(.3,1.5,w/max(uLine*4.,.001))); ln=max(l2.x,l2.y); shd=mix(uShade,lit,.12);`,
    // masonry joints on walls
    brick: `vec3 n=abs(vWN); if(n.y<.6){ float u=n.x>n.z?vWP.z:vWP.x; float row=floor(vWP.y/.8); vec2 g=vec2(u/1.7+mod(row,2.)*.5,vWP.y/.8); vec2 f=min(fract(g),1.-fract(g))*vec2(1.7,.8); vec2 w=fwidth(g)*vec2(1.7,.8);
      float m=max(w.x,w.y); ln=(1.-smoothstep(.022,.022+m*1.5,min(f.x,f.y)))*(1.-smoothstep(.02,.12,m))*step(.35,fract(sin(dot(floor(g),vec2(12.9,78.2)))*43758.5)); }`,
    // riveted plates for the chrome years
    plate: `vec3 n=abs(vWN); if(n.y<.6){ vec2 p=vec2(n.x>n.z?vWP.z:vWP.x,vWP.y); vec2 sz=vec2(2.4,1.2); vec2 g=p/sz; vec2 f=min(fract(g),1.-fract(g))*sz; float m=max(fwidth(p.x),fwidth(p.y)); float fade=1.-smoothstep(.02,.12,m);
      ln=(1.-smoothstep(.03,.03+m*1.5,min(f.x,f.y)))*fade; ln=max(ln,(1.-smoothstep(.045,.045+m*1.5,length(f-vec2(.16))))*fade); glw=(1.-smoothstep(.05,.05+m*1.5,abs(p.y-.42)))*step(.55,fract(sin(floor(g.x)*91.7)*431.5)); }`,
    // glowing traces for the machine years
    trace: `vec3 n=abs(vWN); if(n.y<.6){ vec2 p=vec2(n.x>n.z?vWP.z:vWP.x,vWP.y); float m=max(fwidth(p.x),fwidth(p.y)); vec2 id=floor(p/vec2(1.1,.7)); float r=fract(sin(dot(id,vec2(12.9,78.2)))*43758.5); vec2 q=fract(p/vec2(1.1,.7))-.5; q*=vec2(1.1,.7);
      float l1=r<.4?abs(q.y):r<.7?abs(q.x):(q.x>0.?abs(q.y):abs(q.x)+max(0.,q.y)); glw=(1.-smoothstep(.022,.022+m*1.5,l1))*(1.-smoothstep(.03,.16,m)); glw=max(glw,(1.-smoothstep(.07,.07+m,length(q)))*step(.82,r)); glw=max(glw,1.-smoothstep(.05,.05+m*1.5,abs(vWP.y-.12))); }`
  };
  const toon = (lit, shade, pat = 'plain', o = {}) => {
    const m = new T.MeshPhongMaterial({ color: 0xffffff, specular: 0, shininess: 1, side: o.side || T.FrontSide });
    const u = m.userData.u = { uLit: { value: C(lit) }, uLit2: { value: C(o.lit2 || lit) }, uShade: { value: C(shade) }, uTile: { value: o.tile || 1 }, uLine: { value: o.line || .02 }, uOff: { value: new T.Vector2(0, 0) }, uCell: cell, uFog: fog, uFogR: fogR, uFlash: { value: 0 }, uMin: { value: o.min || 0 }, uGlow: { value: C(o.glow || '#fff') } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;'+(pat === 'paint' ? 'attribute vec3 aLit; attribute vec3 aShd; varying vec3 vL; varying vec3 vS;' : ''))
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz; vWN=normalize(mat3(modelMatrix)*normal);'+(pat === 'paint' ? 'vL=aLit; vS=aShd;' : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN; uniform vec3 uLit,uLit2,uShade,uFog,uGlow; uniform vec2 uOff,uFogR; uniform float uTile,uLine,uCell,uFlash,uMin;'+(pat === 'paint' ? 'varying vec3 vL; varying vec3 vS;' : ''))
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `
        float l=max(reflectedLight.directDiffuse.r,uMin); vec3 lit=uLit, shd=uShade; float ln=0., glw=0.;
        ${PATTERN[pat]}
        vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/uCell; float d=length(fract(q)-.5);
        float r=.76*sqrt(1.-smoothstep(.02,.62,l)); float k=smoothstep(r-.09,r+.09,d); if(l>.62)k=1.;
        vec3 col=mix(shd,lit,k); col=mix(col,uShade*.55,ln*.8); col=mix(col,uGlow,glw); col=mix(col,vec3(1.),uFlash);
        float dist=length(vWP-cameraPosition); col=mix(col,uFog,smoothstep(uFogR.x,uFogR.y,dist)*.8);
        gl_FragColor=vec4(col,1.);`);
    };
    m.customProgramCacheKey = () => 'toon-' + pat;
    return m;
  };
  const outline = (color, px) => new T.ShaderMaterial({
    side: T.BackSide, uniforms: { c: { value: C(color) }, px: { value: px }, res, uCell: cell, uFog: fog, uFogR: fogR },
    vertexShader: `attribute vec3 sn; uniform float px; uniform vec2 res; varying float vD;
      void main(){ vec4 v=modelViewMatrix*vec4(position,1.); vec4 p=projectionMatrix*v; vec3 n=normalize(normalMatrix*sn); vec2 o=n.xy/max(length(n.xy),.2);
      vD=length(v.xyz); p.xy+=o*(px*min(1.,26./max(vD,1.)+.25))*2./res*p.w; gl_Position=p; }`,
    fragmentShader: `uniform vec3 c,uFog; uniform vec2 uFogR; varying float vD; void main(){ gl_FragColor=vec4(mix(c,uFog,smoothstep(uFogR.x,uFogR.y,vD)*.8),1.); }`
  });
  const flat = c => new T.MeshBasicMaterial({ color: C(c) });
  // Bone gets an ink line, Ink gets a cream "sticker" line so it reads on any background.
  const army = (min = 0) => ({ 1: { body: toon(BONE, '#4a1560', 'plain', { min }), rig: toon(BONE, '#4a1560', 'paint', { min }), line: outline(INK, 3), eye: flat(INK) }, '-1': { body: toon('#3d2c94', INK, 'plain', { min }), rig: toon('#3d2c94', INK, 'paint', { min }), line: outline(BONE, 3), eye: flat('#ffe14a') } });
  const mats = { army: army(), duel: army(), view: army(.12), ring: toon('#ffd23a', '#a83a00'), ringLine: outline(INK, 2) };
  const setPal = i => {
    const p = PAL[i]; fog.value.set(p.sky);
    for (const s of [mats.army, mats.duel, mats.view]) for (const k of ['body', 'rig']) { s[1][k].userData.u.uShade.value.set(p.shade); s[-1][k].userData.u.uLit.value.set(p.ink); }
    return p;
  };

  // ---- geometry helpers. Parts are merged into one non-indexed buffer with smooth normals for the outline.
  const merge = parts => {
    const pos = [], nor = [], sn = [];
    for (let g of parts) {
      if (g.index) g = g.toNonIndexed();
      const p = g.attributes.position.array, n = g.attributes.normal.array, map = new Map(), key = i => `${Math.round(p[i]*500)},${Math.round(p[i+1]*500)},${Math.round(p[i+2]*500)}`;
      for (let i = 0; i < p.length; i += 3) {
        const k = key(i), v = map.get(k) || new Map(); map.set(k, v);
        v.set(`${n[i].toFixed(1)},${n[i+1].toFixed(1)},${n[i+2].toFixed(1)}`, [n[i], n[i+1], n[i+2]]);
      }
      for (let i = 0; i < p.length; i += 3) {
        let x = 0, y = 0, z = 0; for (const a of map.get(key(i)).values()) { x += a[0]; y += a[1]; z += a[2]; }
        const l = Math.hypot(x, y, z) || 1; sn.push(x/l, y/l, z/l);
        pos.push(p[i], p[i+1], p[i+2]); nor.push(n[i], n[i+1], n[i+2]);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('sn', new T.Float32BufferAttribute(sn, 3));
    return g;
  };
  const box = (w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new T.BoxGeometry(w, h, d); g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz))); return g.translate(x, y, z); };
  const cyl = (r1, r2, h, x = 0, y = 0, z = 0, rx = 0, rz = 0, n = 14) => { const g = new T.CylinderGeometry(r1, r2, h, n); g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, 0, rz))); return g.translate(x, y, z); };
  const ball = (r, x, y, z, sx = 1, sy = 1, sz = 1) => new T.SphereGeometry(r, 18, 12).scale(sx, sy, sz).translate(x, y, z);
  const lathe = pts => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 24);
  const BASE = [[0,0],[.55,0],[.55,0],[.56,.1],[.56,.1],[.49,.16],[.5,.24],[.44,.32],[.44,.32],[.36,.36]];

  // Heights are metres in a duel. Faces look along +Z.
  const H = [0, 1.5, 1.95, 2, 1.75, 2.05, 2.2];
  const eyes = (y, z, gap, s = 1) => [-1, 1].map(k => box(.13*s, .17*s, .06, k*gap, y, z, 0, k*.25, k*.32));
  const BUILD = [null,
    () => [[lathe([...BASE,[.24,.55],[.19,.84],[.19,.84],[.34,.9],[.34,.95],[.16,1],[0,1]]), ball(.32, 0, 1.2, 0)], eyes(1.22, .29, .12)],
    () => {
      const pts = [[-.36,.34],[-.43,.7],[-.39,1.1],[-.26,1.44],[-.08,1.66],[.08,1.68],[.26,1.52],[.46,1.3],[.62,1.12],[.63,.98],[.53,.9],[.4,.93],[.27,1.03],[.13,1.02],[.13,.84],[.27,.6],[.36,.34]].map(p => new T.Vector3(p[0], p[1], 0));
      const s = new T.Shape(new T.CatmullRomCurve3(pts, false, 'centripetal').getPoints(56).map(v => new T.Vector2(v.x, v.y)));
      const g = new T.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelThickness: .09, bevelSize: .05, bevelSegments: 3 }).translate(0, 0, -.11).rotateY(-Math.PI/2);
      const ears = [-1, 1].map(k => new T.ConeGeometry(.075, .3, 6).rotateX(-.25).rotateZ(-k*.16).translate(k*.12, 1.84, -.02));
      const mane = [[-.47,.72,-1.4],[-.45,.94,-1.3],[-.4,1.16,-1.15],[-.31,1.38,-.95],[-.18,1.58,-.7]].map(([z, y, r]) => new T.ConeGeometry(.1, .26, 5).rotateX(r).translate(0, y, z));
      return [[lathe([...BASE,[.3,.4],[0,.4]]), g, ...ears, ...mane, box(.46, .07, .1, 0, 1.2, .36, .7)], [...[-1, 1].map(k => box(.06, .13, .16, k*.21, 1.42, .17, .45)), ...[-1, 1].map(k => ball(.032, k*.2, 1.08, .55))]];
    },
    () => [[lathe([...BASE,[.22,.6],[.16,1.05],[.16,1.05],[.33,1.12],[.33,1.17],[.15,1.22],[.15,1.22],[.3,1.42],[.29,1.58],[.17,1.8],[.05,1.92],[0,1.93]]), ball(.09, 0, 1.97, 0), box(.07, .34, .3, .17, 1.72, .12, 0, 0, -.6)], eyes(1.46, .28, .12, .95)],
    () => [[lathe([...BASE,[.35,.42],[.31,1.08],[.31,1.08],[.46,1.2],[.46,1.2],[.47,1.5],[.47,1.5],[.33,1.5],[.33,1.42],[0,1.42]]), ...[0,1,2,3,4,5].map(i => { const a = i*Math.PI/3 + Math.PI/6; return box(.27, .24, .15, Math.sin(a)*.4, 1.6, Math.cos(a)*.4, 0, a); })], eyes(1.34, .47, .15, 1.15)],
    () => [[lathe([...BASE,[.24,.6],[.16,1.15],[.16,1.15],[.35,1.22],[.35,1.27],[.18,1.32],[.18,1.32],[.27,1.5],[.4,1.78],[.4,1.78],[.3,1.76],[.12,1.9],[0,1.92]]), ball(.1, 0, 1.98, 0), ...Array.from({ length: 9 }, (_, i) => { const a = i*Math.PI*2/9; return new T.ConeGeometry(.08, .24, 6).translate(Math.sin(a)*.36, 1.86, Math.cos(a)*.36); })], eyes(1.56, .32, .13)],
    () => [[lathe([...BASE,[.27,.6],[.2,1.15],[.2,1.15],[.38,1.22],[.38,1.28],[.21,1.33],[.21,1.33],[.3,1.5],[.39,1.76],[.39,1.76],[.34,1.86],[.1,1.94],[0,1.94]]), box(.1, .34, .1, 0, 2.06, 0), box(.27, .1, .1, 0, 2.08, 0)], eyes(1.56, .33, .13)]
  ];
  const cache = {};
  const geo = t => cache[t] || (cache[t] = BUILD[t]().map(merge));

  const ringG = merge([new T.TorusGeometry(.5, .05, 6, 24).rotateX(Math.PI/2)]);
  const piece = (t, c, { stars = 0, set = mats.army, shadow = true, mk = 1 } = {}) => {
    const g = new T.Group(), [b, e] = geo(t), body = new T.Mesh(b, set[c].body), line = new T.Mesh(b, set[c].line), eye = new T.Mesh(e, set[c].eye);
    body.castShadow = body.receiveShadow = shadow; const rig = Art.carried(t, c, set, shadow, mk); g.add(body, line, eye, rig); const armor = Art.digits(mk)[1]; if (armor > 1) { const gear = Art.gear(t, c, set, mk); g.add(gear); if (armor > 3) eye.scale.setScalar(0); } // a visor covers the eyes from Mark 4
    for (let i = 0; i < stars; i++) { const r = new T.Mesh(ringG, mats.ring), l = new T.Mesh(ringG, mats.ringLine), s = 1 - i*.1; for (const m of [r, l]) { m.position.y = .24 + i*.13; m.scale.set(s, 1, s); g.add(m); } }
    g.userData = { body, line, eye, rig, t, c, mk }; g.rotation.y = (c > 0 ? Math.PI : 0) + (t === 2 ? .75 : 0); // knights stand side-on so their shape reads
    return g;
  };

  const sky = () => {
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: C(0) }, b: { value: C(0) }, s: { value: C(0) }, sh: { value: C(0) }, sd: { value: new T.Vector3(.35, .3, -1).normalize() }, uCell: cell, tm: { value: 0 }, era: { value: 0 } },
      vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 d; uniform vec3 a,b,s,sh,sd; uniform float uCell,tm,era; float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5); } void main(){ vec3 n=normalize(d); vec3 r=normalize(cross(sd,vec3(0,1,0))),u=cross(r,sd); float x=dot(n,r),y=dot(n,u),z=dot(n,sd); float an=acos(clamp(z,-1.,1.));
        vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/(uCell*1.4); float dt=length(fract(q)-.5);
        float ray=step(.5,fract(atan(y,x)*15./6.2832+tm*.02)); if(era>1.5&&era<2.5) ray=step(.5,fract(an*5.-tm*.05)); if(era>2.5) ray=step(.93,fract(n.y*14.)); vec3 c=mix(a,b,ray); if(era>2.5){ vec2 sg=vec2(atan(n.x,n.z)*22.,n.y*30.); vec2 si=floor(sg); float sr=h2(si); vec2 sp=fract(sg)-.5; c=mix(c,s,step(length(sp),.09*step(.86,sr)*(1.+.5*sin(tm*3.+sr*60.)))); }
        float glow=smoothstep(1.1,.34,an); c=mix(c,s,step(dt,.6*glow)*step(.34,an)*step(.05,glow));
        float disc=1.-smoothstep(.30,.303,an); if(era>2.5&&era<3.5) disc*=1.-step(y,.12)*step(.5,fract(y*22.+tm*.15)); if(era>3.5){ float rg=length(vec2(x*.93+y*.36,(y*.93-x*.36)*4.2)); disc=max(disc,step(.44,rg)*step(rg,.56)*step(0.,z)*(1.-step(an,.3)*step(0.,y*.93-x*.36))); disc=max(disc,step(.62,rg)*step(rg,.65)*step(0.,z)*(1.-step(an,.3)*step(0.,y*.93-x*.36))); } c=mix(c,s,disc); float g=clamp(-n.y*1.5-.05,0.,1.); c=mix(c,sh,step(dt,.72*g)); gl_FragColor=vec4(c,1.); }` });
    const mesh = new T.Mesh(new T.SphereGeometry(50, 32, 20), m); mesh.frustumCulled = false; mesh.renderOrder = -10;
    mesh.userData.set = p => { m.uniforms.era.value = Math.max(0, ERA_PALS.findIndex(e => e.includes(PAL.indexOf(p)))); m.uniforms.a.value.set(p.sky); m.uniforms.b.value.set(p.sky2); m.uniforms.s.value.set(p.sun); m.uniforms.sh.value.set(p.shade); };
    mesh.userData.u = m.uniforms;
    return mesh;
  };
  const lamp = (scene, span, size) => {
    const l = new T.DirectionalLight(0xffffff, 1); l.castShadow = true; l.shadow.mapSize.set(size, size); l.shadow.bias = -.0008; l.shadow.normalBias = .03;
    const c = l.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 1; c.far = span * 6; l.userData.dir = new T.Vector3(.5, 1, .42).normalize(); l.position.copy(l.userData.dir).multiplyScalar(span * 3);
    scene.add(l, l.target); return l;
  };

  // One pooled mesh for tracers, chips of broken pieces and sparks.
  const bits = (scene, max = 320) => {
    const m = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: 0xffffff }), max), list = [], o = new T.Object3D(), col = new T.Color();
    m.frustumCulled = false; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, col); m.count = 0; scene.add(m); // colours are allocated from count, so set one first
    return {
      add(b) { if (list.length >= max) list.shift(); list.push(Object.assign({ life: 1, t: 0, g: 0, spin: 0, vx: 0, vy: 0, vz: 0, sx: .1, sy: .1, sz: .1, floor: 0, rx: 0, ry: 0, c: '#fff' }, b)); },
      line(a, b, c, w = .05, life = .09) { this.add({ x: (a.x+b.x)/2, y: (a.y+b.y)/2, z: (a.z+b.z)/2, look: b.clone(), sx: w, sy: w, sz: a.distanceTo(b), life, c }); },
      burst(p, c, n, sp, size = .12, g = 14, life = .7) { for (let i = 0; i < n; i++) { const a = Math.random()*6.28, u = Math.random()*1.5-.35, s = size*(.5+Math.random()); this.add({ x: p.x, y: p.y, z: p.z, vx: Math.cos(a)*sp*Math.random(), vz: Math.sin(a)*sp*Math.random(), vy: u*sp, g, spin: 9, sx: s, sy: s, sz: s, life: life*(.6+Math.random()*.7), c: Array.isArray(c) ? c[i % c.length] : c }); } },
      update(dt) {
        for (let i = list.length; i--;) { const b = list[i]; b.t += dt; if (b.t > b.life) list.splice(i, 1); else { b.vy -= b.g*dt; b.x += b.vx*dt; b.y += b.vy*dt; b.z += b.vz*dt; b.rx += b.spin*dt; if (b.g && b.y < b.floor + b.sy/2) { b.y = b.floor + b.sy/2; b.vy *= -.35; b.vx *= .7; b.vz *= .7; b.spin *= .6; } } }
        m.count = list.length;
        list.forEach((b, i) => { const k = 1 - b.t/b.life, s = b.look ? k : Math.min(1, k*2.5); o.position.set(b.x, b.y, b.z); if (b.look) o.lookAt(b.look); else o.rotation.set(b.rx, b.rx*.7+b.ry, 0); o.scale.set(b.sx*s, b.sy*s, b.look ? b.sz : b.sz*s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col.set(b.c)); });
        m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
      },
      clear() { list.length = 0; m.count = 0; }, list: () => list
    };
  };
  // Halftone puffs and shells: a mesh whose dots shrink away as uK goes 0 to 1.
  const dots = (color, k = 0) => new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { c: { value: C(color) }, k: { value: k }, uCell: cell }, vertexShader: 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 c; uniform float k,uCell; void main(){ vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/uCell; if(length(fract(q)-.5)>.76*(1.-k)) discard; gl_FragColor=vec4(c,1.); }' });

  // Small flat icons for the interface.
  const P = [null,
    '<circle cx="12" cy="6.5" r="4"/><path d="M8.5 11h7l-1.4 1.6 1.7 5.4H8.2l1.7-5.4zM6 19h12v3H6z"/>',
    '<path d="M7 18c0-5 3-6 3-8l-3 1.5L5 9l5.5-6L12 1l1.500 2C18 5 18.500 11 17 18zM6 19h12v3H6z"/>',
    '<circle cx="12" cy="2.600" r="1.600"/><path d="M12 4c3 2.500 4.500 5 4 7.500L14 13l1.800 5H8.200L10 13l-2-1.500C7.500 9 9 6.500 12 4zM6 19h12v3H6z"/>',
    '<path d="M6 3h3v2h1.500V3h3v2H15V3h3v5l-2 1.500.700 8.500H7.300L8 9.500 6 8zM5.500 19h13v3h-13z"/>',
    '<path d="M4 5l4 4 1.500-6L12 8l2.500-5L16 9l4-4-2.500 9H15l1 4H8l1-4H6.500zM6 19h12v3H6z"/>',
    '<path d="M11 0h2v2h2v2h-2v2c4-1 6 1 5.500 4-.4 2.500-2 3.500-3.500 4l1 4H8l1-4c-1.500-.5-3.100-1.500-3.500-4C5 7 7 5 11 6V4H9V2h2zM6 19h12v3H6z"/>'];
  const icon = (t, c) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${c > 0 ? BONE : '#2b2140'}" stroke="${c > 0 ? INK : BONE}" stroke-width="1.6" paint-order="stroke" stroke-linejoin="round">${P[t]}</svg>`;

  return { PAL, ERA_PALS, BONE, INK, H, mats, setPal, toon, outline, flat, army, dots, merge, box, cyl, ball, geo, piece, sky, lamp, bits, icon, cell, res, fogR, C };
})();
