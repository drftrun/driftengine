/*
 * Generated from ../temporalResolve.ts by `npm run wgsl`. Do not edit.
 *
 * The GLSL beside this file is the source of truth. A hand edit here is discarded by
 * the next generation, and `npm run wgsl:check` fails the build when this is stale.
 */

export const TEMPORAL_RESOLVE_FRAG_WGSL = "struct Uniforms {\nuDepthToViewZ: vec4<f32>,\nuAntiFlicker: f32,\nuReprojection: mat4x4<f32>,\nuMotionOn: f32,\nuTexel: vec2<f32>,\nuPeriodStart: f32,\nuHistoryBlend: f32,\nuOverPage: f32,\n}\nstruct FragmentOutput {\n@location(0) member: vec4<f32>,\n@location(1) member_1: vec4<f32>,\n@location(2) member_2: vec4<f32>,\n}\n@group(0) @binding(32) \nvar uScene_t: texture_2d<f32>;\n@group(0) @binding(33) \nvar uScene_s: sampler;\n@group(0) @binding(1) \nvar<uniform> unnamed: Uniforms;\nvar<private> vUv_1: vec2<f32>;\n@group(0) @binding(34) \nvar uHistory_t: texture_2d<f32>;\n@group(0) @binding(35) \nvar uHistory_s: sampler;\nvar<private> fragColor: vec4<f32>;\nvar<private> flickerOut: vec4<f32>;\nvar<private> flickerMotionOut: vec4<f32>;\n@group(0) @binding(40) \nvar uDepth_t: texture_2d<f32>;\n@group(0) @binding(41) \nvar uDepth_s: sampler;\n@group(0) @binding(42) \nvar uMotion_t: texture_2d<f32>;\n@group(0) @binding(36) \nvar uFlicker_t: texture_2d<f32>;\n@group(0) @binding(38) \nvar uFlickerMotion_t: texture_2d<f32>;\n@group(0) @binding(37) \nvar uFlicker_s: sampler;\n@group(0) @binding(39) \nvar uFlickerMotion_s: sampler;\n@group(0) @binding(43) \nvar uMotion_s: sampler;\nfn repeats(_mean: ptr<function, f32>, _previous: ptr<function, f32>) -> f32 {\nvar _apart: f32;\n_apart = (abs(((*_mean) - (*_previous))) / max(max((*_mean), (*_previous)), 0.003921569f));\nreturn (1f - smoothstep(0.05f, 0.1f, _apart));\n}\nfn clipToNeighbourhood(_history: ptr<function, vec3<f32>>, _lo: ptr<function, vec3<f32>>, _hi: ptr<function, vec3<f32>>) -> vec3<f32> {\nvar _centre: vec3<f32>;\nvar _extent: vec3<f32>;\nvar _offset: vec3<f32>;\nvar _ratios: vec3<f32>;\nvar _ratio: f32;\n_centre = (((*_lo) + (*_hi)) * 0.5f);\n_extent = (((*_hi) - (*_lo)) * 0.5f);\n_offset = ((*_history) - _centre);\n_ratios = (abs(_offset) / max(_extent, vec3<f32>(0.0000001f, 0.0000001f, 0.0000001f)));\n_ratio = max(_ratios[0u], max(_ratios[1u], _ratios[2u]));\nif (_ratio <= 1f) {\nreturn (*_history);\n}\nreturn (_centre + (_offset / vec3(_ratio)));\n}\nfn luma(_c: ptr<function, vec3<f32>>) -> f32 {\nreturn dot((*_c), vec3<f32>(0.2126f, 0.7152f, 0.0722f));\n}\nfn historyCatmullRom(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _size: vec2<f32>;\nvar _at: vec2<f32>;\nvar _base: vec2<f32>;\nvar _f: vec2<f32>;\nvar _w0_: vec2<f32>;\nvar _w1_: vec2<f32>;\nvar _w2_: vec2<f32>;\nvar _w3_: vec2<f32>;\nvar _w12_: vec2<f32>;\nvar _at0_: vec2<f32>;\nvar _at3_: vec2<f32>;\nvar _at12_: vec2<f32>;\nvar _sum: vec3<f32>;\nvar _weight: f32;\n_size = (vec2(1f) / unnamed.uTexel);\n_at = ((*_uv) * _size);\n_base = (floor((_at - vec2(0.5f))) + vec2(0.5f));\n_f = (_at - _base);\n_w0_ = (_f * (vec2(-0.5f) + (_f * (vec2(1f) - (_f * 0.5f)))));\n_w1_ = (vec2(1f) + ((_f * _f) * (vec2(-2.5f) + (_f * 1.5f))));\n_w2_ = (_f * (vec2(0.5f) + (_f * (vec2(2f) - (_f * 1.5f)))));\n_w3_ = ((_f * _f) * (vec2(-0.5f) + (_f * 0.5f)));\n_w12_ = (_w1_ + _w2_);\n_at0_ = ((_base - vec2(1f)) * unnamed.uTexel);\n_at3_ = ((_base + vec2(2f)) * unnamed.uTexel);\n_at12_ = ((_base + (_w2_ / _w12_)) * unnamed.uTexel);\n_sum = (((((textureSampleLevel(uHistory_t, uHistory_s, vec2<f32>(_at12_[0u], _at0_[1u]), 0f).xyz * (_w12_[0u] * _w0_[1u])) + (textureSampleLevel(uHistory_t, uHistory_s, vec2<f32>(_at0_[0u], _at12_[1u]), 0f).xyz * (_w0_[0u] * _w12_[1u]))) + (textureSampleLevel(uHistory_t, uHistory_s, _at12_, 0f).xyz * (_w12_[0u] * _w12_[1u]))) + (textureSampleLevel(uHistory_t, uHistory_s, vec2<f32>(_at3_[0u], _at12_[1u]), 0f).xyz * (_w3_[0u] * _w12_[1u]))) + (textureSampleLevel(uHistory_t, uHistory_s, vec2<f32>(_at12_[0u], _at3_[1u]), 0f).xyz * (_w12_[0u] * _w3_[1u])));\n_weight = (((((_w12_[0u] * _w0_[1u]) + (_w0_[0u] * _w12_[1u])) + (_w12_[0u] * _w12_[1u])) + (_w3_[0u] * _w12_[1u])) + (_w12_[0u] * _w3_[1u]));\nreturn max((_sum / vec3(_weight)), vec3<f32>(0f, 0f, 0f));\n}\nfn heldLight(_c: ptr<function, vec3<f32>>, _most: ptr<function, f32>) -> vec3<f32> {\nvar _bits: vec3<u32>;\n_bits = (bitcast<vec3<u32>>((*_c)) & vec3<u32>(2147483647u, 2147483647u, 2147483647u));\nreturn clamp(select((*_c), vec3<f32>(0f, 0f, 0f), (_bits > vec3<u32>(2139095040u, 2139095040u, 2139095040u))), vec3<f32>(0f, 0f, 0f), vec3((*_most)));\n}\nfn sceneLight(_uv: ptr<function, vec2<f32>>) -> vec3<f32> {\nvar _param: vec3<f32>;\nvar _param1: f32;\n_param = textureSampleLevel(uScene_t, uScene_s, (*_uv), 0f).xyz;\n_param1 = 256f;\nlet _e = heldLight((&_param), (&_param1));\nreturn _e;\n}\nfn neighbourhood(_lo: ptr<function, vec3<f32>>, _hi: ptr<function, vec3<f32>>) {\nvar _y: i32;\nvar _x: i32;\nvar _c: vec3<f32>;\nvar _param: vec2<f32>;\n(*_lo) = vec3<f32>(1000000000f, 1000000000f, 1000000000f);\n(*_hi) = vec3<f32>(-1000000000f, -1000000000f, -1000000000f);\n_y = -1i;\nloop {\nif (_y <= 1i) {\n_x = -1i;\nloop {\nif (_x <= 1i) {\n_param = (vUv_1 + (vec2<f32>(f32(_x), f32(_y)) * unnamed.uTexel));\nlet _e = sceneLight((&_param));\n_c = _e;\n(*_lo) = min((*_lo), _c);\n(*_hi) = max((*_hi), _c);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_x = (_x + 1i);\n}\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_y = (_y + 1i);\n}\n}\nreturn;\n}\nfn viewDepthOf(_depth: ptr<function, f32>) -> f32 {\nvar _z: f32;\n_z = (1f - ((*_depth) * 2f));\nreturn (-(((unnamed.uDepthToViewZ[0u] * _z) + unnamed.uDepthToViewZ[1u])) / ((unnamed.uDepthToViewZ[2u] * _z) + unnamed.uDepthToViewZ[3u]));\n}\nfn freshRecord(_current: ptr<function, vec3<f32>>) -> vec4<f32> {\nvar _seen: f32;\nvar _param: vec3<f32>;\n_param = (*_current);\nlet _e = luma((&_param));\n_seen = _e;\nreturn vec4<f32>(0f, (_seen * 0.125f), _seen, 0f);\n}\nfn main_1() {\nvar _sampled: vec4<f32>;\nvar _current: vec3<f32>;\nvar _param: vec3<f32>;\nvar _param1: f32;\nvar _share: f32;\nvar _param2: vec3<f32>;\nvar _nearestAt: vec2<f32>;\nvar _depth: f32;\nvar _metres: f32;\nvar _param3: f32;\nvar _y: i32;\nvar _x: i32;\nvar _at: vec2<f32>;\nvar _tap: f32;\nvar _tapMetres: f32;\nvar _param4: f32;\nvar _clip: vec4<f32>;\nvar _previous: vec4<f32>;\nvar _moved: vec4<f32>;\nvar _motionSize: vec2<i32>;\nvar _motionAt: vec2<i32>;\nvar _param5: vec3<f32>;\nvar _wasUv: vec2<f32>;\nvar _local: vec2<f32>;\nvar _param6: vec3<f32>;\nvar _lo: vec3<f32>;\nvar _hi: vec3<f32>;\nvar _param7: vec3<f32>;\nvar _param8: vec3<f32>;\nvar _history: vec3<f32>;\nvar _param9: vec2<f32>;\nvar _size: vec2<i32>;\nvar _was: vec2<i32>;\nvar _nearest: f32;\nvar _n: i32;\nvar _at1: vec2<i32>;\nvar _local1: vec2<i32>;\nvar _local2: vec2<i32>;\nvar _local3: vec2<i32>;\nvar _stood: f32;\nvar _motionThere: vec4<f32>;\nvar _missedAll: bool;\nvar _same: bool;\nvar _swingOut: f32;\nvar _local4: f32;\nvar _seen: f32;\nvar _param10: vec3<f32>;\nvar _held: vec4<f32>;\nvar _local5: vec4<f32>;\nvar _param11: vec3<f32>;\nvar _still: f32;\nvar _apart: f32;\nvar _reach: f32;\nvar _within: bool;\nvar _proven: bool;\nvar _widen: f32;\nvar _local6: f32;\nvar _blend: f32;\nvar _local7: f32;\nvar _bounded: vec3<f32>;\nvar _param12: vec3<f32>;\nvar _param13: vec3<f32>;\nvar _param14: vec3<f32>;\nvar _sum: f32;\nvar _mean: f32;\nvar _repeated: f32;\nvar _local8: f32;\nvar _param15: f32;\nvar _param16: f32;\nvar _local9: f32;\nvar _least: f32;\nvar _most: f32;\nvar _y1: i32;\nvar _x1: i32;\nvar _tap1: f32;\nvar _phi: bool;\nvar _phi1: bool;\nvar _phi2: bool;\nvar _phi3: bool;\n_sampled = textureSampleLevel(uScene_t, uScene_s, vUv_1, 0f);\n_param = _sampled.xyz;\n_param1 = 256f;\nlet _e = heldLight((&_param), (&_param1));\n_current = _e;\n_share = _sampled[3u];\nif (unnamed.uHistoryBlend <= 0f) {\nlet _e1 = _current;\nfragColor = vec4<f32>(_e1.x, _e1.y, _e1.z, _share);\n_param2 = _current;\nlet _e2 = freshRecord((&_param2));\nflickerOut = _e2;\nflickerMotionOut = vec4<f32>(0f, 0f, 0f, 0f);\nreturn;\n}\n_nearestAt = vUv_1;\n_depth = textureSampleLevel(uDepth_t, uDepth_s, vUv_1, 0f).x;\n_param3 = _depth;\nlet _e3 = viewDepthOf((&_param3));\n_metres = _e3;\n_y = -1i;\nloop {\nif (_y <= 1i) {\n_x = -1i;\nloop {\nif (_x <= 1i) {\n_at = (vUv_1 + (vec2<f32>(f32(_x), f32(_y)) * unnamed.uTexel));\n_tap = textureSampleLevel(uDepth_t, uDepth_s, _at, 0f).x;\n_param4 = _tap;\nlet _e4 = viewDepthOf((&_param4));\n_tapMetres = _e4;\nif (_tapMetres < _metres) {\n_metres = _tapMetres;\n_depth = _tap;\n_nearestAt = _at;\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_x = (_x + 1i);\n}\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_y = (_y + 1i);\n}\n}\nlet _e5 = ((_nearestAt * 2f) - vec2(1f));\n_clip = vec4<f32>(_e5.x, _e5.y, (1f - (_depth * 2f)), 1f);\n_previous = (unnamed.uReprojection * _clip);\n_moved = vec4<f32>(0f, 0f, 0f, 0f);\nif (unnamed.uMotionOn > 0.5f) {\n_motionSize = vec2<i32>(textureDimensions(uMotion_t, 0i));\n_motionAt = clamp(vec2<i32>((_nearestAt * vec2<f32>(_motionSize))), vec2<i32>(0i, 0i), (_motionSize - vec2(1i)));\n_moved = textureLoad(uMotion_t, _motionAt, 0i);\n}\nif (_moved[3u] > 0.5f) {\n_previous[3u] = _moved[2u];\n}\nif (_previous[3u] <= 0f) {\nlet _e6 = _current;\nfragColor = vec4<f32>(_e6.x, _e6.y, _e6.z, _share);\n_param5 = _current;\nlet _e7 = freshRecord((&_param5));\nflickerOut = _e7;\nflickerMotionOut = vec4<f32>(_metres, 0f, 0f, 0f);\nreturn;\n}\nif (_moved[3u] > 0.5f) {\n_local = (vUv_1 + _moved.xy);\n} else {\n_local = (vUv_1 + ((((_previous.xy / vec2(_previous[3u])) * 0.5f) + vec2(0.5f)) - _nearestAt));\n}\n_wasUv = _local;\nlet _e8 = (_wasUv[0u] < 0f);\n_phi = _e8;\nif !(_e8) {\n_phi = (_wasUv[0u] > 1f);\n}\nlet _e9 = _phi;\n_phi1 = _e9;\nif !(_e9) {\n_phi1 = (_wasUv[1u] < 0f);\n}\nlet _e10 = _phi1;\n_phi2 = _e10;\nif !(_e10) {\n_phi2 = (_wasUv[1u] > 1f);\n}\nif _phi2 {\nlet _e11 = _current;\nfragColor = vec4<f32>(_e11.x, _e11.y, _e11.z, _share);\n_param6 = _current;\nlet _e12 = freshRecord((&_param6));\nflickerOut = _e12;\nflickerMotionOut = vec4<f32>(_metres, 0f, 0f, 0f);\nreturn;\n}\nneighbourhood((&_param7), (&_param8));\n_lo = _param7;\n_hi = _param8;\n_param9 = _wasUv;\nlet _e13 = historyCatmullRom((&_param9));\n_history = _e13;\n_size = vec2<i32>(textureDimensions(uFlicker_t, 0i));\n_was = clamp(vec2<i32>((_wasUv * vec2<f32>(_size))), vec2<i32>(0i, 0i), (_size - vec2(1i)));\n_nearest = 1000000000f;\n_n = 0i;\nloop {\nif (_n < 5i) {\nlet _e14 = _was;\nif (_n == 1i) {\n_local1 = vec2<i32>(1i, 0i);\n} else {\nif (_n == 2i) {\n_local2 = vec2<i32>(-1i, 0i);\n} else {\nif (_n == 3i) {\n_local3 = vec2<i32>(0i, 1i);\n} else {\n_local3 = select(vec2<i32>(0i, 0i), vec2<i32>(0i, -1i), vec2((_n == 4i)));\n}\n_local2 = _local3;\n}\n_local1 = _local2;\n}\n_at1 = (_e14 + _local1);\n_stood = textureLoad(uFlickerMotion_t, clamp(_at1, vec2<i32>(0i, 0i), (_size - vec2(1i))), 0i).x;\nif (_stood > 0f) {\n_nearest = min(_nearest, abs((_stood - _previous[3u])));\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_n = (_n + 1i);\n}\n}\n_motionThere = textureLoad(uFlickerMotion_t, _was, 0i);\n_missedAll = (_nearest > 100000000f);\nlet _e15 = ((unnamed.uAntiFlicker > 0.5f) && !(_missedAll));\n_phi3 = _e15;\nif _e15 {\n_phi3 = (_nearest <= ((6f * _motionThere[1u]) + (0.02f * _previous[3u])));\n}\n_same = _phi3;\nif _missedAll {\n_local4 = 0f;\n} else {\n_local4 = (_motionThere[1u] + ((_nearest - _motionThere[1u]) * 0.125f));\n}\n_swingOut = _local4;\n_param10 = _current;\nlet _e16 = luma((&_param10));\n_seen = _e16;\nif _same {\n_local5 = textureLoad(uFlicker_t, _was, 0i);\n} else {\n_param11 = _current;\nlet _e17 = freshRecord((&_param11));\n_local5 = _e17;\n}\n_held = _local5;\n_still = (1f - smoothstep(0.01f, 0.05f, length(((_wasUv - vUv_1) / unnamed.uTexel))));\n_apart = abs((_seen - _held[2u]));\n_reach = ((6f * _held[0u]) + 0.003921569f);\n_within = (_apart <= _reach);\n_proven = ((_held[3u] > 0.75f) && _within);\nif _proven {\n_local6 = ((6f * _held[0u]) * _still);\n} else {\n_local6 = 0f;\n}\n_widen = _local6;\nif _proven {\n_local7 = mix(unnamed.uHistoryBlend, 0.97f, _still);\n} else {\n_local7 = unnamed.uHistoryBlend;\n}\n_blend = _local7;\nlet _e18 = _lo;\nlet _e19 = _widen;\nlet _e20 = _hi;\nlet _e21 = _widen;\n_param12 = _history;\n_param13 = (_e18 - vec3(_e19));\n_param14 = (_e20 + vec3(_e21));\nlet _e22 = clipToNeighbourhood((&_param12), (&_param13), (&_param14));\n_bounded = _e22;\n_sum = _held[1u];\n_mean = _held[2u];\nif _within {\n_local8 = _held[3u];\n} else {\n_local8 = 0f;\n}\n_repeated = _local8;\nif (unnamed.uPeriodStart > 0.5f) {\n_param15 = _sum;\n_param16 = _mean;\nlet _e23 = repeats((&_param15), (&_param16));\nif (_e23 > 0.5f) {\n_local9 = min(1f, (_repeated + 0.5f));\n} else {\n_local9 = 0f;\n}\n_repeated = _local9;\n_mean = _sum;\n_sum = 0f;\n}\nflickerOut = vec4<f32>((_held[0u] + ((_apart - _held[0u]) * 0.125f)), (_sum + (_seen * 0.125f)), _mean, (_repeated * _still));\nflickerMotionOut = vec4<f32>(_metres, _swingOut, 0f, 0f);\nif (unnamed.uOverPage > 0.5f) {\n_least = _share;\n_most = _share;\n_y1 = -1i;\nloop {\nif (_y1 <= 1i) {\n_x1 = -1i;\nloop {\nif (_x1 <= 1i) {\n_tap1 = textureSampleLevel(uScene_t, uScene_s, (vUv_1 + (vec2<f32>(f32(_x1), f32(_y1)) * unnamed.uTexel)), 0f).w;\n_least = min(_least, _tap1);\n_most = max(_most, _tap1);\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_x1 = (_x1 + 1i);\n}\n}\ncontinue;\n} else {\nbreak;\n}\ncontinuing {\n_y1 = (_y1 + 1i);\n}\n}\n_share = mix(_share, clamp(textureSampleLevel(uHistory_t, uHistory_s, _wasUv, 0f).w, _least, _most), _blend);\n}\nlet _e24 = mix(_current, _bounded, vec3(_blend));\nfragColor = vec4<f32>(_e24.x, _e24.y, _e24.z, _share);\nreturn;\n}\n@fragment \nfn main(@location(0) vUv: vec2<f32>) -> FragmentOutput {\nvUv_1 = vUv;\nmain_1();\nreturn FragmentOutput(fragColor, flickerOut, flickerMotionOut);\n}\n";

/**
 * What the transform assigned, so the renderer binds the same numbers.
 *
 * A permuted shader has one entry per variant, keyed as `FLAT_FRAG_WGSL` is.
 */
export const TEMPORALRESOLVE_BINDINGS = {
  "TEMPORAL_RESOLVE_FRAG": {
    "uniforms": 1,
    "uniformSize": 128,
    "fields": {
      "uDepthToViewZ": {
        "offset": 0,
        "size": 16,
        "type": "vec4"
      },
      "uAntiFlicker": {
        "offset": 16,
        "size": 4,
        "type": "float"
      },
      "uReprojection": {
        "offset": 32,
        "size": 64,
        "type": "mat4"
      },
      "uMotionOn": {
        "offset": 96,
        "size": 4,
        "type": "float"
      },
      "uTexel": {
        "offset": 104,
        "size": 8,
        "type": "vec2"
      },
      "uPeriodStart": {
        "offset": 112,
        "size": 4,
        "type": "float"
      },
      "uHistoryBlend": {
        "offset": 116,
        "size": 4,
        "type": "float"
      },
      "uOverPage": {
        "offset": 120,
        "size": 4,
        "type": "float"
      }
    },
    "textures": {
      "uScene": {
        "texture": 32,
        "sampler": 33,
        "type": "sampler2D"
      },
      "uHistory": {
        "texture": 34,
        "sampler": 35,
        "type": "sampler2D"
      },
      "uFlicker": {
        "texture": 36,
        "sampler": 37,
        "type": "sampler2D"
      },
      "uFlickerMotion": {
        "texture": 38,
        "sampler": 39,
        "type": "sampler2D"
      },
      "uDepth": {
        "texture": 40,
        "sampler": 41,
        "type": "sampler2D"
      },
      "uMotion": {
        "texture": 42,
        "sampler": 43,
        "type": "sampler2D"
      }
    }
  }
} as const;
