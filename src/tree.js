import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, lerp, smooth, rand, rng, V, createGlowTexture } from './utils.js';

export function createTree(scene, renderer, camera) {
const softTex = createGlowTexture();
// Procedural branching skeleton. Instance thresholds permit smooth lifecycle morphing.
const branchData=[],leafData=[],fruitData=[];
function addBranch(points,radius,level,threshold,isRoot=false,taper=.62,foliage=true){
  branchData.push({points,radius,level,threshold,isRoot,taper});
  if(!isRoot&&foliage&&level>=1){
    const count=level===1?24:level===2?36:level===3?48:58;
    const first=Math.max(0,Math.floor(points.length*.32));
    for(let i=0;i<count;i++){
      const p=points[first+Math.floor(rng()*(points.length-first))].clone();
      const spread=level===1?.6:level===2?.66:.74;
      p.add(new THREE.Vector3(rand(-spread,spread),rand(-.42,.72),rand(-spread,spread)));
      leafData.push({p,threshold:clamp(threshold-rand(0,.38),0,5),size:rand(.3,.62),rot:rand(0,6.28),hue:rng()});
    }
  }
}
function curveBranch(control,radius,level,threshold,isRoot=false,taper=.62,segments=10,foliage=true){
  const curve=new THREE.CatmullRomCurve3(control,false,'catmullrom',.45);
  addBranch(curve.getPoints(segments),radius,level,threshold,isRoot,taper,foliage);
  return curve;
}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// A sinuous, asymmetric trunk with a heavy tapered base.
curveBranch([V(0,1.42,0),V(-.48,3.1,.22),V(.28,4.9,-.32),V(-.2,6.7,.38),V(.46,8.45,-.16),V(.12,10.15,.28),V(-.42,11.65,.05)],.94,0,0,false,.7,16);
// Eight great arching limbs form a broad, rain-cloud-like crown.
for(let i=0;i<8;i++){
  const a=i/8*Math.PI*2+rand(-.16,.16),rad=V(Math.cos(a),0,Math.sin(a)),tan=V(-Math.sin(a),0,Math.cos(a));
  const sy=4.7+i*.48+rand(-.25,.25),reach=rand(5.1,7.0),lift=rand(3.7,5.1);
  const start=V(Math.sin(sy*1.05)*.32,sy,Math.cos(sy*.8)*.22);
  const c1=start.clone().addScaledVector(rad,1.15).add(V(0,1.25,0)).addScaledVector(tan,rand(-.35,.35));
  const c2=start.clone().addScaledVector(rad,reach*.43).add(V(0,lift*.63,0)).addScaledVector(tan,rand(-.8,.8));
  const c3=start.clone().addScaledVector(rad,reach*.78).add(V(0,lift,0)).addScaledVector(tan,rand(-1.0,1.0));
  const c4=start.clone().addScaledVector(rad,reach).add(V(0,lift*.92,0)).addScaledVector(tan,rand(-1.1,1.1));
  const c5=start.clone().addScaledVector(rad,reach*1.06).add(V(0,lift*.58,0)).addScaledVector(tan,rand(-1.3,1.3));
  const c6=start.clone().addScaledVector(rad,reach*.94).add(V(0,lift*.28,0)).addScaledVector(tan,rand(-1.5,1.5));
  const limb=curveBranch([start,c1,c2,c3,c4,c5,c6],rand(.3,.43),1,.22+i*.045,false,.58,13);
  // Secondary boughs grow outward and upward, then relax into hanging tips.
  for(let j=0;j<4;j++){
    const t=.4+j*.15,origin=limb.getPoint(t),side=j%2?1:-1,len=rand(2.0,3.5);
    const dir=rad.clone().multiplyScalar(.72).addScaledVector(tan,side*rand(.35,.8)).normalize();
    const s1=origin.clone().addScaledVector(dir,len*.34).add(V(0,1.0,0));
    const s2=origin.clone().addScaledVector(dir,len*.7).addScaledVector(tan,side*.35).add(V(0,1.75,0));
    const s3=origin.clone().addScaledVector(dir,len).addScaledVector(tan,side*.6).add(V(0,1.55,0));
    const s4=origin.clone().addScaledVector(dir,len*1.08).addScaledVector(tan,side*.8).add(V(0,.85,0));
    const bough=curveBranch([origin,s1,s2,s3,s4],rand(.12,.18),2,.72+j*.09+i*.025,false,.64,9);
    for(let k=0;k<2;k++){
      const tt=.5+k*.32,o=bough.getPoint(tt),tl=rand(1.25,2.15),td=dir.clone().addScaledVector(tan,side*(k?-.8:.8)).normalize();
      const t1=o.clone().addScaledVector(td,tl*.35).add(V(0,.8,0));
      const t2=o.clone().addScaledVector(td,tl*.75).add(V(0,1.2,0));
      const t3=o.clone().addScaledVector(td,tl).add(V(0,.85,0));
      const twig=curveBranch([o,t1,t2,t3],rand(.045,.075),3,1.02+j*.1+k*.08,false,.7,7);
      for(let m=0;m<2;m++){
        const q=twig.getPoint(.55+m*.32),ql=rand(.65,1.2),qd=td.clone().addScaledVector(tan,(m?1:-1)*.7).normalize();
        curveBranch([q,q.clone().addScaledVector(qd,ql*.4).add(V(0,.55,0)),q.clone().addScaledVector(qd,ql).add(V(0,.72,0)),q.clone().addScaledVector(qd,ql*1.12).add(V(0,.38,0))],rand(.018,.034),4,1.38+j*.08+m*.06,false,.72,6);
      }
    }
  }
  // A few fine aerial roots hang beneath the older boughs.
  if(i%2===0){const o=limb.getPoint(rand(.32,.52)),drop=rand(2.0,3.8);curveBranch([o,o.clone().add(V(rand(-.3,.3),-drop*.35,rand(-.3,.3))),o.clone().add(V(rand(-.5,.5),-drop*.72,rand(-.5,.5))),o.clone().add(V(rand(-.7,.7),-drop,rand(-.7,.7)))],.035,2,1.15,false,.82,8,false)}
}
// Low interior boughs keep the crown from feeling hollow.
for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.4,o=V(rand(-.3,.3),rand(6.3,8.4),rand(-.3,.3)),d=V(Math.cos(a),0,Math.sin(a));curveBranch([o,o.clone().addScaledVector(d,1.3).add(V(0,1.1,0)),o.clone().addScaledVector(d,2.8).add(V(0,1.8,0)),o.clone().addScaledVector(d,3.8).add(V(0,1.25,0))],.11,2,.95,false,.66,8)}
// Three ascending crown leaders break the flat canopy into a living silhouette.
curveBranch([V(-.15,9.1,.1),V(.2,10.8,-.2),V(-.25,12.4,.15),V(.35,14.0,-.1),V(.05,15.0,.2)],.19,1,.48,false,.72,12);
curveBranch([V(.2,9.7,-.1),V(1.2,11.2,-.5),V(1.0,12.8,-.2),V(1.9,14.0,.2)],.14,2,.78,false,.7,10);
curveBranch([V(-.2,10.0,.1),V(-1.3,11.4,.4),V(-1.1,12.9,.1),V(-2.0,13.8,-.3)],.13,2,.82,false,.7,10);
// Seedling-only shoots become the first delicate twigs.
curveBranch([V(0,7.2,0),V(.35,7.8,.1),V(.55,8.35,.15)],.025,2,-.12,false,.7,6,false);
curveBranch([V(0,7.6,0),V(-.3,8.1,-.1),V(-.5,8.55,-.15)],.02,2,-.1,false,.7,6,false);
for(let i=0;i<3;i++)leafData.push({p:V(rand(-.45,.45),rand(8.0,8.8),rand(-.3,.3)),threshold:-.2,size:rand(.65,.85),rot:rand(0,6.28),hue:rand(.1,.45)});
// Dragon roots spread over and grip the ancient altar.
for(let i=0;i<11;i++){
  const a=i/11*Math.PI*2+rand(-.18,.18),r=V(Math.cos(a),0,Math.sin(a)),t=V(-Math.sin(a),0,Math.cos(a)),reach=rand(5.7,7.4);
  const p1=r.clone().multiplyScalar(1.15).setY(1.55),p2=r.clone().multiplyScalar(2.7).addScaledVector(t,rand(-.5,.5)).setY(1.55),p3=r.clone().multiplyScalar(4.6).addScaledVector(t,rand(-.8,.8)).setY(1.3),p4=r.clone().multiplyScalar(reach).addScaledVector(t,rand(-1,1)).setY(.65),p5=r.clone().multiplyScalar(reach*1.08).addScaledVector(t,rand(-1.2,1.2)).setY(-.12);
  curveBranch([V(0,1.65,0),p1,p2,p3,p4,p5],rand(.3,.44),1,0,true,.76,10,false);
}
// Soul Flames hang sparingly from graceful outer tips.
for(const b of branchData){if(!b.isRoot&&b.level>=3&&fruitData.length%4===0){const p=b.points[b.points.length-1];fruitData.push({base:p.clone(),phase:rand(0,6.28),threshold:b.threshold,hue:rng(),size:rand(.8,1.18),seed:rand(0,10)})}}
const hangingBoughs=branchData.filter(b=>!b.isRoot&&b.level===1).slice(0,8);
for(let i=0;i<14;i++){const b=hangingBoughs[i%hangingBoughs.length],p=b.points[Math.floor(b.points.length*(.48+(i%3)*.14))].clone();p.y-=rand(1.0,2.0);p.x+=rand(-.35,.35);p.z+=rand(-.35,.35);fruitData.push({base:p,phase:rand(0,6.28),threshold:.7,hue:rng(),size:rand(.9,1.25),seed:rand(0,10)})}
function morphLifePoint(p,sv){if(sv>=2)return p.clone();const k=smooth(0,2,sv),xs=lerp(.1,.55,k),ys=lerp(.07,.58,k);return new THREE.Vector3(p.x*xs,1.45+(p.y-1.45)*ys,p.z*xs)}

const dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0),tmpV=new THREE.Vector3(),tmpQ=new THREE.Quaternion();
function segmentMatrix(p1,p2,r){tmpV.subVectors(p2,p1);const len=tmpV.length();dummy.position.copy(p1).add(p2).multiplyScalar(.5);dummy.quaternion.setFromUnitVectors(up,tmpV.normalize());dummy.scale.set(r,len,r);dummy.updateMatrix();return dummy.matrix}
const barkUniforms={uTime:{value:0},uWind:{value:.2},uVital:{value:1},uStorm:{value:0},uSnow:{value:0}};
const barkMat=new THREE.MeshStandardMaterial({color:0xb8beb1,roughness:.83,metalness:.08,emissive:0x2aa88b,emissiveIntensity:.24});
barkMat.onBeforeCompile=shader=>{
  shader.uniforms.uTime=barkUniforms.uTime;shader.uniforms.uWind=barkUniforms.uWind;shader.uniforms.uVital=barkUniforms.uVital;shader.uniforms.uStorm=barkUniforms.uStorm;shader.uniforms.uSnow=barkUniforms.uSnow;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime,uWind,uStorm;varying vec3 vTreeWorld;').replace('#include <begin_vertex>',`#include <begin_vertex>
float by=clamp(instanceMatrix[3].y/13.,0.,1.);float sway=sin(uTime*1.05+instanceMatrix[3].x*.55+instanceMatrix[3].z*.35)*by*by*(uWind+uStorm*1.5);transformed.x+=sway*(.18+by*.55);transformed.z+=sway*.28;vTreeWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform float uVital,uSnow,uTime;varying vec3 vTreeWorld;').replace('#include <color_fragment>',`#include <color_fragment>
float longGrain=sin(vTreeWorld.y*3.4+sin(vTreeWorld.x*2.7+vTreeWorld.z*3.1)*2.2);
float fineGrain=sin(vTreeWorld.y*12.0+vTreeWorld.x*8.0-vTreeWorld.z*7.0);
float grain=longGrain*.68+fineGrain*.32;diffuseColor.rgb*=.8+grain*.15;
float frost=smoothstep(.25,.95,grain)*.13;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.82,.8),frost+uSnow*.25);`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float fissure=pow(1.-abs(sin(vTreeWorld.y*2.15+sin(vTreeWorld.x*3.2+vTreeWorld.z*4.1)*1.7)),16.);
float pulse=.68+.32*sin(uTime*2.0+vTreeWorld.y*1.6);totalEmissiveRadiance*=fissure*uVital*pulse;`);
};
// Continuous tapered tubes for the trunk, great limbs and roots.
const majorGeos=[];
for(const b of branchData.filter(b=>b.level<=1)){
  const curve=new THREE.CatmullRomCurve3(b.points,false,'catmullrom',.42),segments=Math.max(18,b.points.length*2);
  const g=new THREE.TubeGeometry(curve,segments,b.radius,10,false),pos=g.attributes.position;
  for(let i=0;i<=segments;i++){const t=i/segments,c=curve.getPointAt(t),taper=1-t*b.taper;for(let j=0;j<=10;j++){const k=i*11+j;pos.setXYZ(k,c.x+(pos.getX(k)-c.x)*taper,c.y+(pos.getY(k)-c.y)*taper,c.z+(pos.getZ(k)-c.z)*taper)}}
  g.computeVertexNormals();const n=g.attributes.position.count,thr=new Float32Array(n),origin=new Float32Array(n*3),root=new Float32Array(n);
  for(let i=0;i<n;i++){thr[i]=b.threshold;origin[i*3]=b.points[0].x;origin[i*3+1]=b.points[0].y;origin[i*3+2]=b.points[0].z;root[i]=b.isRoot?1:0}
  g.setAttribute('aThreshold',new THREE.BufferAttribute(thr,1));g.setAttribute('aOrigin',new THREE.BufferAttribute(origin,3));g.setAttribute('aRoot',new THREE.BufferAttribute(root,1));majorGeos.push(g);
}
const majorUniforms={uTime:{value:0},uStage:{value:2},uWind:{value:.2},uStorm:{value:0},uVital:{value:1},uSnow:{value:0}};
const majorMat=new THREE.MeshStandardMaterial({color:0xb8beb1,roughness:.8,metalness:.07,emissive:0x2aa88b,emissiveIntensity:.24});
majorMat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,majorUniforms);
  shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
uniform float uTime,uStage,uWind,uStorm;attribute float aThreshold;attribute vec3 aOrigin;attribute float aRoot;varying vec3 vTreeWorld;varying float vRoot;`).replace('#include <begin_vertex>',`#include <begin_vertex>
float branchActive=mix(smoothstep(aThreshold-.22,aThreshold+.22,uStage),smoothstep(-.02,.55,uStage),aRoot);
transformed=aOrigin+(transformed-aOrigin)*branchActive;
if(uStage<2.){float k=smoothstep(0.,2.,uStage);transformed.xz*=mix(.1,.55,k);transformed.y=1.45+(transformed.y-1.45)*mix(.07,.58,k);}
float by=clamp(transformed.y/13.,0.,1.);float sway=sin(uTime*1.05+transformed.x*.55+transformed.z*.35)*by*by*(uWind+uStorm*1.5);transformed.x+=sway*(.18+by*.55);transformed.z+=sway*.28;vTreeWorld=(modelMatrix*vec4(transformed,1.)).xyz;vRoot=aRoot;`);
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
uniform float uVital,uSnow,uTime,uStage;varying vec3 vTreeWorld;varying float vRoot;`).replace('#include <color_fragment>',`#include <color_fragment>
float longGrain=sin(vTreeWorld.y*3.4+sin(vTreeWorld.x*2.7+vTreeWorld.z*3.1)*2.2);
float fineGrain=sin(vTreeWorld.y*12.0+vTreeWorld.x*8.0-vTreeWorld.z*7.0);
float grain=longGrain*.68+fineGrain*.32;diffuseColor.rgb*=.8+grain*.15;
float frost=smoothstep(.25,.95,grain)*.13;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.82,.8),frost+uSnow*.3);float petrify=smoothstep(3.7,5.,uStage);vec3 deadWood=mix(vec3(.075,.08,.075),vec3(.5,.53,.49),frost);diffuseColor.rgb=mix(diffuseColor.rgb,deadWood,petrify*.94);`).replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
float fissure=pow(1.-abs(sin(vTreeWorld.y*2.15+sin(vTreeWorld.x*3.2+vTreeWorld.z*4.1)*1.7)),16.);
float pulse=.68+.32*sin(uTime*2.0+vTreeWorld.y*1.6);totalEmissiveRadiance*=fissure*uVital*pulse;`);
};
const majorWood=new THREE.Mesh(mergeGeometries(majorGeos,false),majorMat);majorWood.castShadow=true;majorWood.receiveShadow=true;scene.add(majorWood);
const seedSpark=new THREE.Sprite(new THREE.SpriteMaterial({map:softTex,color:0xbaf9e8,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));seedSpark.scale.set(1,1,1);scene.add(seedSpark);

const totalSegments=branchData.reduce((n,b)=>n+b.points.length-1,0);
const bark=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,10,3,false),barkMat,totalSegments);bark.castShadow=true;bark.receiveShadow=true;bark.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(bark);
const veinMat=new THREE.MeshBasicMaterial({color:0x71f0cf,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false});const veins=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,4,1,false),veinMat,totalSegments);veins.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(veins);
// A second fine vein makes the bark feel carved with light.
const snowMatBranch=new THREE.MeshStandardMaterial({color:0xd8e7e6,roughness:.92,transparent:true,opacity:0,depthWrite:false});
const snowCaps=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,6,1,false),snowMatBranch,totalSegments);snowCaps.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(snowCaps);
const leafUniforms={uTime:{value:0},uStage:{value:2},uNight:{value:0},uWind:{value:.3},uStorm:{value:0},uOpacity:{value:1}};
const leafGeo=new THREE.PlaneGeometry(1,1,1,2);leafGeo.translate(0,.35,0);
const leafMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.NormalBlending,uniforms:leafUniforms,vertexShader:`attribute float aThreshold,aSize,aRot,aHue;uniform float uTime,uStage,uWind,uStorm,uNight;varying vec2 vUv;varying vec3 vColor;varying float vAlpha;void main(){vUv=uv;float alive=smoothstep(aThreshold-.35,aThreshold+.25,uStage);float dissolve=1.-smoothstep(3.25,4.65,uStage+aHue*.4);float scale=aSize*alive*dissolve;vec3 p=position;p.x*=sin(aRot)*scale;p.y*=cos(aRot*.7)*scale;p.z*=sin(aRot*2.)*scale;float by=clamp(instanceMatrix[3].y/12.,0.,1.);float sway=sin(uTime*(1.2+aHue)+instanceMatrix[3].x*1.7+instanceMatrix[3].z)*by*(uWind+uStorm*2.5);p.x+=sway*.55;p.z+=sway*.3;p.y+=sin(uTime*2.+aHue*9.)*.05*scale;vec4 world=instanceMatrix*vec4(p,1.);if(uStage<2.){float k=smoothstep(0.,2.,uStage);world.xz*=mix(.1,.55,k);world.y=1.45+(world.y-1.45)*mix(.07,.58,k);}vec4 mv=modelViewMatrix*world;gl_Position=projectionMatrix*mv;vec3 day=mix(vec3(.65,.92,.83),vec3(.94,.96,.78),aHue);vec3 night=mix(vec3(.22,.9,.78),vec3(.65,.45,1.),aHue);night=mix(night,vec3(1.,.72,.32),smoothstep(.78,1.,aHue));vColor=mix(day,night,uNight);vAlpha=alive*dissolve*(.4+aHue*.3);}`,fragmentShader:`varying vec2 vUv;varying vec3 vColor;varying float vAlpha;void main(){vec2 p=(vUv-.5)*2.;float shape=1.-smoothstep(.3,1.,abs(p.x)*1.4+abs(p.y)*.55);shape*=1.-smoothstep(.5,1.,abs(p.y));float rib=pow(max(0.,1.-abs(p.x)*8.),4.)*.25;gl_FragColor=vec4(vColor*(.7+rib),(shape*.72+rib)*vAlpha);}`});
const leaves=new THREE.InstancedMesh(leafGeo,leafMat,leafData.length);leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);leafData.forEach((l,i)=>{dummy.position.copy(l.p);dummy.rotation.set(rand(-1,1),rand(0,6.28),rand(-1,1));dummy.scale.setScalar(1);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix)});leafGeo.setAttribute('aThreshold',new THREE.InstancedBufferAttribute(new Float32Array(leafData.map(l=>l.threshold)),1));leafGeo.setAttribute('aSize',new THREE.InstancedBufferAttribute(new Float32Array(leafData.map(l=>l.size)),1));leafGeo.setAttribute('aRot',new THREE.InstancedBufferAttribute(new Float32Array(leafData.map(l=>l.rot)),1));leafGeo.setAttribute('aHue',new THREE.InstancedBufferAttribute(new Float32Array(leafData.map(l=>l.hue)),1));leaves.frustumCulled=false;scene.add(leaves);
// Soft volumetric leaf clusters bind the twigs into a continuous ethereal crown.
const clusterData=[];
for(const b of branchData){if(!b.isRoot&&b.level>=3){const n=b.level===3?1:2;for(let k=0;k<n;k++){const idx=Math.min(b.points.length-1,Math.floor(b.points.length*(.68+k*.2))),p=b.points[idx].clone();p.add(new THREE.Vector3(rand(-.45,.45),rand(-.25,.45),rand(-.45,.45)));clusterData.push({p,threshold:b.threshold+rand(0,.18),size:rand(1.25,1.9),hue:rng(),phase:rand(0,6.28)})}}}
const clusterCanvas=document.createElement('canvas');clusterCanvas.width=clusterCanvas.height=128;const cx=clusterCanvas.getContext('2d');
const cg=cx.createRadialGradient(64,64,4,64,64,63);cg.addColorStop(0,'rgba(255,255,255,.34)');cg.addColorStop(.48,'rgba(255,255,255,.2)');cg.addColorStop(1,'rgba(255,255,255,0)');cx.fillStyle=cg;cx.fillRect(0,0,128,128);
for(let i=0;i<72;i++){const a=rand(0,6.28),r=Math.sqrt(rng())*53,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r;cx.save();cx.translate(x,y);cx.rotate(rand(-1.2,1.2));cx.fillStyle=`rgba(255,255,255,${rand(.12,.42)})`;cx.beginPath();cx.ellipse(0,0,rand(2.5,6.5),rand(1,2.6),0,0,6.28);cx.fill();cx.restore()}
const clusterTex=new THREE.CanvasTexture(clusterCanvas);clusterTex.colorSpace=THREE.SRGBColorSpace;
const clusterGeo=new THREE.BufferGeometry();clusterGeo.setAttribute('position',new THREE.Float32BufferAttribute(clusterData.flatMap(c=>[c.p.x,c.p.y,c.p.z]),3));clusterGeo.setAttribute('aThreshold',new THREE.Float32BufferAttribute(clusterData.map(c=>c.threshold),1));clusterGeo.setAttribute('aSize',new THREE.Float32BufferAttribute(clusterData.map(c=>c.size),1));clusterGeo.setAttribute('aHue',new THREE.Float32BufferAttribute(clusterData.map(c=>c.hue),1));clusterGeo.setAttribute('aPhase',new THREE.Float32BufferAttribute(clusterData.map(c=>c.phase),1));
const clusterUniforms={uTime:{value:0},uStage:{value:2},uNight:{value:1},uWind:{value:.2},uStorm:{value:0},uMap:{value:clusterTex},uScale:{value:innerHeight/(2*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5)))},uPixel:{value:renderer.getPixelRatio()}};
const clusterMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:clusterUniforms,vertexShader:`attribute float aThreshold,aSize,aHue,aPhase;uniform float uTime,uStage,uNight,uWind,uStorm,uScale,uPixel;varying vec3 vColor;varying float vAlpha;void main(){vec3 p=position;float alive=smoothstep(aThreshold-.3,aThreshold+.22,uStage);float dissolve=1.-smoothstep(3.0,4.55,uStage+aHue*.35);float k=smoothstep(0.,2.,uStage);p.xz*=mix(.1,.55,k);p.y=1.45+(p.y-1.45)*mix(.07,.58,k);p.x+=sin(uTime*.8+aPhase)*alive*(uWind+uStorm*1.4)*.25;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSize*uScale*uPixel/-mv.z;vec3 day=mix(vec3(.64,.9,.82),vec3(.93,.95,.8),aHue);vec3 night=mix(vec3(.25,.86,.77),vec3(.62,.43,.92),aHue);night=mix(night,vec3(1.,.7,.3),smoothstep(.8,1.,aHue));vColor=mix(day,night,uNight);vAlpha=alive*dissolve*(.1+aHue*.12);}`,fragmentShader:`uniform sampler2D uMap;varying vec3 vColor;varying float vAlpha;void main(){vec4 t=texture2D(uMap,gl_PointCoord);float a=t.a*vAlpha;if(a<.008)discard;gl_FragColor=vec4(vColor,a);}`});
const canopyHaze=new THREE.Points(clusterGeo,clusterMat);canopyHaze.frustumCulled=false;canopyHaze.renderOrder=1;scene.add(canopyHaze);


// Soul flames: cores, fresnel shells and a pool of practical lights
const flameUniforms={uTime:{value:0},uNight:{value:1},uStorm:{value:0}};
const flameProfile=[new THREE.Vector2(0,-1),new THREE.Vector2(.32,-.82),new THREE.Vector2(.58,-.35),new THREE.Vector2(.62,.05),new THREE.Vector2(.42,.5),new THREE.Vector2(.2,.9),new THREE.Vector2(0,1.25)];const flameGeo=new THREE.LatheGeometry(flameProfile,18);const flameMat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.82,blending:THREE.AdditiveBlending,depthWrite:false});flameMat.toneMapped=false;const flames=new THREE.InstancedMesh(flameGeo,flameMat,fruitData.length);flames.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(flames);const soulCoreMat=new THREE.MeshBasicMaterial({color:0xfff4d2,toneMapped:false});const soulCores=new THREE.InstancedMesh(flameGeo,soulCoreMat,fruitData.length);soulCores.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(soulCores);
const auraMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:flameUniforms,vertexShader:`varying vec3 vN,vV;void main(){vec4 mv=modelViewMatrix*instanceMatrix*vec4(position,1.);vN=normalize(normalMatrix*mat3(instanceMatrix)*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,fragmentShader:`varying vec3 vN,vV;uniform float uTime,uNight,uStorm;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),2.2);float flick=.8+.2*sin(uTime*4.+vN.y*8.);gl_FragColor=vec4(mix(vec3(1.,.62,.22),vec3(.35,.9,1.),uNight),f*flick*.24);}`});const auras=new THREE.InstancedMesh(new THREE.SphereGeometry(1,14,10),auraMat,fruitData.length);auras.instanceMatrix.setUsage(THREE.DynamicDrawUsage);scene.add(auras);
const flameLights=[];for(let i=0;i<7;i++){const l=new THREE.PointLight(i%3===0?0xffb458:0x68dccc,0,7,2);scene.add(l);flameLights.push(l)}
// rising embers + detached memories
const emberCount=1000,emberPos=new Float32Array(emberCount*3),emberSeed=new Float32Array(emberCount),emberTint=new Float32Array(emberCount);for(let i=0;i<emberCount;i++){emberSeed[i]=rng();emberTint[i]=rng();const f=fruitData[i%fruitData.length];emberPos[i*3]=f.base.x;emberPos[i*3+1]=f.base.y;emberPos[i*3+2]=f.base.z}
const emberGeo=new THREE.BufferGeometry();emberGeo.setAttribute('position',new THREE.BufferAttribute(emberPos,3));emberGeo.setAttribute('aSeed',new THREE.BufferAttribute(emberSeed,1));emberGeo.setAttribute('aTint',new THREE.BufferAttribute(emberTint,1));const emberMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uStage:{value:2},uPixel:{value:renderer.getPixelRatio()}},vertexShader:`attribute float aSeed,aTint;uniform float uTime,uStage,uPixel;varying float vA;varying vec3 vC;void main(){float life=fract(aSeed+uTime*(.035+aSeed*.025));vec3 p=position;if(uStage<2.){float k=smoothstep(0.,2.,uStage);p.xz*=mix(.1,.55,k);p.y=1.45+(p.y-1.45)*mix(.07,.58,k);}p.y+=life*12.;p.x+=sin(uTime*.7+aSeed*30.)*(.25+life);p.z+=cos(uTime*.5+aSeed*20.)*.4;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(1.4+aSeed*3.5)*uPixel*(28./-mv.z);vA=(1.-life)*smoothstep(.9,1.6,uStage)*(1.-smoothstep(3.2,4.8,uStage));vC=mix(vec3(.3,1.,.83),vec3(1.,.65,.25),aTint);}`,fragmentShader:`varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC,smoothstep(.5,.02,d)*vA);}`});const embers=new THREE.Points(emberGeo,emberMat);embers.frustumCulled=false;scene.add(embers);
// Drifting soul lanterns
const lanternCount=38,lanternPos=new Float32Array(lanternCount*3),lanternSeed=new Float32Array(lanternCount);for(let i=0;i<lanternCount;i++){const f=fruitData[(i*7)%fruitData.length];lanternPos.set([f.base.x,f.base.y,f.base.z],i*3);lanternSeed[i]=rng()}const lanternGeo=new THREE.BufferGeometry();lanternGeo.setAttribute('position',new THREE.BufferAttribute(lanternPos,3));lanternGeo.setAttribute('aSeed',new THREE.BufferAttribute(lanternSeed,1));const lanternMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uTime:{value:0},uStage:{value:2},uNight:{value:1},uPixel:{value:renderer.getPixelRatio()}},vertexShader:`attribute float aSeed;uniform float uTime,uStage,uNight,uPixel;varying float vA;void main(){float t=fract(aSeed+uTime*.012);vec3 p=position;if(uStage<2.){float k=smoothstep(0.,2.,uStage);p.xz*=mix(.1,.55,k);p.y=1.45+(p.y-1.45)*mix(.07,.58,k);}p.y+=t*24.;p.x+=sin(t*6.+aSeed*20.)*t*3.;p.z+=cos(t*5.+aSeed*14.)*t*2.;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=(6.+aSeed*7.)*uPixel*(30./-mv.z);vA=smoothstep(.9,1.6,uStage)*(1.-smoothstep(3.2,4.8,uStage))*sin(t*3.14159)*(.5+uNight*.5);}`,fragmentShader:`varying float vA;void main(){float d=length(gl_PointCoord-.5);float core=smoothstep(.16,.02,d);float halo=smoothstep(.5,.08,d)*.35;gl_FragColor=vec4(mix(vec3(1.,.57,.2),vec3(1.,.9,.58),core), (core+halo)*vA);}`});const lanterns=new THREE.Points(lanternGeo,lanternMat);lanterns.frustumCulled=false;scene.add(lanterns);


const branchColors = [new THREE.Color(0x879083), new THREE.Color(0x666f66), new THREE.Color(0x444b48), new THREE.Color(0x252b2b)];
const flameColor = new THREE.Color();

function update({ elapsed, sv, vitality, leafness, night, storm, snowW }) {
  seedSpark.position.copy(morphLifePoint(V(0, 9.3, 0), sv));
  seedSpark.material.opacity = (1 - smooth(0.05, 0.9, sv)) * 0.9;
  seedSpark.visible = seedSpark.material.opacity > 0.01;
  seedSpark.scale.setScalar(0.55 + 0.25 * Math.sin(elapsed * 3) * 0.1);

  const morphPoint = (p, isRoot) => isRoot ? p : morphLifePoint(p, sv);
  let vi = 0;
  for (const b of branchData) {
    let active = b.level <= 1 ? 0 : (b.isRoot ? smooth(-0.05, 0.55, sv) : smooth(b.threshold - 0.32, b.threshold + 0.32, sv));
    if (sv > 3.3 && b.level >= 4) active *= 1 - smooth(3.3, 4.8, sv);
    if (sv > 4.5) active *= 1 - smooth(4.5, 5, sv) * 0.08;
    const radius = b.radius * Math.max(0.001, active) * (sv < 1 ? 0.5 + sv * 0.5 : 1);
    for (let j = 0; j < b.points.length - 1; j++) {
      const mp1 = morphPoint(b.points[j], b.isRoot);
      const mp2 = morphPoint(b.points[j + 1], b.isRoot);
      const rr = radius * (1 - j / Math.max(1, b.points.length - 1) * b.taper);
      bark.setMatrixAt(vi, segmentMatrix(mp1, mp2, rr));
      snowCaps.setMatrixAt(vi, segmentMatrix(mp1, mp2, rr * 1.07));
      const p1 = mp1.clone().add(new THREE.Vector3(0, 0, rr * 0.92));
      const p2 = mp2.clone().add(new THREE.Vector3(0, 0, rr * 0.92));
      veins.setMatrixAt(vi, segmentMatrix(p1, p2, rr * 0.012 * Math.max(0.001, vitality)));
      bark.setColorAt(vi, branchColors[sv > 3.7 ? 3 : sv > 2.8 ? 2 : b.level === 0 ? 0 : b.level === 1 ? 1 : b.level === 2 ? 2 : 3]);
      vi++;
    }
  }
  bark.count = vi; veins.count = vi;
  bark.instanceMatrix.needsUpdate = true;
  veins.instanceMatrix.needsUpdate = true;
  snowCaps.instanceMatrix.needsUpdate = true;
  snowMatBranch.opacity = snowW * 0.82;
  if (bark.instanceColor) bark.instanceColor.needsUpdate = true;

  majorUniforms.uTime.value = elapsed;
  majorUniforms.uStage.value = sv;
  majorUniforms.uWind.value = 0.15 + storm * 1.3;
  majorUniforms.uStorm.value = storm;
  majorUniforms.uVital.value = vitality;
  majorUniforms.uSnow.value = snowW;
  barkUniforms.uTime.value = elapsed;
  barkUniforms.uWind.value = 0.15 + storm * 1.3;
  barkUniforms.uVital.value = vitality;
  barkUniforms.uStorm.value = storm;
  barkUniforms.uSnow.value = snowW;
  veinMat.opacity = vitality * (0.025 + night * 0.12);

  clusterUniforms.uTime.value = elapsed;
  clusterUniforms.uStage.value = sv;
  clusterUniforms.uNight.value = night;
  clusterUniforms.uWind.value = 0.15 + storm * 1.2;
  clusterUniforms.uStorm.value = storm;
  leafUniforms.uTime.value = elapsed;
  leafUniforms.uStage.value = sv;
  leafUniforms.uNight.value = night;
  leafUniforms.uWind.value = 0.15 + storm * 1.2;
  leafUniforms.uStorm.value = storm;
  leaves.visible = leafness > 0.01;

  flameUniforms.uTime.value = elapsed;
  flameUniforms.uNight.value = night;
  flameUniforms.uStorm.value = storm;
  let lightIdx = 0;
  const total = fruitData.length;
  const flameTotal = sv < 1 ? 0
    : sv < 2 ? Math.floor(lerp(3, 5, sv - 1))
    : sv < 3 ? Math.floor(lerp(5, total, sv - 2))
    : sv < 4 ? Math.floor(lerp(total, 7, sv - 3))
    : 0;

  fruitData.forEach((f, i) => {
    const on = i < flameTotal ? 1 : 0;
    const flick = 0.88 + Math.sin(elapsed * (3.5 + f.seed) + f.phase) * 0.12;
    const stretch = 1 + storm * 1.8;
    const lifeFruitScale = sv < 2 ? lerp(0.18, 1, clamp(sv - 1, 0, 1)) : 1;
    const s = f.size * on * flick * lifeFruitScale;
    const drift = storm * Math.sin(elapsed * 3 + f.seed) * 0.35;
    dummy.position.copy(morphLifePoint(f.base, sv)).add(new THREE.Vector3(drift, -0.45 - s * 0.65 + Math.sin(elapsed * 1.4 + f.phase) * 0.06, 0));
    dummy.rotation.set(0, elapsed * 0.3 + f.phase, storm * -0.7);
    dummy.scale.set(s * 0.32 * stretch, s * 0.52, s * 0.32);
    dummy.updateMatrix(); flames.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(s * 0.14 * stretch, s * 0.27, s * 0.14);
    dummy.updateMatrix(); soulCores.setMatrixAt(i, dummy.matrix);
    dummy.scale.set(s * (0.58 + storm * 0.55), s * (0.72 + storm * 0.35), s * (0.58 + storm * 0.55));
    dummy.updateMatrix(); auras.setMatrixAt(i, dummy.matrix);
    if (on) {
      flameColor.set(f.hue > 0.72 ? 0xffb04e : f.hue < 0.2 ? 0x80f5e4 : 0xc6a1ff);
      if (sv > 3) flameColor.lerp(new THREE.Color(0xffd29a), 0.65);
      flames.setColorAt(i, flameColor);
    }
    if (on && lightIdx < flameLights.length && i % Math.max(1, Math.floor(total / 7)) === 0) {
      flameLights[lightIdx].position.copy(morphLifePoint(f.base, sv)).add(new THREE.Vector3(0, -0.5, 0));
      flameLights[lightIdx].intensity = (2 + night * 7) * flick;
      flameLights[lightIdx].color.copy(flameColor);
      lightIdx++;
    }
  });
  for (let i = lightIdx; i < flameLights.length; i++) flameLights[i].intensity = 0;
  flames.instanceMatrix.needsUpdate = true;
  soulCores.instanceMatrix.needsUpdate = true;
  auras.instanceMatrix.needsUpdate = true;
  if (flames.instanceColor) flames.instanceColor.needsUpdate = true;

  emberMat.uniforms.uTime.value = elapsed;
  emberMat.uniforms.uStage.value = sv;
  lanternMat.uniforms.uTime.value = elapsed;
  lanternMat.uniforms.uStage.value = sv;
  lanternMat.uniforms.uNight.value = night;
}

function resize() {
  clusterUniforms.uScale.value = innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)));
  clusterUniforms.uPixel.value = renderer.getPixelRatio();
}

return { update, resize, fruitData, branchData, leafData };
}
