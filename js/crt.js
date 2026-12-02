// crt.js: The CRT look: a WebGL pass over the game canvas (press C to change strength).
import { fl } from "./fx.js";
import { loadCrtAmt, saveCrtAmt } from "./save.js";
import { juice } from "./state/juice.js";
import { H, W, cv } from "./view.js";

// --- CRT look: the game canvas is drawn through a WebGL pass (curve, scanlines, bloom, colour
// split, vignette, grain)
let crtAmt = 0.4;
const gl_cv = document.getElementById("gl");
let glx = null,
  glOK = false,
  glT = null,
  glU = {};
export function glFrame() {
  try {
    glFrame2();
  } catch (e) {
    glOK = false;
    document.getElementById("c").style.opacity = "1";
    gl_cv.style.display = "none";
    console.log("CRT shader off: " + e);
  }
}
function glFrame2() {
  if (!glOK) return;
  if (gl_cv.width !== cv.width || gl_cv.height !== cv.height) {
    gl_cv.width = cv.width;
    gl_cv.height = cv.height;
  }
  glx.viewport(0, 0, gl_cv.width, gl_cv.height);
  glx.texImage2D(glx.TEXTURE_2D, 0, glx.RGBA, glx.RGBA, glx.UNSIGNED_BYTE, cv);
  glx.uniform2f(glU.res, gl_cv.width, gl_cv.height);
  glx.uniform1f(glU.time, (performance.now() / 1000) % 100);
  glx.uniform1f(glU.amt, crtAmt);
  glx.uniform1f(glU.kick, juice.shakeT > 0 ? Math.min(1, juice.shakeA / 10) : 0);
  glx.drawArrays(glx.TRIANGLE_STRIP, 0, 4);
}

export function initCrt() {
  // CRT strength: press C to cycle off / light / medium / full (default light, text stays readable)
  crtAmt = loadCrtAmt(crtAmt);
  addEventListener("keydown", (e) => {
    if ((e.key || "").toLowerCase() === "c" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const L = [0, 0.2, 0.4, 0.7, 1],
        i = L.findIndex((x) => Math.abs(x - crtAmt) < 0.01);
      crtAmt = L[(i + 1) % L.length];
      saveCrtAmt(crtAmt);
      fl(
        W / 2,
        H * 0.3,
        "CRT " + (crtAmt === 0 ? "off" : Math.round(crtAmt * 100) + "%"),
        "#2bffcf",
      );
    }
  });
  try {
    glx = gl_cv.getContext("webgl", { antialias: false, alpha: false });
    if (glx) {
      const vs =
        "attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}";
      const fs =
        "precision mediump float;uniform sampler2D t;uniform vec2 res;" +
        "uniform float time;uniform float kick;uniform float amt;varying " +
        "vec2 uv;" +
        "vec2 curve(vec2 u){u=u*2.-1.;u*=1.+dot(u,u)*.03*amt;return u*.5+.5;}" +
        "vec3 samp(vec2 u){return texture2D(t,vec2(u.x,1.-u.y)).rgb;}" +
        ("void main(){vec2 u=curve(uv);" +
          "if(u.x<0.||u.x>1.||u.y<0.||u.y>1.){gl_FragColor=vec4(0.,0.,0.,1." +
          ");return;}") +
        ("float ab=(.0012+kick*.006)*amt;vec3 " +
          "c=vec3(samp(u+vec2(ab,0.)).r,samp(u).g,samp(u-vec2(ab,0.)).b);") +
        ("vec3 b=vec3(0.);float r=2.;for(int i=0;i<8;i++){float " +
          "a=float(i)*.785398;b+=samp(u+vec2(cos(a),sin(a))*r/res);}b/=8.;") +
        ("vec3 b2=vec3(0.);r=4.5;for(int i=0;i<8;i++){float " +
          "a=float(i)*.785398+.39;b2+=samp(u+vec2(cos(a),sin(a))*r/res);" +
          "}b2/=8.;") +
        "c+=(b*b*1.3+b2*b2*1.6)*amt;" +
        "float sl=1.-.1*amt*(.5-.5*cos(u.y*res.y*3.14159));c*=sl;" +
        "float v=smoothstep(1.05,.35,length((uv-.5)*vec2(1.,1.1)));c*=mix(1.-.4*amt,1.,v);" +
        "c+=(fract(sin(dot(uv*(time+1.),vec2(12.9898,78.233)))*43758.5453)-.5)*.03*amt;" +
        "gl_FragColor=vec4(c,1.);}";
      const mk = (ty, src) => {
        const sh = glx.createShader(ty);
        glx.shaderSource(sh, src);
        glx.compileShader(sh);
        if (!glx.getShaderParameter(sh, glx.COMPILE_STATUS))
          throw new Error(glx.getShaderInfoLog(sh));
        return sh;
      };
      const pr = glx.createProgram();
      glx.attachShader(pr, mk(glx.VERTEX_SHADER, vs));
      glx.attachShader(pr, mk(glx.FRAGMENT_SHADER, fs));
      glx.linkProgram(pr);
      if (!glx.getProgramParameter(pr, glx.LINK_STATUS)) throw new Error("link");
      glx.useProgram(pr);
      const bf = glx.createBuffer();
      glx.bindBuffer(glx.ARRAY_BUFFER, bf);
      glx.bufferData(
        glx.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        glx.STATIC_DRAW,
      );
      const lp = glx.getAttribLocation(pr, "p");
      glx.enableVertexAttribArray(lp);
      glx.vertexAttribPointer(lp, 2, glx.FLOAT, false, 0, 0);
      glT = glx.createTexture();
      glx.bindTexture(glx.TEXTURE_2D, glT);
      glx.texParameteri(glx.TEXTURE_2D, glx.TEXTURE_MIN_FILTER, glx.LINEAR);
      glx.texParameteri(glx.TEXTURE_2D, glx.TEXTURE_MAG_FILTER, glx.LINEAR);
      glx.texParameteri(glx.TEXTURE_2D, glx.TEXTURE_WRAP_S, glx.CLAMP_TO_EDGE);
      glx.texParameteri(glx.TEXTURE_2D, glx.TEXTURE_WRAP_T, glx.CLAMP_TO_EDGE);
      for (const n of ["res", "time", "kick", "amt"]) glU[n] = glx.getUniformLocation(pr, n);
      glOK = true;
      document.getElementById("c").style.opacity = "0";
    }
  } catch (e) {
    glOK = false;
    console.log("CRT shader off: " + e);
  }
  gl_cv.addEventListener("webglcontextlost", (e) => {
    glOK = false;
    document.getElementById("c").style.opacity = "1";
    gl_cv.style.display = "none";
  }); // if the GPU drops the shader pass, fall back to the plain canvas
}
