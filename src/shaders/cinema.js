import * as T from "three";
/** Linear HDR pass. Depth-dependent blur is limited to subjects outside the focus plane. */
export function cinema(renderer) {
  const supported =
    renderer.capabilities.isWebGL2 &&
    renderer.extensions.has("EXT_color_buffer_float");
  let target;
  const post = new T.Scene(),
    camera = new T.Camera(),
    size = new T.Vector2();
  const uniforms = {
    colorBuffer: { value: null },
    depthBuffer: { value: null },
    pixel: { value: new T.Vector2() },
    focusDistance: { value: 5 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `uniform sampler2D colorBuffer,depthBuffer;uniform vec2 pixel;uniform float focusDistance;varying vec2 vUv;
 void main(){
 vec3 center=texture2D(colorBuffer,vUv).rgb;float z=texture2D(depthBuffer,vUv).r;
 float depth=.05*60./(60.-z*(60.-.05));float blur=smoothstep(.72,3.8,abs(depth-focusDistance))*1.65;
 vec3 soft=vec3(0.),halo=vec3(0.); float occlusion=0.;
 for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 axis=vec2(cos(a),sin(a))*pixel;
 soft+=texture2D(colorBuffer,vUv+axis*blur).rgb;
 halo+=max(texture2D(colorBuffer,vUv+axis*3.).rgb-vec3(1.65),vec3(0.));
 float sampleZ=texture2D(depthBuffer,vUv+axis*5.5).r;
 float delta=depth-.05*60./(60.-sampleZ*(60.-.05));
 occlusion+=smoothstep(.012,.10,delta)*(1.-smoothstep(.16,.58,delta));}
 gl_FragColor=vec4(mix(center,soft*.125,.68)*(1.-occlusion*.032)+halo*.010,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
  });
  post.add(new T.Mesh(new T.PlaneGeometry(2, 2), material));
  return {
    render(scene, cam, focus, enabled) {
      if (!enabled || !supported) {
        if (target) {
          target.dispose();
          target = null;
        }
        renderer.render(scene, cam);
        return;
      }
      renderer.getDrawingBufferSize(size);
      if (!target) {
        target = new T.WebGLRenderTarget(size.x, size.y, {
          type: T.HalfFloatType,
        });
        target.depthTexture = new T.DepthTexture(size.x, size.y);
        uniforms.colorBuffer.value = target.texture;
        uniforms.depthBuffer.value = target.depthTexture;
      }
      if (size.x !== target.width || size.y !== target.height)
        target.setSize(size.x, size.y);
      uniforms.pixel.value.set(1 / size.x, 1 / size.y);
      uniforms.focusDistance.value = focus;
      renderer.setRenderTarget(target);
      renderer.render(scene, cam);
      renderer.setRenderTarget(null);
      renderer.render(post, camera);
    },
  };
}
