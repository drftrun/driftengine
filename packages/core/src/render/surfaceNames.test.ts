/** The names of a game's own surface, which lands in the middle of the engine's. */
import { describe, expect, it } from 'vitest';
import { ownNames } from './surfaceNames.ts';

describe('the names a surface brings along', () => {
  it('ARE ITS OWN WHATEVER THEY ARE, every function and constant of it, wherever they are used', () => {
    const text = `#define STEPS 4
const float scale = 2.0, bias = 0.1;
const vec3 tones[2] = vec3[2](vec3(1.0), vec3(scale));
highp float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * scale); }
float noise(vec2 p) { return hash(p) + bias; } // noise of hash
void surfaceCode(inout vec3 albedo, vec4 more) {
  for (int i = 0; i < STEPS; i++) albedo += tones[1] * noise(albedo.xy);
}`;
    expect(ownNames(text, 'glsl')).toBe(`#define own_STEPS 4
const float own_scale = 2.0, own_bias = 0.1;
const vec3 own_tones[2] = vec3[2](vec3(1.0), vec3(own_scale));
highp float own_hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * own_scale); }
float own_noise(vec2 p) { return own_hash(p) + own_bias; } // noise of hash
void surfaceCode(inout vec3 albedo, vec4 more) {
  for (int i = 0; i < own_STEPS; i++) albedo += own_tones[1] * own_noise(albedo.xy);
}`);
  });

  it('in WGSL as well, with its types and what it keeps for itself', () => {
    const text = `struct Layer { depth: f32, tint: vec3<f32> }
alias Tint = vec3<f32>;
const scale: f32 = 2.0;
var<private> seed: f32;
@must_use fn noise(p: vec2<f32>) -> f32 { seed += p.x; return seed * scale; }
fn surfaceCode(albedo: ptr<function, vec3<f32>>) { var one: Layer; one.depth = noise(vec2(1.0)); *albedo = Tint(one.depth); }`;
    expect(ownNames(text, 'wgsl')).toBe(`struct own_Layer { depth: f32, tint: vec3<f32> }
alias own_Tint = vec3<f32>;
const own_scale: f32 = 2.0;
var<private> own_seed: f32;
@must_use fn own_noise(p: vec2<f32>) -> f32 { own_seed += p.x; return own_seed * own_scale; }
fn surfaceCode(albedo: ptr<function, vec3<f32>>) { var one: own_Layer; one.depth = own_noise(vec2(1.0)); *albedo = own_Tint(one.depth); }`);
  });

  it('and what is a field of something is not one of them, though it is called the same', () => {
    const text = `struct Rock { float rough; vec3 tone; };
float rough(vec2 p) { return p.x; }
void surfaceCode(vec2 uv) { Rock r; r.rough = rough(uv.xy); }`;
    expect(ownNames(text, 'glsl')).toBe(`struct own_Rock { float rough; vec3 tone; };
float own_rough(vec2 p) { return p.x; }
void surfaceCode(vec2 uv) { own_Rock r; r.rough = own_rough(uv.xy); }`);
  });
});
