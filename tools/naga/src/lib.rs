//! naga's GLSL reader and WGSL writer, for a fragment shader: what `scripts/wgsl.ts` does to the engine's own
//! shaders when it is built, done in a browser to one that somebody has just written.
use naga::back::wgsl;
use naga::front::glsl;
use naga::valid::{Capabilities, ValidationFlags, Validator};
use wasm_bindgen::prelude::*;

/// A fragment shader in GLSL 4.50 (Vulkan style: one uniform block, textures and samplers apart)
/// to WGSL; the error, naga's own words, otherwise.
#[wasm_bindgen]
pub fn glsl_to_wgsl(source: &str) -> Result<String, String> {
    let mut frontend = glsl::Frontend::default();
    let options = glsl::Options::from(naga::ShaderStage::Fragment);
    let module = frontend.parse(&options, source).map_err(|e| e.emit_to_string(source))?;
    let info = Validator::new(ValidationFlags::all(), Capabilities::empty())
        .validate(&module)
        .map_err(|e| e.emit_to_string(source))?;
    wgsl::write_string(&module, &info, wgsl::WriterFlags::empty()).map_err(|e| e.to_string())
}
