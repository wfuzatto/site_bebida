import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {RoomEnvironment} from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';
import {GLTFLoader} from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
const stage=document.querySelector('.stage'), renderer=new T.WebGLRenderer({alpha:true,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=0.95;const viewport=document.querySelector('#page');viewport.append(renderer.domElement);renderer.domElement.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4';
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.1,100);camera.position.set(0,0,11);
const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();scene.environment=pmrem.fromScene(room,.04).texture;room.dispose();pmrem.dispose();
scene.add(new T.HemisphereLight(0xffffff,0x463323,.65));for(const [x,y,z,p] of [[-4,6,5,2.3],[4,1,3,.85],[0,3,-5,2.8]]){const l=new T.DirectionalLight(0xfff7e8,p);l.position.set(x,y,z);scene.add(l)}
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function tex(c){const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const canGroup=new T.Group();scene.add(canGroup);
const fruits=Array.from({length:5},()=>{const g=new T.Group();scene.add(g);return {g}});
const labels=[null,null,null];let old=-1;
stage.classList.add('webgl-ready');
renderer.domElement.style.visibility='hidden';
const loading=document.createElement('div');loading.textContent='Carregando Brisa…';loading.setAttribute('role','status');loading.style.cssText='position:absolute;inset:0;display:grid;place-items:center;pointer-events:none;z-index:5;color:white;font:500 14px Arial';stage.append(loading);
// Artwork uploaded by the project owner; crop out printed metal guides.
const artworkFiles=['Rótulo Brisa de Maracujá Zero Açúcar.png','Rótulo Brisa Limão Refrescante.png','Rótulo Brisa Uva Refrescante.png'];
const artworkReady=[false,false,false];
const labelTasks=artworkFiles.map((file,i)=>new Promise((resolve,reject)=>{const artwork=new Image();artwork.onload=()=>{try{const cv=canvas(artwork.naturalWidth,Math.round(artwork.naturalHeight*.965));const ctx=cv.getContext('2d');ctx.drawImage(artwork,0,Math.round(artwork.naturalHeight*.009),artwork.naturalWidth,cv.height,0,0,cv.width,cv.height);const map=tex(cv);map.wrapS=T.RepeatWrapping;map.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());map.offset.x=.66;map.updateMatrix();labels[i]=map;artworkReady[i]=true;resolve(map);}catch(error){reject(error)}};artwork.onerror=()=>reject(new Error('Rótulo indisponível: '+file));artwork.src=new URL('./'+encodeURIComponent(file),import.meta.url).href;}));

const canURL='https://cdn.mint.gg/owned-artifacts/d408d49fd811c087fc3006ccf0184db3cc5aabc6b298b4fbd38b2e5d2debb33c';
const loader=new GLTFLoader();
function normalized(object,height){const box=new T.Box3().setFromObject(object),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());const holder=new T.Group(),pivot=new T.Group();holder.add(pivot);pivot.add(object);object.position.sub(center);pivot.scale.setScalar(height/size.y);return holder}
let importedCan=null;
const canTask=loader.loadAsync(canURL).then(({scene:src})=>{importedCan=normalized(src.clone(true),3.38);canGroup.add(importedCan);
// Project the flavor label onto the actual imported surface using cylindrical coordinates.
// Preserve the original metallic material and maps on the lid and base.
importedCan.updateMatrixWorld(true);const inverse=importedCan.matrixWorld.clone().invert();
importedCan.traverse(o=>{if(!o.isMesh)return;o.material=o.material.clone();const m=o.material;m.envMapIntensity=.7;const prior=m.onBeforeCompile;const localMatrix=inverse.clone().multiply(o.matrixWorld);const labelUniform={value:labels[0]};o.userData.labelUniform=labelUniform;o.userData.artUniform={value:1};
m.onBeforeCompile=function(shader){prior.call(this,shader);shader.uniforms.brisaLabel=labelUniform;shader.uniforms.brisaArt=o.userData.artUniform;shader.uniforms.brisaLocal={value:localMatrix};
shader.vertexShader='uniform mat4 brisaLocal; varying vec3 brisaPosition;\n'+shader.vertexShader;
shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbrisaPosition=(brisaLocal*vec4(position,1.0)).xyz;');
shader.fragmentShader='uniform sampler2D brisaLabel; uniform float brisaArt; varying vec3 brisaPosition;\n'+shader.fragmentShader;
shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nfloat brisaY=brisaPosition.y; float brisaAngle=atan(brisaPosition.x,brisaPosition.z); vec2 brisaUV=vec2(fract(brisaAngle/6.2831853+mix(0.625,-0.09,brisaArt)),clamp((brisaY+1.60)/3.20,0.0,1.0)); vec3 brisaSurfaceNormal=normalize(cross(dFdx(brisaPosition),dFdy(brisaPosition))); float brisaSide=1.0-smoothstep(0.40,0.78,abs(brisaSurfaceNormal.y)); float brisaRadius=length(brisaPosition.xz); float brisaEnd=max(1.0-smoothstep(-1.48,-1.40,brisaY),smoothstep(1.43,1.52,brisaY)); float brisaInner=1.0-smoothstep(0.63,0.72,brisaRadius); float brisaUpper=smoothstep(1.24,1.43,brisaY); float brisaUpperSide=1.0-smoothstep(0.78,0.92,abs(brisaSurfaceNormal.y)); float brisaUpperCap=max(smoothstep(1.52,1.62,brisaY),1.0-brisaUpperSide); float brisaUpperInner=1.0-smoothstep(0.48,0.56,brisaRadius); float brisaUpperMetal=max(brisaUpperCap,brisaUpperInner); float brisaMetal=mix(max(brisaEnd,brisaInner),brisaUpperMetal,brisaUpper); float brisaMask=(1.0-brisaMetal)*mix(brisaSide,brisaUpperSide,brisaUpper); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.72,0.75,0.78),brisaMetal); diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(brisaLabel,brisaUV).rgb,brisaMask);');
shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=mix(metalnessFactor,0.98,brisaMetal); metalnessFactor=mix(metalnessFactor,0.16,brisaMask);');
shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,0.25,brisaMetal); roughnessFactor=mix(roughnessFactor,0.43,brisaMask);');};m.customProgramCacheKey=()=> 'brisa-can-v12';m.needsUpdate=true;});});
// Final photographic fruit assets only.
const fruitPhotoFiles=['Imagem do ChatGPT 7 de dez. de 2026, 22_50_39-3.png','Imagem do ChatGPT 7 de dez. de 2026, 22_50_35-2.png','Imagem do ChatGPT 7 de dez. de 2026, 22_50_30-1.png'];
const fruitPhotos=[null,null,null];
const fruitSprites=fruits.map(({g})=>{const sprite=new T.Sprite(new T.SpriteMaterial({transparent:true,alphaTest:.02,depthWrite:false,toneMapped:false}));sprite.scale.set(.99,.99,1);g.add(sprite);return sprite});
const fruitTasks=fruitPhotoFiles.map((file,i)=>new T.TextureLoader().loadAsync(new URL('./'+encodeURIComponent(file),import.meta.url).href).then(map=>{map.colorSpace=T.SRGBColorSpace;map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());fruitPhotos[i]=map;return map;}));

const mobile=matchMedia('(max-width:760px)');
let exitDistance=6;function resizeScene(){const s=stage.getBoundingClientRect(),v=viewport.getBoundingClientRect(),w=v.width,h=v.height;if(!w||!h||!s.width||!s.height)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.position.z=mobile.matches?Math.max(7.15,7.15/(s.width/s.height)):11;camera.zoom=mobile.matches?s.height/h:h/s.height;camera.updateProjectionMatrix();const cx=(s.left-v.left+s.width/2)/w,cy=(s.top-v.top+s.height/2)/h;camera.projectionMatrix.elements[8]=1-2*cx;camera.projectionMatrix.elements[9]=2*cy-1;camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();const worldPerPixel=2*(camera.position.z+2)*Math.tan(T.MathUtils.degToRad(camera.fov/2))/s.height;exitDistance=Math.max(6,(h*(1-cy)+s.height*.48)*worldPerPixel+2);}
const ro=new ResizeObserver(resizeScene);ro.observe(stage);ro.observe(viewport);window.addEventListener('resize',resizeScene);mobile.addEventListener('change',resizeScene);resizeScene();
let activePointer=null,previousX=0,previousY=0,manualRotation=false,sceneReady=false,returnStart=null;
const returnFrom=new T.Quaternion(),idleTarget=new T.Quaternion(),idleEuler=new T.Euler();
const rotation=new T.Quaternion(),deltaX=new T.Quaternion(),deltaY=new T.Quaternion(),axisX=new T.Vector3(1,0,0),axisY=new T.Vector3(0,1,0);
function startReturn(){if(activePointer===null&&!manualRotation)return;const pointer=activePointer;activePointer=null;returnFrom.copy(rotation);returnStart=performance.now();manualRotation=false;stage.classList.remove('is-dragging');if(pointer!==null&&stage.hasPointerCapture(pointer)){try{stage.releasePointerCapture(pointer)}catch{}}}
stage.addEventListener('pointerdown',e=>{if(!sceneReady||activePointer!==null||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;e.preventDefault();activePointer=e.pointerId;previousX=e.clientX;previousY=e.clientY;rotation.copy(canGroup.quaternion);returnStart=null;manualRotation=true;try{stage.setPointerCapture(e.pointerId)}catch{}stage.classList.add('is-dragging')});
window.addEventListener('pointermove',e=>{if(activePointer!==e.pointerId)return;if(e.pointerType==='mouse'&&e.buttons===0){startReturn();return;}const scale=2*Math.PI/Math.max(200,stage.clientWidth);deltaX.setFromAxisAngle(axisX,(e.clientY-previousY)*scale);deltaY.setFromAxisAngle(axisY,(e.clientX-previousX)*scale);rotation.premultiply(deltaY).premultiply(deltaX).normalize();previousX=e.clientX;previousY=e.clientY},{capture:true});
function releasePointer(e){if(activePointer!==null&&e.pointerId===activePointer)startReturn();}
for(const type of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(type,releasePointer,{capture:true});
window.addEventListener('mouseup',()=>{if(activePointer!==null)startReturn()},{capture:true});
for(const type of ['touchend','touchcancel'])window.addEventListener(type,e=>{if(activePointer!==null&&e.touches.length===0)startReturn()},{capture:true,passive:true});
window.addEventListener('blur',()=>{if(activePointer!==null)startReturn()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&activePointer!==null)startReturn()});
const positions=[[-1.75,-1.28,.7],[1.65,-1.4,.5],[1.65,.95,-.8],[-1.25,.75,-1],[-.68,-1.8,1.5]];
function tick(t){requestAnimationFrame(tick);const s=window.brisaScene;if(!s)return;const i=s.index;if(i!==old){old=i;importedCan.traverse(o=>{if(o.userData.labelUniform){o.userData.labelUniform.value=labels[i];o.userData.artUniform.value=1}});fruitSprites.forEach(sprite=>{sprite.material.map=fruitPhotos[i];sprite.material.needsUpdate=true;});}
canGroup.position.set(s.x*.14,-s.exit*exitDistance+Math.sin(t*.0012)*.06,-.1);idleEuler.set(.22+s.y*.09,Math.PI+s.x*.16+Math.sin(t*.0007)*.09,-.34-s.exit*.5);idleTarget.setFromEuler(idleEuler);if(returnStart!==null){const p=Math.max(0,Math.min(1,(t-returnStart)/1000));const eased=p*p*(3-2*p);canGroup.quaternion.slerpQuaternions(returnFrom,idleTarget,eased);if(p>=1){returnStart=null;manualRotation=false;}}else if(manualRotation){canGroup.quaternion.copy(rotation)}else{canGroup.quaternion.copy(idleTarget);}fruits.forEach(({g},j)=>{const p=positions[j],v=s.fruit[j%3];g.position.set(p[0]+s.x*.15*(j+1)/3,p[1]-(1-v)*exitDistance+Math.sin(t*.001+j)*.09,p[2]);g.rotation.set(j%2?1.18+Math.sin(t*.0005+j)*.18:.25,t*.00012+j*.17,.2+j*.28);g.scale.setScalar((i===2?.53:1)*(.72+j*.08)*Math.max(.001,v))});renderer.render(scene,camera)}Promise.all([...labelTasks,...fruitTasks,canTask]).then(()=>{for(const map of [...labels,...fruitPhotos])renderer.initTexture(map);requestAnimationFrame(function start(t){if(!window.brisaScene){requestAnimationFrame(start);return;}tick(t);renderer.domElement.style.visibility='visible';sceneReady=true;loading.remove();});}).catch(error=>{console.error('Brisa:',error);loading.textContent='Não foi possível carregar a cena. Atualize a página.';});
