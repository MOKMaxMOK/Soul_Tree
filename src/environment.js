import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { clamp, fract, lerp, smooth, rand, rng, createGlowTexture } from './utils.js';
import { skyVertex, skyFragment, starVertex, starFragment, waterVeilVertex, waterVeilFragment, rockVertex, rockFragment } from './shaders/environment.js';

export function createEnvironment(scene, renderer, camera, fruitData) {
const ambient=new THREE.HemisphereLight(0x9dbcca,0x0d1113,1.2);scene.add(ambient);
const sun=new THREE.DirectionalLight(0xffc58e,3);sun.position.set(-20,22,-14);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-20;sun.shadow.camera.right=20;sun.shadow.camera.top=24;sun.shadow.camera.bottom=-10;sun.shadow.camera.near=1;sun.shadow.camera.far=90;sun.shadow.bias=-.0004;scene.add(sun);scene.add(sun.target);
const moonLight=new THREE.DirectionalLight(0x8ab9e8,.7);moonLight.position.set(15,25,12);scene.add(moonLight);
const fill=new THREE.PointLight(0x63d7c3,12,22,2);fill.position.set(0,4,3);scene.add(fill);

// Sky dome
const skyUniforms={uTop:{value:new THREE.Color(0x111c39)},uHorizon:{value:new THREE.Color(0xe69a72)},uBottom:{value:new THREE.Color(0x26383e)},uSunDir:{value:new THREE.Vector3(-1,.2,-1).normalize()},uSunColor:{value:new THREE.Color(0xffbd7a)},uNight:{value:0},uCloud:{value:0},uTime:{value:0},uStorm:{value:0}};
const sky=new THREE.Mesh(new THREE.SphereGeometry(210,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:skyUniforms,vertexShader:skyVertex,fragmentShader:skyFragment }));scene.add(sky);

// Stars
const starCount=2200,starPos=new Float32Array(starCount*3),starSize=new Float32Array(starCount);for(let i=0;i<starCount;i++){const a=rand(0,Math.PI*2),y=rand(.02,.98),r=Math.sqrt(1-y*y);starPos[i*3]=Math.cos(a)*r*180;starPos[i*3+1]=y*180;starPos[i*3+2]=Math.sin(a)*r*180;starSize[i]=rand(.5,2.1)}
const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(starPos,3));starGeo.setAttribute('aSize',new THREE.BufferAttribute(starSize,1));const starMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uOpacity:{value:1},uTime:{value:0}},vertexShader:starVertex,fragmentShader:starFragment});const stars=new THREE.Points(starGeo,starMat);scene.add(stars);
function glowTexture(inner='#fff8dc',mid='rgba(255,184,93,.45)'){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,inner);g.addColorStop(.12,inner);g.addColorStop(.35,mid);g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)}
const softTex=glowTexture(),sunSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:0xffc58c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sunSprite.scale.set(15,15,1);scene.add(sunSprite);const moonSprite=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:0xabc9ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));moonSprite.scale.set(7,7,1);scene.add(moonSprite);

// Mirror lake with animated translucent surface
const water=new Reflector(new THREE.PlaneGeometry(300,300),{clipBias:.003,textureWidth:Math.min(1024,innerWidth),textureHeight:Math.min(768,innerHeight),color:0x243b3e,multisample:2});water.rotation.x=-Math.PI/2;water.position.y=-.55;scene.add(water);
const waterUniforms={uTime:{value:0},uRain:{value:0},uFrost:{value:0},uNight:{value:0},uColor:{value:new THREE.Color(0x668b88)}};
const waterVeil=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:waterUniforms,vertexShader:waterVeilVertex,fragmentShader:waterVeilFragment }));waterVeil.rotation.x=-Math.PI/2;waterVeil.position.y=-.535;scene.add(waterVeil);

// Ancient altar island
const rockMat=new THREE.ShaderMaterial({uniforms:{uTime:{value:0},uSnow:{value:0},uWet:{value:0},uLight:{value:new THREE.Color(0x9fb9b2)}},vertexShader:rockVertex,fragmentShader:rockFragment});
const islandGeo=new THREE.CylinderGeometry(8.5,6.7,2.1,48,5,false);const ip=islandGeo.attributes.position;for(let i=0;i<ip.count;i++){const x=ip.getX(i),y=ip.getY(i),z=ip.getZ(i),a=Math.atan2(z,x),n=Math.sin(a*5+y*2)*.22+Math.sin(a*11)*.1;const sc=1+n/Math.max(6,Math.hypot(x,z));ip.setXYZ(i,x*sc,y+(rng()-.5)*.13,z*sc)}islandGeo.computeVertexNormals();const island=new THREE.Mesh(islandGeo,rockMat);island.position.y=.25;island.receiveShadow=true;scene.add(island);
const topDisk=new THREE.Mesh(new THREE.CylinderGeometry(7.5,8.4,.35,64),rockMat);topDisk.position.y=1.18;topDisk.receiveShadow=true;topDisk.visible=false;scene.add(topDisk);
const ring=new THREE.Mesh(new THREE.TorusGeometry(6.1,.07,6,100),new THREE.MeshStandardMaterial({color:0x66776b,emissive:0x183d34,emissiveIntensity:.25,roughness:.6}));ring.rotation.x=Math.PI/2;ring.position.y=1.48;ring.visible=false;scene.add(ring);
for(let i=0;i<18;i++){const a=i/18*Math.PI*2,r=rand(5.8,6.5);const rune=new THREE.Mesh(new THREE.BoxGeometry(.06,.015,rand(.18,.45)),new THREE.MeshBasicMaterial({color:i%3?0x789487:0xbba575,transparent:true,opacity:.55}));rune.position.set(Math.cos(a)*r,1.49,Math.sin(a)*r);rune.rotation.y=-a;rune.visible=false;scene.add(rune)}
for(let i=0;i<16;i++){const a=rand(0,Math.PI*2),r=rand(11,24),s=rand(.3,1.4);const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),rockMat);rock.position.set(Math.cos(a)*r,rand(-1.3,.1),Math.sin(a)*r);rock.scale.y=rand(.5,1.6);rock.rotation.set(rand(0,3),rand(0,3),rand(0,3));scene.add(rock)}

// GPU rain streaks and snow
const rainCount=2600,rainPos=new Float32Array(rainCount*6),rainSeed=new Float32Array(rainCount*2);for(let i=0;i<rainCount;i++){const x=rand(-32,32),y=rand(0,30),z=rand(-32,32);rainPos.set([x,y,z,x+.08,y-.8,z+.03],i*6);rainSeed[i]=rng();rainSeed[i+rainCount]=rainSeed[i]}const rainGeo=new THREE.BufferGeometry();rainGeo.setAttribute('position',new THREE.BufferAttribute(rainPos,3));rainGeo.setAttribute('aSeed',new THREE.BufferAttribute(rainSeed,1));const rainMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uOpacity:{value:0},uStorm:{value:0}},vertexShader:`attribute float aSeed;uniform float uTime,uStorm;varying float vA;void main(){vec3 p=position;p.y=mod(p.y-uTime*(13.+uStorm*10.),30.);p.x+=uStorm*sin(uTime+p.y*.3)*1.4;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;vA=.25+aSeed*.45;}`,fragmentShader:`uniform float uOpacity;varying float vA;void main(){gl_FragColor=vec4(.63,.8,.88,vA*uOpacity);}`});const rain=new THREE.LineSegments(rainGeo,rainMat);rain.frustumCulled=false;scene.add(rain);
const snowCount=1500,snowPos=new Float32Array(snowCount*3),snowSeed=new Float32Array(snowCount);for(let i=0;i<snowCount;i++){snowPos.set([rand(-30,30),rand(0,27),rand(-30,30)],i*3);snowSeed[i]=rng()}const snowGeo=new THREE.BufferGeometry();snowGeo.setAttribute('position',new THREE.BufferAttribute(snowPos,3));snowGeo.setAttribute('aSeed',new THREE.BufferAttribute(snowSeed,1));const snowMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uOpacity:{value:0},uPixel:{value:renderer.getPixelRatio()},uStage:{value:2}},vertexShader:`attribute float aSeed;uniform float uTime,uPixel,uStage;varying float vA;void main(){vec3 p=position;p.y=mod(p.y-uTime*(.8+aSeed*1.3),27.);p.x+=sin(uTime*.45+aSeed*25.)*1.5;p.z+=cos(uTime*.32+aSeed*19.);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(1.2+aSeed*2.8)*uPixel*(24./-mv.z);vA=.4+aSeed*.5;}`,fragmentShader:`uniform float uOpacity;varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.88,.95,1.,smoothstep(.5,.08,d)*vA*uOpacity);}`});const snow=new THREE.Points(snowGeo,snowMat);snow.frustumCulled=false;scene.add(snow);

// Low volumetric mist billboards
const mistMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uOpacity:{value:.12},uColor:{value:new THREE.Color(0x9db9b8)}},vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec2 vUv;uniform float uTime,uOpacity;uniform vec3 uColor;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}void main(){vec2 p=vUv*4.+vec2(uTime*.025,0.);float f=n(p)*.6+n(p*2.1)*.4;float a=smoothstep(.15,.85,f)*(1.-smoothstep(.25,1.,length(vUv-.5)*1.4))*uOpacity;gl_FragColor=vec4(uColor,a);}`});const mists=[];for(let i=0;i<14;i++){const m=new THREE.Mesh(new THREE.PlaneGeometry(rand(15,30),rand(3,6)),mistMat);const a=rand(0,Math.PI*2),r=rand(5,30);m.position.set(Math.cos(a)*r,rand(.1,2.2),Math.sin(a)*r);m.lookAt(0,2,0);m.userData={base:m.position.clone(),phase:rand(0,6.28)};scene.add(m);mists.push(m)}
// rain ripples on the lake
const ripples=[];const rippleGeo=new THREE.RingGeometry(.92,1,48);for(let i=0;i<38;i++){const mat=new THREE.MeshBasicMaterial({color:0xa8d7d0,transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false});const m=new THREE.Mesh(rippleGeo,mat);m.rotation.x=-Math.PI/2;m.position.set(rand(-18,18),-.515,rand(-18,18));m.userData.phase=rng();scene.add(m);ripples.push(m)}
// ash for the final stage
const ashCount=280,ashPos=new Float32Array(ashCount*3),ashSeed=new Float32Array(ashCount);for(let i=0;i<ashCount;i++){ashPos.set([rand(-8,8),rand(2,16),rand(-8,8)],i*3);ashSeed[i]=rng()}const ashGeo=new THREE.BufferGeometry();ashGeo.setAttribute('position',new THREE.BufferAttribute(ashPos,3));ashGeo.setAttribute('aSeed',new THREE.BufferAttribute(ashSeed,1));const ashMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uStage:{value:2},uWind:{value:1}},vertexShader:`attribute float aSeed;uniform float uTime,uStage,uWind;varying float vA;void main(){vec3 p=position;p.y=mod(p.y-uTime*(.15+aSeed*.25),15.);p.x+=sin(uTime*.5+aSeed*20.)*(.5+uWind);vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(1.+aSeed*2.)*(20./-mv.z);vA=smoothstep(4.2,5.,uStage)*(1.-p.y/18.);}`,fragmentShader:`varying float vA;void main(){gl_FragColor=vec4(.82,.85,.82,smoothstep(.5,.1,length(gl_PointCoord-.5))*vA*.7);}`});const ash=new THREE.Points(ashGeo,ashMat);scene.add(ash);

// lightning
const lightningMat=new THREE.LineBasicMaterial({color:0xcfe4ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending});const lightningGeo=new THREE.BufferGeometry();const boltPoints=[];let bp=new THREE.Vector3(rand(-20,20),35,rand(-20,5));for(let i=0;i<15;i++){bp=bp.clone().add(new THREE.Vector3(rand(-2.5,2.5),-2.3,rand(-1,1)));boltPoints.push(bp)}lightningGeo.setFromPoints(boltPoints);const bolt=new THREE.Line(lightningGeo,lightningMat);scene.add(bolt);const flash=new THREE.PointLight(0xcadfff,0,100,1.5);flash.position.copy(boltPoints[0]);scene.add(flash);

// Warm vapor where rain or snow meets the Soul Flames
const steamCount=220,steamPos=new Float32Array(steamCount*3),steamSeed=new Float32Array(steamCount);for(let i=0;i<steamCount;i++){const f=fruitData[(i*13)%fruitData.length];steamPos.set([f.base.x,f.base.y-.5,f.base.z],i*3);steamSeed[i]=rng()}
const steamGeo=new THREE.BufferGeometry();steamGeo.setAttribute('position',new THREE.BufferAttribute(steamPos,3));steamGeo.setAttribute('aSeed',new THREE.BufferAttribute(steamSeed,1));const steamMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{uTime:{value:0},uOpacity:{value:0},uPixel:{value:renderer.getPixelRatio()},uStage:{value:2}},vertexShader:`attribute float aSeed;uniform float uTime,uPixel,uStage;varying float vA;void main(){float t=fract(aSeed+uTime*.09);vec3 p=position;if(uStage<2.){float k=smoothstep(0.,2.,uStage);p.xz*=mix(.1,.55,k);p.y=1.45+(p.y-1.45)*mix(.07,.58,k);}p.y+=t*2.8;p.x+=sin(aSeed*30.+uTime)*t*.5;p.z+=cos(aSeed*20.+uTime*.7)*t*.4;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(5.+aSeed*7.)*uPixel*(24./-mv.z);vA=sin(t*3.14159)*(.3+aSeed*.5);}`,fragmentShader:`uniform float uOpacity;varying float vA;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.78,.88,.85,smoothstep(.5,.05,d)*vA*uOpacity);}`});const steam=new THREE.Points(steamGeo,steamMat);steam.frustumCulled=false;scene.add(steam);

// Environment palette keyframes
const palettes=[
{t:0,top:0x050b1c,hor:0x16253c,bot:0x0a151c,fog:0x0c1821,sun:0x779bd0,int:0.18,amb:.38,exp:.95},
{t:4.7,top:0x101a35,hor:0x3d3454,bot:0x17262d,fog:0x1c2935,sun:0xa599c9,int:.25,amb:.55,exp:1},
{t:6.1,top:0x405675,hor:0xe9a477,bot:0x637578,fog:0x93877d,sun:0xffb16f,int:2.3,amb:.95,exp:1.08},
{t:8,top:0x5687a7,hor:0xc4d5d0,bot:0x759596,fog:0x9ab2b0,sun:0xffebc9,int:3.1,amb:1.4,exp:1.1},
{t:12,top:0x3f82ad,hor:0xb8d7d9,bot:0x5d8e94,fog:0x91b5b8,sun:0xfff4dc,int:3.6,amb:1.6,exp:1.1},
{t:16.5,top:0x486984,hor:0xc6b396,bot:0x57767a,fog:0x879b96,sun:0xffd49b,int:2.8,amb:1.25,exp:1.07},
{t:18.4,top:0x252e52,hor:0xe18b66,bot:0x38464e,fog:0x5a5656,sun:0xff9a5e,int:2.0,amb:.8,exp:1.04},
{t:19.7,top:0x111a36,hor:0x744b60,bot:0x202e39,fog:0x252c3b,sun:0xb184b3,int:.4,amb:.48,exp:.98},
{t:21,top:0x050b1c,hor:0x18243c,bot:0x0b151d,fog:0x0c1821,sun:0x779bd0,int:.18,amb:.38,exp:.95},
{t:24,top:0x050b1c,hor:0x16253c,bot:0x0a151c,fog:0x0c1821,sun:0x779bd0,int:.18,amb:.38,exp:.95}];
const cA=new THREE.Color(),cB=new THREE.Color();function samplePalette(t){let a=palettes[0],b=palettes[1];for(let i=0;i<palettes.length-1;i++)if(t>=palettes[i].t&&t<=palettes[i+1].t){a=palettes[i];b=palettes[i+1];break}const f=smooth(a.t,b.t,t);return {top:new THREE.Color(a.top).lerp(new THREE.Color(b.top),f),hor:new THREE.Color(a.hor).lerp(new THREE.Color(b.hor),f),bot:new THREE.Color(a.bot).lerp(new THREE.Color(b.bot),f),fog:new THREE.Color(a.fog).lerp(new THREE.Color(b.fog),f),sun:new THREE.Color(a.sun).lerp(new THREE.Color(b.sun),f),int:lerp(a.int,b.int,f),amb:lerp(a.amb,b.amb,f),exp:lerp(a.exp,b.exp,f)}}
let elapsed=0,last=performance.now(),frame=0;

function update({ elapsed, rawDt, dt, state, sv, vitality, night, storm, mist, snowW, wet, overcast }) {
  const t = state.time;
  const p = samplePalette(t);
  const angle = (t - 6) / 24 * Math.PI * 2;
  const elev = Math.sin(angle);
  const day = smooth(-0.12, 0.25, elev);
  const sunDir = new THREE.Vector3(Math.cos(angle) * 0.85, elev, Math.sin(angle) * 0.45 - 0.35).normalize();
  fill.intensity = (1.5 + night * 8) * vitality;

  skyUniforms.uTop.value.copy(p.top).multiplyScalar(1 - overcast * 0.55 - storm * 0.2);
  skyUniforms.uHorizon.value.copy(p.hor).lerp(new THREE.Color(0x83909a), overcast * 0.55);
  skyUniforms.uBottom.value.copy(p.bot).lerp(new THREE.Color(0x45545b), overcast * 0.4);
  skyUniforms.uSunDir.value.copy(sunDir);
  skyUniforms.uSunColor.value.copy(p.sun);
  skyUniforms.uNight.value = night;
  skyUniforms.uCloud.value = overcast;
  skyUniforms.uStorm.value = storm;
  skyUniforms.uTime.value = elapsed;

  sun.position.copy(sunDir).multiplyScalar(50);
  sun.color.copy(p.sun).lerp(new THREE.Color(0xb9c7d0), overcast * 0.7);
  sun.intensity = p.int * (1 - overcast * 0.72) * (1 - storm * 0.35);
  ambient.intensity = p.amb * (1 - overcast * 0.25);
  ambient.color.set(0x9dbcca).lerp(new THREE.Color(0x697b89), overcast * 0.6);
  moonLight.intensity = night * 0.55 * (1 - overcast * 0.7);
  scene.fog.color.copy(p.fog).lerp(new THREE.Color(0x7e8e91), mist * 0.65);
  scene.fog.density = 0.0065 + night * 0.0018 + mist * 0.029 + storm * 0.007;
  renderer.toneMappingExposure = p.exp * (1 - storm * 0.15) * (1 - mist * 0.05);

  starMat.uniforms.uOpacity.value = night * (1 - overcast * 0.95) * (1 - storm);
  starMat.uniforms.uTime.value = elapsed;
  sunSprite.position.copy(sunDir).multiplyScalar(150);
  sunSprite.material.opacity = (1 - overcast) * day;
  moonSprite.position.set(-sunDir.x * 150, Math.max(0.08, -sunDir.y) * 150, -sunDir.z * 150);
  moonSprite.material.opacity = night * (1 - overcast) * 0.85;

  rainMat.uniforms.uTime.value = elapsed;
  rainMat.uniforms.uOpacity.value = wet;
  rainMat.uniforms.uStorm.value = storm;
  snowMat.uniforms.uTime.value = elapsed;
  snowMat.uniforms.uOpacity.value = snowW;
  steamMat.uniforms.uTime.value = elapsed;
  steamMat.uniforms.uStage.value = sv;
  steamMat.uniforms.uOpacity.value = (state.weatherBlend[2] + snowW) * smooth(1.1, 2, sv);
  ashMat.uniforms.uTime.value = elapsed;
  ashMat.uniforms.uStage.value = sv;
  ashMat.uniforms.uWind.value = storm * 2;
  waterUniforms.uTime.value = elapsed;
  waterUniforms.uRain.value = wet;
  waterUniforms.uFrost.value = snowW;
  waterUniforms.uNight.value = night;
  waterUniforms.uColor.value.copy(p.hor).lerp(new THREE.Color(0x9bbab9), 0.3);
  water.material.uniforms.color.value.copy(p.fog).multiplyScalar(0.7);
  rockMat.uniforms.uTime.value = elapsed;
  rockMat.uniforms.uSnow.value = snowW;
  rockMat.uniforms.uWet.value = wet;
  rockMat.uniforms.uLight.value.set(0xffffff).multiplyScalar(0.5 + p.amb * 0.4);

  mistMat.uniforms.uTime.value = elapsed;
  mistMat.uniforms.uOpacity.value = 0.07 + night * 0.07 + mist * 0.38 + storm * 0.13;
  mistMat.uniforms.uColor.value.copy(p.fog).lerp(new THREE.Color(0xc1d2cf), 0.4);
  mists.forEach((m) => {
    m.position.x = m.userData.base.x + Math.sin(elapsed * 0.035 + m.userData.phase) * 2;
    m.position.z = m.userData.base.z + Math.cos(elapsed * 0.025 + m.userData.phase) * 1.4;
    m.lookAt(camera.position.x, m.position.y, camera.position.z);
  });
  ripples.forEach((r) => {
    const life = fract(elapsed * 0.45 + r.userData.phase);
    r.scale.setScalar(0.15 + life * 2.4);
    r.material.opacity = wet * (1 - life) * 0.25;
  });

  if (storm > 0.4) {
    if (rng() < dt * 0.16) state.lightning = 0.18;
    if (state.lightning > 0) {
      state.lightning -= dt;
      const f = Math.sin(state.lightning * 90) * 0.5 + 0.5;
      lightningMat.opacity = storm * f * 0.85;
      flash.intensity = storm * f * 80;
      renderer.toneMappingExposure += f * 0.12 * storm;
    } else {
      lightningMat.opacity = 0;
      flash.intensity = 0;
    }
  } else {
    lightningMat.opacity = 0;
    flash.intensity = 0;
  }
}

function resize() {
  water.getRenderTarget().setSize(Math.min(1024, innerWidth), Math.min(768, innerHeight));
}

return { update, resize, lights: { ambient, sun, moonLight, fill } };
}
