// Execute the actual onBeforeCompile fragment hook, not a second implementation of its masks.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { applyNearLightKnee, setCarriedFlameBurning } from '../src/hands/nearLightKnee.ts';
import { launch } from './lib/browser.mjs';

const fragment = `precision highp float;
uniform float probeMetal;
void main() {
  vec3 outgoingLight=vec3(0.80,0.54,0.27);
  vec4 diffuseColor=vec4(0.24,0.13,0.07,1.0);
  float metalnessFactor=probeMetal;
  vec3 vNormal=vec3(0.0,0.0,1.0), vViewPosition=vec3(0.0,0.0,1.0);
  #include <opaque_fragment>
}`;
const vertex = `attribute vec2 pos; uniform float probeY;
varying highp vec3 vTorchSelfLocalPos;
varying highp vec3 vTorchSelfWorldNormal;
void main(){vTorchSelfLocalPos=vec3(0.,probeY,0.);vTorchSelfWorldNormal=vec3(0.,0.,1.);gl_Position=vec4(pos,0.,1.);}`;
const regimes = {torch:[0.50,0.78],tool:[0.40,0.44],hand:[0.58,0.64],none:[0.90,1]};

describe('carried torch: pixel-level brass isolation', () => {
  it('uses the original knee when out or stowed; only lit torch pixels react to the collar metal mask', async () => {
    const session=await launch({width:8,height:8});
    const materials=[];
    try {
      setCarriedFlameBurning(false);
      const shaders=Object.entries(regimes).map(([role,[ceiling,chroma]])=>{
        const material=new THREE.MeshStandardMaterial(); materials.push(material);
        applyNearLightKnee(material,ceiling,0.36,role,chroma);
        const sh={uniforms:{},vertexShader:'void main() {\n#include <begin_vertex>\n}',fragmentShader:fragment};
        material.onBeforeCompile(sh);
        return {role,sh};
      });
      const probes=[];
      for (const [state,burning] of [['out',false],['carried',true],['stowed',false]]) {
        setCarriedFlameBurning(burning);
        for(const {role,sh} of shaders) probes.push({role,state,frag:sh.fragmentShader.replace('#include <opaque_fragment>','gl_FragColor=vec4(outgoingLight,1.0);'),uniforms:Object.fromEntries(Object.entries(sh.uniforms).map(([k,u])=>[k,u.value]))});
      }
      const draws=await session.page.evaluate(({probes,vertex})=>{
        const c=document.createElement('canvas');c.width=c.height=1;
        const gl=c.getContext('webgl',{antialias:false});if(!gl)throw Error('WebGL missing');
        gl.disable(gl.DITHER);
        function compile(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;}
        const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,probes[0].frag),p=gl.createProgram();
        if(!probes.every(x=>x.frag===probes[0].frag))throw Error('role-specific GLSL needs distinct programs');
        gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
        gl.useProgram(p);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
        const a=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
        const set=(k,v)=>gl.uniform1f(gl.getUniformLocation(p,k),v);
        const result={};for(const {role,state,uniforms} of probes){
          Object.entries(uniforms).forEach(([k,v])=>set(k,v));
          for(const [name,y,metal] of [['shaft',.05,.82],['linen',.14,0],['brass',.14,.82],['rim',.164,.82],['bar',.23,.82]]){
            set('probeY',y);set('probeMetal',metal);gl.drawArrays(gl.TRIANGLES,0,3);
            const rgba=new Uint8Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba);if(rgba[3]!==255||gl.getError()!==gl.NO_ERROR)throw Error('no valid test pixel');
            result[[role,state,name].join('/')]=Array.from(rgba.slice(0,3));
          }
        }return result;
      },{probes,vertex});
      for (const [role,[knee]] of Object.entries(regimes)) {
        const expected=[.80,.54,.27].map(v=>Math.round(255*v/(1+.80/knee)));
        for (const part of ['shaft','linen','brass','rim','bar']) {
          for (const state of ['out','stowed']) {
            const pixel=draws[[role,state,part].join('/')];
            for(let c=0;c<3;c++) expect(Math.abs(pixel[c]-expected[c]),[role,state,part,c,pixel,expected].join(':')).toBeLessThanOrEqual(1);
          }
          if (role!=='torch') expect(draws[[role,'carried',part].join('/')]).toEqual(draws[[role,'carried','shaft'].join('/')]);
        }
      }
      expect(draws['torch/carried/brass']).not.toEqual(draws['torch/carried/linen']);
    } finally {setCarriedFlameBurning(false);for(const m of materials)m.dispose();await session.browser.close();}
  });
});
