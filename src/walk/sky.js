// Sky, sea and light. One number, 0 (morning) to 1 (night), drives all of it.
import * as THREE from 'three';
import { C, lerp, shoreZ } from './terrain.js';

const keys = [
  {
    t: 0.0,
    top: '#5db4e6',
    hor: '#eef7f8',
    sun: '#fffdf2',
    si: 2.4,
    sky: '#d8efff',
    gnd: '#a9b99a',
    hi: 1.4,
    deep: '#1277a8',
    shal: '#6fd6d2',
    el: 32,
    az: 118,
    n: 0,
  },
  {
    t: 0.35,
    top: '#2f97dc',
    hor: '#d9f1f8',
    sun: '#ffffff',
    si: 2.6,
    sky: '#d8f0ff',
    gnd: '#a9b99a',
    hi: 1.45,
    deep: '#0c689f',
    shal: '#62d4d6',
    el: 50,
    az: 75,
    n: 0,
  },
  {
    t: 0.62,
    top: '#4a93d6',
    hor: '#f4f0c8',
    sun: '#fff1bf',
    si: 2.4,
    sky: '#dfe8f4',
    gnd: '#a7b093',
    hi: 1.45,
    deep: '#176a9b',
    shal: '#7cd0c8',
    el: 26,
    az: 42,
    n: 0,
  },
  {
    t: 0.78,
    top: '#5b74c4',
    hor: '#f6b3c6',
    sun: '#ffcfd2',
    si: 2.0,
    sky: '#c9c8ee',
    gnd: '#9a93a8',
    hi: 1.65,
    deep: '#2c5796',
    shal: '#a5a8d0',
    el: 9,
    az: 24,
    n: 0.25,
  },
  {
    t: 0.89,
    top: '#333f92',
    hor: '#a87cc4',
    sun: '#c3b2ee',
    si: 1.0,
    sky: '#9196dc',
    gnd: '#6f709a',
    hi: 1.7,
    deep: '#203a7c',
    shal: '#6b74b4',
    el: 1.5,
    az: 20,
    n: 0.75,
  },
  {
    t: 1.0,
    top: '#0b1746',
    hor: '#3f5aa6',
    sun: '#b4c6ff',
    si: 1.1,
    sky: '#7690e0',
    gnd: '#3f4a80',
    hi: 1.45,
    deep: '#10265e',
    shal: '#3f64a8',
    el: 34,
    az: 48,
    n: 1,
  },
].map((k) => ({
  ...k,
  top: C(k.top),
  hor: C(k.hor),
  sun: C(k.sun),
  sky: C(k.sky),
  gnd: C(k.gnd),
  deep: C(k.deep),
  shal: C(k.shal),
}));

export function buildSky(scene, shadowSize) {
  const sunLight = new THREE.DirectionalLight('#fff', 2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sunLight.shadow.camera, {
    left: -34,
    right: 34,
    top: 34,
    bottom: -34,
    near: 1,
    far: 160,
  });
  sunLight.shadow.bias = -0.0008;
  sunLight.shadow.normalBias = 0.06;
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1);
  scene.add(sunLight, sunLight.target, hemi);
  scene.fog = new THREE.Fog('#fff', 45, 215);

  const u = {
    top: { value: C('#fff') },
    hor: { value: C('#fff') },
    sun: { value: C('#fff') },
    dir: { value: new THREE.Vector3() },
    deep: { value: C('#fff') },
    shal: { value: C('#fff') },
    night: { value: 0 },
    time: { value: 0 },
    near: { value: 45 },
    far: { value: 215 },
  };
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(700, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: u,
      vertexShader:
        'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 top,hor,sun,dir;uniform float night,time;varying vec3 d;
      float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);
        vec3 c=mix(hor,top,pow(smoothstep(0.,.62,y),.72));
        float s=dot(n,dir);float size=mix(.9988,.9993,night);
        c+=sun*pow(max(s,0.),18.)*.22*(1.-night*.7)+sun*pow(max(s,0.),260.)*.3;
        c=mix(c,mix(sun*1.3,vec3(.95,.97,1.),night),smoothstep(size-.0003,size,s)*step(-.02,n.y));
        vec3 g=floor(n*170.);float st=step(.9972,h(g))*smoothstep(.5,.0,length(fract(n*170.)-.5));
        c+=st*night*night*smoothstep(.03,.3,n.y)*(.6+.4*sin(time*2.+h(g+1.)*40.));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  dome.renderOrder = -1;
  dome.frustumCulled = false;
  scene.add(dome);

  // The sea is a strip mesh that follows the shoreline, so foam always knows how far the rocks are.
  const rows = [-6, -1, 0, 1.2, 2.5, 4, 6, 9, 13, 19, 28, 42, 65, 100, 160, 260, 460],
    pos = [],
    shore = [],
    idx = [];
  const x0 = -330,
    x1 = 720,
    step = 1.6,
    cols = Math.round((x1 - x0) / step);
  for (let i = 0; i <= cols; i++) {
    const x = x0 + i * step,
      s = shoreZ(Math.min(400, Math.max(-110, x)));
    for (const r of rows) {
      pos.push(x, 0, s + r);
      shore.push(r);
    }
  }
  const n = rows.length;
  for (let i = 0; i < cols; i++)
    for (let r = 0; r < n - 1; r++) {
      const a = i * n + r;
      idx.push(a, a + 1, a + n, a + n, a + 1, a + n + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('shore', new THREE.Float32BufferAttribute(shore, 1));
  g.setIndex(idx);
  const sea = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: u,
      side: THREE.DoubleSide,
      vertexShader: `attribute float shore;uniform float time;varying vec3 w;varying float s;
      void main(){vec3 p=position;s=shore;p.y+=sin(p.x*.22+time*.9)*.1+sin(p.z*.3-time*1.1)*.1;w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform vec3 top,hor,sun,dir,deep,shal;uniform float time,near,far,night;varying vec3 w;varying float s;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){
        vec3 v=normalize(w-cameraPosition);float dist=length(w-cameraPosition);
        float a=n2(w.xz*vec2(.5,.9)+time*.45),b=n2(w.xz*vec2(1.3,1.9)-time*.55);
        vec3 nrm=normalize(vec3((a-.5)*.34+(b-.5)*.2,1.,(b-.5)*.34+(a-.5)*.2));
        vec3 c=mix(shal,deep,smoothstep(0.,15.,s+(a-.5)*5.));
        float fres=pow(1.-max(dot(-v,nrm),0.),3.);
        c=mix(c,mix(hor,top,.35),fres*.55);
        c+=(a*b-.25)*.10;
        float sp=max(dot(reflect(v,nrm),dir),0.);
        c+=sun*(pow(sp,90.)*.9+pow(sp,14.)*.16);
        float k=n2(w.xz*.9+time*.12);
        float wave=sin(s*1.25+time*.85+k*4.);
        float foam=smoothstep(1.5,.2,s+(k-.5)*2.2)+smoothstep(.86,.98,wave)*smoothstep(8.,1.,s)*step(.35,k);
        c=mix(c,mix(vec3(.97,.99,1.),hor*.75,night*.65),clamp(foam,0.,1.)*.88);
        float far2=far*1.7;c=mix(c,hor,smoothstep(near*1.5,far2,dist));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  );
  sea.frustumCulled = false;
  scene.add(sea);

  const dir = u.dir.value;
  return {
    night: 0,
    update(t, time, focus, camera) {
      let i = 0;
      while (i < keys.length - 2 && t > keys[i + 1].t) i++;
      const a = keys[i],
        b = keys[i + 1],
        f = Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t)));
      u.top.value.lerpColors(a.top, b.top, f);
      u.hor.value.lerpColors(a.hor, b.hor, f);
      u.sun.value.lerpColors(a.sun, b.sun, f);
      u.deep.value.lerpColors(a.deep, b.deep, f);
      u.shal.value.lerpColors(a.shal, b.shal, f);
      const el = (lerp(a.el, b.el, f) * Math.PI) / 180,
        az = (lerp(a.az, b.az, f) * Math.PI) / 180;
      dir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
      this.night = u.night.value = lerp(a.n, b.n, f);
      u.time.value = time;
      sunLight.color.copy(u.sun.value);
      sunLight.intensity = lerp(a.si, b.si, f);
      // keep shadows a sane length when the sun is nearly down
      sunLight.target.position.copy(focus);
      sunLight.position.set(dir.x, Math.max(dir.y, 0.32), dir.z).multiplyScalar(80).add(focus);
      hemi.color.lerpColors(a.sky, b.sky, f);
      hemi.groundColor.lerpColors(a.gnd, b.gnd, f);
      hemi.intensity = lerp(a.hi, b.hi, f);
      scene.fog.color.copy(u.hor.value);
      dome.position.copy(camera.position);
    },
  };
}
