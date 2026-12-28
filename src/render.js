// Rendering: warm low sun, soft sky light, textured ground, a real sea. Everything is lit by one shared
// function that knows the time of day at each spot, because day and night exist at once on a small planet.
import * as THREE from 'three'

const v4 = (n) => Array.from({ length: n }, () => new THREE.Vector4(0, 0, 0, 0))
export const U = {
  uTime: { value: 0 },
  uSun: { value: new THREE.Vector3(1, 0, 0) },
  uLight: { value: new THREE.Vector3(0, 1, 0) },
  uUp: { value: new THREE.Vector3(0, 0, 1) },
  uPlayer: { value: new THREE.Vector4(0, 0, 0, 0) }, // w = wading ripple strength
  uBob: { value: new THREE.Vector4(0, 0, 0, 0) }, // w = ripple strength
  uLamps: { value: v4(4) }, // nearest lamps, w = reach
  uShadowMap: { value: null },
  uShadowMat: { value: new THREE.Matrix4() },
  uShadowOn: { value: 1 },
  uInside: { value: 0 }, // 1 while you are in a room
  uSunV: { value: new THREE.Vector3(0, 0, 1) }, // the way the sun is moving: tells dawn from dusk
  uWx: { value: new THREE.Vector4(0, 0, 0, 0) }, // weather where you are: cloud cover, rain, fog, wind
  uFlash: { value: 0 }, // lightning
  uHaze: { value: 1 }, // less than 1 through the telescope
  uMoon: { value: 1 }, // 0 while the moon is missing from the water
  uDread: { value: 0 }, // 1 over the Long Drop: the day goes out of everything
  uUnder: { value: 0 }, // 1 while the camera is below the sea
  uRip: { value: v4(14).map((v) => v.set(0, 0, 0, -99)) }, // spreading rings on the water, w = when each began
  uRipA: { value: new Float32Array(14) }, // how strong each ring is
}

const NOISE = /* glsl */ `
float hash(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
`
// how high the sun stands over a spot, as weights for day and for the golden hour
const TIME = /* glsl */ `
uniform vec3 uSunV; uniform vec4 uWx; uniform float uUnder, uFlash, uHaze, uDread, uMoon;
float dayAt(float e){ return smoothstep(-.2,.22,e)*(1.-.86*uDread); }
float duskAt(float e){ return smoothstep(.50,.04,abs(e-.05)); }
float riseAt(vec3 up){ return smoothstep(-.22,.22,dot(up,uSunV)); } // 1 at dawn, 0 at dusk
vec3 skyCol(vec3 v){
  float s = dot(uUp,uSun), day = dayAt(s), dusk = duskAt(s), rise = riseAt(uUp), y = max(dot(v,uUp)+.12*day,-.02), sd = max(dot(v,uSun),0.); // the horizon of a small planet sits low
  vec3 da = mix(mix(vec3(.92,.31,.27),vec3(1.72,.58,.12),sd*sd), mix(vec3(.82,.55,.63),vec3(1.62,.88,.46),sd*sd), rise), db = mix(vec3(.60,.20,.38), vec3(.66,.50,.68), rise), dc = mix(vec3(.085,.085,.27), vec3(.17,.32,.54), rise);
  vec3 a = mix(vec3(.78,.80,.73), da, dusk), b = mix(vec3(.25,.52,.67), db, dusk), c = mix(vec3(.030,.17,.40), dc, dusk);
  a = mix(vec3(.050,.085,.165), a, day); b = mix(vec3(.024,.044,.105), b, day); c = mix(vec3(.009,.016,.050), c, day);
  vec3 k = mix(mix(a,b,smoothstep(-.02,mix(.17,.26,dusk),y)), c, smoothstep(.12,mix(.62,.8,dusk),y));
  vec3 grey = mix(vec3(.026,.032,.052), mix(mix(vec3(.60,.64,.66),vec3(.30,.35,.41),smoothstep(.0,.7,y)), mix(vec3(.46,.33,.32),vec3(.20,.20,.27),smoothstep(.0,.6,y)), dusk), day)*(1.-.42*uWx.y-.36*uWx.y*uWx.w);
  k = mix(k, grey, uWx.x*.92)*mix(vec3(1.),vec3(.62,1.02,.98),uDread) + vec3(.50,.55,.75)*uFlash;
  return k + mix(vec3(1.,.62,.32), mix(vec3(1.,.36,.10),vec3(1.,.60,.38),rise), dusk)*(pow(sd,14.)*.32+pow(sd,4.)*.22*dusk)*day*(1.-uWx.x);
}
// what the sea looks like when you peer into it, or stand in it
vec3 deepCol(vec3 v, vec3 up){ float e = dot(up,uSun), day = dayAt(e); return mix(vec3(.006,.060,.095), vec3(.045,.330,.350), smoothstep(-.75,.95,dot(v,up)))*mix(vec3(.10,.15,.26), mix(vec3(1.),vec3(.95,.62,.60),duskAt(e)), day)*(1.-.40*uWx.x); }`

// The swell: three long waves crossing each other, higher the harder it blows and flat near the shore. The same sums below for whatever floats on it
const SWELL = /* glsl */ `
float swell(vec3 q, float deep, out vec3 g){
  float a = (.025+.50*uWx.w*uWx.w)*smoothstep(.25,3.,deep), t = uTime, A = dot(q,vec3(.30,.18,.24))+t*1.05, B = dot(q,vec3(-.28,.42,.34))-t*1.4, C = dot(q,vec3(.62,-.50,.55))+t*2.;
  g = a*(cos(A)*.5*vec3(.30,.18,.24)+cos(B)*.3*vec3(-.28,.42,.34)+cos(C)*.2*vec3(.62,-.50,.55)); return a*(sin(A)*.5+sin(B)*.3+sin(C)*.2);
}`
const VERT = /* glsl */ `
#include <common>
#include <skinning_pars_vertex>
attribute vec3 aTint; attribute vec2 aFx;   // aFx: glow, sway
#ifdef DRESS
attribute float aPart; uniform vec4 uDress[8]; uniform vec3 uRef[8]; varying vec4 vDress; varying vec3 vRef;
#endif
#ifdef SWIM
uniform vec3 uBeat; // phase of the tail, how wide it swings, turning
#endif
#ifdef STROLL
uniform vec3 uStroll; // phase of the step, how fast, top of the legs
#endif
#ifdef GAIT
uniform vec4 uLimb, uHead, uWay, uGait, uNeck; // see the table in animals.js
vec3 turn3(vec3 p, float a, float b){ float c = cos(a), s = sin(a); p = vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z); c = cos(b); s = sin(b); return vec3(c*p.x+s*p.z, p.y, c*p.z-s*p.x); }
#endif
#ifdef BEND
uniform vec4 uBend, uJaw; uniform float uHinge; // uBend: 0 swims / 1 stands, side to side, phase, curl. uJaw: hinge y, hinge z, open, length
#endif
#ifdef FLEX
uniform vec4 uFlex; // how bowed, to the side, how long
#endif
#ifdef TALK
attribute float aMouth; uniform vec2 uTalk;
#endif
uniform float uTime; uniform vec4 uPlayer, uWx;
#ifdef WAVES
${SWELL}
#endif
varying vec3 vW, vWN, vTint; varying vec2 vUv; varying float vZ, vGlow, vU;
void main(){
  vec3 objectNormal = normal; vec3 transformed = position; vU = 1.;
  #ifdef TALK
    if(aMouth>0.){ transformed.y = aMouth+(transformed.y-aMouth)*uTalk.y; transformed.x *= uTalk.x; } // lips: aMouth is how high the upper one is
  #endif
  #ifdef STROLL
    if(transformed.y<uStroll.z){ float q = 1.-transformed.y/uStroll.z, a = uStroll.x+(transformed.x>0.?0.:3.1416); transformed.z += sin(a)*q*.17*uStroll.y; transformed.y += max(0.,cos(a))*q*.09*uStroll.y; }
  #endif
  #ifdef GAIT
    { vec3 q = transformed; float ph = uGait.x, go = uGait.y, s = q.x>0.?1.:-1., leg = clamp((uLimb.x-q.y)/uLimb.x,0.,1.)*step(uLimb.y,abs(q.x))*step(uWay.y,q.z);
      float a = ph+(uWay.x<.5 ? (s*q.z>0.?0.:3.1416) : uWay.x<1.5 ? (s>0.?0.:3.1416) : q.z*20.+(s>0.?0.:2.4));
      if(uWay.x>1.5) transformed.x += sin(a)*leg*uLimb.z*go; else transformed.z += sin(a)*leg*uLimb.z*go;
      transformed.y += max(0.,cos(a))*leg*uLimb.w*go; transformed.z += sign(q.z)*leg*uGait.z*uLimb.z*1.5; transformed.z *= 1.+uGait.z*.10;
      float t = max(0.,uWay.y-q.z); transformed.x += sin(uGait.w-t*4.5)*t*uWay.z; transformed.y += sin(uGait.w*.5)*t*uWay.z*.25;
      transformed.x += sin(ph-q.z*6.)*uWay.w*go;
      if(uNeck.w>0.){ float f = smoothstep(.135,.18,abs(q.x))*step(.09,q.y)*step(q.y,.42); transformed.x += s*(.42-q.y)*f*uNeck.w; transformed.y += (.42-q.y)*f*uNeck.w*.45; }
      float m = smoothstep(-.05,.05,dot(q.yz-uHead.xy,uHead.zw))*step(uWay.y,q.z); vec3 o = vec3(0.,uHead.xy); if(m>0.){ transformed = mix(transformed, o+turn3(transformed-o,uNeck.x,uNeck.y), m); objectNormal = normalize(mix(objectNormal, turn3(objectNormal,uNeck.x,uNeck.y), m)); }
      transformed.z -= max(0.,q.y-.40)*m*uNeck.z; }
  #endif
  #ifdef FLEX
    if(transformed.y>0.){ float H = uFlex.z, f = min(transformed.y/H,1.), c = max(uFlex.x,.001), a = c*f, z = transformed.z; transformed.y = H*sin(a)/c-z*sin(a); transformed.z = H*(1.-cos(a))/c+z*cos(a); transformed.x += uFlex.y*f*f*H; } // a rod under load
  #endif
  #ifdef BEND
    if(uHinge!=0.){ float c = cos(uHinge), s = sin(uHinge); vec2 q = transformed.yz-uJaw.xy, m = objectNormal.yz; transformed.yz = uJaw.xy+vec2(c*q.x-s*q.y, s*q.x+c*q.y); objectNormal.yz = vec2(c*m.x-s*m.y, s*m.x+c*m.y); } // a lower jaw on its own hinge
    { float d = uHinge!=0. ? 0. : max(0.,transformed.z-uJaw.y); if(d>0. && transformed.y>uJaw.x-uJaw.w){ float k = clamp((transformed.y-uJaw.x)/.05,-1.,1.); transformed.y += (k>0. ? k*.55 : k)*d*uJaw.z; transformed.z -= d*uJaw.z*.18; }
      if(uBend.x<.5){ float f = clamp((.7-transformed.z)/2.8,0.,1.); transformed.x += sin(uBend.z-f*3.)*(f*f+.06)*uBend.y; objectNormal.z += cos(uBend.z-f*3.)*f*uBend.y*1.4*sign(objectNormal.x+1e-4); objectNormal = normalize(objectNormal); }
      else { float H = 3.3, y0 = -.5, h = transformed.y-y0, f = clamp(h/H,0.,1.), c = abs(uBend.w)<.02 ? .02 : uBend.w, a = c*f, z = transformed.z, up = max(0.,h-H); transformed.x += sin(uBend.z-f*3.2)*f*uBend.y;
        if(h>0.){ transformed.y = y0+H*sin(a)/c-z*sin(a)+up*cos(a); transformed.z = H*(1.-cos(a))/c+z*cos(a)+up*sin(a); vec3 n0 = objectNormal; objectNormal.y = n0.y*cos(a)-n0.z*sin(a); objectNormal.z = n0.y*sin(a)+n0.z*cos(a); } } }
  #endif
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  #ifdef SWIM
    { float f = aFx.y, a = uBeat.x-f*4.4; transformed.x += (sin(a)*.17*uBeat.y+uBeat.z*.3)*f*f; objectNormal.z += cos(a)*f*.7*uBeat.y*sign(objectNormal.x+1e-4); objectNormal = normalize(objectNormal); } // the bend runs from head to tail
  #endif
  vec4 p = vec4(transformed,1.); vec3 n = objectNormal; vTint = aTint;
  #ifdef DRESS
    { int i = int(aPart+.5); vDress = uDress[i]; vRef = uRef[i]; }
  #endif
  #ifdef USE_INSTANCING
    n = mat3(instanceMatrix)*n;
    #ifdef GRASS
      vec3 o = instanceMatrix[3].xyz; float far = distance(o,uPlayer.xyz); vU = position.y;
      p.xyz *= 1.-smoothstep(GRASS*.62,GRASS,far+fract(o.x*7.3+o.y*3.1)*4.);
      p = instanceMatrix*p;
      vec3 up = normalize(o); vec3 g = vec3(sin(uTime*1.7+o.x*1.4+o.y),sin(uTime*1.4+o.z*1.6),cos(uTime*1.5+o.x+o.z));
      vec3 push = p.xyz-uPlayer.xyz; float d = length(push); push = normalize(push-up*dot(push,up)+1e-4)*(1.-smoothstep(.15,.75,d));
      p.xyz += vU*vU*(g*(.045+.10*uWx.w)+push*.22);
    #else
      p = instanceMatrix*p;
    #endif
    #ifdef USE_INSTANCING_COLOR
      #ifdef TREE
        vTint = mix(vTint, vTint*instanceColor, step(.5,aFx.y)); // only the leaves change colour
      #else
        vTint *= instanceColor;
      #endif
    #endif
  #endif
  vec4 w = modelMatrix*p;
  #ifdef SWIM
  #else
  w.xyz += aFx.y*(.05+.09*uWx.w)*vec3(sin(uTime*1.3+w.y*.9+w.x), sin(uTime*1.1+w.z*1.1), cos(uTime*1.2+w.x*.8));
  w.xyz += aFx.y*(.012+.02*uWx.w)*vec3(sin(uTime*3.7+w.y*6.), sin(uTime*4.1+w.z*7.), cos(uTime*3.3+w.x*6.));
  #endif
  #ifdef WAVES
  { vec3 g0; w.xyz += normalize(w.xyz)*swell(w.xyz, -aFx.x*8., g0); }
  #endif
  vW = w.xyz; vWN = normalize(mat3(modelMatrix)*n); vUv = uv; vGlow = aFx.x;
  vec4 v = viewMatrix*w; vZ = -v.z; gl_Position = projectionMatrix*v;
}`

const HEAD = /* glsl */ `
precision highp float;
layout(location=0) out highp vec4 oColor;
varying vec3 vW, vWN, vTint; varying vec2 vUv; varying float vZ, vGlow, vU;
uniform float uTime, uShadowOn, uInside; uniform vec3 uSun, uLight, uUp; uniform vec4 uPlayer, uBob, uLamps[4];
uniform highp sampler2D uShadowMap; uniform mat4 uShadowMat;
${NOISE}${TIME}
float shadowAt(vec3 p){
  vec4 s = uShadowMat*vec4(p,1.); vec3 c = s.xyz/s.w*.5+.5;
  if(uShadowOn<.5 || any(lessThan(c,vec3(.004))) || any(greaterThan(c,vec3(.996)))) return 1.;
  float a = 0., t = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283; mat2 r = mat2(cos(t),sin(t),-sin(t),cos(t));
  for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) a += step(c.z-.0016, textureLod(uShadowMap, c.xy+(r*vec2(i,j))*.00062, 0.).r);
  vec2 e = smoothstep(.5,.42,abs(c.xy-.5)); return mix(1., a/9., e.x*e.y);
}
// albedo and result are linear light; soft = how far light wraps round the form (skin, leaves, cloth)
vec3 shade(vec3 a, vec3 N, float rough, float soft, float spec){
  vec3 up = normalize(vW), V = normalize(cameraPosition-vW);
  vec3 c; // one way out only: an early return makes Chrome on Windows complain about every shader
  if(uInside>.5){ // a lamp-lit room: warm from above, cool from the windows
    float s0 = shadowAt(vW + N*.04 + up*.02), l0 = clamp((dot(N,uLight)+soft)/(1.+soft),0.,1.)*mix(.25,1.,s0), h0 = dot(N,up)*.5+.5;
    vec3 c0 = a*(vec3(1.12,.86,.58)*l0 + mix(vec3(.26,.19,.15),vec3(.40,.37,.36),h0) + vec3(.14,.20,.27)*max(dot(N,normalize(uLight*.3-up*.2)),0.));
    vec3 H0 = normalize(V+uLight); c = c0 + vec3(1.,.8,.55)*spec*pow(max(dot(N,H0),0.), mix(90.,6.,rough))*(1.-rough)*.35*s0;
  } else {
  float e = dot(up,uSun), day = dayAt(e), dusk = duskAt(e)*day, rise = riseAt(up), gl = uWx.x;
  float sh = shadowAt(vW + N*.05 + up*.02)*(1.-.34*day*(1.-gl)*smoothstep(.50,.72,noise(up*7.5+vec3(uTime*.016,0.,uTime*.011)))), nl = dot(N,uLight), l = clamp((nl+soft)/(1.+soft),0.,1.)*mix(1.,sh,.94);
  vec3 sun = mix(vec3(.10,.15,.30), mix(vec3(1.50,1.13,.76), mix(vec3(1.70,.66,.28),vec3(1.50,.92,.66),rise), dusk), day)*(1.-.74*gl)*(1.-.25*uWx.y*uWx.w) + vec3(1.2,1.3,1.7)*uFlash;
  float h = dot(N,up)*.5+.5;
  vec3 amb = mix(mix(vec3(.030,.034,.055), vec3(.052,.080,.165), h), mix(mix(vec3(.24,.20,.16), vec3(.36,.46,.54), h), mix(mix(vec3(.21,.12,.12),vec3(.34,.27,.42),h), mix(vec3(.19,.16,.17),vec3(.38,.38,.50),h), rise), dusk), day);
  amb = mix(amb, vec3(dot(amb,vec3(.33)))*vec3(.96,1.02,1.10)*(1.12-.42*uWx.y*uWx.w), gl*.85);
  c = a*(sun*l + amb);
  vec3 H = normalize(V+uLight); float nh = max(dot(N,H),0.), nv = max(dot(N,V),.02), r2 = max(rough*rough,.02), q = nh*nh*(r2*r2-1.)+1., F = .04+.96*pow(1.-max(dot(V,H),0.),5.);
  c += sun*l*spec*F*min(r2*r2/(3.14*q*q)*.25/mix(nv,1.,.4), 6.);
  c += skyCol(reflect(-V,N))*spec*(1.-rough)*(1.-rough)*(.04+.5*pow(1.-nv,5.));
  if(day<1.) for(int i=0;i<4;i++) if(uLamps[i].w>0.){ vec3 d = uLamps[i].xyz-vW; float k = length(d); c += a*vec3(2.5,1.36,.58)*(1.-day)*pow(max(1.-k/uLamps[i].w,0.),1.8)*(.35+.65*max(dot(N,d/k),0.)); }
  c += a*vec3(.62,.40,.22)*(1.-day)*pow(max(1.-distance(vW,uPlayer.xyz)/5.5,0.),1.5); // your own small lantern
  }
  return c;
}
vec3 air(vec3 c){
  if(uInside>.5) return c;
  vec3 o = vW-cameraPosition, up = normalize(vW); float L = length(o), dw = 120.-length(vW); vec3 v = o/L;
  if(uUnder>.5){ // both of you are under water: everything fades into blue-green
    float cd = max(120.-length(cameraPosition),.05), path = dw>-.05 ? L : L*cd/(cd-dw);
    c *= exp(-path*vec3(.13,.030,.022)); return mix(c, deepCol(v,uUp), 1.-exp(-path*.062));
  }
  if(dw>.03){ // seen from above, through the surface
    float path = dw/max(-dot(v,up),.30); c *= exp(-(path+dw)*vec3(.20,.040,.034)); c = mix(c, deepCol(vec3(0.),up)*vec3(.55,.80,.90), 1.-exp(-path*.150));
  }
  float fog = uWx.z, mist = riseAt(uUp)*duskAt(dot(uUp,uSun))*.5; // mornings are a little misty
  return mix(c, skyCol(normalize(v-uUp*min(dot(v,uUp)-.04,0.))), mix(.78,.97,fog)*(1.-exp(-max(vZ-mix(12.,2.,fog),0.)*(.0125+.075*fog+.012*mist+.010*uWx.y)*uHaze)));
}
vec3 lin(vec3 c){ return pow(c,vec3(2.2)); }
`
const BUMP = /* glsl */ `
vec3 bump(vec3 N, vec2 t, float k){
  t = (t*2.-1.)*k; t.y = -t.y; vec3 q0 = dFdx(vW), q1 = dFdy(vW); vec2 a = dFdx(vUv), b = dFdy(vUv);
  vec3 A = cross(q1,N), B = cross(N,q0), T = A*a.x+B*b.x, W = A*a.y+B*b.y; float d = max(dot(T,T),dot(W,W)), s = d<=0.?0.:inversesqrt(d);
  return normalize(T*(t.x*s)+W*(t.y*s)+N*sqrt(max(1.-dot(t,t),.05)));
}`
// ground textures wrapped on to the sphere from three sides
const TRI = /* glsl */ `
vec3 gW, gX, gY, gB; float gV;
void triSet(vec3 n){ gW = pow(abs(n),vec3(7.)); gW /= gW.x+gW.y+gW.z; gX = dFdx(vW); gY = dFdy(vW); }
float tri(sampler2D t, float s, vec3 o){ // returns height; leaves slope in gB and tone in gV
  vec3 p = vW*s+o; gB = vec3(0.); gV = 0.; float h = 0.;
  if(gW.x>.03){ vec4 c = textureGrad(t,p.zy,gX.zy*s,gY.zy*s); gB += gW.x*vec3(0.,c.y*2.-1.,c.x*2.-1.); h += gW.x*c.z; gV += gW.x*c.w; }
  if(gW.y>.03){ vec4 c = textureGrad(t,p.xz,gX.xz*s,gY.xz*s); gB += gW.y*vec3(c.x*2.-1.,0.,c.y*2.-1.); h += gW.y*c.z; gV += gW.y*c.w; }
  if(gW.z>.03){ vec4 c = textureGrad(t,p.xy,gX.xy*s,gY.xy*s); gB += gW.z*vec3(c.xy*2.-1.,0.); h += gW.z*c.z; gV += gW.z*c.w; }
  return h;
}
vec3 tilt(vec3 N, vec3 g, float k){ return normalize(N - k*(g-N*dot(g,N))); }`

const TERRAIN = (n) => /* glsl */ `
${HEAD}${TRI}
uniform vec3 uRC[${n}], uGrass[${n}], uGrass2[${n}]; uniform float uR; uniform sampler2D tSand, tTurf, tRock, tSnow;
void main(){
  vec3 N = normalize(vWN), up = normalize(vW); float h = length(vW)-uR; triSet(N);
  float n1 = noise(vW*.55), n2 = noise(vW*1.6);
  vec3 q = normalize(vW + (vec3(noise(vW*.8),noise(vW*.8+9.),noise(vW*.8+21.))-.5)*4.5);
  int b = 0; float bd = -2., b2 = -2.;
  for(int i=0;i<${n};i++){ float d = dot(q,uRC[i]); if(d>bd){b2=bd;bd=d;b=i;} else b2=max(b2,d); }
  float slope = dot(N,up), beach = b==3 ? 1.05 : b==5 ? .8 : b==4 ? .16 : .46, frost = b==2 ? smoothstep(0.,.05,bd-b2) : 0.;
  float hs = tri(tSand,.34,vec3(0.)); vec3 g = gB*.55; float tone = gV;
  vec3 col = mix(vec3(.46,.33,.20), vec3(.78,.63,.44), .25+.75*tone)*(.90+.2*n1); col = mix(col, vec3(.46,.52,.60)*(.8+.3*tone), frost); float ro = .95;
  if(b==4) col = mix(col, vec3(.21,.17,.10)*(.7+.6*tone), .8); if(b==5) col = mix(col, vec3(.105,.090,.095)*(.6+.9*tone), .92); // mud, black sand
  float wet = max(1.-smoothstep(.02,.30,h+(n2-.5)*.16), uWx.y*.62*(1.-frost)); col *= mix(vec3(1.), vec3(.50,.48,.47), wet); ro = mix(ro,.32,wet);
  float turf = h-beach-(n1-.5)*.7-(n2-.5)*.24;
  if(turf>-.25 && frost<1.){
    float k = tri(tTurf,.42,vec3(.3)); vec3 a = mix(uGrass2[b]*.62, uGrass[b]*.86, smoothstep(.44,.56,n2+(gV-.5)*.12)); a = mix(a, uGrass[b]*1.02, smoothstep(.60,.68,n1+(n2-.5)*.2)*.8); // painted patches rather than real turf
   
    if(b==5) a = mix(vec3(.060,.052,.056), vec3(.21,.17,.165), smoothstep(.15,.95,gV*.7+n2*.3)); // ash
    float m = smoothstep(-.06,.06,turf+(k-hs)*.13)*(1.-frost); col = mix(col,a,m); g = mix(g,gB*.22,m); ro = mix(ro,.95,m);
  }
  float snow = max(frost*smoothstep(-.12,.10,turf), (b==5||b==4||b==3) ? 0. : smoothstep(-.1,.2,min(h-6.4-(n1-.5)*2., (slope-.6)*3.)));
  if(snow>0.){ float k = tri(tSnow,.28,vec3(.7)); vec3 a = mix(vec3(.62,.72,.86), vec3(.93,.95,.98), .35+.65*k); col = mix(col,a,snow); g = mix(g,gB*.45,snow); ro = mix(ro,.62,snow); }
  float cliff = smoothstep(.0,.10,.80+(n2-.5)*.14-slope);
  if(cliff>0.){ float k = tri(tRock,.30,vec3(.1)); vec3 a = mix(b==2?vec3(.17,.20,.27):vec3(.20,.165,.15), b==2?vec3(.46,.52,.60):vec3(.52,.44,.38), smoothstep(.15,.9,gV)); a *= .8+.35*noise(vec3(h*2.6+n1*2.)); if(b==5) a *= vec3(.42,.34,.36); col = mix(col,a,cliff); g = mix(g,gB*1.5,cliff); ro = mix(ro,.85,cliff); }
  N = tilt(N,g,1.);
  vec3 c = shade(col,N,ro,.06,mix(.5,1.,wet));
  if(h<-.05 && uInside<.5){ float w1 = noise(vW*1.5+vec3(uTime*.35,0.,uTime*.22)), w2 = noise(vW*1.9-vec3(0.,uTime*.30,uTime*.26)+5.), k = pow(1.-abs(w1+w2-1.),9.); c *= 1.+k*1.15*smoothstep(-.05,-.5,h)*exp(h*.16)*dayAt(dot(up,uSun))*(1.-uWx.x*.8); } // sunlight dancing on the sea floor
  if(b==5 && h>1.){ // the crater glows, and so do a few cracks running down from it
    float r = distance(vW,uRC[5]*length(vW)), j = noise(vW*1.1+vec3(uTime*.10)), v = 1.-smoothstep(.0,.055,abs(noise(vW*.50+3.)-.5)), pool = 1.-smoothstep(3.3,3.9,r+(n2-.5)*1.2);
    float crust = smoothstep(.42,.60,noise(vW*1.7+vec3(0.,uTime*.06,0.))*.6+j*.4), glow = max(pool*mix(1.,.10,crust), v*(1.-smoothstep(9.,24.,r))*(.55+.45*sin(uTime*.9+r))*.8);
    c = mix(c, mix(vec3(1.7,.20,.02), vec3(2.6,1.15,.22), j*glow), clamp(glow,0.,1.)); c += vec3(.9,.22,.05)*.30*(1.-smoothstep(3.,8.,r));
  }
  oColor = vec4(air(c),1.);
}`

export function swell(d, deep) {
  const w = U.uWx.value.w, k = Math.min(1, Math.max(0, (deep - 0.25) / 2.75)), a = (0.025 + 0.5 * w * w) * k * k * (3 - 2 * k), t = U.uTime.value; if (!a) return 0; const x = d.x * 120, y = d.y * 120, z = d.z * 120
  return a * (Math.sin(x * 0.3 + y * 0.18 + z * 0.24 + t * 1.05) * 0.5 + Math.sin(-x * 0.28 + y * 0.42 + z * 0.34 - t * 1.4) * 0.3 + Math.sin(x * 0.62 - y * 0.5 + z * 0.55 + t * 2) * 0.2)
}
const WATER = /* glsl */ `
${HEAD}${TRI}${SWELL}
uniform sampler2D tSea, tLace; uniform vec4 uRip[14]; uniform float uRipA[14];
float ring(vec3 c, float s, float speed){ float d = distance(vW,c); if(s<=0. || d>2.6*s) return 0.; return sin(d*13.-uTime*speed*8.)*(1.-d/(2.6*s))*smoothstep(0.,.12,d); }
void main(){
  float depth = -vGlow*8.;                               // terrain height travels in aFx.x
  vec3 up = normalize(vW), V = normalize(cameraPosition-vW); triSet(up); float t = uTime, e = dot(up,uSun), day = dayAt(e), dusk = duskAt(e)*day;
  float h1 = tri(tSea,.16,vec3(t*.018,t*.011,-t*.014)); vec3 g = gB; float h2 = tri(tSea,.47,vec3(-t*.030,t*.024,t*.021)); g = g*.8+gB*.55;
  float far = clamp(9./max(vZ,1.),.25,1.), rp = ring(uBob.xyz,uBob.w,1.)+ring(uPlayer.xyz,uPlayer.w,1.3), crest = 0.;
  for(int i=0;i<14;i++){ float g0 = t-uRip[i].w; if(g0<0. || g0>3.) continue; float d0 = distance(vW,uRip[i].xyz), q = d0-g0*1.35-.08; if(abs(q)>.75) continue; float k = uRipA[i]*exp(-q*q*(16.-g0*3.))*(1.-g0/3.)*(1.-g0/3.); rp += sin(q*13.)*k*1.6; crest += k*smoothstep(.35,1.,exp(-q*q*60.)); }
  vec3 gs; float high = swell(vW, depth, gs);
  float bk = noise(vW*.21)*1.6+noise(vW*.7)*.35, ph = fract(depth*1.05+t*(.15+.09*uWx.w)+bk), la = smoothstep(.0,.05,depth)*smoothstep(1.7,.5,depth)*(.6+.5*uWx.w)*far, lip = smoothstep(.0,.07,ph)*smoothstep(.34,.07,ph)*la; // small waves rolling up the beach
  rp += lip*.75; crest += lip*.95;
  if(uWx.y>.02) for(int i=0;i<2;i++){ // raindrops: little rings opening and fading
    vec3 q0 = vW*(1.5+float(i)*.8)+float(i)*7.3, id = floor(q0), f0 = fract(q0)-.5; float s0 = hash(id), t0 = fract(t*(.9+s0*.5)+s0*9.), d1 = length(f0-(vec3(s0,hash(id+3.),hash(id+8.))-.5)*.5);
    float k0 = smoothstep(.07,.0,abs(d1-t0*.42))*(1.-t0)*uWx.y*far*1.5; rp += k0*.9; crest += k0*.35;
  }
  vec3 N = tilt(up,g,(.42+.55*uWx.w)*far); N = tilt(N,gs,1.5);
  vec3 dr = vec3(dFdx(rp),dFdy(rp),0.); N = normalize(N - (dFdx(vW)*dr.x/max(dot(dFdx(vW),dFdx(vW)),1e-5)+dFdy(vW)*dr.y/max(dot(dFdy(vW),dFdy(vW)),1e-5))*.022*step(1e-4,abs(rp)));
  float d = depth+(h1-.5)*.30, sh = mix(.45,1.,shadowAt(vW+up*.1));
  if(!gl_FrontFacing){ // the surface from below: a bright window overhead, a dark mirror around it
    vec3 v = -V, n = tilt(up,g,1.1); float cz = dot(v,n), w = smoothstep(.56,.74,cz); vec3 rf = normalize(v+up*.55-(n-up)*.9);
    vec3 c = mix(deepCol(reflect(v,n),up)*.9, skyCol(rf)*vec3(.62,1.0,.98)+vec3(1.,.95,.75)*pow(max(dot(rf,uSun),0.),40.)*day*(1.-uWx.x), w);
    c += vec3(.55,.85,.80)*pow(1.-abs(h1-.5)*2.,14.)*.35*day*(1.-uWx.x*.7)+crest*.4; float path = vZ; oColor = vec4(mix(c, deepCol(v,uUp), 1.-exp(-path*.062)),1.); return;
  }
  vec3 c = mix(vec3(.17,.50,.42), vec3(.030,.235,.275), smoothstep(.15,1.15,d)); c = mix(c, vec3(.010,.090,.150), smoothstep(.9,2.5,d)); c *= .80+.42*h2;
  vec3 lit = mix(vec3(.070,.115,.24), mix(vec3(1.0,.96,.90), mix(vec3(.90,.52,.44),vec3(.92,.78,.74),riseAt(up)), dusk), day)*sh*(1.-.42*uWx.x); c *= lit;
  float F = .025+.975*pow(1.-max(dot(N,V),0.),4.6); vec3 R = reflect(-V,N); R = normalize(R+up*max(0.,.03-dot(R,up))); c = mix(c, skyCol(R)*mix(.75,1.,sh), clamp(F,0.,.82));
  vec3 G = tilt(up,g,.55), S = mix(-uSun,uSun,step(0.,e)); c += mix(vec3(.42,.50,.70)*uMoon, mix(vec3(1.5,1.05,.62),vec3(1.7,.72,.30),dusk), day)*(1.-uWx.x)*pow(max(dot(G,normalize(V+S)),0.),190.)*2.4*smoothstep(.0,.12,abs(e))*sh;
  tri(tLace,.62,vec3(t*.012,0.,t*.009)); float lace = gV, b = noise(vW*1.3+t*.1), edge = d-.035-.035*sin(t*.8+b*5.);
  float foam = smoothstep(.055,.0,edge)*(.55+.45*smoothstep(.2,.6,lace)) + smoothstep(.36,.0,edge)*smoothstep(.38,.72,lace)*.85 + smoothstep(.12,.0,abs(edge-.62-b*.3))*smoothstep(.45,.8,lace)*.5;
  foam += smoothstep(.12,.40,high+(h2-.5)*.22)*uWx.w*smoothstep(.40,.78,lace)*.85; // white tops when it blows
  foam = clamp(foam + smoothstep(.5,.95,abs(rp))*.16 + crest*(.45+.55*lace), 0., 1.); c = mix(c, vec3(.95,.93,.86)*lit*1.05, foam*.9);
  float slant = max(dot(up,V),.02), chord = 120.*(1.-sqrt(1.-slant*slant)); // looking low across the water you see less and less into it, and never past the edge of the sea floor
  float a = max(mix(.16,.34,smoothstep(.02,4.5,d)), 1.-exp(-max(d,0.)/slant*.058)); a = max(a, smoothstep(.45,.85,d/max(chord,.01)));
  oColor = vec4(air(c), max(a, max(foam*.95, F)));
}`

const SKY = /* glsl */ `
${HEAD}
float fb(vec3 p){ return noise(p)*.52+noise(p*2.1+7.)*.27+noise(p*4.3+3.)*.14+noise(p*8.9)*.07; }
void main(){
  vec3 v = normalize(vW-cameraPosition); float y = dot(v,uUp), s = dot(uUp,uSun), day = dayAt(s), dusk = duskAt(s);
  if(uUnder>.5){ oColor = vec4(deepCol(v,uUp),1.); return; }
  float hb = dot(cameraPosition,v), hc = dot(cameraPosition,cameraPosition)-14395., hd = hb*hb-hc; // looking down past the edge of the sea floor you see deep water, never sky
  if(hb<0. && hd>0.){ float L = -hb-sqrt(hd); vec3 p = cameraPosition+v*L, up = normalize(p); float fog = uWx.z, mist = riseAt(uUp)*duskAt(dot(uUp,uSun))*.5; vec3 w = deepCol(vec3(0.),up)*vec3(.55,.80,.90);
    oColor = vec4(mix(w, skyCol(normalize(v-uUp*min(dot(v,uUp)-.04,0.))), mix(.78,.97,fog)*(1.-exp(-max(L-mix(12.,2.,fog),0.)*(.0125+.075*fog+.012*mist+.010*uWx.y)*uHaze))),1.); return; }
  vec3 c = skyCol(v); float clear = 1.-uWx.x;
  float sd = dot(v,uSun), md = dot(v,-uSun);
  if(day<1.){ vec3 g = v*46.; float st = hash(floor(g)+3.); c += vec3(1.,.93,.82)*step(.80,st)*smoothstep(mix(.10,.26,fract(st*37.)),.03,length(fract(g)-.5))*(.9+.5*sin(uTime*1.5+st*90.))*(1.-day)*clear*smoothstep(-.02,.16,y); }
  c = mix(c, vec3(1.25,1.18,.98)*(.82+.25*smoothstep(.35,.6,noise(v*46.))), smoothstep(.9958,.9964,md)*(1.-day)*clear); c += vec3(.20,.24,.36)*pow(max(md,0.),90.)*(1.-day)*clear;
  c += (vec3(2.6,1.9,1.1)*smoothstep(.9978,.9986,sd) + vec3(1.2,.75,.36)*pow(max(sd,0.),260.))*day*clear*clear;
  float rise = riseAt(uUp), H = y+.055; // clouds lie on two wide flat layers, so they shrink and crowd together towards the horizon
  if(H>.0){
    vec3 fl = v-uUp*y, ls = uSun-uUp*dot(uSun,uUp), hi = mix(vec3(.11,.14,.24), mix(vec3(1.20,1.10,.94),mix(vec3(1.45,.56,.26),vec3(1.38,.86,.66),rise),dusk), day), lo = mix(vec3(.030,.043,.092), mix(vec3(.45,.54,.66),mix(vec3(.38,.20,.32),vec3(.44,.40,.54),rise),dusk), day);
    hi = mix(hi, vec3(dot(hi,vec3(.33)))*.62, uWx.x); lo = mix(lo, vec3(dot(lo,vec3(.33)))*.62, uWx.x);
    vec3 q = fl/(H+.10)*1.5+cameraPosition*.004+uUp*3.+vec3(uTime*.004,0.,uTime*.003); float w = fb(q*vec3(1.,1.,1.)+noise(q*.8)*1.3), s1 = smoothstep(.50,.80,w)*.42; // high, thin and far
    c = mix(c, mix(hi,c,.35), s1*smoothstep(.0,.16,H)*clear);
    vec3 p = fl/(H+.045)*.62+cameraPosition*.012+vec3(uTime*.010,0.,uTime*.007)*(1.+uWx.w*2.); p += (noise(p*1.7)-.5)*.5; float a = fb(p), b = fb(p+ls*.20);
    float m = smoothstep(mix(.52,.30,uWx.x),mix(.70,.52,uWx.x),a), thin = smoothstep(.0,.13,H); vec3 cl = mix(lo,hi,smoothstep(-.10,.13,a-b+(1.-uWx.x)*.02));
    c = mix(c, mix(skyCol(normalize(fl+uUp*.03)),cl,mix(.35,1.,smoothstep(.02,.38,H))), m*thin*mix(.90,.97,uWx.x)); c += vec3(.7,.75,1.)*uFlash*m*.6;
  }
  oColor = vec4(c,1.);
}`

export function mat(fragmentShader, extra = {}, opts = {}) {
  return new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader, uniforms: { ...U, ...extra }, ...opts })
}
// models that carry a colour sheet and a bump + shine sheet
export const model = (color, bumps, { soft = 0.08, double = false, spec = 1, dress = null, tree = false, swim = 0, talk = false, wet = null } = {}) => mat(`${HEAD}${BUMP}
#ifdef WET
uniform vec2 uWet;
#endif
#ifdef DRESS
varying vec4 vDress; varying vec3 vRef;
#endif
uniform sampler2D tMap, tNrm;
void main(){
  #ifdef TREE
    { // leaves between you and the camera thin out so you can always see yourself
      vec3 o = cameraPosition, k = uPlayer.xyz+normalize(uPlayer.xyz)*1.1-o; float l = length(k), w = clamp(dot(vW-o,k)/(l*l),0.,.88), g = length(vW-o-k*w), f = l<18. ? 1.-smoothstep(.75,1.9,g) : 0.;
      if(f>.02 && f*1.04>fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))) discard;
    }
  #endif
  vec3 a = texture(tMap,vUv).rgb*lin(vTint);
  #ifdef DRESS
    if(vDress.w>0.){ vec3 L = vec3(.3,.59,.11); a = lin(vDress.rgb)*mix(vec3(dot(a,L)/dot(vRef,L)), clamp(a/vRef,0.,2.2), vDress.w); }
  #endif
  vec3 t = texture(tNrm,vUv).rgb, N = normalize(vWN)*(gl_FrontFacing?1.:-1.); N = bump(N,t.xy,1.);
  float ro = clamp(t.b,.08,1.);
  #ifdef WET
    if(uWet.x>.001){ float q = noise(vec3(vUv*13.,2.))*.6+noise(vec3(vUv*37.,7.))*.4, k = smoothstep(q-.12,q+.22,uWet.x*1.25); a *= mix(vec3(1.),vec3(.34,.36,.42),k*.95); ro = mix(ro,.13,k*.88); } // it dries in patches
  #endif
  vec3 c = shade(a,N,ro,${soft.toFixed(2)},${spec.toFixed(2)});
  #ifdef WET
    c = mix(c, vec3(1.35,.42,.34), uWet.y*.62); // the flash of being hit
  #endif
  if(vGlow>.5){ float n = 1.-dayAt(dot(normalize(vW),uSun)); c = mix(c, a*vec3(2.1,1.5,.85), .12+.88*n); }
  oColor = vec4(air(c),1.);
  #ifdef LURE
    if(vGlow>.5) oColor.rgb += a*vec3(1.9,1.35,.6)*exp(-vZ*.045)*(.85+.15*sin(uTime*2.1)); // eyes that carry through dark water
  #endif
}`, { tMap: { value: color }, tNrm: { value: bumps }, ...(dress && { uDress: { value: dress.map(() => new THREE.Vector4(0, 0, 0, 0)) }, uRef: { value: dress } }), ...(swim && { uBeat: { value: new THREE.Vector3(0, 1, 0) } }), ...(talk && { uTalk: { value: new THREE.Vector2(1, 1) } }), ...(wet && { uWet: wet }) }, { side: double ? THREE.DoubleSide : THREE.FrontSide, defines: { ...(dress && { DRESS: 1 }), ...(tree && { TREE: 1 }), ...(swim && { SWIM: 1 }), ...(talk && { TALK: 1 }), ...(wet && { WET: 1 }) } })
// the same material for one person only, so that it can get wet on its own
export const own = (m, uniforms, defines) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, uniforms: { ...m.uniforms, ...uniforms }, side: m.side, defines: { ...m.defines, ...defines } })
// what a boat sees of the thing below: its shape, its eyes and its mouth, wavering on the surface of the water. x: how clear, y: mouth, z: size
export const lurk = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime, uFlash: U.uFlash, uIt: { value: new THREE.Vector4(0, 0.5, 1, 0) } },
  vertexShader: `out vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `precision highp float; in vec2 q; out vec4 oColor; uniform float uTime, uFlash; uniform vec4 uIt;
float eye(vec2 p, float r){ return exp(-dot(p,p)/(r*r)); }
void main(){
  vec2 p = q/uIt.z; p += vec2(sin(p.y*2.3+uTime*1.7)+.5*sin(p.y*5.1-uTime*2.9), sin(p.x*2.1-uTime*1.4)+.5*sin(p.x*4.7+uTime*2.3))*.13;
  float a = atan(p.y,p.x), l = length(p), arms = 4.4+3.*pow(.5+.5*cos((a-.2)*8.+sin(l*.7+uTime*.8)*.7),2.2), body = 1.-smoothstep(arms*.55,arms,l); body = max(body, 1.-smoothstep(2.4,4.6,length((p-vec2(0.,-4.2))*vec2(1.,.85)))); body *= 1.-smoothstep(6.4,8.,l);
  vec2 e = vec2(abs(p.x)-2.1,p.y-3.); float g = eye(e,1.5)*.30+eye(e,.72)*1.1, m = length(p), w = 2.1*uIt.y;
  vec3 c = vec3(1.5,.86,.12)*g + vec3(1.,.55,.1)*(eye(vec2(abs(p.x)-3.6,p.y-1.3),.34)+eye(vec2(abs(p.x)-1.,p.y-3.95),.24))*.5 + vec3(.85,.10,.07)*exp(-pow((m-w)*1.5,2.))*.38*smoothstep(.5,1.1,uIt.y);
  c = c*uIt.x + vec3(.10,.30,.32)*body*uFlash*.8*smoothstep(.05,.3,uIt.x); oColor = vec4(c, body*.62*min(1.,uIt.x*1.6)*(1.-uFlash*.5));
}` })
export const soaked = (m, wet) => own(m, { uWet: wet }, { WET: 1 })
// small things built in code: float, marks, flames, droplets, flowers
const PLAIN = `${HEAD}
void main(){ vec3 a = lin(vTint), N = normalize(vWN)*(gl_FrontFacing?1.:-1.); vec3 c = shade(a,N,.35,.25,1.); if(vGlow>.5) c = max(c,a*1.5); oColor = vec4(air(c),1.); }`
export const plain = mat(PLAIN)
// the sea serpent's long body, smooth and spotted like its neck: vUv.x runs from the belly (0) over the side to the back (13), vUv.y along it
export const scaly = mat(`${HEAD}${BUMP}
void main(){
  vec3 a = lin(vTint), N = normalize(vWN)*(gl_FrontFacing?1.:-1.); float ro = .4;
  if(vGlow<.25){ float w = max(fwidth(vUv.x),fwidth(vUv.y)), y = (fract(vUv.y/5.1)-.5)*5.1, e = max(w,.08);
    a = mix(a, lin(vec3(.91,.72,.47)), (1.-smoothstep(3.6,3.9,vUv.x))*(1.-smoothstep(.62-e,.62+e,abs(y)))*.8);
    a = mix(a, lin(vec3(1.,.76,.35)), 1.-smoothstep(.95-e,.95+e,length(vec2(vUv.x-7.2,y)))); a = mix(a, lin(vec3(.85,1.,.94)), 1.-smoothstep(.45-e,.45+e,length(vec2(vUv.x-5.4,y+.9))));
    a *= .94+.12*noise(vec3(vUv*.3,1.)); }
  oColor = vec4(air(shade(a,N,ro,.2,.8)),1.);
}`, {}, { side: THREE.DoubleSide })
export const weed = mat(PLAIN, {}, { side: THREE.DoubleSide })
export const GRASS_REACH = 21
export const grass = mat(`${HEAD}
void main(){ vec3 a = lin(vTint)*mix(.52,1.22,smoothstep(.05,.8,vU)), N = normalize(mix(normalize(vWN),normalize(vW),.86)); oColor = vec4(air(shade(a,N,.9,.45,.15)),1.); }`, {}, { side: THREE.DoubleSide, defines: { GRASS: GRASS_REACH.toFixed(1) } })
export const flower = mat(PLAIN, {}, { side: THREE.DoubleSide, defines: { GRASS: '26.0' } })
export const flame = mat(`${HEAD}
void main(){ vec3 V = normalize(cameraPosition-vW); float f = abs(dot(normalize(vWN),V)); oColor = vec4(mix(vec3(1.5,.28,.04),vec3(2.4,1.5,.55),f*f)*(.85+.3*noise(vW*5.-normalize(vW)*uTime*5.)), smoothstep(.05,.5,f)); }`, {}, { transparent: true, depthWrite: false })
// the soft shadow a fish throws down into deep water: a flat patch whose edges fade
export const murk = mat(`${HEAD}
uniform float uK;
void main(){ vec2 q = (vUv*2.-1.)*vec2(1.,1.); float r = length(q), day = dayAt(dot(normalize(vW),uSun)); oColor = vec4(vec3(.002,.020,.032), smoothstep(1.,.15,r)*.62*mix(.35,1.,day)*(1.-uWx.x*.6)*uK); }`, { uK: { value: 1 } }, { transparent: true, depthWrite: false })
// a footprint pressed into the ground. vTint.x: which kind of ground, vTint.y: how fresh it still is
export const print = mat(`${HEAD}
void main(){
  vec2 q = (vUv-.5)*2.; float s = min(length((q-vec2(.0,-.30))/vec2(.60,.62)), length((q-vec2(.0,.66))/vec2(.47,.30))), in0 = smoothstep(1.02,.74,s), rim = smoothstep(1.42,1.05,s)*(1.-in0); int k = int(vTint.x*8.+.5);
  vec3 c = k==0 ? vec3(.36,.47,.70) : k==1 ? vec3(.26,.175,.095) : k==2 ? vec3(.045,.032,.018) : vec3(.045,.040,.038), r = k==0 ? vec3(.98,1.,1.) : k==1 ? vec3(.88,.73,.52) : vec3(.20,.15,.09); float strong = k==0 ? .72 : k==1 ? .62 : k==2 ? .72 : .42;
  vec3 N = normalize(vWN); float a = max(in0*strong, k==3 ? 0. : rim*.26)*vTint.y; if(a<.01) discard; oColor = vec4(air(shade(mix(r,c,in0/(in0+rim+1e-4)),N,k==2||k==3?.25:.9,.1,k==2?1.:.4)), a); }`, {}, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 })
// rain and snow: streaks and flakes in a box that travels with the camera
export const falling = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...U, uShift: { value: new THREE.Vector3() }, uE: { value: new THREE.Vector3() }, uN: { value: new THREE.Vector3() }, uSnow: { value: 0 }, uAmt: { value: 0 } },
  vertexShader: `attribute vec4 aSeed; uniform vec3 uShift, uE, uN, uUp; uniform vec4 uWx; uniform float uSnow, uAmt, uTime; varying vec2 vQ; varying float vA;
  void main(){ const float L = 26.; vec3 s = aSeed.xyz*L, d = mix(vec3(uWx.w*5.,-19.-aSeed.w*6.,uWx.w*2.), vec3(uWx.w*3.+sin(uTime*.7+aSeed.w*40.)*.0,-1.5-aSeed.w,uWx.w*1.5), uSnow);
  vec3 r = mod(s+d*uTime-uShift,L)-L*.5; r.xz += uSnow*vec2(sin(uTime*1.3+aSeed.w*50.),cos(uTime*1.1+aSeed.w*70.))*.35;
  vec3 c = cameraPosition+uE*r.x+uUp*r.y+uN*r.z, dir = normalize(uE*d.x+uUp*d.y+uN*d.z), side = normalize(cross(dir,c-cameraPosition)); vec4 vv = viewMatrix*vec4(c,1.); float wide = max(.0065,-vv.z*.0011);
  vec3 p = c+mix(side*position.x*wide+dir*position.y*(.34+aSeed.w*.22), vec3(0.), uSnow); vv = viewMatrix*vec4(p,1.); vv.xy += uSnow*position.xy*(.026+aSeed.w*.030); vQ = position.xy;
  vA = step(aSeed.w, uAmt)*smoothstep(13.,8.,length(r))*smoothstep(.5,1.6,-vv.z)*step(120.02,length(c)); gl_Position = projectionMatrix*vv; }`,
  fragmentShader: `precision highp float; layout(location=0) out highp vec4 oColor; varying vec2 vQ; varying float vA; uniform vec3 uSun, uUp; uniform float uSnow; ${TIME}
  void main(){ float day = dayAt(dot(uUp,uSun)), a = mix((1.-abs(vQ.y))*.36, smoothstep(1.,.35,length(vQ))*.92, uSnow)*vA; if(a<.01) discard; oColor = vec4(mix(vec3(.24,.30,.44), mix(vec3(.78,.86,.92),vec3(1.05,1.08,1.12),uSnow), day), a*mix(.55,1.,day)); }` })
// fishing line: pale and thin
export const thread = mat(`${HEAD}
void main(){ oColor = vec4(mix(vec3(.75,.78,.85), vec3(.92,.90,.84), dayAt(dot(normalize(vW),uSun))), 1.); }`, {}, { side: THREE.DoubleSide })
// the white wall of water thrown up by something heavy; vU carries how far along it is
export const spray = mat(`${HEAD}
uniform float uAge;
void main(){ vec3 up = normalize(vW); float day = dayAt(dot(up,uSun)), n = noise(vW*7.-up*uTime*6.)*.6+noise(vW*17.-up*uTime*9.)*.4, k = vTint.x; oColor = vec4(mix(vec3(.16,.22,.36),vec3(1.,.98,.93),day), smoothstep(k*.75+uAge*.35, k*.75+uAge*.35+.25, n)*(1.-uAge)*.95); }`, { uAge: { value: 0 } }, { transparent: true, depthWrite: false, side: THREE.DoubleSide })
export const cloud = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, uniforms: { ...U, tPuff: { value: null } },
  vertexShader: `attribute vec4 aPuff; varying vec3 vW, vC; varying vec2 vUv; varying float vZ, vK;
  void main(){ vec4 c = modelMatrix*vec4(aPuff.xyz,1.); vC = c.xyz; vec4 v = viewMatrix*c; float a = aPuff.x*3.+aPuff.y; vec2 q = mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy; v.xy += q*aPuff.w; vZ = -v.z; vW = (inverse(viewMatrix)*v).xyz; vUv = position.xy*.5+.5; vK = a; gl_Position = projectionMatrix*v; }`,
  fragmentShader: `precision highp float; layout(location=0) out highp vec4 oColor; varying vec3 vW, vC; varying vec2 vUv; varying float vZ, vK; uniform vec3 uSun, uLight, uUp; uniform sampler2D tPuff; ${TIME}
  void main(){ vec4 t = texture(tPuff,vUv); vec2 q = vUv*2.-1.; float r = dot(q,q); if(r>1.) discard; vec3 V = normalize(cameraPosition-vW), up = normalize(mix(normalize(vC),uUp,.75)), N = normalize((vW-vC)*1.2+V*.4*length(vW-vC)/max(sqrt(r),.1)); float e = dot(up,uSun), day = dayAt(e), dusk = duskAt(e)*day;
  float l = clamp(dot(normalize(N+(t.xyx-.5)*.7),normalize(uSun+up*.5))*.5+.5,0.,1.); vec3 hi = mix(vec3(.12,.16,.27), mix(vec3(1.30,1.17,.98),mix(vec3(1.50,.66,.34),vec3(1.42,.94,.74),riseAt(up)),dusk), day), lo = mix(vec3(.035,.05,.10), mix(vec3(.50,.58,.66),mix(vec3(.42,.24,.34),vec3(.48,.42,.54),riseAt(up)),dusk), day);
  hi = mix(hi, vec3(dot(hi,vec3(.33)))*.6, uWx.x); lo = mix(lo, vec3(dot(lo,vec3(.33)))*.6, uWx.x);
  oColor = vec4(mix(mix(lo,hi,smoothstep(.2,.85,l)), skyCol(-V), .80*(1.-exp(-max(vZ-40.,0.)*.0065))), smoothstep(.98,.25,r+(.55-t.z)*1.1)*.62*smoothstep(4.,16.,vZ)*(1.-uUnder)); }` })
export const sky = mat(SKY, {}, { side: THREE.BackSide, depthWrite: false })
export const water = mat(WATER, { tSea: { value: null }, tLace: { value: null } }, { transparent: true, side: THREE.DoubleSide, forceSinglePass: true, defines: { WAVES: 1 } })
export const terrain = (centers, g1, g2, R) =>
  mat(TERRAIN(centers.length), { uRC: { value: centers }, uGrass: { value: g1 }, uGrass2: { value: g2 }, uR: { value: R }, tSand: G.sand, tTurf: G.turf, tRock: G.rock, tSnow: G.snow })

// Ground textures, drawn once by the graphics card at start-up (they repeat without a seam).
const G = { sand: { value: null }, turf: { value: null }, rock: { value: null }, snow: { value: null } }
const DETAIL = /* glsl */ `
varying vec2 vUv; uniform int kind;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
vec2 md(vec2 i,float P){ return floor(mod(i+.5,P)); } // a plain mod can answer P instead of 0, which leaves a seam
float n(vec2 p,float P){ vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); vec2 a=md(i,P),b=md(i+1.,P); return mix(mix(h(a),h(vec2(b.x,a.y)),f.x),mix(h(vec2(a.x,b.y)),h(b),f.x),f.y); }
float fb(vec2 u,float P){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(u*P,P); P*=2.; a*=.5; } return s; }
float rg(vec2 u,float P){ float a=.55,s=0.; for(int i=0;i<5;i++){ s+=a*(1.-abs(n(u*P,P)*2.-1.)); P*=2.; a*=.48; } return s; }
float cell(vec2 u,float P){ vec2 p=u*P,i=floor(p),f=fract(p); float a=9.,b=9.; for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++){ vec2 g=vec2(x,y),q=md(i+g,P),o=vec2(h(q),h(q+17.)); float d=length(g+o-f); if(d<a){b=a;a=d;} else b=min(b,d); } return b-a; }
float H(vec2 u){
  if(kind==0) return .42*sin((u.y*11.+(fb(u,3.)-.5)*3.2)*6.2832)*.5+.45*fb(u,5.)+.30*n(u*190.,190.)*.5+.2;
  if(kind==1) return .55*fb(u,9.)+.45*rg(u,24.)*.9;
  if(kind==2){ float a=fb(u,3.); return .50*rg(u+(a-.5)*.12,4.)+.22*(sin((u.y*3.+a*1.4)*6.2832)*.5+.5)+.07*smoothstep(0.,.10,cell(u+(a-.5)*.22,3.))+.22*fb(u,26.); }
  if(kind==3) return .75*fb(u,3.)+.16*fb(u,30.)+.08*n(u*170.,170.);
  if(kind==4) return .62*rg(u+(fb(u,4.)-.5)*.06,5.)*.8+.38*fb(u,14.);
  if(kind==5) return smoothstep(.0,.20,cell(u+(fb(u,4.)-.5)*.16,7.));
  return fb(u,4.);
}
vec2 pack(float x){ x=clamp((x+.5)*.5,0.,1.)*255.; return vec2(floor(x)/255.,fract(x)); }
void main(){ float a=H(vUv);
  float v=kind==0?fb(vUv+.3,6.)*.7+n(vUv*230.,230.)*.35:kind==1?fb(vUv+.5,16.)*.6+a*.5:kind==2?a*.8+fb(vUv,40.)*.25:kind==5?(1.-a)*.75+fb(vUv,18.)*.45:a;
  gl_FragColor=vec4(pack(a),pack(v)); }`
// Second step: slopes, read off the finished heights. Working out all five heights in one go took graphics cards 17 s to prepare.
const SLOPES = /* glsl */ `
varying vec2 vUv; uniform int kind; uniform sampler2D tH; uniform float n;
float un(vec2 p){ return (p.x*255.+p.y)/255.*2.-.5; }
float H(vec2 o){ return un(texture2D(tH,vUv+o).rg); }
void main(){ float e=max(1./512.,1./n), k=kind==0?.55:kind==1?.42:kind==2?1.:kind==3?.9:kind==4?.55:.3; vec4 t=texture2D(tH,vUv);
  vec2 g=vec2(H(vec2(e,0))-H(vec2(-e,0)),H(vec2(0,e))-H(vec2(0,-e)))/(2.*e)*.05*k;
  gl_FragColor=vec4(clamp(g*.5+.5,0.,1.),clamp(un(t.rg),0.,1.),clamp(un(t.ba),0.,1.)); }`
function details(r) {
  const cam = new THREE.Camera(), kind = { value: 0 }, tH = { value: null }, n = { value: 0 }, vertexShader = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }'
  const m = new THREE.ShaderMaterial({ uniforms: { kind }, vertexShader, fragmentShader: DETAIL, depthTest: false }), m2 = new THREE.ShaderMaterial({ uniforms: { kind, tH, n }, vertexShader, fragmentShader: SLOPES, depthTest: false }), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m), s = new THREE.Scene().add(q); q.frustumCulled = false
  const make = (k, size = 512) => { const t = new THREE.WebGLRenderTarget(size, size, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 8, depthBuffer: false }); const h = new THREE.WebGLRenderTarget(size, size, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false })
    kind.value = k; n.value = size; q.material = m; r.setRenderTarget(h); r.render(s, cam); tH.value = h.texture; q.material = m2; r.setRenderTarget(t); r.render(s, cam); r.setRenderTarget(null); h.dispose(); return t.texture }
  G.sand.value = make(0, 1024); G.turf.value = make(1); G.rock.value = make(2, 1024); G.snow.value = make(3); water.uniforms.tSea.value = make(4); water.uniforms.tLace.value = make(5); cloud.uniforms.tPuff.value = make(6, 256); m.dispose(); m2.dispose()
}

// Film pass: gentle highlight roll-off, cool shadows, warm highlights, a little vignette and grain.
const POST = /* glsl */ `
uniform sampler2D tColor; uniform float uUnder, uTime, uDread; varying vec2 vUv;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
void main(){
  vec2 u = vUv; if(uUnder>.5) u = .5+(u-.5)*.985+vec2(sin(u.y*17.+uTime*1.5),cos(u.x*14.+uTime*1.2))*.0021;
  vec3 c = max(texture2D(tColor,u).rgb,0.)*1.16; c = pow(c/(1.+max(vec3(0.),c-.62)*.62), vec3(1./2.2)); float l = dot(c,vec3(.3,.59,.11));
  c = mix(c, c*.72+vec3(.173,.290,.424)*.34, (1.-smoothstep(.0,.42,l))*.24); c = mix(c, c*vec3(1.,.957,.894), smoothstep(.5,.95,l)*.8); c = mix(vec3(l), c, 1.12);
  vec2 q = vUv-.5; c *= 1.-dot(q,q)*(.26+.75*uDread); c = mix(c, vec3(dot(c,vec3(.33)))*vec3(.90,1.03,1.05), uDread*.30); c += (h(gl_FragCoord.xy)-.5)*.014; gl_FragColor = vec4(c,1.);
}`

export class Renderer {
  quality = 1; sharp = 1; lite = false; n = 0 // lite: shadows are drawn anew every second picture only
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }))
    r.autoClear = true; r.outputColorSpace = THREE.LinearSRGBColorSpace // the film pass does its own conversion
    r.setClearColor(0x000000, 0)
    this.rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })
    const S = 2048
    this.srt = new THREE.WebGLRenderTarget(S, S, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter })
    this.srt.depthTexture = new THREE.DepthTexture(S, S, THREE.UnsignedIntType)
    U.uShadowMap.value = this.srt.depthTexture
    this.scam = new THREE.OrthographicCamera(-20, 20, 20, -20, 1, 100)
    this.smat = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      void main(){ vec3 transformed = position;
        #include <skinbase_vertex>
        #include <skinning_vertex>
        vec4 p=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          p=instanceMatrix*p;
        #endif
        gl_Position=projectionMatrix*modelViewMatrix*p; }`,
      fragmentShader: `void main(){ gl_FragColor=vec4(1.); }`,
    })
    this.post = new THREE.ShaderMaterial({ uniforms: { tColor: { value: this.rt.texture }, uUnder: U.uUnder, uTime: U.uTime, uDread: U.uDread }, vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: POST, depthTest: false, depthWrite: false })
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.post)
    q.frustumCulled = false
    this.qs = new THREE.Scene().add(q)
    this.qc = new THREE.Camera()
    details(r)
  }
  resize(w, h) {
    const d = Math.min(window.devicePixelRatio || 1, 1.75) * this.sharp * this.quality
    this.r.setPixelRatio(d)
    this.r.setSize(w, h, false)
    this.rt.setSize(Math.round(w * d), Math.round(h * d))
  }
  shadows(size) { U.uShadowOn.value = size ? 1 : 0; if (size) this.srt.setSize(size, size) } // 0 turns them off
  render(scene, camera, focus) { const still = this.lite && this.n++ % 2 === 1 && this.focus?.distanceTo(focus) < 1.5
    U.uUnder.value = !U.uInside.value && camera.position.length() < 120 ? 1 : 0
    const c = this.scam; if (!still) { (this.focus ??= focus.clone()).copy(focus)
    c.up.set(0, 1, 0)
    if (Math.abs(U.uLight.value.y) > 0.9) c.up.set(1, 0, 0)
    c.position.copy(focus).addScaledVector(U.uLight.value, 45)
    c.lookAt(focus)
    c.updateMatrixWorld()
    U.uShadowMat.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)
    if (U.uShadowOn.value) {
      scene.overrideMaterial = this.smat
      this.r.setRenderTarget(this.srt)
      this.r.render(scene, c)
      scene.overrideMaterial = null
    } }
    this.r.setRenderTarget(this.rt)
    this.r.render(scene, camera)
    this.r.setRenderTarget(null)
    this.r.render(this.qs, this.qc)
  }
  // Get every shader ready at once instead of one after another at first sight: much shorter first visit.
  async warm(scene, camera) { this.r.setRenderTarget(this.rt); const done = this.r.compileAsync(scene, camera); this.r.setRenderTarget(null); await Promise.race([done, new Promise((r) => setTimeout(r, 15000))]) }
  // a small picture of one object on a clear background, for the fish log
  picture(obj, w, h, frame) {
    const t = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), s = new THREE.Scene().add(obj), c = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, -400, 400), r = this.r, keep = {}
    for (const k of ['uSun', 'uLight', 'uUp']) keep[k] = U[k].value.clone(); keep.on = U.uShadowOn.value
    frame(c); c.updateProjectionMatrix(); c.updateMatrixWorld(); r.setRenderTarget(t); r.render(s, c); const b = new Uint8Array(w * h * 4); r.readRenderTargetPixels(t, 0, 0, w, h, b); r.setRenderTarget(null); t.dispose()
    for (const k of ['uSun', 'uLight', 'uUp']) U[k].value.copy(keep[k]); U.uShadowOn.value = keep.on
    const cv = document.createElement('canvas'), x = cv.getContext('2d'), im = x.createImageData(w, h); cv.width = w; cv.height = h
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = ((h - 1 - j) * w + i) * 4, o = (j * w + i) * 4, al = b[a + 3] / 255; for (let k = 0; k < 3; k++) im.data[o + k] = al ? 255 * Math.pow(Math.min(1, b[a + k] / 255 / al), 1 / 2.2) : 0; im.data[o + 3] = b[a + 3] }
    x.putImageData(im, 0, 0); return cv.toDataURL('image/png')
  }
}
