import { ShaderMount, liquidMetalFragmentShader, getShaderColorFromString, ShaderFitOptions } from "@paper-design/shaders";

// avatar-metal.png is the output of toProcessedLiquidMetal("/safari-pinned-tab.svg")
// downsampled to 512px. Avoid reprocessing a 4096px SVG in each visitor's browser.
export function createAvatarMetal(element, image) {
  return new ShaderMount(element, liquidMetalFragmentShader, {
    u_image: image,
    u_isImage: true,
    u_colorBack: getShaderColorFromString("#E1E1E1"),
    u_colorTint: getShaderColorFromString("#00C2FF"),
    u_repetition: 4,
    u_softness: 2,
    u_shiftRed: 0,
    u_shiftBlue: 0,
    u_distortion: 2,
    u_contour: 0.3,
    u_angle: 120,
    u_fit: ShaderFitOptions.contain,
    u_scale: 0.9,
    u_rotation: 0,
    u_originX: 0.5,
    u_originY: 0.5,
    u_offsetX: 0,
    u_offsetY: 0,
    u_worldWidth: 0,
    u_worldHeight: 0,
  }, undefined, 0, 0, 2, undefined, ["u_image"]);
}
