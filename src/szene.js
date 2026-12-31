// Malt das bewegte Titelbild mit Sonnenstand und Wetter.

/* ---------- Titelbild: echte Berge, beleuchtet nach Sonnenstand und Wetter ----------
   Drei Bilder je Blick aus tools/blick.py: f = Farbe, n = Normale und Weite, s = Sonne von, Deckung, Sonne bis. */
const sonnenstand = (tag, min, la = 46.5, lo = 9.48) => {
  const G = Math.PI / 180,
    d = (Date.parse(tag) - Date.UTC(2000, 0, 1)) / 864e5 - 0.5 + (min - 60) / 1440,
    g = (357.529 + 0.98560028 * d) * G,
    l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * G,
    e = 23.439 * G,
    ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)),
    de = Math.asin(Math.sin(e) * Math.sin(l)),
    h = (280.46062 + 360.98564737 * d + lo) * G - ra;
  return {
    hoch: Math.asin(Math.sin(la * G) * Math.sin(de) + Math.cos(la * G) * Math.cos(de) * Math.cos(h)),
    az: Math.atan2(-Math.sin(h), Math.tan(de) * Math.cos(la * G) - Math.sin(la * G) * Math.cos(h)),
  };
};
export const Szene = (() => {
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}',
    FS = `precision highp float;
uniform sampler2D F,N,S;uniform vec2 R;uniform vec3 so;uniform float oben,hb,t,wolke,schnee,hoch,zeit,nebel;
float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*ns(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
void main(){
  vec2 q=vec2(gl_FragCoord.x/R.x,1.-gl_FragCoord.y/R.y); float asp=R.y/R.x;
  float tag=smoothstep(-7.,7.,hoch), daemm=exp(-pow((hoch+.5)/4.5,2.))*(1.-wolke*.85);
  vec3 zen=mix(vec3(.030,.060,.120),mix(vec3(.115,.300,.540),vec3(.330,.405,.470),wolke),tag);
  vec3 hor=mix(vec3(.085,.150,.250),mix(vec3(.480,.690,.850),vec3(.640,.695,.735),wolke),tag);
  hor=mix(hor,vec3(.93,.62,.58),daemm*.62); zen=mix(zen,vec3(.19,.25,.44),daemm*.45);
  float hg=clamp(q.y/(oben+.16),0.,1.); vec3 sky=mix(zen,hor,pow(hg,1.5));
  float w=fb(vec2(q.x*2.4+zeit*.004,q.y*asp*5.5)), wk=smoothstep(.78-wolke*.42,1.02-wolke*.35,w+.12*fb(vec2(q.x*9.,q.y*asp*16.)));
  vec3 wf=mix(vec3(.10,.14,.21),mix(vec3(.90,.94,.97),vec3(.56,.61,.655),wolke),tag); wf=mix(wf,vec3(1.,.72,.62),daemm*.55);
  sky=mix(sky,wf,wk*mix(.62,.5,wolke)*smoothstep(0.,.22,wolke+.04)*mix(.45,1.,hg));
  vec2 z=floor(q*vec2(150.,150.*asp)); float st=step(.9925,h1(z))*(1.-tag)*(1.-wolke)*(1.-hg*.6); vec2 zf=fract(q*vec2(150.,150.*asp))-.5; sky+=st*smoothstep(.34,.0,length(zf))*h1(z+3.);
  vec2 b=vec2(q.x,(q.y-oben)/hb); vec3 c=sky;
  if(b.y>0.&&b.y<1.){
    float sx=clamp(b.x,.001,.999)/3.; vec3 s=vec3(texture2D(S,vec2(sx,b.y)).r,texture2D(S,vec2(sx+1./3.,b.y)).r,texture2D(S,vec2(sx+2./3.,b.y)).r); vec4 nn=texture2D(N,b); vec3 f=texture2D(F,b).rgb; f=f*f*.92+f*.06;
    vec3 n; n.xy=nn.xy*2.-1.; n.z=sqrt(max(.02,1.-dot(n.xy,n.xy))); float we=exp(nn.z*4.4619)*300.;
    float licht=smoothstep(s.r-.004,s.r+.016,t)*(1.-smoothstep(s.b-.016,s.b+.004,t))*step(s.r,s.b);
    float d=max(0.,dot(n,so)); vec3 sf=mix(vec3(1.95,.66,.40),vec3(1.62,1.40,1.16),smoothstep(0.,11.,hoch))*smoothstep(-1.2,2.5,hoch)*(1.-wolke*.95);
    vec3 am=mix(vec3(.030,.052,.105),mix(vec3(.255,.375,.640),vec3(.470,.520,.575),wolke),tag)*(.62+.50*n.z); am=mix(am,am*vec3(1.35,1.,1.12),daemm*.6);
    am+=vec3(.05,.07,.12)*(1.-tag)*max(0.,dot(n,normalize(vec3(-.4,-.5,.75))));
    am*=mix(1.,.62+.62*n.z*(.75+.5*dot(n,normalize(vec3(.35,.6,.7)))),wolke);
    c=f*(am+sf*(d*.92+.05)*licht)*1.62;
    float dicht=mix(1./30000.,1./15000.,wolke)+schnee*1./3600.; vec3 nf=mix(hor,vec3(dot(hor,vec3(.33))),.15)*mix(.92,1.04,schnee);
    c=mix(c,nf*nf*.72+nf*.22,1.-exp(-we*dicht));
    c=c*(1.+c*.12)/(1.+c*.62); c=pow(max(c,0.),vec3(.62)); c=mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.10);
    float tief=smoothstep(.55,.0,b.y)*max(wolke-.55,0.)*1.9*smoothstep(.35,.62,fb(vec2(q.x*2.6+zeit*.006,b.y*4.)+4.)); c=mix(c,mix(hor,wf,.4),clamp(tief+schnee*.35*smoothstep(.5,.0,b.y),0.,.9));
    c=mix(sky,c,smoothstep(.25,.75,s.g));
  } else if(b.y>=1.) c=vec3(.5);
  if(nebel>0.){ float y=1.-b.y, k=nebel*.80-.02+.10*(fb(vec2(q.x*2.2+zeit*.02,y*2.5+zeit*.01))-.5); float a=smoothstep(k+.05,k-.16,y); vec3 nf=mix(vec3(.30,.39,.50),vec3(.80,.86,.90),tag); nf*=.80+.34*fb(vec2(q.x*3.+zeit*.015,y*7.-zeit*.01)); c=mix(c,nf,a*.94); }
  if(schnee>0.){ float a=0.; for(int i=0;i<4;i++){ float k=float(i), m=9.+k*6.; vec2 u=vec2(q.x+sin(zeit*.35+k*2.)*.012*(3.-k)+k*.37,q.y*asp-zeit*(.115-.018*k)); vec2 g=u*m, i2=floor(g), f2=fract(g)-.5; vec2 o=vec2(h1(i2+k*7.),h1(i2+k*13.+5.))-.5; float r=(.055+.05*h1(i2+k*3.)); a+=smoothstep(r,r*.25,length(f2-o*.7))*step(1.-schnee*.75,h1(i2+k*21.))*(.75-.12*k); } c=mix(c,vec3(1.),min(a,.85)*mix(.5,.9,tag)); }
  gl_FragColor=vec4(c+(h1(gl_FragCoord.xy)-.5)/255.,1.);
}`;
  let el,
    g,
    U,
    T = {},
    bereit = '',
    will = 'platta',
    lauf = 0,
    t0 = performance.now(),
    aus = false,
    Z = { tag: '2026-12-29', min: 660, wolke: 0.2, schnee: 0, nebel: 0 };
  const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  function an() {
    if (el || aus) return;
    el = document.createElement('canvas');
    el.className = 'sz';
    el.setAttribute('aria-hidden', 'true');
    g = el.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!g) {
      aus = true;
      el = null;
      return;
    }
    const sh = (a, s) => {
      const o = g.createShader(a);
      g.shaderSource(o, s);
      g.compileShader(o);
      if (!g.getShaderParameter(o, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(o));
      return o;
    };
    const bau = () => {
      const P = g.createProgram();
      g.attachShader(P, sh(g.VERTEX_SHADER, VS));
      g.attachShader(P, sh(g.FRAGMENT_SHADER, FS));
      g.linkProgram(P);
      g.useProgram(P);
      U = n => g.getUniformLocation(P, n);
      const u = {};
      for (const n of ['R', 'so', 'oben', 'hb', 't', 'wolke', 'schnee', 'hoch', 'zeit', 'nebel', 'F', 'N', 'S']) u[n] = U(n);
      U = u;
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      g.enableVertexAttribArray(0);
      g.bindAttribLocation(P, 0, 'p');
      g.vertexAttribPointer(g.getAttribLocation(P, 'p'), 2, g.FLOAT, false, 0, 0);
      g.uniform1i(U.F, 0);
      g.uniform1i(U.N, 1);
      g.uniform1i(U.S, 2);
    };
    try {
      bau();
    } catch (e) {
      console.warn('Titelbild:', e.message);
      aus = true;
      el = null;
      return;
    }
    el.addEventListener('webglcontextlost', e => {
      e.preventDefault();
      el.classList.remove('da');
      T = {};
      bereit = '';
    });
    el.addEventListener('webglcontextrestored', () => {
      bau();
      lade(will);
    });
    new ResizeObserver(() => mal0()).observe(el);
  }
  const bild = u =>
    new Promise((j, n) => {
      const i = new Image();
      i.onload = () =>
        i.decode
          ? i.decode().then(
              () => j(i),
              () => j(i),
            )
          : j(i);
      i.onerror = n;
      i.src = u;
    });
  async function lade(name) {
    will = name;
    if (bereit == name || !g) return;
    try {
      const b = T[name] || (await Promise.all(['f', 'n', 's'].map(x => bild(`karte/blick/${name}-${x}.webp`))));
      if (will != name || !g || bereit == name) return;
      T[name] = b;
      b.forEach((im, i) => {
        g.activeTexture(g.TEXTURE0 + i);
        g.bindTexture(g.TEXTURE_2D, g.createTexture());
        g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, im);
        for (const [k, v] of [
          [g.TEXTURE_MIN_FILTER, g.LINEAR],
          [g.TEXTURE_MAG_FILTER, g.LINEAR],
          [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE],
          [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE],
        ])
          g.texParameteri(g.TEXTURE_2D, k, v);
      });
      bereit = name;
      mal0();
      el.classList.add('da');
      el.dataset.bild = name;
    } catch {}
  }
  // Bild auf volle Breite, unten bündig, der Grat aber nie höher als oberes Drittel
  const lageB = (w, h, min = Z.oben) => {
    const ih = w * 1.125;
    return { oben: Math.max((h - ih) / h, min || 0.2), hb: ih / h };
  };
  function mal0() {
    if (!bereit || !g || !el.isConnected) return;
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h) return;
    const k = Math.min(devicePixelRatio || 1, 2, 1100 / w),
      W = Math.round(w * k),
      H = Math.round(h * k);
    if (el.width != W || el.height != H) {
      el.width = W;
      el.height = H;
    }
    const s = sonnenstand(Z.tag, Z.min),
      c = Math.cos(s.hoch),
      l = lageB(w, h);
    g.viewport(0, 0, W, H);
    g.uniform2f(U.R, W, H);
    g.uniform3f(U.so, Math.sin(s.az) * c, Math.cos(s.az) * c, Math.sin(s.hoch));
    g.uniform1f(U.oben, l.oben);
    g.uniform1f(U.hb, l.hb);
    g.uniform1f(U.t, (Z.min - 460) / 550);
    g.uniform1f(U.wolke, Z.wolke);
    g.uniform1f(U.schnee, Z.schnee);
    g.uniform1f(U.hoch, (s.hoch * 180) / Math.PI);
    g.uniform1f(U.nebel, Z.nebel);
    g.uniform1f(U.zeit, ((performance.now() - t0) / 1000) % 600);
    g.drawArrays(g.TRIANGLES, 0, 3);
    takt();
  }
  // Nur Schnee und Nebel laufen weiter, sonst steht das Bild und kostet keinen Akku
  function takt() {
    if (lauf || still() || !(Z.schnee > 0 || Z.nebel > 0)) return;
    lauf = setTimeout(() => {
      lauf = 0;
      if (!document.hidden && el?.isConnected && el.getBoundingClientRect().bottom > 0) requestAnimationFrame(mal0);
      else if (el?.isConnected) takt();
    }, 33);
  }
  return {
    zeig(platz, name, z) {
      an();
      const s = name;
      if (!el) {
        return false;
      }
      if (el.parentNode != platz) platz.prepend(el);
      Object.assign(Z, { nebel: 0, schnee: 0, oben: 0 }, z);
      if (bereit == s) mal0();
      else {
        el.classList.remove('da');
        lade(s);
      }
      return true;
    },
    setz(z) {
      Object.assign(Z, z);
      mal0();
    },
    lageB,
    get z() {
      return Z;
    },
    get aus() {
      return aus;
    },
  };
})();
