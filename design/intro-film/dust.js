// Half a million grains. Each one belongs to the ring and to a place in the current vision.
const COLS = 960;
const ROWS = 540;

const grain = `#version 300 es
precision highp float; precision highp sampler2DArray;
uniform sampler2D art; uniform sampler2DArray clip;
uniform int mode, echo; uniform float t, form, leave, frame, density, dim, spin;
uniform vec4 crop; uniform vec3 shock[4]; uniform float px, zoom;
out vec4 tint;
const float D = 2.4;
uint seed; float next(){ seed = seed*747796405u+2891336453u; uint w = ((seed>>((seed>>28u)+4u))^seed)*277803737u; return float((w>>22u)^w)/4294967295.; }
vec3 curl(vec3 p){ return vec3(sin(p.y*3.1+t*.9)+cos(p.z*2.7-t*.6), sin(p.z*2.9-t*.8)+cos(p.x*3.3+t*.7), sin(p.x*2.5+t*.5)+cos(p.y*2.8-t*.9)); }
vec2 film(vec2 q, float f){ float n = float(textureSize(clip,0).z); f = clamp(f,0.,n-1.001);
  return mix(texture(clip,vec3(q,floor(f))).rg, texture(clip,vec3(q,min(floor(f)+1.,n-1.))).rg, fract(f)); }
vec3 film3(vec2 q, float f){ float n = float(textureSize(clip,0).z); return texture(clip,vec3(q,clamp(floor(f+.5),0.,n-1.))).rgb; }
void main(){
  int i = gl_VertexID; vec2 g = vec2(i % ${COLS}, i / ${COLS});
  seed = uint(i)*1664525u+1013904223u; next(); float r1 = next(), r2 = next(), r3 = next(), r4 = next(), r5 = next(), r6 = next();
  vec2 uv = (g+.5+(vec2(r1,r2)-.5)*.75)/vec2(${COLS}.,${ROWS}.);
  vec3 p = vec3((uv.x*2.-1.)*1.7778, 1.-uv.y*2., 0.);
  vec3 ember = mix(vec3(.80,.27,.08), vec3(1.,.78,.46), r3*r3);
  vec3 c = vec3(0.); float a = 1., size = 1.25 + r4*.7, glow = 0.;

  if (mode == 3) {
    c = film3(uv, frame); float l = max(c.r,max(c.g,c.b)); p.z = l*.16; p.xy = p.xy*.86 + vec2(.10,.08); size *= 1.35; a = smoothstep(.03,.16,l)*smoothstep(0.,.16,min(uv.x,1.-uv.x))*smoothstep(0.,.2,min(uv.y,1.-uv.y)); glow = .35*l;
  } else if (mode == 0) {
    vec2 q = crop.xy + (uv-.5)*crop.zw; c = texture(art,q).rgb;
    float l = dot(c,vec3(.3,.59,.11)); p.z = (l-.4)*.26; p.xy *= 1.12; size = 2.05 + r4*.5;
  } else if (mode == 1) {
    p.x = (uv.x*2.-1.)*1.3333; float f = frame - float(echo)*4.;
    vec2 s = film(uv,f), e = vec2(.006,.008);
    float gx = film(uv+vec2(e.x,0),f).g-film(uv-vec2(e.x,0),f).g, gy = film(uv+vec2(0,e.y),f).g-film(uv-vec2(0,e.y),f).g;
    float rim = smoothstep(.12,.7,length(vec2(gx,gy))), body = smoothstep(.25,.7,s.g);
    float soft = .25*(film(uv+vec2(.013,0.),f).r+film(uv-vec2(.013,0.),f).r+film(uv+vec2(0.,.017),f).r+film(uv-vec2(0.,.017),f).r);
    float l = clamp(s.r + (s.r-soft)*2.2, 0., 1.);
    vec3 cloth = mix(vec3(.045,.10,.15), vec3(.20,.36,.47), smoothstep(.05,.42,l)); cloth = mix(cloth, vec3(.86,.80,.71), smoothstep(.40,.92,l));
    c = mix(cloth, vec3(1.,.55,.22), rim*.85); a = max(body*step(r3,.86), rim*step(r5,.75)); glow = rim*.6; p.xy = p.xy*.93 + vec2(.27,-.05);
    float ghost = (1.-body)*(1.-rim);
    if (echo == 0) { float room = step(.72,r3)*smoothstep(.25,.95,s.r); c = mix(c, vec3(.42,.52,.60), ghost); a = max(a, room*.34); }
    else { a *= .42/float(echo)*step(.45,r3); c = mix(vec3(.20,.42,.56), vec3(.93,.42,.15), float(echo)/3.); glow = .8; }
    float bulk = body*(.10+.12*s.r); p.z = bulk - float(echo)*.09 + ghost*-.35; p.x += float(echo)*.012;
    p.xy *= mix(1.,1.18,ghost); size *= mix(1.08,.9,ghost);
  } else {
    float n = float(i), N = ${COLS * ROWS}.;
    float y = 1.-2.*(n+.5)/N, th = n*2.39996323; float lat = asin(y), lon = mod(th,6.2831853)-3.14159265;
    float land = texture(art, vec2(lon/6.2831853+.5, .5-lat/3.14159265)).r;
    float L = lon - spin; vec3 s = vec3(cos(lat)*sin(L), sin(lat), cos(lat)*cos(L));
    float tilt = .42; s.yz = mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*s.yz;
    float R = .76 + (land*.012) + (r3>.985 ? r4*.10 : 0.); p = s*R + vec3(.52,.02,0.);
    float face = smoothstep(-.15,.55,s.z), edge = pow(1.-abs(s.z),3.);
    c = mix(vec3(.16,.33,.45), mix(vec3(.62,.58,.52),vec3(.86,.50,.24),r3*r3), land);
    a = mix(.13,.95,land)*mix(.05,1.,face) + edge*.25*step(0.,s.z); a *= step(mix(.62,.45,land), r5); glow = mix(.55,.2,land); size *= mix(.9,1.25,land);
  }

  // The ring: a brush-loaded circle, heavier at the lower left like the mark.
  float an = r1*6.2831853 + (r2-.5)*.2 + t*(.22+.25*r3);
  float load = .5+.5*cos(an-3.9-t*.22);
  float R = .80 + (pow(r2,2.)-.33)*mix(.05,.24,load) + .005*sin(an*3.+t*1.7);
  vec3 ring = vec3(cos(an)*R, sin(an)*R, (r4-.5)*.22) + (vec3(r6,r3,r5)-.5)*.05*pow(r4,3.)*(1.+3.*pow(r3,6.));
  float reach = length(p.xy)*.30 + r3*.34;
  float e = clamp((form*1.64-reach),0.,1.); e = e*e*e*(e*(e*6.-15.)+10.);
  float mid = e*(1.-e)*4.;
  float turn = (1.-e)*1.5*step(.001,form); vec3 from = ring;
  vec3 q = mix(from, p, e); q.xy = mat2(cos(turn*e),-sin(turn*e),sin(turn*e),cos(turn*e))*q.xy;
  q += curl(q*1.4+r3)*mid*.10; q.z += mid*(r4-.3)*.8;

  for (int k=0;k<4;k++){ float age = t-shock[k].x; if (age<0.||age>1.4) continue; float d = length(q.xy);
    float w = exp(-pow((d-age*2.6)*4.2,2.))*exp(-age*3.2)*shock[k].y; q.xy += normalize(q.xy+1e-4)*w*(.10+.10*r3); q.z += w*(.1+.55*r4*r4); }

  float lv = leave*leave; q.z += lv*(1.6+2.2*r3); q.xy *= 1.+lv*(.4+r4*.8); float sw = lv*.7; q.xy = mat2(cos(sw),-sin(sw),sin(sw),cos(sw))*q.xy;
  q.xy += curl(q+r3*3.).xy*lv*.12;

  float yaw = sin(t*.55)*.055, pit = cos(t*.43)*.035;
  q.xz = mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw))*q.xz; q.yz = mat2(cos(pit),-sin(pit),sin(pit),cos(pit))*q.yz;
  q *= zoom;
  float w = D - q.z; float k = D/max(w,.05);
  gl_Position = vec4(q.x*k/1.77778, q.y*k, 0., 1.); if (w < .12) gl_Position = vec4(9.);

  float inRing = 1.-smoothstep(.0,.55,e);
  float few = step(r5, .34); float flick = .65+.35*sin(t*7.+r3*40.);
  c = mix(c, ember*1.25*flick, inRing); a = mix(a, few*.62*step(r6, density), inRing); glow = mix(glow, 1., inRing);
  size = mix(size, .8+pow(r4,6.)*3.2, inRing);
  a *= dim*(1.-smoothstep(.55,1.,leave)); float far = clamp((k-1.)*.55,0.,1.); a *= mix(1.,.55,far);
  gl_PointSize = clamp(size*px*k*zoom, 1., 26.);
  if (a < .012) gl_Position = vec4(9.);
  tint = vec4(c*a, a*(1.-glow));
}`;
const dot = `#version 300 es
precision mediump float; in vec4 tint; out vec4 o;
void main(){ float d = length(gl_PointCoord-.5)*2.; o = tint*(1.-smoothstep(.65,1.05,d)); }`;
const cover = `#version 300 es
in vec2 p; out vec2 v; void main(){ v = p*.5+.5; gl_Position = vec4(p,0,1); }`;
const finish = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D scene; uniform float t, shade, flash, center;
float n(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+t*3.7)*43758.5453); }
vec3 blur(float lod, float s){ vec3 c = vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c += textureLod(scene, v+vec2(x,y)*s*vec2(.5625,1.), lod).rgb*(x==0?2.:1.)*(y==0?2.:1.); return c/16.; }
void main(){
  vec3 c = texture(scene,v).rgb; vec3 b = max(blur(3.,.010)-.10,0.)*.42 + max(blur(5.,.036)-.06,0.)*.55;
  c += b*(1.-c*.75);
  float vg = smoothstep(1.35,.35,length((v-.5)*vec2(1.5,1.25))); c *= mix(.62,1.,vg);
  float low = smoothstep(.62,.0,v.y)*smoothstep(1.05,.05,v.x*.8); c = mix(c, vec3(.075,.078,.082), low*shade*.90);
  float mid = exp(-dot((v-.5)*vec2(3.4,4.6),(v-.5)*vec2(3.4,4.6))); c *= 1.-mid*center*.6;
  c = mix(c, vec3(1.,.93,.82), flash);
  c += (n(v*vec2(1920.,1080.))-.5)*.020; o = vec4(c,1.); }`;

export function createDust(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, alpha: false });
  const build = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [
      [gl.VERTEX_SHADER, vs],
      [gl.FRAGMENT_SHADER, fs],
    ]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const at = {};
    return { p, at: (n) => (at[n] ??= gl.getUniformLocation(p, n)) };
  };
  const grains = build(grain, dot);
  const post = build(cover, finish);
  const empty = gl.createVertexArray();
  const quad = gl.createVertexArray();
  gl.bindVertexArray(quad);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(post.p, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  const scene = gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D, scene);
  gl.texStorage2D(gl.TEXTURE_2D, 8, gl.RGBA8, 1920, 1080);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const target = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);

  const blank = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  const none = gl.createTexture();
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, none);
  gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA, 1, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR);

  return {
    picture(img) {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    },
    clip(images, color) {
      const tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, color ? gl.RGB8 : gl.RG8, images[0].width, images[0].height, images.length);
      images.forEach((img, i) => {
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, img.width, img.height, 1, color ? gl.RGB : gl.RG, gl.UNSIGNED_BYTE, img);
      });
      for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, f, gl.LINEAR);
      for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, w, gl.CLAMP_TO_EDGE);
      return tex;
    },
    begin() {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, 1920, 1080);
      gl.clearColor(0.085, 0.088, 0.092, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    draw(o) {
      gl.useProgram(grains.p);
      gl.bindVertexArray(empty);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, o.art ?? blank);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, o.clip ?? none);
      const u = grains.at;
      gl.uniform1i(u('art'), 0);
      gl.uniform1i(u('clip'), 1);
      gl.uniform1i(u('mode'), o.mode);
      for (const [k, d] of Object.entries({ t: 0, form: 0, leave: 0, frame: 0, density: 1, dim: 1, spin: 0, zoom: 1 }))
        gl.uniform1f(u(k), o[k] ?? d);
      gl.uniform1f(u('px'), 1.55);
      gl.uniform4fv(u('crop'), o.crop ?? [0.5, 0.5, 1, 1]);
      gl.uniform3fv(u('shock'), o.shock);
      for (let e = o.mode === 1 && o.form > 0.55 ? 3 : 0; e >= 0; e--) {
        gl.uniform1i(u('echo'), e);
        gl.drawArrays(gl.POINTS, 0, COLS * ROWS);
        gl.flush();
      }
    },
    end({ t, shade = 0, flash = 0, center = 0 }) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, scene);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.useProgram(post.p);
      gl.bindVertexArray(quad);
      gl.uniform1i(post.at('scene'), 2);
      gl.uniform1f(post.at('t'), t % 10);
      gl.uniform1f(post.at('shade'), shade);
      gl.uniform1f(post.at('flash'), flash);
      gl.uniform1f(post.at('center'), center);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.finish();
      if (gl.isContextLost()) throw Error('the GPU dropped the dust canvas');
    },
  };
}
