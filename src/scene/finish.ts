import * as T from 'three'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

// Screen-space contact occlusion. The depth differences between the container
// corrugations, rails and superstructure give the model its fine relief.
export function makeFinish(renderer: T.WebGLRenderer) {
  const target = new T.WebGLRenderTarget(1, 1, {
    samples: Math.min(4, renderer.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(1, 1),
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const uniforms = {
    image: { value: target.texture },
    depth: { value: target.depthTexture },
    pixel: { value: new T.Vector2() },
    frustum: { value: new T.Vector2() },
    lensHeight: { value: 1 },
    horizon: { value: new T.Vector2() },
  }
  const quad = new FullScreenQuad(
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: `
      varying vec2 coord;
      void main() {coord=uv; gl_Position=vec4(position.xy,0.,1.);}
    `,
      fragmentShader: `
      uniform sampler2D image, depth;
      uniform vec2 pixel, frustum, horizon;
      uniform float lensHeight;
      varying vec2 coord;
      float distanceAt(vec2 uv) {
        float d=texture2D(depth,uv).r;
        return frustum.x*frustum.y / (frustum.y - d*(frustum.y-frustum.x));
      }
      float ao(vec2 uv,float z) {
        vec2 dev=vec2(1.,0.);
        float r=0.;
        float scale=z*lensHeight*pixel.y;
        // Opposing samples cancel a planar depth gradient, including on the oblique hull.
        for(int i=0;i<10;i++) {
          float size=1.55+float(i*i)*.28*clamp(1./pixel.y/960.,.6,1.6);
          vec2 delta=dev*size*pixel;
          float s=size*scale;
          float a=(z-distanceAt(uv+delta))/s;
          float b=(z-distanceAt(uv-delta))/s;
          float ha=a*inversesqrt(1.+a*a)*(1.-smoothstep(7.,22.,abs(a)));
          float hb=b*inversesqrt(1.+b*b)*(1.-smoothstep(7.,22.,abs(b)));
          r+=max(ha+hb-.07,0.);
          dev=mat2(0.362358,0.932039,-0.932039,0.362358)*dev;
        }
        return clamp(r*.092,0.,.78);
      }
      void main() {
        vec4 c=texture2D(image,coord);
        if(c.a<.002){gl_FragColor=vec4(0.);return;}
        vec3 base=c.rgb/c.a;
        float z=distanceAt(coord);
        if (z < frustum.y*.998) {
          float shade=ao(coord,z);
          base *= pow(max(.01,1.-shade),1.52);
          base *= mix(vec3(.85,.94,1.05),vec3(1.02,1.,.978),smoothstep(.14,.86,base.g));
          // Blend the distant superstructure into the same haze as the sea.
          float mist = smoothstep(horizon.x, horizon.y, z);
          base = mix(base,vec3(.002,.011,.027),mist);
          c.a *= 1. - mist * smoothstep(.5,.67,coord.y);
        }
        else {base=vec3(.003,.008,.015); c.a*=smoothstep(10.,22.,horizon.x);}
        gl_FragColor=sRGBTransferOETF(vec4(base,c.a));
        gl_FragColor.rgb*=c.a;
      }
    `,
    }),
  )
  const dim = new T.Vector2()
  return (scene: T.Scene, camera: T.PerspectiveCamera, hazeStart: number, hazeEnd: number) => {
    renderer.getDrawingBufferSize(dim)
    target.setSize(dim.x, dim.y)
    uniforms.pixel.value.set(1 / dim.x, 1 / dim.y)
    uniforms.frustum.value.set(camera.near, camera.far)
    uniforms.horizon.value.set(hazeStart, hazeEnd)
    uniforms.lensHeight.value = 2 / camera.projectionMatrix.elements[5]
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    quad.render(renderer)
  }
}
