import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Each channel provides a different field of ripples. Mip levels filter the
// short waves as they recede, so the sea doesn't sparkle across the horizon.
function rippleField() {
  let seed = 12793
  const data = new Uint8Array(256 * 256 * 4)
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  const field = new T.DataTexture(data, 256, 256, T.RGBAFormat)
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.magFilter = T.LinearFilter
  field.minFilter = T.LinearMipmapLinearFilter
  field.generateMipmaps = true
  field.needsUpdate = true
  return field
}

// A separate layer lets the surface keep moving without redrawing the ship,
// its shadow maps and the contact pass when the camera is still.
export function makeOcean(element: HTMLCanvasElement, still: boolean) {
  const renderer = new T.WebGLRenderer({
    canvas: element,
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    preserveDrawingBuffer: still,
  })
  const u = {
    field: { value: rippleField() },
    eye: { value: new T.Vector3() },
    toWorld: { value: new T.Matrix4() },
    clock: { value: 0 },
    chapter: { value: 0 },
  }
  const sea = new FullScreenQuad(
    new T.ShaderMaterial({
      uniforms: u,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
      uniform mat4 toWorld;
      varying vec3 sight;
      varying vec2 screen;
      void main(){
        screen=uv;
        gl_Position=vec4(position.xy,0.,1.);
        sight=(toWorld*gl_Position).xyz;
      }
    `,
      fragmentShader: `
      varying vec3 sight;
      varying vec2 screen;
      uniform vec3 eye;
      uniform float chapter,clock;
      uniform sampler2D field;
      float sat(float x){return clamp(x,0.,1.);}
      vec4 cells(vec2 p){ return texture2D(field,p/256.0); }
      const mat2 turn=mat2(.801,.598,-.598,.801);
      const mat2 crosswind=mat2(.454,-.891,.891,.454);

      // Bow wave, shoulder, diverging crests and the broken propeller wash
      // are all measured in the same hull coordinate system as the deck.
      vec3 wake(vec3 color,vec2 point,float chop, float rough, float elapsed) {
        float a=point.x+19.85;
        float side=abs(point.y);
        float aft=max(0.,a-38.);
        float width=3.78*sin(1.5708*pow(sat(a/8.2),.93));
        float edge=side-width;
        vec2 flow=point-vec2(elapsed*2.18,0.);
        vec4 coarse=cells(flow*vec2(.91,2.05)+vec2(.35,0.)*elapsed);
        vec4 streaks=cells(flow*vec2(3.45,6.6)+coarse.rg*.63);
        vec4 fine=cells(flow*vec2(10.5,17.)+streaks.rg*.98-vec2(elapsed*2.1,0.));
        float ripple=.5*(coarse.r-.5)+.36*(streaks.g-.5)+.19*(fine.r-.5);
        float wakeWidth=1.+smoothstep(2.,31.,a)*.42;
        float gap=(a<0.?length(vec2(a,side*.75)):edge)+ripple*wakeWidth;
        float bow=1.-smoothstep(.0,13.,a);
        float seam=1.-smoothstep(.09,1.39+bow*.45,abs(gap-.22));
        float spread=gap-max(0.,a-4.5)*.176;
        float breaker=1.-smoothstep(.0,.85+.035*max(0.,a),abs(spread-.37));
        float crests=.5+.5*cos((spread+chop*.88)*5.3);
        float fan=breaker*(.68+.32*crests)*(1.-smoothstep(7.,41.,a));
        float tail=smoothstep(37.,42.,a)*(1.-smoothstep(41.,74.,a));
        float turbulence=tail*(1.-smoothstep(.5+ripple,4.42+.15*aft,side));
        float lengthMask=smoothstep(-1.81,-.7,a+.43*ripple)*(1.-smoothstep(40.,55.,a));
        float hull=lengthMask*(1.-smoothstep(0.,2.9,edge+rough*.65));
        float wash=lengthMask*(seam*.96+fan*.71)+turbulence;
        float bubbles=.28*coarse.b+.31*streaks.b+.28*fine.b+.13*fine.g;
        float foam=smoothstep(.04,.96,wash*(.34+1.19*bubbles)+(bubbles-.47)*1.18*sat(wash*3.));
        float spray=(1.-smoothstep(.14,1.25,abs(gap-.48)))*lengthMask;
        float boiling=smoothstep(.61,.81,fine.g*.54+streaks.b*.46)*spray;
        color*=1.-.45*hull;
        color=mix(color,vec3(.07,.61,.7),sat(wash*.34+.24*fan+.19*spray));
        color=mix(color,vec3(.82,.96,.99)*(.77+.34*fine.a),sat(foam+boiling));
        return color;
      }
      void main(){
        vec3 ray=normalize(sight);
        float down=max(.025,-ray.y);
        vec2 point=eye.xz+ray.xz*(eye.y/down);
        float closeUp=smoothstep(1.24,1.97,chapter);
        float t=clock;
        // As the camera follows the container the water drops out of focus.
        vec2 p=point;
        p.x-=1.45*t;
        vec4 swell=cells(turn*p*.122+vec2(.015,.027)*t);
        vec4 undulation=cells(crosswind*p*.474+vec2(.10,-.054)*t);
        vec2 rolled=p+(swell.xy-.5)*.82+(undulation.rg-.5)*.33;
        vec4 longWave=cells(turn*rolled*vec2(1.22,2.52)+vec2(-.17,.26)*t);
        vec4 shortWave=cells(crosswind*rolled*vec2(2.83,6.9)+vec2(.43,-.49)*t);
        vec4 ripple=cells(turn*rolled*vec2(6.,13.5)+longWave.gr+vec2(-.54,1.15)*t);
        vec4 grain=cells(rolled*vec2(19.3,23.2)+vec2(.9,1.45)*t);
        vec2 slope=(undulation.rg-.5)*.38+(longWave.rg-.5)*.88+
                    (shortWave.rg-.5)*.66+(ripple.rg-.5)*.49+(grain.rg-.5)*.30;
        float wave=dot(slope,vec2(.62,.79));
        float depth=.67*swell.b+.33*undulation.g;
        float diffuse=sat(.32+depth*.55+wave*.64+.21*(swell.r-.5));
        vec3 color=mix(vec3(.006,.10,.195),vec3(.013,.375,.54),diffuse);
        color+=vec3(.025,.16,.18)*smoothstep(.64,1.15,diffuse+.125*wave);
        float crest=smoothstep(.36,.9,wave+.24*(grain.b-.5));
        color+=vec3(.18,.28,.325)*crest;
        vec3 normal=normalize(vec3(slope.x*.44,1.,slope.y*.46));
        vec3 halfSun=normalize(vec3(.56,.66,-.51)-ray);
        float sun=pow(sat(dot(normal,halfSun)),560.);
        color += vec3(.95,.97,.93)*sun*.235;
        if (chapter<1.94 && down>.06 && abs(point.y)<30. && point.x<65. && point.x>-24.) {
          color=wake(color,point,wave,slope.x,t);
        }
        float focus=smoothstep(.06,.4,down);
        float above=smoothstep(.38,.87,screen.y);
        float atFoot=1.-smoothstep(.06,.32,screen.y);
        float broad=smoothstep(.1,.93,chapter);
        vec3 deep=vec3(.023,.085,.159);
        color=mix(deep,color, (.18+.82*focus)*(1.-.9*above)*(1.-.9*atFoot));
        float behindText=1.-smoothstep(.34,.72,screen.x);
        vec2 back=turn*(screen*vec2(8.,5.)-vec2(t*.062,0.));
        float surf=cells(back).b*.65+cells(turn*back*3.1).g*.35;
        vec3 glow=vec3(.045,.25,.38)+vec3(.02,.11,.13)*surf;
        vec3 distanceBlue=mix(deep,glow,smoothstep(.025,.94,screen.x)*(.55+.47*surf));
        color=mix(color,mix(distanceBlue,color,.115)*(.48+.52*sin(3.14*screen.y)),closeUp);
        color=mix(color,deep,.38*behindText*closeUp+.23*broad*smoothstep(.5,.79,screen.y));
        gl_FragColor=vec4(color,1.);
      }
    `,
    }),
  )
  let last = -1
  function resize(w: number, h: number) {
    const ratio = Math.min(window.devicePixelRatio, 1.65, Math.sqrt(1730000 / (w * h)))
    renderer.setSize(Math.round(w * ratio), Math.round(h * ratio), false)
    last = -1
  }
  function draw(
    camera: T.PerspectiveCamera,
    waterHeight: number,
    progress: number,
    seconds: number,
    changed: boolean,
  ) {
    if (!changed && seconds >= last && seconds - last < 1 / 30 - 0.002) return
    last = seconds
    u.clock.value = seconds
    u.chapter.value = progress
    u.eye.value.copy(camera.position)
    u.eye.value.y -= waterHeight
    u.toWorld.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    renderer.setRenderTarget(null)
    sea.render(renderer)
  }
  return { resize, draw }
}
