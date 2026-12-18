"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/motion";

/*
  A sphere of slowly stirred paint (telemyr-style), gold and blue on ivory,
  printed as a 1-bit-per-channel bitmap with an 8x8 Bayer ordered dither
  (astrodither-style). Raw WebGL on one fullscreen triangle.
*/

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uStir;
uniform vec2 uMouse;
uniform float uPx;

float bayer2(vec2 a){a=floor(a);return fract(a.x/2.+a.y*a.y*.75);}
float bayer4(vec2 a){return bayer2(.5*a)*.25+bayer2(a);}
float bayer8(vec2 a){return bayer4(.5*a)*.25+bayer2(a);}

float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x),u.y);
}
float fbm(vec2 p){
  float v=0.,a=.5;
  for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}
  return v;
}

void main(){
  // Shade once per chunky bitmap pixel.
  vec2 cell=floor(gl_FragCoord.xy/uPx);
  vec2 fc=(cell+.5)*uPx;
  vec2 uv=(fc-.5*uRes)/min(uRes.x,uRes.y);
  float r=.42;
  float d=length(uv);
  if(d>r+.01){gl_FragColor=vec4(0.);return;}

  // Sphere normal for bulge and lighting.
  vec2 s=uv/r;
  float z=sqrt(max(0.,1.-dot(s,s)));
  vec3 n=normalize(vec3(s,z));
  vec2 q=s/(.6+z*.8);

  float t=uTime*.07+uStir*2.;
  vec2 w=q*1.6+vec2(fbm(q*1.3+t),fbm(q*1.3-t+4.));
  w+=uMouse*.25;
  float f=fbm(w*1.8+vec2(t*1.4,-t));
  float g=fbm(w*2.6-vec2(t,t*.6)+f*1.5);

  vec3 ivory=vec3(.93,.92,.88);
  vec3 gold=vec3(.91,.66,.25);
  vec3 blue=vec3(.22,.4,.95);
  vec3 ink=vec3(.04,.05,.09);
  vec3 col=mix(ivory,gold,smoothstep(.35,.7,f));
  col=mix(col,blue,smoothstep(.45,.78,g)*.9);
  col=mix(col,ink,smoothstep(.72,.9,g*f*1.9)*.8);

  // Light from the upper left, a soft rim, a little grain.
  vec3 L=normalize(vec3(-.5,.6,.7));
  float diff=.55+.45*max(dot(n,L),0.);
  float spec=pow(max(dot(reflect(-L,n),vec3(0,0,1)),0.),24.)*.35;
  float rim=pow(1.-z,2.5);
  col=col*diff+spec+vec3(.35,.5,1.)*rim*.35;
  // Ordered dither down to two levels per channel: a true bitmap palette of
  // ink, gold, ivory, blue and their mixes, with the Bayer screen doing the tones.
  float th=bayer8(cell)-.5;
  vec3 lv=vec3(2.);
  col=floor(clamp(col,0.,1.)*lv+.5+th)/lv;

  float a=step(d,r);
  gl_FragColor=vec4(col*a,a);
}
`;

export function PaintOrb({ stir, className = "" }: { stir: { current: number }; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { premultipliedAlpha: true, alpha: true, antialias: false });
    if (!gl) return;

    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uStir = gl.getUniformLocation(prog, "uStir");
    const uMouse = gl.getUniformLocation(prog, "uMouse");
    const uPx = gl.getUniformLocation(prog, "uPx");

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouse.ty = -((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio, 1.5);
      canvas.width = canvas.clientWidth * dpr;
      canvas.height = canvas.clientHeight * dpr;
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);

    let raf = 0;
    let t = 0;
    let last = performance.now();
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      if (visible) {
        if (!reduce) t += dt;
        mouse.x += (mouse.tx - mouse.x) * 0.04;
        mouse.y += (mouse.ty - mouse.y) * 0.04;
        gl.uniform2f(uRes, canvas.width, canvas.height);
        gl.uniform1f(uTime, t + 12);
        gl.uniform1f(uStir, stir.current);
        gl.uniform2f(uMouse, mouse.x, mouse.y);
        gl.uniform1f(uPx, Math.max(2, Math.round(canvas.width / 190)));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onMove);
      // Free GL objects but keep the context: the same canvas is reused on remount.
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [stir, reduce]);

  return <canvas ref={ref} className={className} aria-hidden />;
}
