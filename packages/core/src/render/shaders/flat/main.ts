/** The fragment entry point, which assembles everything above into a colour. */
import { glslIsFarDepth, glslSceneDepthToNdc } from '../../depthConvention.ts';
import { SKIN_THICK, SKIN_TURNS_FROM, SKIN_TURNS_OVER } from '../../skinScatter.ts';
import { LIGHT_MOST } from '../heldLight.ts';

export const MAIN_GLSL = `void main() {
  /* The lamps that light this pixel, counted for the view \`showLampCounts\` asks for. */
  int lampsLit = 0;
  /*
   * Where every material map is read: the texture coordinate, and the layer of the array the face
   * wears, rounded here so an interpolated 2.9999 lands on layer 3 however the generated WGSL
   * turns a float into an array index. A plain texture is an array of one, so layer 0.
   */
  vec3 surfaceAt = vec3(vUv.xy, floor(vUv.z + 0.5));
  /*
   * The coordinates a map's frame and its cutout's level are measured along: the mesh's, or the
   * world's where the material projects its maps (worldUv.ts) — in which case the mesh's tangents
   * no longer run along them either. Triplanar reads its own three planes below; every other
   * reader of surfaceAt takes the horizontal plane.
   */
  vec2 frameAt = vUv.xy;
  int frameTangents = vHasTangents;
  projectSurface(surfaceAt, frameAt, frameTangents);
  if (SURFACE_CUTS) {
    if (dot(vec4(vWorldPos, 1.0), uClipPlane) < 0.0) discard;
  }
  /*
   * The layer's surface effects, zeros where the albedo array carries no table — see
   * surfaceEffects.ts. Scroll and flipbook move surfaceAt before any map reads it, so every map of
   * the material moves together. The gradients are taken here, outside every branch, for the room
   * a window samples through textureGrad further down.
   */
  /* Zero rows unless a material has carried a table: \`SURFACE_EFFECTS\` is off until one does, and
     every effect below reads exactly nothing from zero rows, which the device folds away. */
  fxClear();
  if (SURFACE_EFFECTS) {
    fxLoad(int(surfaceAt.z));
    surfaceAt = fxAnimate(surfaceAt);
  }
  /* An eye's iris, moved by its cornea before any map reads it: models.ts. */
  surfaceAt = modelSurfaceAt(surfaceAt);
  vec2 fxDx = dFdx(surfaceAt.xy);
  vec2 fxDy = dFdy(surfaceAt.xy);
  /* And where the eye lands in a surface it looks into, for every read below: relief.ts. */
  if (SURFACE_RELIEF) reliefBegin(surfaceAt, fxDx, fxDy);
  /* A layered material's mask, read once for every layer's share below: layered.ts. */
  if (LAYERED && layered()) layeredBegin();
  /* And the specular every highlight below reads: its layers' own, where a material gives them. */
  surfaceSpecular = vSpecular;
  if (LAYERED && layered()) surfaceSpecular = layeredSpecular(vSpecular);
  if (SURFACE_CUTS) {
    if (uWriteMode.y != 0.0 && !ditherKeeps(uWriteMode.y)) discard;
  }
  /* An opacity spent on the screen door instead of the blend: preamble.ts. 0 keeps nothing. */
  if (SURFACE_CUTS) {
    if (uWriteMode.z != 0.0 && ditherThreshold() >= vAlpha) discard;
  }
  /* A draw's dissolve cuts the surface away before anything is shaded: overlay.ts. */
  if (SURFACE_OVERLAY) {
    if (overlayCuts(surfaceAt.xy)) discard;
  }

  /*
   * Surface colour and its coverage, resolved before anything else — including before it is
   * decided whether lighting runs at all. A thrown-away fragment should not pay for shading
   * it will never contribute to, whichever of the two paths below ends up running, and the
   * cutout is what a decal's edge needs regardless.
   *
   * An implicit-derivative texture() call rather than textureLod, and that is the
   * documented exception the 2026-08-07 rule asks for rather than a lapse: the branch
   * tests a *uniform*, so a compiler can prove it uniform and skip it wholesale, which
   * is precisely what the point-light loop's per-iteration index test could not offer.
   * The derivative is also the point here — this texture is mipmapped, and a tiled
   * floor at a grazing angle without mip selection aliases and crawls.
   *
   * Sampled once into a local instead of at each use, so the untextured majority pays a
   * single uniform test and the textured case pays a single fetch.
   */
  vec3 albedo = vColor;
  /*
   * How much of this fragment the surface actually covers.
   *
   * One for anything untextured, and the texture's own alpha for the rest. It reaches the
   * output only where a draw is translucent — an opaque draw has blending off and the
   * blend stage ignores alpha entirely — so this costs the opaque world nothing, and it
   * is what lets a *decal* work: a stain, a poster, a sticker, whose image is transparent
   * around the mark and partly transparent within it.
   *
   * Without it the cutout was the only thing a texture's alpha could say, so a translucent
   * draw carrying a cutout texture painted its whole quad at the draw's opacity — a
   * rectangle of haze with a picture in it, rather than a picture.
   */
  float coverage = 1.0;
  if (uMaterialFlags.x != 0) {
    vec4 texel = albedoTexel(surfaceAt);
    // Discarded before anything else is computed: a thrown-away fragment should not pay
    // for the lighting it will never contribute to. The test credits alpha for the mip level
    // it samples, so a needle averaged thin down the chain is not lost; see cutoutCoverage.ts.
    // Behind a branch on a uniform, so a material with no cutoff pays nothing for it.
    float kept = texel.a;
    if (SURFACE_CUTS) {
      if (uCutout.x > 0.0) {
        float tested = cutoutAlpha(texel.a, frameAt * vec2(textureSize(uAlbedo, 0).xy));
        if (uCutout.y == 0.0) {
          if (tested < uCutout.x) discard;
        } else {
          /*
           * A dithered edge: the pixel is kept by the share of it the texture covers. Under a
           * temporal resolve the test is against noise that moves every frame, and a kept pixel is
           * whole; multisampled, the share is the alpha the GPU turns into coverage, and a pixel
           * that would keep none of its samples is not lit for it. See cutoutDither.ts.
           */
          float share = cutoutShare(tested, uCutout.x);
          if (uCutout.y == 1.0) {
            if (!cutoutKeeps(share, gl_FragCoord.xy, uHighlightMin.w)) discard;
            kept = 1.0;
          } else {
            if (share * uCutout.y < 0.5) discard;
            kept = coverageAlpha(share, uCutout.y);
          }
        }
      }
    }
    /* A layered material whose mask is the vertex colour takes no tint from it: layered.ts. */
    if (LAYERED && layered()) albedo = layeredColor(albedo);
    albedo *= texel.rgb;
    coverage = kept;
  }

  /*
   * Occlusion, roughness and metallic, resolved out here rather than inside the lighting branch.
   *
   * Occlusion applies to an unlit draw as much as to a lit one — uLightingEnabled at 0 is
   * three.js's meshBasicMaterial and a baked crevice is still a crevice — so the three values have
   * to exist on both sides of that branch.
   *
   * texture rather than textureLod, under a branch on a *uniform*, exactly as uAlbedo above: the
   * compiler can prove this branch uniform and skip it wholesale, and the derivative is the point,
   * because this image is mipmapped and a tiled floor at a grazing angle without mip selection
   * aliases and crawls. See AGENTS.md, 2026-08-07, for the case where a branch is not uniform and
   * this would be illegal.
   *
   * ormRoughness starts as the attribute and is overwritten rather than chosen by a ternary, so
   * that a draw with no map bound reads exactly what it read before this existed, with nothing to
   * get backwards. The map replaces the attribute rather than scaling it: an absent roughness
   * attribute is 0.4277 and not 1, so scaling would have read glossy on every procedural mesh.
   */
  float ormOcclusion = 1.0;
  float ormRoughness = vRoughness;
  float metal = 0.0;
  if (uMaterialFlags.y != 0) {
    vec3 t = ormTexel(surfaceAt);
    ormOcclusion = mix(1.0, t.r, uOrmScale.r);
    ormRoughness = clamp(t.g * uOrmScale.g, 0.0, 1.0);
    metal = clamp(t.b * uOrmScale.b, 0.0, 1.0);
  }
  /* A relief's hollows, and the water in them: relief.ts. */
  if (SURFACE_RELIEF) reliefSurface(albedo, ormOcclusion, ormRoughness, metal);

  /*
   * The unlit default: exactly the surface's own colour, times its own texture, and nothing
   * else touching it — three.js calls this \`meshBasicMaterial\`. This is the value a draw with
   * \`uLightingEnabled\` at 0 keeps to the end, and the value every lit draw starts from before
   * the branch below builds a shaded result on top of it.
   */
  /*
   * Wear, rain and windows, on the colour and roughness everything below shades. Each is exactly
   * nothing where its numbers are zero, which is every surface of a scene that names no effect.
   */
  fxNormal = normalize(vNormal);
  fxDistance = distance(vWorldPos, uCameraPos);
  fxOpen = 1.0;
  if (WEATHER) weatherBegin();
  vec4 weathered = fxWeather(vWorldPos, albedo, ormRoughness);
  albedo = weathered.rgb;
  ormRoughness = weathered.w;
  vec3 windowGlow = vec3(0.0);
  if (fx0.x > 0.0) {
    vec4 window = fxWindows(surfaceAt, fxDx, fxDy, coverage);
    albedo = mix(albedo, fxRoom * 0.35, window.w);
    windowGlow = window.rgb;
  }

  vec3 lit = albedo;
  /* How much of the environment the frame shows here, and how a found reflection would land:
     reflectionSurface.ts. None where nothing is reflected. */
  vec3 reflectedProbe = vec3(0.0);
  vec3 reflectedTint = vec3(0.0);
  float reflectedRoughness = 1.0;
  /* Skin's diffuse, held before emission for the screen-space blur's own pass: models.ts. */
  vec3 diffuseAlone = vec3(0.0);
  /* The light arriving at a glass pane from behind it, gathered in each light loop below and added
     over the see-through at the end. Stays zero for anything that is not glass. See glass.ts. */
  vec3 glassGlow = vec3(0.0);
  float glassTransmission = 0.0;
  float glassFrost = 0.0;
  /*
   * **A thin surface lets light from behind through, coloured by itself**: a banner, a leaf, a
   * lampshade, an opaque material's \`diffuseTransmission\`, in the glass tint's spare lane. It
   * gathers the light behind it in glassGlow, as a pane does, and adds it through its own colour,
   * or through the \`transmissionColor\` it names in the tint's colour lanes (transmission.ts).
   * None on glass, which has its own way through.
   */
  float thin = 0.0;
  if (SURFACE_GLASS) {
    glassTransmission = uSeeThrough.z;
    glassFrost = uSeeThrough.w;
    thin = glassTransmission > 0.0 ? 0.0 : uGlassTint.w;
  }
  bool seesBehind = glassTransmission > 0.0 || thin > 0.0;

  /*
   * The normal a refracting draw bends by: the shading normal, a normal map's tilt and every relief
   * in it, as the lit block leaves it before turning a back face — the geometric normal where
   * nothing tilts it, which is what refraction bent by before 4.8.6. See the refraction below.
   */
  vec3 shadingNormal = normalize(vNormal);
  if (uLightingEnabled != 0) {
    vec3 n = normalize(vNormal);
    /*
     * **Which face of a two-sided surface this is, from the triangle and not from the rasteriser.**
     * The rasteriser's own facing flag would say it exactly, and it is one more input to the stage: the flat
     * shader already carries sixteen, WebGPU's ceiling, and the seventeenth made every pipeline
     * invalid and every mesh draw nothing. So the triangle is asked, where the surface bends: see fold.ts. Asked of the eye alone, as it was, a normal
     * that leans away round the edge of a bend was taken for the back of the sheet, and every outline and every fold of cloth had
     * a line along it lit from the other side, white where it has a sheen.
     */
    /*
     * **Glass is two-sided whatever its material says**: a pane is symmetric, so from behind the
     * side the eye sees is the one lit, and the light on its far side is what glows through it.
     * Taken from the stored normal alone, a pane seen from behind glowed with the light on the
     * eye's side and not with the sun shining through it.
     */
    bool twoSided = uMaterialFlags.w != 0 || glassTransmission > 0.0;
    vec3 eyeward = uCameraPos - vWorldPos;
    bool backFace = twoSided && dot(n, eyeward) < 0.0;
    /* The side of the triangle the eye is on, where the surface bends, and else nothing. */
    vec3 side = vec3(0.0);
    if (twoSided || MODEL_FINISH) {
      side = seenSide(eyeward);
      if (twoSided && side != vec3(0.0)) backFace = dot(n, side) < 0.0;
    }
    /*
     * The authored normal, before either relief perturbs it.
     *
     * A map is the truth about which way the surface faces; uRelief invents structure from noise
     * and uTextureRelief reads a height off the albedo's own luminance, and both exist because
     * there was no way to author normals. So the map goes first and relief lays fine structure
     * over whatever it produced — composing rather than replacing, because a map that switched
     * relief off would silently discard a value the caller set.
     *
     * Gated on a uniform, which is what makes the derivatives inside tangentFrame legal at all —
     * AGENTS.md 2026-08-07 — and what makes a scene with no normal map pay nothing.
     *
     * texture rather than textureLod, and this is the one place in this shader where that is
     * right: a mipped colour image, sampled under uniform control flow, exactly as uAlbedo is
     * below. The rule is about non-uniform branches, and this branch is on a uniform.
     */
    vec3 unmapped = n;
    if (uNormalStrength > 0.0) n = normalMapped(n, surfaceAt, frameAt, frameTangents);
    /* And a relief's own slope where no map says, and the level of its water: relief.ts. */
    if (SURFACE_RELIEF) n = reliefNormal(n);
    /* A draw's wrinkles, by region, over whatever the map made: overlay.ts. */
    if (SURFACE_OVERLAY) n = overlayWrinkle(n, unmapped, surfaceAt.xy);
    /* The material's tiled detail over whatever the maps made, and its occlusion: detail.ts. */
    if (SURFACE_DETAIL && detailed()) surfaceDetail(n, ormOcclusion, surfaceAt.xy);

    /*
     * Microscopic relief: the surface's own texture, as a turn of the normal rather than a change
     * of colour.
     *
     * **This is what makes a road read as asphalt instead of as a grey plane.** Real surfaces are
     * covered in structure too small to model and too large to ignore, and what it does to a
     * picture is change the *direction* light leaves each point, so a coarse surface catches a lamp
     * on one side of every bump and shades on the other. Grain cannot do it: that varies how much
     * light a point takes, which mottles a flat face and washes out at exactly the shallow angles
     * where a road shows its texture most.
     *
     * The bumps are the gradient of the same value noise the grain term uses, sampled three times
     * the shading point. That costs three extra noise evaluations and is gated on the surface
     * having asked, so a world with no textured surfaces pays nothing.
     *
     * **The roughness is widened with it, and that is not optional.** A perturbed normal is a
     * normal that varies fast, and a narrow highlight on a fast-varying normal is the sub-pixel
     * sparkle this engine spent a release fixing. The amplitude here is *known* rather than
     * measured from a screen-space derivative, which is what makes this the safe version: the same
     * widening driven by fwidth was measured making that artefact three times worse, because that
     * derivative spikes at every hard crease. See docs/IMPROVEMENTS.md.
     */
    /* Never below zero: a lightmapped mesh's coordinates ride this lane below it. See lightmap.ts. */
    float reliefAmount = 0.0;
    if (SURFACE_EXTRAS) {
      reliefAmount = uRelief.x * max(vRelief, 0.0);
    }
    /* Grown with the relief, before anything reads it. See the comment above: a normal that
       wanders cannot hold a highlight narrower than the wander. */
    /*
     * Grown with the relief *and* with the map, before anything reads it. A normal that wanders
     * cannot hold a highlight narrower than the wander, and a strongly mapped surface wanders as
     * surely as a procedurally relieved one — uTextureRelief already widens by its own amount for
     * exactly this reason, and a map left out of it sparkles.
     */
    float surfaceRoughness = clamp(
      ormRoughness + reliefAmount * RELIEF_ROUGHNESS + uNormalStrength * RELIEF_ROUGHNESS,
      0.0,
      1.0
    );
    /*
     * How much of the noise one pixel covers, and the fade that follows from it.
     *
     * **Point-sampled procedural detail aliases the moment a pixel is wider than a bump**, and
     * this had no defence against that at all. At the 60 cycles a metre a road asks for, a
     * carriageway seen at a grazing angle puts tens of bumps inside one fragment and takes a
     * single gradient from somewhere inside them; which one it lands on changes per pixel and
     * per frame, so the surface reads as salt-and-pepper noise rather than as aggregate. It is
     * worst exactly where a street scene spends most of its pixels: far away and near edge-on.
     *
     * The footprint is the world-space pixel size in noise cells, so the fade is stated in the
     * units the artefact is actually in — a road fades at the distance a bump stops being
     * resolvable, whatever the cycle count, the camera or the resolution.
     *
     * **Computed here rather than inside the branch below, and that is required rather than
     * tidy.** \`fwidth\` is a derivative and \`vRelief\` is a varying, so a derivative taken under
     * \`if (reliefAmount > 0.0)\` sits in non-uniform control flow: undefined in GLSL and refused
     * outright by WGSL. \`shadowFactor\` in this file carries the long version of that rule and
     * the shader that could not be translated until it was obeyed. \`uLightingEnabled\` above is
     * a uniform, so this is legal where it stands.
     *
     * The cost is one \`fwidth\` on every lit fragment, including those carrying no relief.
     * **What would make it wrong is reading this as the fix for sparkle**: it is not, and the
     * roughness widening above deliberately keeps the *unfaded* amount. Unresolved normal
     * variance is still roughness — a road that faded to smooth at distance would go glossy
     * instead of noisy, which is a worse artefact wearing better clothes.
     */
    if (SURFACE_EXTRAS) {
      vec3 reliefPixel = fwidth(vWorldPos) * uRelief.y;
      float reliefFootprint = max(max(reliefPixel.x, reliefPixel.y), reliefPixel.z);
      float reliefResolved = reliefAmount * (1.0 - smoothstep(0.5, 1.5, reliefFootprint));
      if (reliefResolved > 0.0) {
        vec3 at = vWorldPos * uRelief.y;
        /* One cell of the noise, which is one bump: the gradient over any smaller step is the
           interpolant's own slope rather than the shape's. */
        float here = grain(at);
        float dx = grain(at + vec3(0.5, 0.0, 0.0)) - here;
        float dy = grain(at + vec3(0.0, 0.5, 0.0)) - here;
        float dz = grain(at + vec3(0.0, 0.0, 0.5)) - here;
        vec3 slope = vec3(dx, dy, dz);
        /* Only the part across the surface tilts it; pushing along the normal would move the point
           rather than turn it, which a shading normal cannot express. */
        slope -= n * dot(slope, n);
        n = normalize(n - slope * reliefResolved * RELIEF_TILT);
      }
    }

    /*
     * And the relief the bound texture itself carries, as its own luminance read as a height.
     *
     * **Both conditions are uniforms, which is what makes the derivatives below legal.** A branch
     * on a uniform is uniform control flow; \`shadowFactor\` above carries the long version of this
     * rule and the shader that could not be translated until it was obeyed. The four \`texture\`
     * calls are inside that same uniform branch, so the implicit level AGENTS.md's 2026-08-07
     * rule is about is well defined here too.
     *
     * **A basis from the screen rather than from a tangent attribute.** Turning a gradient
     * measured in UV into a tilt in world space needs to know which way U and V point on the
     * surface, and \`MeshData\` carries no tangents. Deriving them per fragment from how world
     * position and UV change across the quad needs nothing from the geometry, so this reaches
     * every mesh in every consumer rather than only remade ones — and it is the construction
     * three.js's own \`perturbNormalArb\` uses, so a surface ported from there is lit by the same
     * arithmetic instead of by an approximation of it.
     *
     * \`det\` carries the basis's own scale, so the normal is built as \`abs(det) * n - slope\`
     * and normalized: dividing the gradient by \`det\` instead would blow up on a fragment where
     * the surface is edge-on and the quad's footprint collapses.
     */
    if (SURFACE_EXTRAS) {
      if (uMaterialFlags.x != 0 && uTextureRelief != 0.0) {
        /*
         * **A centred difference, not three.js's forward one, and that is what makes the two
         * backends agree.** WebGL2's framebuffer counts y upward and WebGPU's counts it downward,
         * so \`dFdy\` of anything points the opposite way on the two — which the construction below
         * is built to survive, since \`sign(det)\` flips with it and cancels. A *forward* height
         * difference breaks that cancellation, because \`h(uv + d) - h(uv)\` is not the negative of
         * \`h(uv - d) - h(uv)\` anywhere the picture curves. Measured on the proof page: the y
         * component of the perturbed normal disagreed between the backends by a mean of 18 of 255
         * against 4 for the two components \`dFdx\` drives, with no dependence on pixel parity, so
         * it was the direction rather than the precision. A centred difference is exactly
         * antisymmetric, the cancellation holds, and it is the more accurate estimate besides: a
         * forward difference reports the slope half a step away from the point it is used at.
         */
        vec2 duvdx = dFdx(vUv.xy);
        vec2 duvdy = dFdy(vUv.xy);
        /* Half, because a centred difference spans two steps and three.js's number means one. */
        float reliefPerStep = uTextureRelief * 0.5;
        float dHdx = (surfaceHeight(texture(uAlbedo, vec3(vUv.xy + duvdx, surfaceAt.z)).rgb)
                    - surfaceHeight(texture(uAlbedo, vec3(vUv.xy - duvdx, surfaceAt.z)).rgb)) * reliefPerStep;
        float dHdy = (surfaceHeight(texture(uAlbedo, vec3(vUv.xy + duvdy, surfaceAt.z)).rgb)
                    - surfaceHeight(texture(uAlbedo, vec3(vUv.xy - duvdy, surfaceAt.z)).rgb)) * reliefPerStep;

        vec3 dpdx = dFdx(vWorldPos);
        vec3 dpdy = dFdy(vWorldPos);
        vec3 acrossV = cross(dpdy, n);
        vec3 acrossU = cross(n, dpdx);
        float det = dot(dpdx, acrossV);
        vec3 slope = sign(det) * (dHdx * acrossV + dHdy * acrossU);
        /*
         * **Capped at RELIEF_MAX_TILT, and that is not tuning.** This is *microscopic* relief:
         * structure too small to model, standing on geometry that is still the real shape. Turned
         * further than 45° it stops being that and starts lighting a face from behind its own
         * surface, which no amount of texture detail is evidence for. And past that point the
         * expression is near degenerate — \`slope\` has grown to the size of the term it is
         * subtracted from, so the normalized result swings a long way for a small change in
         * either, which is the fast-varying normal this engine already spent a release removing
         * the sparkle from. The cap binds only where the picture is a cliff; at the amplitudes a
         * photograph of a real surface produces, it never binds at all.
         */
        float lean = length(slope);
        float limit = abs(det) * RELIEF_MAX_TILT;
        if (lean > limit) slope *= limit / lean;
        n = normalize(abs(det) * n - slope);
        /* Widened for the same reason the procedural relief above widens it, and it is no more
           optional here: a normal that wanders cannot hold a highlight narrower than the wander.
           The amplitude is the caller's own stated one rather than a screen-space measurement,
           which is the condition that made that widening safe there. */
        surfaceRoughness = clamp(
          surfaceRoughness + abs(uTextureRelief) * RELIEF_ROUGHNESS,
          0.0,
          1.0
        );
      }
    }

    /*
     * **The back face of a two-sided surface is lit as its front**, which is glTF's rule for
     * \`doubleSided\`: the whole shading normal turned toward the viewer, after the map and the
     * relief have perturbed it, as three.js turns its normal, tangent and bitangent together.
     * Turning only the interpolated normal would leave a normal map's tilt pointing the wrong way
     * across the fold of every curtain.
     */
    shadingNormal = n;
    if (backFace) n = -n;
    n = leantUp(n, side);
    /* A blending rim, on the base colour every light below reads: overlay.ts. */
    if (SURFACE_OVERLAY) albedo = overlayRimBase(albedo, surfaceAt.xy, n);
    /* And a view-turned hue over it, before any light reads it: iridescentOverlay.ts. */
    if (IRIDESCENT_OVERLAY && iridescent()) albedo = iridescentBase(albedo, n, surfaceAt.xy);
    /*
     * A model's surface, gathered once, on a branch on the switches alone (models.ts) — and whether
     * there is one, asked once: every site below is a branch on these two, which a pipeline with no
     * model folds away, and each extra call was a copy of its plumbing in all sixteen permutations.
     */
    /* A surface made by code answers here: over whatever maps and relief made, and before decals and any light. */
    vec3 customGlow = vec3(0.0);
    if (MODEL_CUSTOM) {
      customSurface(
        albedo, surfaceRoughness, metal, n, coverage, customGlow,
        vWorldPos, surfaceAt.xy, normalize(uCameraPos - vWorldPos), uModelParams[0],
        vec4(uModelParams[1].xy, abs(uModelParams[1].z) - 1.0, uModelParams[1].w)
      );
      surfaceRoughness = clamp(surfaceRoughness, 0.0, 1.0);
      metal = clamp(metal, 0.0, 1.0);
      coverage = clamp(coverage, 0.0, 1.0);
      n = normalize(n);
    }
    bool modelled = modelOn();
    bool modelledBehind = modelSeesBehind();
    if (modelled) modelSurface(n, albedo, surfaceRoughness, metal, surfaceAt);
    /*
     * The frame's decals laid into the colour light falls on, by the geometric normal, after the
     * model has made its own (baseDecals.ts). The colour a glow takes where the mesh names none is
     * kept from before them: a decal marks what the surface is lit as and leaves what it emits.
     */
    vec3 glowBase = albedo;
    if (BASE_DECALS) albedo = baseDecals(albedo, vWorldPos, normalize(vNormal));
    /* And the weather over all of it: weather.ts. */
    if (WEATHER) weatherLay(albedo, surfaceRoughness, metal, n);
    /*
     * Skin's colour half leaves here, with the colour its spread light is multiplied by, and a whole
     * alpha a multisampled edge resolves to its coverage. A branch on the switches alone, so uniform.
     */
    if (modelAlbedoAlone()) {
      outColor = vec4(albedo, 1.0);
      return;
    }

    /*
     * One dot product, used twice: ndl is the lit side and its negative is the night side below.
     * Shared rather than issued twice because it is the same number and one is cheaper, and not
     * because it fixes anything. It was tried as a fix and measured: it does not. See the night
     * term for what it does not fix.
     */
    float sunDot = dot(n, uDirectionalDir);
    float ndl = max(sunDot, 0.0);
    /*
     * Kept as its own value rather than folded into direct, because the emissive
     * term below needs it too. The sun and the moon are the only sources whose shadow
     * used to stop at a glowing surface.
     */
    /*
     * **The surface's own n·l, before any map tilted it: the side of the surface the sun is on.**
     *
     * A normal map says which way each texel faces within its surface; it cannot put a texel on the
     * other side of that surface from the sun. Read from the mapped normal alone, the texels of a
     * column's face turned from a high sun that leaned into the light were lit as though the column
     * were not in the way: a field of white specks over stone in shade. So the shadow's band is
     * chosen by this, and the sun is taken away as it reaches zero, over the last two hundredths of
     * n·l, where an unmapped surface's own Lambert term is already under 0.02. Over a tenth it moved
     * every smooth column's terminator in the published scenes. What it gives up is the bump-lit
     * relief of a surface barely facing the sun, where the light was already grazing.
     */
    vec3 surfaceN = normalize(vNormal);
    if (backFace) surfaceN = -surfaceN;
    surfaceN = leantUp(surfaceN, side);
    float surfaceNdl = dot(surfaceN, uDirectionalDir);
#if DIRECTIONAL_SHADOWS
    /* Hair takes the sun from behind as well, and the plane of a card is not where a strand faces: whatever stands between the
       two is asked for, whichever way it is turned. Taken as a face turned from the light, which has nothing to shade, half a head
       of hair had the whole of the sun through the skull. */
    float shadeNdl = max(surfaceNdl, 0.0);
    /* And by what is a few centimetres before it: a wall wants more than that to stay out of its own shadow, and a head is no thicker. */
    float shadeTolerance = uShadowLimits.z;
    if (MODEL_HAIR) {
      shadeNdl = 1.0;
      shadeTolerance = HAIR_OFFSET;
    }
    /* Skin takes light a little past where it turns from the sun, and is asked for there as anywhere else. Asked only of what is a metre
       off, as a wall is that is nearly edge on, a neck in the shadow of its own chin had a line of light along where it turns. What
       shades it is farther off than the body it is of goes on behind it: see \`skinSlack\` in skinScatter.ts. */
    if (MODEL_SKIN) {
      shadeNdl = 1.0;
      float turned = clamp((${SKIN_TURNS_FROM.toFixed(3)} - surfaceNdl) / ${SKIN_TURNS_OVER.toFixed(3)}, 0.0, 1.0);
      shadeTolerance += ${SKIN_THICK.toFixed(3)} * turned * turned;
    }
    /* A card of hair has the normals of a head and lies as it likes. */
    vec3 shadeFaces = MODEL_HAIR ? vec3(0.0) : normalize(vNormal) * (backFace ? -1.0 : 1.0);
    float sunShade = shadowFactor(shadeNdl, shadeTolerance, shadeFaces);
    /* What the sun keeps through any glass on its way here: see sunGlassLookup. */
    vec3 sunGlass = sunGlassTint(max(surfaceNdl, 0.0));
#else
    float sunShade = 1.0;
    vec3 sunGlass = vec3(1.0);
#endif
    vec3 sunColor = uDirectionalColor * sunGlass;
    /* What a page holds is not added again: see modelBaked. A metal keeps the ambient its rough reflection stands on. */
    if (pageHolds(1)) sunColor = vec3(0.0);
    /*
     * **How much sky this vertex can see, applied to the sun and to nothing else.**
     *
     * It multiplies sunShade rather than direct because the two are the same kind of quantity --
     * occlusion of the one directional source -- and because direct is not the only thing that
     * reads it: the sun's specular lobe below multiplies by sunShade on its own, so scaling
     * direct alone would leave an enclosed face with no sunlight and a sun highlight anyway.
     *
     * **Ambient is deliberately untouched, and that is the defect this lane exists to fix.** The
     * only per-vertex channel that reached shading before was colors, and the shader reads
     * albedo = vColor before lit = albedo * (ambient + sun), so a sky factor carried in the
     * vertex colour scales both terms: an enclosed face is darkened once for having no sky and
     * again for the ambient it should still have received. A consumer hitting this raised their
     * own floor constant to 0.45 to compensate and measured what it cost -- 55% of a chunk's
     * vertices sat between 0.10 and 0.20 -- which is contrast they could not get back.
     *
     * 1.0 for every mesh that carries no channel, so this is a multiply by one on every scene
     * that shipped before it.
     */
    sunShade *= vSkyDirect;
    /* And what stands up in a relief, between the sun and where the eye landed: relief.ts. */
    if (SURFACE_RELIEF) sunShade *= reliefSunShade(uDirectionalDir);
    /*
     * And the sun gone from a surface turned from it, whatever its map says. See \`surfaceNdl\`.
     * Its own factor rather than folded into sunShade, which the emissive share reads as the sun's
     * shadow: a lamp's pane turned from the moon is not in shadow, it is only unlit.
     */
    float sunFacing = smoothstep(0.0, 0.02, surfaceNdl);
    float direct = ndl * sunShade * sunFacing;
    /* Glass: the sun on the far side of a pane lights it through the glass. See glassGlow. */
    if (seesBehind) glassGlow += sunColor * max(-surfaceNdl, 0.0) * sunShade;

    /*
     * Hemispheric: sky above, ground below, mixed by which way the surface looks. An
     * upward face takes the sky colour, a downward face the ground's, and a wall the
     * average — which is what makes a floor and a ceiling in the same room read as
     * different materials rather than the same one at different brightness.
     */
    vec3 ambient = mix(uAmbientGround, uAmbient, n.y * 0.5 + 0.5);
#if ENVIRONMENT_PROBE
    /*
     * The room's diffuse light, read from the probe array.
     *
     * **It replaces the hemispheric term where a grid exists, rather than lifting it.** What stood
     * here until 2026-08-25 was a mix toward \`textureLod(uEnvironment, n, maxLod - 3)\`, guarded
     * by a \`max\` so a *partial* probe could not darken a subject: a box-filtered level three
     * below the coarsest is a sample of the room rather than an integral over it, and a plain mix
     * toward one rendered a night courtyard black. What stood here after that was nine
     * spherical-harmonic coefficients, which is the integral and needed a readback to produce.
     *
     * This is the same integral again, convolved into a level of the array at bake time and read
     * with a fetch. **The clamp went with the fit that needed it**: a second-order projection can
     * go slightly negative where the environment is strongly directional, and a cosine convolution
     * of a non-negative environment cannot.
     *
     * \`uProbeGridAmbient\` is 0 when a caller declined the diffuse half, and the whole expression
     * is multiplied away there — so a scene that passed \`irradiance: false\` keeps the gradient it
     * set, which is the guarantee that option was added to give.
     */
    vec3 irradiance = gridIrradiance(n, vWorldPos);
    irradiance = mix(irradiance, ambient, probeGridOutside(surfaceN, vWorldPos));
    ambient = mix(ambient, irradiance, uProbeGridAmbient * uEnvironmentEnabled);
#endif
    /* A draw's own ambient, where one is set, in place of the frame's: \`setAmbientSH\`. */
    if (uAmbientSH[6].w > 0.5) ambient = ambientHarmonics(n);
    /* Less of it where a layered material's mesh occlusion darkens the ambient light: layered.ts. */
    if (LAYERED && layered()) ambient *= layeredAmbient();
    if (pageHolds(4)) ambient *= metal;
    /*
     * A metal keeps its ambient and loses its direct diffuse.
     *
     * **Written as one term because the honest two cancel.** The spelling this stands for is
     * albedo * (1 - metal) * (ambient + D * direct) + metal * albedo * ambient: a metal's reduced
     * diffuse, plus the ambient floor that stops a rough one going black once its diffuse is gone
     * and its reflection is scaled by (1 - roughness). Their two ambient contributions are
     * (1 - metal) * ambient and metal * ambient, which sum to ambient exactly, so all of it
     * reduces to this line.
     *
     * At metal 0 that is one multiply by 1.0 away from the expression it replaces, which is the
     * smallest change available in a shader with a documented history of shared subexpressions
     * rounding differently when their neighbours move. See the night-emissive term.
     */
    /*
     * A model answers the sun itself, and is shadowed as it says (models.ts). The standard line
     * stands as it was, so a pipeline with no model compiles to exactly the arithmetic before.
     */
    vec3 sunModelSpecular = vec3(0.0);
    if (modelled) {
      modelLight(uDirectionalDir, 0.0, 0.0);
      float sunModelFacing = modelledBehind ? 1.0 : sunFacing;
      lit = modelAmbient(ambient) + sunColor * mDiffuse * modelShade(sunShade) * sunModelFacing;
      sunModelSpecular = modelSunSpecular() * sunColor * sunShade * sunModelFacing;
    } else {
      lit = albedo * (ambient + sunColor * direct * (1.0 - metal));
    }
    /* A baked page's light, beside the sky's and the sun's: nothing but where a material has one. */
    lit += modelBaked(n, albedo, metal);
    if (WEATHER) lit += weatherGlint(sunColor * sunShade);

    /*
     * A sun highlight, for the few surfaces that ask for one.
     *
     * Blinn-Phong against the dominant source, which at night is the moon — so a polished
     * prop catches whatever is in the sky rather than only the day. It takes the same
     * sunShade the diffuse term takes, because a highlight that survives a shadow is
     * the clearest possible tell that lighting is faked.
     *
     * vSpecular is zero for every mesh that did not supply the attribute — the vast
     * majority — so for the rest of the world this is one multiply by a constant zero.
     */
    vec3 halfway = normalize(uDirectionalDir + normalize(uCameraPos - vWorldPos));
    /*
     * A metal's highlight takes its own colour; a dielectric's takes the light's.
     *
     * That is the single most visible thing metalness does, and it is why gold under a white lamp
     * reads as gold rather than as beige plastic with a white dot on it. vSpecular is this
     * engine's dielectric reflectance — a look control rather than an F0, as specularLobe's own
     * header says at length — so the mix runs from it to the albedo rather than from 0.04.
     *
     * mix(x, y, 0) is exactly x, so at metal 0 this is vec3(vSpecular) and the line below is the
     * one it replaces with the scalar broadened to three components.
     */
    vec3 specColor = mix(vec3(surfaceSpecular), albedo, metal);
    /*
     * **A metal's highlight goes white at a grazing angle, and that is most of what reads as
     * polished.**
     *
     * Schlick says reflectance climbs to 1 at the edge whatever the material is, so a red metal
     * shows a red highlight face-on and a *white* one along every panel edge. Without this the
     * highlight is albedo-tinted at every angle, and a dark red suit gets a dark red highlight
     * that reads as matte paint however smooth the map says it is. The environment term below has
     * carried its own Fresnel since it was written; the direct term never had one.
     *
     * Scaled by metal, so at metal 0 this is mix(specColor, white, 0) — specColor exactly, and the
     * dielectric case is the expression it replaces. A dielectric's F0 is already so low that the
     * engine's vSpecular look control stands in for the whole term, which is the reading
     * specularLobe's header argues for at length.
     */
    float sunVoH = max(dot(normalize(uCameraPos - vWorldPos), halfway), 0.0);
    vec3 sunSpec = highlightTint(specColor, sunVoH, metal);
    /*
     * **Held back until after the environment blend, because that blend is a mix and would
     * otherwise erase this.**
     *
     * The reflection below is written as \`mix(lit, environment, w)\`, so everything already in
     * \`lit\` is scaled by \`1 - w\`. On a metal \`w\` reaches 1, and a highlight added here is
     * multiplied by zero: the surface with the *most* reason to show a specular streak is the one
     * guaranteed not to. That is the single most visible difference between a bought PBR model
     * here and the same model in its own reference render, where every panel edge carries a white
     * streak brighter than the paint under it.
     *
     * The lamps have always added their highlight after this block; the sun was the odd one out,
     * and only because the block moved beneath it. Both are specular reflections of a source, and
     * a reflection of the room cannot subtract one.
     *
     * Zero for the whole world that carries no specular attribute and no metalness, exactly as
     * before: \`sunSpec\` is \`vec3(vSpecular)\` at metal 0 and \`vSpecular\` defaults to 0.
     */
    /* GGX's own where the surface asks (\`physicalSpecular\`): the sun is a point, so nothing widens it. */
    float sunNdh = max(dot(n, halfway), 0.0);
    float sunLobe = physicalSpecular()
      ? physicalLobe(sunNdh, ndl, dot(n, normalize(uCameraPos - vWorldPos)), surfaceRoughness, 0.0, 1.0)
      : specularLobe(sunNdh, surfaceRoughness) * lobeShare(ndl, surfaceRoughness);
    vec3 sunHighlight = sunColor * sunLobe * sunSpec * sunShade * sunFacing;
    if (modelled) sunHighlight = sunModelSpecular;
    /*
     * The dielectric's share goes in here, where it has always gone, so the environment blend
     * below dims it by exactly the reflectance it always dimmed it by. The metal's share is added
     * after that blend instead — see the line that does it for why the two cannot be one.
     */
    lit += sunHighlight * (1.0 - metal);

    /*
     * Procedural grain on the surfaces that asked for it, so a face is not one flat colour.
     *
     * This is what "texture" means in an engine that has none: the variation is computed
     * from world position rather than sampled, so it costs no upload, no memory and no
     * sampler, and it cannot be seen to tile. Grain is the half of a realistic material
     * that the colours alone cannot supply — a mineral surface is not uniform, and at
     * these sizes the eye reads
     * uniformity as plastic before it reads anything else.
     *
     * World-space rather than object-space, so the grain sits still in the world while a
     * prop turns through it — which is how a solid looks, and what stops the pattern
     * reading as something painted on and rotating with the object.
     *
     * Inside the branch on purpose. It is pure ALU with no texture fetch, so a
     * non-uniform branch is safe here (AGENTS.md, 2026-08-07 — that rule is about
     * implicit derivatives, which this has none of), and almost nothing in the world
     * carries a grain attribute at all.
     *
     * The amount is what the surface itself declared, and the third answer to a question
     * that was guessed twice. Gating on vSpecular meant "this is stone" only while stone
     * was the only shiny thing in the world, so an imported car came out sanded. Weighting
     * by vRoughness was closer and still a proxy: painted plaster is rough and has no
     * grain, polished granite is smooth and has plenty, so a painted tower at roughness 0.55
     * took 55% grain and read as marble. The two properties are independent and no weighting
     * between them can be right. uGrain remains as the pass-level scale over whatever the
     * geometry said, for an imported model that declares nothing.
     */
    if (vGrain > 0.0 && uGrain > 0.0) {
      float grainMix = mix(
        grain(vWorldPos * GRAIN_SCALE),
        grain(vWorldPos * GRAIN_COARSE_SCALE),
        GRAIN_COARSE_MIX
      );
      lit *= mix(1.0, mix(GRAIN_FLOOR, GRAIN_CEIL, grainMix), uGrain * vGrain);
    }

    /*
     * Environment reflection, Fresnel weighted.
     *
     * The sky and ground colours the ambient term already carries, sampled along the mirror
     * direction rather than the normal, so the reflection swings across a curved panel as the
     * eye moves instead of sitting still on it. That movement is most of what reads as gloss.
     *
     * Fresnel because every dielectric reflects far more at a grazing angle than head on:
     * about four percent facing the eye and nearly all of it at the edge, which is the bright
     * rim along a wing and the reason a windscreen turns into a mirror from the side. Scaled
     * by smoothness, since a rough surface scatters the same energy into no image at all.
     *
     * **Two sources, and which one is used is the caller's decision rather than a guess.** With a
     * reflection probe baked, the mirror direction samples the room itself and a car body carries
     * the panels above it and the walls around it. Without one, it samples the sky and ground
     * colours the ambient term already holds: an approximation, stated as one, with no scene in
     * it, which restores the tonal range a mirror surface has and cannot show anything.
     */
    /*
     * **Or an ORM map, because a metal is nothing but its reflection.**
     *
     * This read uReflectivity alone, which is a per-pass control a consumer sets from the
     * container's own scalar — and that scalar is 0 for exactly the materials that carry their
     * metalness in a map, because a per-texel value cannot be expressed as a per-draw one. So the
     * whole block was skipped for a fully metallic surface and max(uReflectivity, metal) inside it
     * was never reached. A chromed subject came out near black with a baked probe sitting unread.
     *
     * **Gated on the ORM flag rather than on metal, and that is required rather than tidy.** The
     * block takes fwidth of the mirror direction, and a derivative may only be taken under uniform
     * control flow. The flag is a uniform; metal is a texture fetch, so branching on it would
     * put that derivative in non-uniform control flow and WGSL refuses the module outright. See
     * AGENTS.md, 2026-08-07. The per-texel decision still happens, one line down, in the amount.
     *
     * With the flag at 0 this is uReflectivity > 0.0 exactly, so nothing that binds no map takes a
     * branch it did not take before.
     */
    /* A model reflects its environment whatever the pass asked of the standard model: see
       modelReflectance. Hair takes none: modelReflects. On the switches alone, so the derivatives
       below stay in uniform flow. */
    /* And one that shows a mirror, or holds water, reflects whatever was asked of it. */
    float polish = uEnvironmentDials.y;
    if (SURFACE_RELIEF) polish = reliefPolish(polish);
    if (WEATHER) polish = weatherPolish(polish);
    if ((uEnvironmentDials.y > 0.0 || uMaterialFlags.y != 0 || modelled || mirrored() || reliefWaters() || weatherWaters()) && modelReflects()) {
      vec3 toEye = normalize(uCameraPos - vWorldPos);
      vec3 mirrored = reflect(-toEye, modelled ? modelReflectNormal(n) : n);
      vec3 environment = mix(uAmbientGround, uAmbient, mirrored.y * 0.5 + 0.5);
      if (WEATHER) environment = weatherSky(environment, mirrored);
#if ENVIRONMENT_PROBE
      /*
       * Rougher surfaces read a blurrier level, which is what separates satin from lacquer, and
       * **no level sharper than this pixel can resolve**, which is what stops a lacquered panel
       * sparkling.
       *
       * Roughness alone answers only half the question. It says how blurred the *material* makes a
       * reflection; it says nothing about how much of the cubemap lands inside one pixel. Where a
       * panel creases or a shut line runs, the mirror direction swings a long way between
       * neighbouring fragments, so at 0.025 for lacquered paint each of them reads a texel far from
       * its neighbour's at the sharpest level there is. A street of lit windows then lands in some
       * pixels and not the ones beside them: single bright dots tracing every crease, every gap and
       * every silhouette, worst on dark paint at night, and gone the moment you move close enough
       * for that curvature to span several pixels. **That is a sampling rate, not the model.**
       *
       * Two consumers reported it and it reproduces in demo/nightStreet.ts. It also looks exactly
       * like anti-aliasing being off, and is not: multisampling resolves *coverage*, so it cannot
       * touch a value that varies too fast inside one triangle.
       *
       * The footprint is fwidth of the mirror direction, turned into texels through the face size
       * the chain implies: a face spans a right angle, so texels per radian is that size over π/2.
       * The blurrier of the two levels wins. Nothing else about the term moves, deliberately —
       * widening the *material's* roughness from the same derivative was tried and measured worse,
       * because it also dims the reflection at exactly the creases it was meant to settle.
       *
       * Derivatives are well defined here: uReflectivity is a uniform, so this branch is uniform
       * for every fragment in the draw. See AGENTS.md, 2026-08-07, for the case where it is not.
       */
      /*
       * **Combined in roughness, not floored on a level — repaired 2026-08-25.**
       *
       * This turned the footprint into texels and took the blurrier of that level and the
       * material's. Against the **box-filtered capture** that was right: a level was a smaller
       * picture. Against the **GGX-prefiltered cube** a level is a *lobe convolved at roughness
       * level/maxLod*, so the same floor stopped saying "sample more coarsely" and started saying
       * "this surface is rough". Measured on a 512 probe with panels swinging about 0.03 rad a
       * pixel: level 3.3, which under the new chain is an enforced **roughness 0.37 on every metal
       * whatever its map says**. Reported from a consumer as metals reading opaque.
       *
       * So the footprint is the roughness whose lobe is as wide as the pixel, combined in
       * quadrature — independent angular spreads add that way. A GGX lobe at roughness r has a
       * characteristic half-angle of about r squared, so a footprint of \`swing\` radians is a
       * roughness of \`sqrt(swing)\`.
       *
       * **Halved, because \`fwidth\` is an upper bound rather than the footprint.** It is
       * \`abs(dFdx) + abs(dFdy)\`, a sum of both screen derivatives rather than the radius of the
       * pixel's cone, and those derivatives are *coarse* on nearly every GPU: one pair per 2x2
       * quad. Together they over-state the cone by about two, and this squares back into a
       * roughness, so a half here is a quarter of the solid angle.
       *
       * **The reason this shape was refused before is gone.** The comment it replaces recorded
       * that widening the material's roughness "was tried and measured worse, because it also dims
       * the reflection at exactly the creases it was meant to settle" — true under the old weight,
       * where \`reflectAmount\` carried a \`1 - roughness\` factor. \`envSpecularEnergy\` removed
       * that: a metal's weight is exactly 1.0 at every roughness, so widening no longer dims.
       *
       * **It widens only the level this picks.** \`surfaceRoughness\` is untouched, because it also
       * feeds the environment BRDF and the sun's own lobe, and a crease should not grow a wider
       * *direct* highlight for spanning few pixels.
       *
       * **What it costs**: a surface still loses its mirror where it is genuinely under-sampled,
       * which is the sparkle protection doing its job. **What would make it wrong** is a chain
       * whose levels are not roughness — the capture's own box chain is exactly that.
       */
      /*
       * **The map's edge, not \`exp2(uEnvironmentMaxLod)\`.** Those were one number while the
       * environment was a cube whose chain ran to a single texel a face. The chain now stops one
       * level below the cosine convolution, so the top level is 4 while the map is 256 across, and
       * the old expression would say sixteen — which reads as every metal being under-sampled and
       * forced to a roughness its material does not have.
       */
      float faceTexels = uEnvironmentEdge;
      float swingRad = max(length(fwidth(mirrored)), 1e-6);
      /*
       * **Two chains, two ways to pick a level, chosen by \`uEnvironmentPrefiltered\`.**
       *
       * A *box* level is a smaller picture of the room, so the footprint belongs as a floor on the
       * level: read coarsely enough that a pixel covers about a texel, and lose detail, nothing
       * else. A *prefiltered* level is the room convolved at roughness level/maxLod, so the same
       * floor stops saying "sample more coarsely" and starts saying "this surface is rough" —
       * measured on a 512 probe with panels swinging 0.03 rad a pixel, an enforced roughness of
       * 0.37 on every metal whatever its map says.
       *
       * So for the lobe chain the footprint is expressed as the roughness whose lobe is as wide as
       * the pixel and combined in quadrature, independent angular spreads adding that way: a GGX
       * lobe at roughness r has a characteristic half-angle of about r squared, so a footprint of
       * \`swing\` radians is a roughness of \`sqrt(swing)\`. Halved, because \`fwidth\` is
       * \`abs(dFdx) + abs(dFdy)\` over *coarse* derivatives — one pair per 2x2 quad — so it
       * over-states the pixel's cone by about two, and this squares back into a roughness.
       *
       * **What it costs** is both expressions evaluated and one selected, which is a handful of
       * multiply-adds against a uniform. **What would make it wrong** is a third kind of chain.
       */
      float boxLod = max(surfaceRoughness * uEnvironmentMaxLod, log2(max(swingRad * faceTexels * 0.6366, 1.0)));
      float footprintRough = 0.5 * sqrt(min(swingRad, 1.0));
      float lobeRough = min(1.0, sqrt(surfaceRoughness * surfaceRoughness + footprintRough * footprintRough));
      float envLod = clamp(
        mix(boxLod, lobeRough * uEnvironmentMaxLod, uEnvironmentDials.x),
        0.0,
        uEnvironmentMaxLod
      );
      vec3 room = gridRadiance(mirrored, envLod, vWorldPos);
      /*
       * **The room wins outright where there is one, and it must.**
       *
       * This was briefly written as \`max(environment, room)\`, to stop a dim probe leaving a metal
       * darker than the world around it. It does stop that, and it destroys the reflection doing
       * it: the hemispheric term is a two-colour gradient with no image in it whatsoever, and a
       * world's declared ambient is brighter than most of what a probe actually holds — so the max
       * returns the *gradient* over nearly the whole sphere and a mirror shows a smooth wash. That
       * is the same flat, matte surface this was trying to fix, arrived at from the other side.
       *
       * A floor is right for irradiance, where only the level matters, and wrong for a mirror,
       * where the level is the least of what is being carried. Brightness belongs to
       * \`uEnvironmentGain\`, which scales what the surface reflects and keeps its image.
       */
      environment = mix(environment, room, uEnvironmentEnabled);
#endif
      /*
       * Whatever the surface ends up reflecting, at the brightness the caller asked for — **and
       * weighted by metalness, which is the only case the gain was ever an answer to.**
       *
       * A metal has no diffuse and no ambient behind its reflection: what it reflects is all it
       * is, so when the probe under-reports the room the surface has no other way to be lit. A
       * dielectric is in no such position. Its reflection sits on top of a diffuse term that is
       * already carrying the world's light, and scaling it lifts a surface that was correct —
       * measured on a car painted black, which came out washed grey with a milky haze over every
       * panel, because \`fresnel * uReflectivity * (1 - roughness)\` reaches most of the way to 1 at
       * a grazing angle and three times the room is what landed there.
       *
       * \`mix(1, gain, 0)\` is exactly 1, so a dielectric is arithmetically untouched however the
       * caller sets this.
       */
      environment *= mix(1.0, uEnvironmentDials.z, metal);
      /*
       * **And brought to the light where the surface stands**, metal or not: a probe is captured
       * at one place and seen from many, so a rough surface standing in light twice what the probe
       * saw takes twice its reflection, and a mirror keeps the capture as it is. The weight is the
       * caller's, the place's indirect light over the probe's average; mixed in by roughness, with
       * the smoothstep written out because GLSL leaves one over an empty range undefined. 0, the
       * weight less one, is exactly the reflection there was.
       */
      if (uEnvironmentMixing.x != 0.0) {
        float span = max(uEnvironmentMixing.z - uEnvironmentMixing.y, 1e-4);
        float rough = clamp((surfaceRoughness - uEnvironmentMixing.y) / span, 0.0, 1.0);
        environment *= 1.0 + uEnvironmentMixing.x * rough * rough * (3.0 - 2.0 * rough);
      }
      float facing = 1.0 - max(dot(n, toEye), 0.0);
      /*
       * **A metal's Fresnel base is close to its albedo, not a dielectric's four percent.** Schlick
       * with a fixed 0.04 is right for glass, plastic and paint and badly wrong for chrome: left
       * there, a smooth metal seen head-on takes a four percent reflection and reads as dark paint.
       *
       * And a metal is nothing but its reflection, so it raises the amount as well as the base —
       * uReflectivity is a per-pass control and a metal texel cannot be left mirroring nothing
       * because the pass it happens to be drawn in did not ask for reflections.
       *
       * Both collapse at metal 0: mix(0.04, 1.0, 0) is 0.04, and max(uReflectivity, 0) is
       * uReflectivity because both renderers clamp that uniform non-negative on upload.
       */
      float f0 = mix(0.04, 1.0, metal);
      float fresnel = mix(f0, 1.0, facing * facing * facing * facing * facing);
      /*
       * **A rough metal is still a metal, and \`1 - roughness\` said otherwise.**
       *
       * The thinning belongs to the dielectric term, where it stands for a polish that scatters
       * its reflection away into no image at all. A metal has no diffuse to fall back on: this is
       * its entire response to light, and scaling it by \`1 - roughness\` throws away 40% of
       * everything a surface at roughness 0.4 shows and replaces it with \`albedo * ambient\`,
       * which is a dark constant. That is the "reads dark, reads like paint" report, arithmetically.
       *
       * It is also double counting. The chain the sample comes from *is* the roughness — a rougher
       * surface reads a blurrier level a few lines above — so dimming it as well charges twice for
       * one property. A GGX prefilter loses some energy with roughness and it is nothing like this
       * steep; that belongs with the prefilter, when there is one.
       *
       * **Identical at metal 0**: \`max(uReflectivity * (1 - r), 0)\` is \`uReflectivity * (1 - r)\`,
       * which is what the old \`max(uReflectivity, metal) * (1 - r)\` came to, and both renderers
       * clamp that uniform non-negative on upload.
       */
      float reflectAmount = max(polish * (1.0 - surfaceRoughness), metal);
      /*
       * **With a prefiltered environment, how much a surface returns is an integral rather than a
       * curve somebody chose**, and this is where the comment above said the thinning should go
       * once a prefilter existed.
       *
       * \`envBrdfApprox\` is the split-sum's second half: the convolution decides *what* is
       * reflected at a roughness and this decides *how much*. It contains the angular dependence,
       * so it replaces \`fresnel\` as well as \`1 - roughness\` — keeping the separate Fresnel
       * factor would apply it twice.
       *
       * **Gated on \`uEnvironmentEnabled\`, and the gate is an argument rather than a way of
       * protecting a pixel count.** The split sum approximates an integral over a *prefiltered*
       * environment. With no probe, \`environment\` is the two-colour sky-and-ground gradient,
       * which was never integrated over anything and has no chain behind it, so applying a term
       * that assumes one would assert an integral that does not exist. Every scene without a probe
       * therefore keeps exactly the arithmetic it had.
       *
       * **That last clause used to read "which is every published scene", and it was wrong.**
       * \`nightStreet\` bakes at 128 and \`showroom\` at 256, so two of the seven take this
       * branch. They move no pixels — measured, 0 of 921,600 on each of the seven — but only
       * because neither binds an ORM map, so both are dielectrics at \`f0\` 0.04 where this term
       * is worth hundredths of a level. A claim about a gate is worth checking against the
       * scenes rather than remembering, which is what \`docs/README.md\` says about every claim
       * of this shape.
       *
       * **Measured rather than assumed, and it moved less than expected.** On the roughness ladder
       * the whole change is at most 0.2 of 255, because a rough surface reads the coarsest levels
       * of the chain and those are dark in a room with one bright wall. The term is nonetheless
       * the right one: it is where a bright loaded environment will show, and it stops a fully
       * rough dielectric reflecting exactly nothing, which \`1 - roughness\` asserted and which is
       * false of every real surface.
       */
      float ndv = 1.0 - facing;
      /*
       * **\`envSpecularEnergy\` and not \`f0 * dfg.x + dfg.y\`, and the difference is a metal
       * looking like paint.** The bare split sum integrates one scattering event and drops every
       * ray that bounces twice inside the microsurface, so it returns \`1 - 0.55 * roughness\` for
       * a surface at \`f0\` 1 — asserting that a perfect mirror absorbs over half the light once it
       * is roughened. Reported from a consumer whose subject is forced fully metallic: measured
       * losses of 22% at roughness 0.4, 33% at 0.6 and 44% at 0.8 against the term this replaced.
       *
       * The compensation returns it, and at \`f0\` 1 it returns *exactly* 1.0 at every roughness —
       * which is the old \`fresnel * reflectAmount\` weight for a metal, to the bit. So this is a
       * repair rather than a second look decision, and the arithmetic is in \`lobes.ts\`.
       */
      /*
       * **Compiled out where there is no probe, and that is worth 4,762 gzipped bytes.**
       *
       * With \`ENVIRONMENT_PROBE\` off, \`prefiltered\` was a literal 0 and \`mix\` returned the
       * left-hand side outright — so the fit, the compensation and the clamp were computed, and
       * shipped, to be multiplied by nothing in eight of the sixteen permutations. \`ARCHITECTURE.md\`
       * §1 is why that is not a rounding error: a permutation is larger than deflate's 32 KB window,
       * so sixteen near-identical copies do not dedupe and every consumer downloads all of them.
       *
       * Measured on \`core-only\`, gzipped: **529,889 ungated, 525,127 gated**, against a floor of
       * 524,402 before any of this. So the energy compensation costs **725 bytes** rather than the
       * 5,487 it costs computed unconditionally — and the gate pays for more than it: \`dfg\` moved
       * inside it too, so eight permutations stopped carrying \`envBrdfApprox\` as well, which they
       * had been doing since the split sum landed. The picture is identical to the bit either way.
       *
       * The prediction written here first was 2,708. It was wrong, and it is replaced by the
       * measurement rather than kept beside it.
       *
       * **What would make this wrong** is a second consumer of \`dfg\` outside this branch — a
       * clearcoat lobe wanting the same fit. It would then belong above the \`#if\` again, and the
       * bytes would be buying something.
       */
#if ENVIRONMENT_PROBE
      vec2 dfg = envBrdfApprox(ndv, surfaceRoughness);
      float integrated = clamp(envSpecularEnergy(f0, dfg) * max(polish, metal), 0.0, 1.0);
      /*
       * **The split sum only where a prefiltered chain is what is being sampled.** It is the
       * correct share of a *prefiltered* environment; over a box chain it asserts an integral that
       * was never performed, and it flattens the Fresnel sweep that reads as gloss — measured, the
       * grazing-to-head-on ratio falls from about 15 to 1 down to 5 to 1 at roughness 0.5, which
       * was reported twice as a metal going opaque. With the prefilter off this is exactly the
       * expression the engine carried before the lighting track.
       */
      float weight = mix(
        clamp(fresnel * reflectAmount, 0.0, 1.0),
        integrated,
        uEnvironmentEnabled * uEnvironmentDials.x
      );
#else
      float weight = clamp(fresnel * reflectAmount, 0.0, 1.0);
#endif
      /* A mirror's picture in the environment's place, by its share: planarMirror.ts. */
      float mirrorShare = 0.0;
      if (SURFACE_MIRROR) mirrorShare = mirrorOver(environment, weight, n, ndv, surfaceRoughness, metal);
      if (modelled) weight = modelReflectance(weight);
      if (modelled) environment = modelEnvironment(environment);
      lit = mix(
        lit,
        environment * mix(vec3(1.0), albedo, metal),
        weight
      );
      reflectedTint = mix(vec3(1.0), albedo, metal) * weight;
      reflectedProbe = environment * reflectedTint;
      reflectedRoughness = surfaceRoughness;
      if (modelled) {
        /* A coat and a sheen lie on top of all of that: finish.ts. */
        lit += modelOver(ambient, sunColor * (sunShade * sunFacing));
        modelReflected(reflectedProbe, reflectedTint, reflectedRoughness);
      }
      /* What a mirror shows, the frame's own reflections have nothing to add to. */
      if (SURFACE_MIRROR) {
        reflectedProbe *= 1.0 - mirrorShare;
        reflectedTint *= 1.0 - mirrorShare;
      }
    }
    /* The reflection pass's surface half leaves here, before the lamps: reflectionSurface.ts. */
    if (REFLECTION_SURFACE) {
      reflectionSurfaceOut(reflectedProbe, reflectedTint, reflectedRoughness, ormOcclusion,
        reflectionAir());
      return;
    }
    /*
     * The sun's highlight, on top of whatever the surface reflects rather than underneath it —
     * **and only by as much as the surface is metal.**
     *
     * The metal half is the fix: the blend above reaches 1 on a metal, so a highlight added before
     * it was multiplied by zero and the surface with the most reason to show a specular streak was
     * the one guaranteed not to.
     *
     * The \`(1 - metal)\` half above is the part that must not move. A dielectric's blend weight is
     * \`fresnel * uReflectivity * (1 - roughness)\`, which on polished paint or glass reaches most
     * of the way to 1 at a grazing angle — and adding the highlight after the blend rather than
     * into it takes a lobe that was correctly dimmed by the surface's own reflectance and puts it
     * back at full strength. On a near-black glass lens carrying \`specular\` 1 that is a white
     * blob where there was none. So the dielectric keeps the arithmetic it has always had, exactly:
     * at metal 0 the line below adds nothing and the line above is the original expression.
     */
    lit += sunHighlight * metal;

    /*
     * Self-illuminated geometry. Additive and gated on the night factor, so it is
     * exactly invisible by day and costs two ALU ops.
     *
     * Dimmed in shadow, but only partly, and the fraction is the whole argument. Strictly,
     * emission is light leaving a surface and an occluder between that surface and the sun
     * has no business touching it — which is what this used to do, adding the full term
     * after the shadow. The result is that a shadow crossing the terrace darkens the deck
     * and leaves every inlaid band at full brightness, so the bands stop belonging to the
     * floor they are cut into. It gets reported as the shadow passing *under* the inlaid
     * markings, as though it could not be cast over them at all.
     *
     * That is a real break in the picture, and the physical reading is not much
     * of a defence, because none of these surfaces is a pure emitter: a lit inlay is worked
     * stone with light coming *through* it, and the stone around the light is in shadow like
     * everything else. So the shadow takes a share and leaves the rest. At 0.55 a band in
     * shade is visibly in shade and still visibly lit, which is what it is.
     */
    /*
     * Deferred to *after* the point lights, so their shadows can reach it. Addition
     * commutes; the order is only about what is known by then.
     */
    float lightShade = 1.0;

    /*
     * **The lamps' light twice: once as it arrives, once as their shadows leave it.**
     *
     * Every point light's contribution used to go straight into \`lit\`. It is accumulated here
     * instead, in two sums that differ only by the shadow term, so that after the loop there is
     * a single number per channel saying how much of the lamps' light survived — and *that* is
     * the thing the resolve below can average across a pair of pixels without touching albedo,
     * a highlight, or anything else the frame has in it.
     *
     * **The two sums are not an approximation.** \`lampOpen\` multiplied by
     * \`lampShadowed / lampOpen\` is \`lampShadowed\`, per channel, whatever mixture of lamps
     * and shadows produced it. With the resolve switched off this is arithmetically the line it
     * replaces; a lamp that is shadowed and a lamp beside it that is not keep their own shares.
     *
     * **What it costs** is two vector adds per light and six floats of live state. **What would
     * make it wrong** is a term wanting to sit between the lamps and \`lit\` — a per-light
     * tone map, say — because these two are summed before anything can get between them.
     */
    vec3 lampOpen = vec3(0.0);
    vec3 lampShadowed = vec3(0.0);
    /* \`DRIFT_LIGHT\` is off until a consumer gives the renderer a DriftLight volume, and the device
       compiles the volume's reads away with it. */
    float driftShare = 0.0;
    if (DRIFT_LIGHT) {
      driftShare = driftLightShare(vWorldPos);
    }

    /*
     * Which froxel this fragment is in.
     *
     * Derived in view space rather than from \`gl_FragCoord\`, for the reason \`uView\`'s own
     * comment gives: the two backends disagree about which way a framebuffer's y runs, and a tile
     * row taken from a window coordinate would be mirrored on one of them.
     *
     * The arithmetic is \`sliceOfViewDepth\` and \`tileOf\` from \`clusteredLights.ts\`, in the
     * same order and with the same clamps, because a fragment reading a froxel the binner filled
     * differently is a fragment lit by somebody else's lights.
     */
    /* Every lamp and area light, left out of a program drawing a frame none of them reaches: lean.ts. */
    if (LAMPS) {
      /*
       * **Only in a build that clusters, and there only in a frame that does.** \`CLUSTERED_LIGHTS\` is
       * the profile's \`clusteredLights\`, a pipeline constant the device compiles this whole arm away
       * on: the view transform, two logarithms and the froxel fetch below ran on every lit pixel of
       * every scene, clustered or not, and the arm's records held their registers through the loop.
       */
      int clusterBaseTexel = 0;
      int clusterLights = 0;
      bool clusteredArm = false;
      if (CLUSTERED_LIGHTS) {
        if (uClustered != 0) {
          vec3 clusterView = (uView * vec4(vWorldPos, 1.0)).xyz;
          float clusterDepth = -clusterView.z;
          float clusterHalfH = max(clusterDepth, 1e-4) * uClusterFrustum.z;
          float clusterHalfW = clusterHalfH * uClusterFrustum.w;
          int clusterTileX = clamp(
            int(floor((clusterView.x / clusterHalfW + 1.0) * 0.5 * float(CLUSTER_X))), 0, CLUSTER_X - 1);
          int clusterTileY = clamp(
            int(floor((clusterView.y / clusterHalfH + 1.0) * 0.5 * float(CLUSTER_Y))), 0, CLUSTER_Y - 1);
          int clusterSlice = 0;
          if (clusterDepth > uClusterFrustum.x) {
            clusterSlice = clamp(
              int(floor(log(clusterDepth / uClusterFrustum.x)
                / log(uClusterFrustum.y / uClusterFrustum.x) * float(CLUSTER_Z))),
              0, CLUSTER_Z - 1);
          }
          clusterBaseTexel = LIGHT_REGION_TEXELS
            + (clusterTileX + clusterTileY * CLUSTER_X + clusterSlice * CLUSTER_X * CLUSTER_Y)
              * CLUSTER_TEXELS;
          clusterLights = int(clusterTexel(clusterBaseTexel).x);
          clusteredArm = true;
        }
      }

      /* The fixture atlas's size, asked once: its cookie band and its profile rows are found from it. */
      vec2 fixtureSize = vec2(textureSize(uFixtureAtlas, 0));
      /*
       * Whether any light can carry a measured profile or a cookie, decided once rather than per
       * light. \`LIGHT_FIXTURES\` is off until a consumer loads one, and the device compiles the
       * fixture lookups away with it, which they hold their registers for in every scene otherwise.
       */
      bool fixtureProfiles = false;
      bool fixtureShapes = false;
      if (LIGHT_FIXTURES) {
        fixtureProfiles = uFixtureShape.x > 1.0;
        fixtureShapes = uFixtureShape.y > 1.0 || uFixtureShape.z > 0.0;
      }

      // Point lights. Inverse-square-ish falloff clipped to a finite radius, so a
      // light can be culled without a visible seam.
      uvec4 packedIndices = uvec4(0u);
#if POINT_SHADOWS
            lampFace = bentFace();
#else
      vec3 lampLit = vec3(0.0);
#endif
      for (int slot = 0; slot < LIGHT_LOOP_MAX; slot++) {
        /*
         * **The two arms differ in where a light's numbers come from and in nothing else.**
         *
         * Everything below reads \`lightPos\`, \`lightColor\`, \`lightRadius\`,
         * \`lightSourceRadius\`, \`lightWeight\` and \`shadowSlot\`, so the clustered path is a
         * different *source* for the same six values rather than a second copy of the shading. That
         * is what makes the zero-pixel gate between the two arms mean something: if the body were
         * duplicated, the gate would only be comparing two transcriptions.
         */
        int i;
        vec3 lightPos;
        float lightRadius;
        vec3 lightColor;
        float lightSourceRadius;
        float lightWeight;
        int shadowSlot;
        vec3 lightDir;
        vec2 lightCone;
        float iesProfile;
        vec3 iesAxis;
        float cookie;
        /* The light's lighting channels, a mask: 1 unless it names others. See \`uLightIesAxis\`. */
        float lightChannels = 1.0;
        /* The light's own falloff exponent, or 0 for the frame's falloff. See \`uLightCone\`. */
        float lightExponent = 0.0;
        /* A clustered rectangle's barn doors: their cosine and length, none at 0. See \`areaBarnDoors\`. */
        vec2 areaDoors = vec2(0.0);
        /*
         * **A rectangle in the froxel table** — one past the fixed arm's \`maxAreaLights\` — which
         * its record says with a negative radius, its reach negated. Its fields come out of the
         * fixture texels: sidedness, the right axis, the half extents and the up axis.
         */
        bool clusteredArea = false;
        float areaTwoSided = 0.0;
        if (clusteredArm) {
        if (slot >= clusterLights) break;
        /* A material lit by its first lamps leaves the loop there: \`SurfaceMaterial.lampLimit\`. */
        if (uCutout.z > 0.5 && float(slot) >= uCutout.z) break;
        /*
         * Eight indices to a texel, two to a channel, read once for the eight. Selected with compares
         * rather than by indexing the vector, because a dynamic component index is legal in GLSL ES
         * 3.00 and is one more thing for a translator to disagree about on the one path that has no
         * fallback beneath it.
         */
        if ((slot & 7) == 0) packedIndices = clusterTexel(clusterBaseTexel + 1 + (slot >> 3));
        int component = (slot & 7) >> 1;
        uint pair = component == 0
          ? packedIndices.x
          : component == 1 ? packedIndices.y : component == 2 ? packedIndices.z : packedIndices.w;
        i = int((slot & 1) == 0 ? pair & 0xffffu : pair >> 16u);
        int record = i * LIGHT_TEXELS;
        uvec4 rec0 = clusterTexel(record);
        lightPos = vec3(
          uintBitsToFloat(rec0.x), uintBitsToFloat(rec0.y), uintBitsToFloat(rec0.z));
        lightRadius = uintBitsToFloat(rec0.w);
        if (LAMP_KINDS) {
          clusteredArea = lightRadius < 0.0;
        }
        lightRadius = abs(lightRadius);
        /*
         * **Out of reach is decided on the first texel, before the rest of the record is read.**
         * A froxel holds every light whose sphere touches its box, so most of the lights a fragment
         * walks never reach it, and each one used to cost all five texels before the falloff below
         * said so. Both falloffs are zero at and past the radius, so this skips only lights the
         * \`continue\` after the falloff would have skipped anyway: 17.5 ms of a 4K main pass with
         * 320 lamps was 12.3 with this and the profile guard below, byte for byte the same picture.
         */
        if (length(lightPos - vWorldPos) >= lightRadius) continue;
        /*
         * **The second texel, and for a plain point light the last one.** The emitter size and the
         * weight are two halves in one word, which is how nine numbers fit in two texels;
         * \`unpackHalf2x16\` widens them exactly, and the fixed arm reads the same two values rounded
         * the same way, so the arms stay one picture. See \`packSizeAndWeight\`.
         */
        uvec4 rec1 = clusterTexel(record + 1);
        lightColor = vec3(
          uintBitsToFloat(rec1.x), uintBitsToFloat(rec1.y), uintBitsToFloat(rec1.z));
        vec2 sizeAndWeight = unpackHalf2x16(rec1.w);
        lightSourceRadius = abs(sizeAndWeight.x);
        lightWeight = sizeAndWeight.y;
        /*
         * **The fixture, read only for a light that has one.** What a plain light's record holds in
         * the last four texels is exactly these values, so a light carrying no shadow slot, cone,
         * profile, cookie, channels or falloff of its own shades the same whether they are read or assumed, and at heavy overlap
         * reading them was a third of the pass. A branch on a value from a texture around
         * \`texelFetch\` is not the 2026-08-07 case: an integer fetch takes no derivative.
         *
         * **Inside a branch on \`uClustered\` first**, which is 2 only in a frame where some light
         * carries a fixture. The test on each light's flag is a branch on a value read from a
         * texture, which a compiler may run both sides of, and it cost 1.3 ms of a 4K pass whose 320
         * lamps were all plain; a uniform branch costs nothing, so such a frame never reaches it.
         */
        shadowSlot = -1;
        lightDir = vec3(0.0);
        lightCone = vec2(-1.0, -2.0);
        iesProfile = -1.0;
        iesAxis = vec3(0.0);
        cookie = -1.0;
        if (LAMP_KINDS) {
          if (uClustered == 2) {
            if ((rec1.w & LIGHT_FIXTURE_FLAG) != 0u) {
              uvec4 rec2 = clusterTexel(record + 2);
              uvec4 rec3 = clusterTexel(record + 3);
              uvec4 rec4 = clusterTexel(record + 4);
              uvec4 rec5 = clusterTexel(record + 5);
              shadowSlot = clusteredArea ? -1 : int(uintBitsToFloat(rec2.x));
              areaTwoSided = mod(uintBitsToFloat(rec2.x), 2.0);
              lightDir = vec3(
                uintBitsToFloat(rec2.y), uintBitsToFloat(rec2.z), uintBitsToFloat(rec2.w));
              lightCone = vec2(uintBitsToFloat(rec3.x), uintBitsToFloat(rec3.y));
              iesProfile = uintBitsToFloat(rec3.z);
              cookie = uintBitsToFloat(rec3.w);
              /* The photometric azimuth. See LIGHT_RECORD in clusteredLights.ts for why it costs a
                 texel rather than being derived from the direction. */
              iesAxis = vec3(
                uintBitsToFloat(rec4.x), uintBitsToFloat(rec4.y), uintBitsToFloat(rec4.z));
              lightChannels = uintBitsToFloat(rec4.w);
              lightExponent = uintBitsToFloat(rec5.x);
              areaDoors = vec2(uintBitsToFloat(rec5.y), uintBitsToFloat(rec5.z));
            }
          }
        }
        } else {
        i = slot;
        if (i >= uLightCount || i >= MAX_LIGHTS) break;
        if (uCutout.z > 0.5 && float(i) >= uCutout.z) break;
        lightPos = uLightPos[i];
        lightRadius = uLightRadius[i];
        lightColor = uLightColor[i];
        lightSourceRadius = uLightSourceRadius[i];
        lightWeight = uLightWeight[i];
        shadowSlot = -1;
        lightDir = vec3(0.0);
        lightCone = vec2(-1.0, -2.0);
        iesProfile = -1.0;
        iesAxis = vec3(0.0);
        cookie = -1.0;
        if (LAMP_KINDS) {
          shadowSlot = i;
          lightDir = uLightDir[i];
          lightCone = uLightCone[i].xy;
          lightExponent = uLightCone[i].z;
          iesProfile = uLightIesProfile[i];
          iesAxis = uLightIesAxis[i].xyz;
          lightChannels = uLightIesAxis[i].w;
          cookie = uLightCookie[i];
        }
        }
        /*
         * **A light shades a surface only where their channels meet**: the light's mask against the
         * material's. Both default to channel 1, so a scene naming none takes every light as before
         * — and **zero reads as that default on both sides**, so a pass that never writes the lane
         * loses no light: an unwritten uniform is zero, and zero here would be every lamp switched
         * off. A branch on a value read from a texture in the clustered arm, as the reach test above
         * is, and it skips only what the light would add; no derivative is taken past it.
         */
        int litChannels = int(lightChannels);
        if ((litChannels & BAKED_LIGHT) != 0 && pageHolds(8)) continue;
        litChannels &= 255;
        int surfaceChannels = int(uCutout.w);
        if (((litChannels == 0 ? 1 : litChannels) & (surfaceChannels == 0 ? 1 : surfaceChannels)) == 0) {
          continue;
        }
        /*
         * **A clustered rectangle is shaded here and goes no further**: by the fixed loop's own body
         * (\`areaLight.ts\`), unshadowed — its occlusion is the fixed arm's, which is why the first
         * \`maxAreaLights\` stay there — and windowed to nothing at its reach, as a lamp is, so the
         * froxel it is binned into has no edge in the picture.
         */
        if (LAMP_KINDS) {
          if (clusteredArea) {
            vec3 seenCentre = lightPos;
            vec2 seenHalf = lightCone;
            if (!areaBarnDoors(seenCentre, lightDir, iesAxis, seenHalf, areaDoors)) continue;
            float areaForm = areaSignedForm(n, seenCentre, lightDir, iesAxis, seenHalf);
            float areaWindow = clamp(1.0 - pow(length(lightPos - vWorldPos) / max(lightRadius, 1e-4), 4.0), 0.0, 1.0);
            areaForm = mix(max(0.0, areaForm), abs(areaForm), areaTwoSided);
            if (areaForm > 0.0) {
              areaLightAdd(
                seenCentre, lightDir, iesAxis, seenHalf, lightColor * (areaWindow * areaWindow), areaForm,
                1.0, vec3(1.0), n, albedo, metal, specColor, surfaceRoughness, modelled,
                lampOpen, lampShadowed
              );
            }
            continue;
          }
        }
        /* A DriftLight field's own light carries a negative weight, and is shaded exactly only for the
           share of this pixel the field does not stand in for. See \`driftLight.ts\`. */
        if (lightWeight < 0.0) lightWeight = -lightWeight * (1.0 - driftShare);
        /*
         * **The cone, and a point light's is one that admits every direction.**
         *
         * \`lightCone\` is the cosine of the inner angle then of the outer, and a light that declared
         * no cone carries -1 and -2 — so the dot product, which is at least -1 for every direction
         * on the sphere, is always at or past the upper edge and the term is exactly 1. Not
         * approximately: \`smoothstep\` returns its upper bound outright once the argument reaches
         * it, with no arithmetic in between, which is what makes every scene with no spot light
         * bit-identical to the build before spot lights existed.
         *
         * **Not written as a branch on whether the light is a spot.** In the clustered arm that
         * would be a branch on a value read from a texture, which is not provably uniform control
         * flow, and the shadow fetches below sit inside this same loop — the 2026-08-07 rule is
         * about exactly that. Two multiply-adds are cheaper than the flattening a compiler would do
         * anyway.
         *
         * **What it costs** is that the edge is a smoothstep in the cosine rather than in the angle,
         * so the falloff is very slightly biased toward the outer edge. **What would make it wrong**
         * is a cone narrow enough for that bias to be visible, which is a few degrees, and at that
         * width the shadow map's resolution is the larger problem.
         */
        vec3 toLight = lightPos - vWorldPos;
        float dist = length(toLight);
        /* The direction the light travels, which is what a cone is measured against. */
        float coneFalloff = 1.0;
        if (LAMP_KINDS) {
          coneFalloff =
            smoothstep(lightCone.y, lightCone.x, dot(-toLight / max(dist, 1e-4), lightDir));
        }
        /*
         * Two ways for a lamp to fade, and the difference is a look rather than a detail.
         *
         * The default shapes the falloff to the radius: it reaches zero exactly at the edge, so
         * a light can be culled with no seam, and it stays gentle near the source. That is the
         * right behaviour for a world of large soft sources and it is what every world here is
         * authored against.
         *
         * Inverse-square is what a physically-based renderer does, and it is *violent* close
         * in: at a tenth of a metre it is a hundred times the value at one metre, so a lamp
         * mounted a few centimetres under a ceiling floods it and the panel around it reads as
         * lit rather than as a dark plate with a bright strip in it. Windowed by the radius the
         * same way three.js windows its own, so the light still ends where it says it does.
         */
        float falloff;
        /*
         * **A light may name its own falloff, and then it is the usual one for a light without
         * inverse-square falloff**: \`(1 - (d/R)^2)^n\` with no distance term, so a fill authored to
         * light a whole hall across a hundred metres does, where the inverse square would have it
         * gone a few metres out. Zero is the frame's own rule below, which every light was before.
         */
        if (lightExponent > 0.0) {
          float reach = dist / max(lightRadius, 1e-4);
          falloff = pow(clamp(1.0 - reach * reach, 0.0, 1.0), lightExponent);
        } else if ((uLightFalloff & 1) == 1) {
          float window = clamp(1.0 - pow(dist / max(lightRadius, 1e-4), 4.0), 0.0, 1.0);
          falloff = window * window / max(dist * dist, 0.01);
        } else {
          falloff = clamp(1.0 - dist / lightRadius, 0.0, 1.0);
        }
        if (falloff <= 0.0) continue;
        float ndl = max(dot(n, toLight / max(dist, 1e-4)), 0.0);
        /*
         * **A lamp behind a pane is not skipped when the surface is glass**: it lights the pane through
         * the glass, shaped and shadowed like any lamp, and is added to glassGlow once its shape is
         * known below. For everything else a lamp behind the surface is skipped here, as always.
         */
        float backNdl = seesBehind ? max(-dot(n, toLight / max(dist, 1e-4)), 0.0) : 0.0;
        /* A model that sees light from behind keeps the lamps behind the surface. See models.ts. */
        if (ndl <= 0.0 && backNdl <= 0.0 && !modelledBehind) continue;
        lampsLit++;

        /* How present this light's shadow is. See \`POINT_SHADOW_MIN_WEIGHT\`. */
        float shadowWeight = clamp(falloff * 2.0, 0.0, 1.0);
#if POINT_SHADOWS
        /*
         * A little off the surface, so that its own edges are not in its way; how steep it stands to the lamp is \`lampPlane\`'s. It was up to six
         * centimetres and five more for each metre of the way, and what stood nearer than that to a floor under a lamp had no shadow on it.
         *
         * Toward a lamp behind a thin surface, which is in the map itself: away from it, the surface
         * would stand in its own shadow. A pane is in no map, so glass keeps the usual side.
         */
        vec3 receiverPoint = vWorldPos + (thin > 0.0 && ndl <= 0.0 ? -n : n) * LAMP_OFFSET;
        /* A card of hair turned from the lamp still has its light, so its shadow is looked for where it is: a little nearer the
           lamp, past the cards beside it, and not the offset's quarter of a metre round the head. */
        if (MODEL_HAIR) {
          if (ndl <= 0.0) receiverPoint = vWorldPos + toLight / max(dist, 1e-4) * HAIR_OFFSET;
        }

        /*
         * uPointShadowWeight is how present the cubemap is, and it is the difference
         * between a shadow arriving and a shadow appearing. A pool slot changing hands
         * throws its image away, so the map behind a light can go from absent to complete
         * between two frames; sampling it at full strength the frame it lands is a shadow
         * switching on under a lamp that never moved. It ramps instead.
         */
        float occl = 1.0;
        /*
         * One lookup, where there were ten unrolled else-if arms.
         *
         * GLSL ES cannot index a sampler array with a non-constant expression, so twelve cubemaps
         * meant twelve declared samplers and a chain comparing this light against each slot's
         * owner. One array texture makes the map a *layer* — an ordinary integer — so the light
         * indexes the arrays directly and the chain is a compare against -1.
         */
        /*
         * **Indexed by the shadow slot, not by the light.** Clustering lifts how many lights shade a
         * fragment and not how many shadow maps exist — the pool is a memory budget — so a clustered
         * light either holds one of these slots or casts none, and \`-1\` says which. \`clamp\` keeps
         * the read in range for a light with no slot, whose \`layer\` is then forced negative anyway;
         * indexing a uniform array with -1 is undefined and would be a picture rather than an error.
         *
         * **And in range at the other end, which a shrunken budget is what made reachable.** A
         * clustered light carries its slot in the froxel record rather than in \`i\`, so a build with
         * \`maxLights\` below \`MAX_LIGHTS_PER_CLUSTER\` can be handed a slot past the end of these
         * arrays — undefined again, and again as a picture. Past the end is treated as *no shadow*
         * rather than clamped onto the last slot: a light wearing another light's occlusion is a
         * wrong picture, where a light that occludes nothing is the engine's own stated trade
         * everywhere else it runs out of room.
         */
        int shadowRead = clamp(shadowSlot, 0, MAX_LIGHTS - 1);
        int layer = shadowSlot >= 0 && shadowSlot < MAX_LIGHTS ? uPointShadowLayer[shadowRead] : -1;
        /* What the panes between this receiver and the lamp let through, per map: lampGlass.ts. */
        vec3 staticGlass = vec3(1.0);
        vec3 liveGlass = vec3(1.0);
        if (layer >= 0 && shadowWeight > POINT_SHADOW_MIN_WEIGHT) {
          staticGlass = pointGlassTint(
            float(layer),
            receiverPoint - uPointShadowProjection[shadowRead].xyz,
            uPointShadowProjection[shadowRead].w,
            uPointShadowNear[shadowRead],
            uPointShadowSize[shadowRead]
          );
          occl = mix(
            1.0,
            pointShadow(
              uPointShadows,
              float(layer),
              /*
               * **From where the map was baked, not from where the light is.** The two are apart
               * by up to \`pointShadowRebakeDistance\` for anything that wanders, and both things
               * this asks the picture move with that gap: the distance it compares against the
               * stored one, and which texel the single-tap blocker search lands in. See
               * \`uPointShadowOrigin\`.
               */
              receiverPoint - uPointShadowProjection[shadowRead].xyz,
              uPointShadowProjection[shadowRead].w,
              uPointShadowNear[shadowRead],
              uPointShadowSize[shadowRead]
            ),
            uPointShadowWeight[shadowRead]
          );
        }

        // A live map contains movers only. Multiplication composes their occlusion
        // with the immutable world map, while the weight makes ownership changes a
        // crossfade rather than switching a whole character shadow in one frame.
        float liveOccl = 1.0;
        float liveWeight = 0.0;
        int liveLayer =
          shadowSlot >= 0 && shadowSlot < MAX_LIGHTS ? uLivePointShadowLayer[shadowRead] : -1;
        if (liveLayer >= 0 && shadowWeight > POINT_SHADOW_MIN_WEIGHT) {
          liveOccl = pointShadow(
            uPointShadows,
            float(liveLayer),
            /* Its own bake origin, for the reason the static layer above gives. */
            receiverPoint - uLivePointShadowProjection[shadowRead].xyz,
            uLivePointShadowProjection[shadowRead].w,
            uLivePointShadowNear[shadowRead],
            uLivePointShadowSize[shadowRead]
          );
          liveWeight = uLivePointShadowWeight[shadowRead];
          liveGlass = pointGlassTint(
            float(liveLayer),
            receiverPoint - uLivePointShadowProjection[shadowRead].xyz,
            uLivePointShadowProjection[shadowRead].w,
            uLivePointShadowNear[shadowRead],
            uLivePointShadowSize[shadowRead]
          );
        }
        occl *= mix(1.0, liveOccl, liveWeight);
        /* How much of a shadow this lamp has at all. */
        float lampMapped = max(layer >= 0 ? uPointShadowWeight[shadowRead] : 0.0, liveWeight);
        /* Each map's glass faded in by that map's presence, as its occlusion is. */
        vec3 lampGlass = mix(vec3(1.0), staticGlass, uPointShadowWeight[shadowRead]) * mix(vec3(1.0), liveGlass, liveWeight);
#else
        float occl = 1.0;
        vec3 lampGlass = vec3(1.0);
        float lampMapped = 0.0;
#endif

        // Blend occlusion out as the light fades, so a shadow can never be more
        // present than the light casting it — and slot changes at the edge of
        // range become invisible rather than a pop.
        float shaded = mix(1.0, occl, shadowWeight);
        /* And what stands up in a relief, between the lamp and where the eye landed: relief.ts. */
        if (SURFACE_RELIEF) shaded *= reliefLampShade(toLight / max(dist, 1e-4));
        /*
         * **A lamp with no shadow map lights a fold, a collar and a mouth from inside**, and a scene has more lamps than maps. What
         * the material's own occlusion says of a place is used for it: a point that sees so much of the half sphere sees it round its
         * normal, and a lamp beside that opening fades out (micro shadowing, after Brinck and Maximov 2016). A place that is half
         * open has three quarters of a lamp straight above it and a third of one that grazes it. The fade is wide on purpose: half as wide it was the
         * formula as published, and the texels of an occlusion picture stood out in it as stripes. As the map comes, it goes. What it gives up: a place that is closed on one side only is
         * taken for one closed all round, a fold that a pose makes is in no picture, and where a surface has no occlusion of its own nothing is known, which is 1 here.
         */
        bool isClosed = ormOcclusion < 1.0;
        if (MODEL_HAIR) isClosed = false;
        if (isClosed) {
          float open = clamp(ormOcclusion * ormOcclusion + 0.5 * abs(dot(n, toLight)) / max(dist, 1e-4), 0.0, 1.0);
          shaded *= mix(open, 1.0, lampMapped);
        }
        /*
         * The cone multiplies the distance falloff rather than replacing it, which is what makes a
         * spot a point light with a direction rather than a second kind of light. It is exactly 1
         * for a light that declared no cone, so this line is arithmetically the one it replaces.
         */
        /*
         * **What a real fixture throws, rather than what a cone approximates.**
         *
         * An IES profile is a measured intensity by angle from the fixture's axis, so this is the
         * same angle the cone is measured at, read out of one row of the atlas. A light with no
         * profile carries a negative index and takes 1, which is the multiplicative identity and
         * costs a fetch nobody can avoid — see below.
         *
         * **The fetch is unconditional and \`textureLod\`, both deliberately.** This loop is not
         * provably uniform control flow: in the clustered arm the light index comes out of a
         * texture. A branch on the profile index would therefore be a non-uniform branch around a
         * sample, which is what the 2026-08-07 rule forbids and what lets a compiler flatten the
         * loop and cost every arm. So the row is clamped to a valid one, the sample always happens,
         * and the result is selected afterwards with a \`mix\` on a compare — which is arithmetic
         * rather than control flow.
         *
         * **And skipped outright where nothing loaded a profile**, behind \`uFixtureShape.x\`, which is
         * one while the atlas holds only its row of ones. A uniform is provably uniform control
         * flow, so this branch is not the one the rule forbids. It was paid on every scene until a
         * 4K frame of 320 lamps and no shadows measured it at 0.7 ms of the main pass, rising to
         * 2.3 ms with the lamps overlapping, which is the scene this note used to say would make
         * the fetch wrong. Every light then reads 1, which is what \`step(0.0, iesProfile)\` gave
         * each of them anyway.
         */
        float iesRow = max(iesProfile, 0.0);
        /* The direction the fixture throws toward this fragment, which both angles are measured on. */
        vec3 iesRay = -toLight / max(dist, 1e-4);
        /* The angle from the fixture's axis, as a fraction of the 0-to-180 arc every row spans. */
        float iesU = 0.0;
        if (fixtureProfiles) {
          float iesAngle = acos(clamp(dot(iesRay, lightDir), -1.0, 1.0));
          /* Clamped to the row's first and last texel centres, which is what the edge clamp of a
             texture exactly one row wide gave; the atlas can be wider now, with cookies beside it. */
          iesU = clamp(iesAngle / PI_IES * IES_WIDTH, 0.5, IES_WIDTH - 0.5) / fixtureSize.x;
        }
        /*
         * **The azimuth about the fixture's own axis**, behind a branch on a uniform so a scene whose
         * profiles are all axially symmetric pays none of this arithmetic. A \`uniform float\` is
         * provably uniform control flow — no wavefront can diverge on it — so this is not the
         * 2026-08-07 case, which is about a branch a compiler *cannot* prove uniform.
         *
         * The reference is orthogonalised against the aim rather than assumed perpendicular to it,
         * so a caller may hand the fixture's own forward; one parallel to the aim leaves nothing to
         * project and stays on the first plane rather than producing a NaN.
         */
        float iesTurns = 0.0;
        vec3 cookieTint = vec3(1.0);
        /*
         * **The fixture's own frame, built once and shared by the azimuth and the cookie**, because
         * both are asking the same question about a fixture — which way is up — and both read
         * \`uLightIesAxis\` to answer it. Behind a branch on two uniforms, so a scene using neither
         * builds no frame at all.
         */
        if (fixtureShapes) {
          vec3 iesRef = iesAxis - lightDir * dot(iesAxis, lightDir);
          float iesRefLen = length(iesRef);
          if (iesRefLen > 1e-5) {
            iesRef /= iesRefLen;
            vec3 iesBinormal = cross(lightDir, iesRef);
            if (uFixtureShape.y > 1.0) {
              /* \`atan\` answers -PI..PI and \`fract\` of a negative wraps forward, so this is 0..1
                 across the whole turn without a branch on the sign. */
              iesTurns = fract(atan(dot(iesRay, iesBinormal), dot(iesRay, iesRef)) / TAU_IES);
            }
            if (uFixtureShape.z > 0.0) {
              /*
               * **A perspective projection onto the plane one unit down the aim**, which is what a
               * fixture actually throws: the mask grows with distance rather than being pasted on
               * at a fixed size.
               *
               * Scaled by the *outer cone's* tangent so a cookie fills whatever cone it is given —
               * a mask drawn once works in a narrow spot and a wide one. A light with no cone
               * carries a cosine of -2 and the \`max\` below turns that into zero rather than a NaN;
               * such a light also carries no cookie, so the result is discarded either way.
               */
              float cookieAlong = max(dot(iesRay, lightDir), 1e-4);
              float cosOuter = lightCone.y;
              float tanOuter = sqrt(max(1.0 - cosOuter * cosOuter, 0.0)) / max(cosOuter, 1e-3);
              vec2 fromAxis =
                vec2(dot(iesRay, iesRef), dot(iesRay, iesBinormal)) / cookieAlong;
              vec2 cookieUv = fromAxis / max(tanOuter, 1e-3) * 0.5 + 0.5;
              /*
               * Clamped inside the tile rather than wrapped: past the cone edge the cone term is
               * already zero, so what matters is only that the sample cannot reach the neighbouring
               * cookie — which a bilinear fetch at a seam otherwise does.
               */
              float cookieTile = max(cookie, 0.0);
              vec2 cookieAt = vec2(
                (cookieTile + clamp(cookieUv.x, COOKIE_INSET, 1.0 - COOKIE_INSET)) * COOKIE_SPAN
                  / fixtureSize.x,
                clamp(cookieUv.y, COOKIE_INSET, 1.0 - COOKIE_INSET) * COOKIE_SPAN / fixtureSize.y);
              /* Unconditional and \`textureLod\`, and selected with a \`mix\` afterwards: the light
                 loop is not provably uniform control flow — the clustered arm reads its index from a
                 texture — so a branch on the *light's* cookie index around a sample is what the
                 2026-08-07 rule forbids. */
              vec3 cookieSample = textureLod(uFixtureAtlas, cookieAt, 0.0).rgb;
              cookieTint = mix(vec3(1.0), cookieSample, step(0.0, cookie));
            }
          }
        }
        /*
         * **One fetch, and the atlas's own linear filter does the blend between planes.**
         *
         * A profile occupies \`planes + 1\` rows with the last repeating the first, so a fractional
         * row inside a profile is exactly the blend wanted and the wrap from the last plane back to
         * the first is a blend into that repeat rather than a bleed into the next profile. The
         * version this replaced took two explicit fetches and a \`mix\`, and cost **18,315 gzipped
         * bytes on \`core-only\`** across the sixteen fragment permutations.
         */
        float photometric = 1.0;
        if (fixtureProfiles) {
          float iesBase = iesRow * (uFixtureShape.y + 1.0);
          /* The profiles are the atlas's bottom rows, below any cookies. */
          float iesTop = fixtureSize.y - uFixtureShape.x;
          float iesV = (iesTop + iesBase + iesTurns * uFixtureShape.y + 0.5) / fixtureSize.y;
          float iesGain = textureLod(uFixtureAtlas, vec2(iesU, iesV), 0.0).r;
          photometric = mix(1.0, iesGain, step(0.0, iesProfile));
        }

        /* A light's own exponent already is its whole curve; the frame's smooth rule squares its own. */
        float shape =
          (lightExponent > 0.0 || (uLightFalloff & 1) == 1 ? falloff : falloff * falloff) *
          coneFalloff *
          photometric;
        if (seesBehind) glassGlow += lightColor * backNdl * shape * lightWeight * shaded * lampGlass;
        if (ndl <= 0.0 && !modelledBehind) continue;
        /*
         * The cookie tints rather than scales, because a mask may be coloured — a stained window is
         * the case that makes the difference — and a greyscale one is exactly a scale. Applied to
         * the light's colour rather than to \`shape\`, which is a scalar and could not carry it.
         */
        lightColor *= cookieTint;
        /*
         * A model's answer to this lamp, held back and shadowed exactly as the standard terms below
         * are — the shadowed sum through \`modelShade\`, which is where skin's penumbra reddens.
         */
        if (modelled) {
          modelLight(toLight / max(dist, 1e-4), lightSourceRadius, dist);
          if (MODEL_HAIR) hairUnder();
          vec3 lampModelLight = lightColor * shape * lightWeight;
          lampOpen += (mDiffuse + mSpecular) * lampModelLight;
#if POINT_SHADOWS
          lampShadowed += (mDiffuse * modelShade(shaded) + mSpecular * shaded) * lampModelLight * lampGlass;
          lightShade = min(lightShade, mix(1.0, shaded, lightWeight));
#endif
          continue;
        }
        /*
         * **A metal has no diffuse term, and this lamp kept giving it one.**
         *
         * The sun's diffuse has been multiplied by \`(1 - metal)\` since metalness arrived. The lamps'
         * never was, and it is added *after* the environment blend, so it could not even be dimmed
         * by the reflection standing in front of it: every point light in a scene laid a full
         * Lambertian wash over a surface that physically reflects none of it, on top of everything
         * else the surface showed.
         *
         * **That wash is what a metal looked like.** A broad, soft, view-independent term is the
         * definition of matte, and in a room lit by its own fixtures it is most of the pixel — which
         * is why a chromed subject read as painted plastic in a lamp-lit hall, a garage and a night
         * street alike, and why raising what it reflected by four times moved almost nothing. The
         * reflection was not missing; it was being drowned.
         *
         * The light is not lost. What a metal does with a lamp arrives through the highlight below,
         * which is already metal-aware, and through the room it mirrors, which is where a lamp's
         * energy belongs on a metal.
         *
         * This was written once before and taken back out, because removing it alone made a metal
         * darker with nothing to replace what it lost. What replaces it is \`uEnvironmentGain\`: a
         * consumer whose rooms are darker than the surfaces standing in them can raise what those
         * surfaces reflect, rather than lighting a metal in a way metals are not lit.
         *
         * At metal 0 this is one multiply by 1.0 away from the expression it replaces.
         */
        /*
         * Held back from \`lit\` until the loop is over, so the shadow can be resolved across a
         * pair of pixels first. See the block below the loop; nothing else about this term moved.
         */
#if POINT_SHADOWS
        vec3 lampDiffuse = albedo * lightColor * ndl * shape * lightWeight * (1.0 - metal);
        lampOpen += lampDiffuse;
        lampShadowed += lampDiffuse * shaded * lampGlass;
#else
        lampLit += lightColor * (ndl * shape * lightWeight);
#endif

        /*
         * A lamp reflected in a polished surface, which point lights could not do at all.
         *
         * The specular term used to answer only to the dominant directional source, so a world
         * with no sun in it had no highlights in it either. That is fine outdoors and wrong
         * everywhere else: a waxed floor under a strip light reflects the *strip*, and it is
         * most of what tells you the floor is polished rather than merely pale. An interior lit
         * entirely by its own fixtures had no way to say so.
         *
         * Gated on vSpecular, which almost nothing carries, so the rest of the world pays one
         * compare per light. Shares the sun's exponent and the same shadow and weight terms, so
         * a highlight cannot outlive the light casting it or survive a light fading out.
         */
        /*
         * The metal half is there because vSpecular defaults to 0 and every mesh meshBuilder builds
         * takes that default, so a metal gated on the attribute alone would take no highlight from
         * any lamp in the scene. The condition is the old one exactly when metal is 0, so nothing
         * that binds no map takes a different branch than it took before.
         */
        if (surfaceSpecular > 0.0 || metal > 0.0) {
          vec3 toEyeLamp = normalize(uCameraPos - vWorldPos);
          vec3 lampHalfway = normalize(toLight / max(dist, 1e-4) + toEyeLamp);
          /* The same grazing whitening the sun's highlight takes, and zero at metal 0 for the look. */
          vec3 lampSpec = highlightTint(specColor, max(dot(toEyeLamp, lampHalfway), 0.0), metal);
          /* The look's lobe, or GGX's own where the surface asks for it: see \`physicalLobe\`. */
          float lampNdh = max(dot(n, lampHalfway), 0.0);
          float lampLobe = physicalSpecular()
            ? physicalLobe(lampNdh, ndl, dot(n, toEyeLamp), surfaceRoughness, lightSourceRadius, dist)
            : sphereLobe(lampNdh, surfaceRoughness, lightSourceRadius, dist) *
              lobeShare(ndl, surfaceRoughness);
          /* Held back with the diffuse half, and shadowed by the same term it always was. */
          vec3 lampHighlight = lightColor * lampLobe * lampSpec * shape * lightWeight;
          lampOpen += lampHighlight;
#if POINT_SHADOWS
          lampShadowed += lampHighlight * shaded * lampGlass;
#endif
        }
        /*
         * The most any light in range shadows this point, for the emissive term below —
         * weighted, because this one is not a colour multiply and would otherwise ignore
         * the ramp entirely. A light arriving at zero brightness would still switch a
         * shadow onto the marked line it is arriving over, which is precisely the surface
         * it was first watched happening on.
         */
#if POINT_SHADOWS
        lightShade = min(lightShade, mix(1.0, shaded, lightWeight));
#endif
      }
#if !POINT_SHADOWS
      /*
       * **Where no lamp can cast there is one sum and not two**, and the surface's own colour goes into
       * it once and not once a lamp.
       */
      lampOpen += lampLit * albedo * (1.0 - metal);
      lampShadowed = lampOpen;
#endif

      /*
       * **Rectangular area lights: an exact diffuse integral and an approximate specular.**
       *
       * The diffuse half is the closed form of the cosine-weighted integral over a polygon, which is
       * what a linearly transformed cosine reduces to when its matrix is the identity — so this is
       * not an approximation of it, it *is* it. The specular half is a representative point handed to
       * \`sphereLobe\`, which widens a lobe by the source's subtended angle and renormalises its
       * energy; that is the approximate half, and it diverges from a fitted LTC at grazing angles
       * where the real lobe stretches along the view. Both are stated at their definitions.
       *
       * **A loop over a count rather than a permutation**, and the arithmetic is on record: thirty
       * lines of shared shader cost 6,215 gzipped bytes across the sixteen permutations this session
       * and fifty cost 10,517, while the fifth flag clustered lighting nearly took would have cost
       * 196,910. Compiled in unconditionally this is about a twentieth of what permuting it costs,
       * and a count of zero is what makes it free at runtime.
       *
       * **It occludes, as of 2026-08-28.** It used to not, and the note here said so: the pool is
       * octahedral and centred on a point, and a rectangle is not one. What settled it is that a
       * rectangle *does* have a point — its centre — and that the only thing separating an area
       * shadow from a point one is where the filter's width comes from. So the bake is a point
       * light's bake and the filter is an ellipse the size of the emitter; see \`areaShadow\` for
       * what that is exact about and what it approximates. Off unless a rectangle asks, because
       * every scene that already declared one was authored against a light that passed through
       * stone.
       */
      if (LAMP_KINDS) {
        for (int a = 0; a < MAX_AREA_LIGHTS; a++) {
          if (a >= uAreaLightCount) break;
          float areaSides = uAreaLightTwoSided[a];
          if (areaSides > 1.5) {
            if (pageHolds(8)) continue;
            areaSides -= 2.0;
          }
          vec3 centre = uAreaLightPos[a];
          vec3 right = uAreaLightRight[a];
          vec3 up = uAreaLightUp[a];
          vec2 halfSize = uAreaLightSize[a].xy;
          /*
           * **The part of the rectangle this fragment sees past its barn doors** (\`areaBarnDoors\`),
           * which its light and highlight come from. Its shadow keeps the whole rectangle's centre and
           * size below, because that is what its map was baked from.
           */
          vec3 seenCentre = centre;
          vec2 seenHalf = halfSize;
          if (!areaBarnDoors(seenCentre, right, up, seenHalf, uAreaLightSize[a].zw)) continue;

          /* The form factor and its sign, which is the sidedness: see \`areaSignedForm\`. */
          float signedForm = areaSignedForm(n, seenCentre, right, up, seenHalf);
          float form = mix(max(0.0, signedForm), abs(signedForm), areaSides);
          /* The form factor is linear in the normal, so the one seen from behind is its negation. */
          float backForm = seesBehind
            ? mix(max(0.0, -signedForm), abs(signedForm), areaSides)
            : 0.0;
          if (form <= 0.0 && backForm <= 0.0) continue;

          /*
           * **How much of the rectangle this fragment can actually see past whatever is in the way.**
           *
           * One octahedral layer baked from the rectangle's *centre*, filtered by an ellipse whose axes
           * are the rectangle's own — see \`areaShadow\`, which is where the emitter's shape enters.
           * Multiplies both halves below, because a surface in shadow is in shadow for its highlight
           * too: occluding only the diffuse term leaves a specular streak hanging in mid-air where the
           * caster is, which is the shape the water renderer's own notes call light passing through
           * stone.
           *
           * **Two layers, multiplied.** The static one holds the world and is baked once for a fixture
           * that does not move; the live one holds movers only and is refreshed every frame. Their
           * product is the composition, exactly as the point lights above compose theirs — a person
           * walking under a lit awning is in the live layer and the awning's posts are in the static
           * one, and neither map has to know about the other.
           *
           * **Not folded into \`lightShade\`**, which is what dims a self-lit surface when a lamp's
           * shadow crosses it. That term needs a per-light "is this light arriving" weight so a light
           * at zero brightness cannot switch a shadow onto a glowing inlay, and the point lights have
           * one in their own range ramp. An area light's \`form\` is an irradiance fraction rather than
           * a presence: it is 1 for a rectangle filling the sky and a few thousandths for a bright
           * panel across a room, so using it directly barely dims anything, and any threshold over it
           * is a constant nobody has measured. \`docs/IMPROVEMENTS.md\` carries the row.
           */
          float areaOccl = 1.0;
          vec3 areaGlass = vec3(1.0);
#if POINT_SHADOWS
          /* A little off the surface, as for a lamp; the centre is what the map was drawn from. */
          vec3 areaShadowFrom = (vWorldPos + n * LAMP_OFFSET) - centre;

          /*
           * \`-1\` is a rectangle with no image: one that declined to cast, one that named no range,
           * or one whose first bake has not landed yet. A layer index rather than a flag, for the
           * reason the point path's is one — GLSL ES cannot index a sampler array with a non-constant
           * expression, and a layer is an ordinary integer.
           */
          int areaLayer = uAreaShadowLayer[a];
          if (areaLayer >= 0) {
            areaOccl = mix(
              1.0,
              areaShadow(
                uPointShadows,
                float(areaLayer),
                areaShadowFrom,
                uAreaShadowFar[a],
                uAreaShadowNear[a],
                right,
                up,
                halfSize
              ),
              uAreaShadowWeight[a]
            );
            /* What the panes before the rectangle let through, faded in as its occlusion is. */
            areaGlass = mix(
              vec3(1.0),
              areaGlassTint(float(areaLayer), areaShadowFrom, uAreaShadowFar[a], uAreaShadowNear[a], right, up, halfSize),
              uAreaShadowWeight[a]
            );
          }
          int areaLiveLayer = uLiveAreaShadowLayer[a];
          if (areaLiveLayer >= 0) {
            areaOccl *= mix(
              1.0,
              areaShadow(
                uPointShadows,
                float(areaLiveLayer),
                areaShadowFrom,
                uLiveAreaShadowFar[a],
                uLiveAreaShadowNear[a],
                right,
                up,
                halfSize
              ),
              uLiveAreaShadowWeight[a]
            );
            areaGlass *= mix(
              vec3(1.0),
              areaGlassTint(
                float(areaLiveLayer),
                areaShadowFrom,
                uLiveAreaShadowFar[a],
                uLiveAreaShadowNear[a],
                right,
                up,
                halfSize
              ),
              uLiveAreaShadowWeight[a]
            );
          }
#endif

          glassGlow += uAreaLightColor[a] * backForm * areaOccl * areaGlass;
          if (form <= 0.0) continue;
          /* The diffuse, the model's answer or the lobe integrated over the rectangle: see areaLight.ts. */
          areaLightAdd(
            seenCentre, right, up, seenHalf, uAreaLightColor[a], form, areaOccl, areaGlass,
            n, albedo, metal, specColor, surfaceRoughness, modelled, lampOpen, lampShadowed
          );
        }
      }

      /*
       * **The other half of the shadow filter: the two pixels of a column pair, folded together.**
       *
       * \`pointShadow\` turns its twelve taps by half a golden angle on every other column, so a
       * pair of neighbouring pixels holds twenty-four places on the disk between them and neither
       * holds more than twelve. This is where the pair becomes one filter. \`dFdx\` of a value is
       * the difference across the pair, and half of it, signed by which of the two this pixel is,
       * is exactly the average of both — so each pixel ends up shaded by all twenty-four taps
       * while paying for twelve. It is the pairing \`ambientOcclusion.ts\` describes between its
       * rotation tile and its blur, at the smallest size that needs no second pass.
       *
       * **After both lamp loops rather than beside the taps, and that is why this block exists at
       * all.** A derivative is only defined where every pixel of the quad reaches it, and neither
       * loop above reaches anything uniformly: the point loop \`continue\`s on falloff and on
       * facing, and in the clustered arm its trip count is read from a froxel, so two neighbouring
       * pixels can be shading different lights with a froxel boundary drawn across the screen
       * where they stop agreeing. A \`dFdx\` in there is the 2026-08-07 rule's own case, and it
       * would also invite a compiler to flatten the loop. Measured, too: with the turn taken from
       * a per-fragment hash instead of the column, the same resolve made the penumbra *worse*
       * than no resolve at all — 3.14 against 3.00 — because the hardware here answers a coarse
       * derivative and the second row of a quad then borrows the first row's difference. The
       * column tile is what makes that borrowing correct, so the two halves are one mechanism.
       *
       * Both lamp kinds are in the sums, because a rectangle's shadow is filtered by the same
       * twelve taps and stippled the same way.
       *
       * **Clamped, and the clamp is a guard rather than tidying.** A fragment killed by the
       * cutout or the clip plane above leaves its lane without a value for its neighbour to
       * difference against, and GLSL ES says nothing about what comes back. What could reach the
       * frame is a shadow term outside 0..1 on the pixel beside a cutout hole, which the clamp
       * turns into a pixel that is merely fully lit or fully shadowed. **What would make this
       * wrong** is a consumer whose cutout edges are most of the frame — dense foliage drawn as
       * one alpha-tested sheet — where the honest answer is to resolve in a pass of its own,
       * against a shadow term written to a target.
       *
       * The floor under the divisor costs nothing and answers the case where no lamp reached this
       * pixel at all: both sums are zero there, so the ratio is zero and multiplying it back by
       * the floor adds nothing.
       */
      vec3 lampOpenFloor = max(lampOpen, vec3(1e-6));
      vec3 lampShade = lampShadowed / lampOpenFloor;
#if POINT_SHADOWS
      lampShade = clamp(
        lampShade - dFdx(lampShade) * (float(int(gl_FragCoord.x) & 1) - 0.5),
        0.0,
        1.0
      );
#endif
      lit += lampOpenFloor * lampShade;
    }
    /*
     * DriftLight: every fixed light past the frame's choice, summed and occluded, for the share of
     * this pixel the exact lights above no longer cover. Diffuse only, and so no metal term: see
     * \`driftLight.ts\`.
     */
    if (driftShare > 0.0) {
      if (seesBehind) {
        glassGlow += driftLightIrradiance(vWorldPos, -n) * (driftShare * uDriftLight.w);
      }
      /* The standard expression in its own order — albedo times the field, then the share — so a
         pipeline with no model rounds exactly as it did; a model is handed the light alone. */
      vec3 driftField = driftLightIrradiance(vWorldPos, n);
      lit += modelled
        ? modelIrradiance(driftField * (driftShare * uDriftLight.w))
        : albedo * driftField * (driftShare * uDriftLight.w) * (1.0 - metal);
    }

    /*
     * Self-illuminated geometry, dimmed where a lamp's shadow crosses it.
     *
     * Emission used to be added straight after the sun term and touched by nothing, so a
     * shadow could not land on a glowing surface at all — a character standing on the
     * terrace threw a shadow across the deck and the inlaid bands under it stayed at full
     * brightness, as though the shadow passed beneath them. Reported as the shadow going
     * *under* the inlaid markings rather than over them — and, narrowed down, as a fault
     * in the point lights' shadows specifically: a character's or a prop's, with the sun's
     * apparently unaffected.
     *
     * The sun is not affected because emission is gated on uNightFactor and so does not
     * exist by day, when the sun's shadow is the one being cast. At night the lamps are the
     * light and their occlusion is per-light inside the loop above, which the emissive term
     * never saw. Hence lightShade: the most any lamp in range shadows this point.
     *
     * Only a share of it, because none of these surfaces is a pure emitter — a lit inlay is
     * worked stone with light coming through it, and the stone is shadowed like everything
     * else. Taking all of it would darken a lamp head because something crossed in front of
     * it, which is a worse picture than the one being fixed.
     */
    /*
     * The sun and the moon shadow a glowing surface too.
     *
     * lightShade fixed this for lamps and stopped there, on the reasoning that
     * emission is gated on uNightFactor and so does not exist by day, when the sun's
     * shadow is the one being cast. That is true at noon and false at every hour that
     * matters: at dusk the bands are already lit and the sun is at its longest, and at
     * night the moon is the directional source and casts exactly the same way.
     *
     * So an emissive deck — emissive 0.55 — took a lamp post's shadow from a lamp and
     * not from the sky, and a post that threw a long shadow across the grass by day
     * threw none across the deck at night. Reported as self-shadowing that was present
     * under the sun and gone at night.
     *
     * Same share as the lamps get, and for the same reason: these surfaces are worked
     * stone with light coming through, not pure emitters, so taking all of it would
     * black out a lamp head because something crossed in front of it.
     */
    /*
     * What a surface emits is not always what it is made of.
     *
     * A negative component means no colour was named, and the term falls back to the albedo,
     * which is this engine's original behaviour and right for anything glowing because it is
     * hot or lit from within. Where a colour is named it replaces the albedo outright rather
     * than tinting it, because the point is a glow whose hue is independent of the paint
     * underneath: a ceiling emitting a dull warm haze over a pale panel cannot be expressed
     * by scaling the panel, and scaling it gets the brightness right and the hue wrong.
     */
    /* What a thin surface lets through from behind, in its own colour or the one it names (below
       zero: none named, transmission.ts); a metal lets none. */
    if (thin > 0.0) {
      vec3 through = uGlassTint.r < 0.0 ? albedo : uGlassTint.rgb;
      lit += through * glassGlow * (thin * (1.0 - metal));
    }
    diffuseAlone = lit;
    vec3 emissiveTint = vEmissiveColor.r < 0.0 ? glowBase : vEmissiveColor;
    /*
     * Where the surface glows, from an image, or everywhere if it binds none.
     *
     * **A multiplier of exactly 1 when no map is bound**, so this line collapses to the arithmetic
     * it replaces bit for bit — which is what the zero-pixel gate on the published scenes is
     * measuring, none of them binding one.
     *
     * **It modulates the emission rather than creating it**, which is glTF's rule: emitted colour
     * is the factor times the texture. A mesh whose \`vEmissive\` is 0 stays dark however bright the
     * image, because the whole term is still multiplied by it. That is stated here as well as at
     * \`SurfaceMaterial.emissive\`, because this is where somebody debugging a model that will not
     * glow ends up looking.
     *
     * The branch is on a uniform, so the \`texture\` call sits in uniform control flow and needs no
     * explicit level — the 2026-08-07 rule is satisfied by the gate rather than by a \`textureLod\`.
     */
    vec3 emissiveMapped = vec3(1.0);
    if (uMaterialFlags.z != 0) {
      emissiveMapped = emissiveTexel(surfaceAt) * uEmissiveScale;
      /* Held to where the mask keeps it, at the mesh's own coordinates: emissiveFlow.ts. */
      if (EMISSIVE_FLOW) emissiveMapped *= emissiveMask();
    }
    /* Pulse, flicker and fade from the layer's effects; exactly 1 where it names none. */
    float fxGlow = fx4.z + fx5.x + fx5.w > 0.0 ? fxEmission(surfaceAt.z) : 1.0;
    lit += emissiveTint * emissiveMapped * uEmission.x * vEmissive * uEmission.y
      * mix(1.0, min(lightShade, sunShade), EMISSIVE_SHADOW_SHARE) * fxGlow;
    /* And a lit window's glow, which the scene's lit share already times: not gated on night. */
    lit += windowGlow * uEmission.x;
    /* And a draw's overlay: its rim, its dissolve's band and the colour laid over. Not gated on the
       night, as emission is: a glow the surface wears rather than light it gives off. overlay.ts. */
    if (SURFACE_OVERLAY) lit += overlayGlow(surfaceAt.xy, n);
    /* And the light a surface made by code gives off, which is that code's to say, by night and by day. */
    if (MODEL_CUSTOM) lit += customGlow;

#if NIGHT_EMISSIVE
    /*
     * And the same emission again, weighted by how far this surface faces away from the sun.
     *
     * uDirectionalDir points from the surface toward the source, so its negative dot with the
     * normal is how far into its own night this fragment is: 0 anywhere the sun can see and 1 at
     * the antisolar point. Added rather than mixed, and outside uNightFactor, because a body that
     * turns has a night side at every hour of whatever clock the world is keeping.
     *
     * Not shadowed by lightShade: a city is not switched off by a mountain standing in front of
     * the sun, and the term is already zero everywhere the sun reaches.
     *
     * **It is not free when it is off, and that is measured rather than assumed.** Held on the
     * gilded chamber with uNightEmissive at 0, against the build before this term existed: 110
     * pixels of 750,080 move, in scattered clusters of two to four, mean delta 17. Isolated by
     * elimination: the uniform declared and never used moves 0 pixels, the branch present with an
     * empty body moves 1, which is that scene's own floor, and the arithmetic above moves 110. So
     * it is the added instructions perturbing the rounding of shared subexpressions, and what
     * lands on screen is a shadow comparison sitting exactly on its boundary flipping sides.
     * Neither result is more correct than the other. Sharing the dot product above was tried as a
     * repair and changed nothing.
     */
    if (uNightEmissive > 0.0) {
      /* The same emission, so the same map and the material's own gain: a night side is not a
         different material. */
      lit += emissiveTint * emissiveMapped * uNightEmissive * uEmission.z * vEmissive
        * max(-sunDot, 0.0);
    }
#endif

    // Arrival glow: a world-space box lit independently of the clock, so
    // finishing a run reads the same at noon and at midnight. Costs one compare
    // per fragment and no extra draw call — the box is a uniform, not geometry.
    if (SURFACE_EXTRAS) {
      if (uHighlightMax.w > 0.0) {
        vec3 inside = step(uHighlightMin.xyz, vWorldPos) * step(vWorldPos, uHighlightMax.xyz);
        lit += albedo * uHighlightMax.w * inside.x * inside.y * inside.z;
      }
    }
  }

  /*
   * The medium: fog and the underwater tint, both — see \`uFogEnabled\`'s own comment for why
   * the two are folded together and what a draw that skips them gives up. Every other pass in
   * the renderer binds \`uUnderwaterFactor\` unconditionally so that crossing the surface moves
   * the whole scene together; this is the one draw where that is the caller's choice.
   */
  /*
   * Baked occlusion, over everything this surface contributes.
   *
   * **Deliberately the same scope as the screen-space AO the composite pass applies**, which
   * multiplies the whole frame including direct light and emissive — see rush.ts. The narrower
   * physical reading, ambient and reflection only, was considered and not taken: consistency with
   * the effect already shipping won over it.
   *
   * **The stated cost of that is a double count with the shadow maps.** Where a baked crevice and
   * a cast shadow fall on the same fragment, both darken it, and the ambient-only reading would
   * not have. If that ever becomes visible enough to report, narrowing this is the fix.
   *
   * Outside the lighting branch, so an unlit draw — uLightingEnabled at 0, which is
   * meshBasicMaterial — is occluded too. Before the fog block, because fog is between the eye and
   * the surface, and darkening it would darken the air in front of a crevice rather than the
   * crevice.
   *
   * Exactly 1.0 with no map bound, so this is a multiply by one on every published scene.
   */
  lit *= ormOcclusion;

  float fog = 0.0;
  if (uFogEnabled != 0) {
    // Water is a camera medium, not a property of individual objects.
    float away = distance(vWorldPos, uCameraPos);
    vec3 taken = waterTint(away, vWorldPos.y);
    lit *= taken;
    diffuseAlone *= taken;
    fog = mediumFog(away, vWorldPos.y);
  }
  /* The diffuse pass leaves here, with skin's diffuse and the profile it is spread by. */
  if (modelDiffuseAlone()) {
    /* The skin blur spreads it, and nothing between here and there grades it: heldLight.ts. */
    outColor = vec4(
      heldLight(modelDiffuseOut(diffuseAlone * ormOcclusion, fog), ${LIGHT_MOST.toFixed(1)}),
      skinProfileCode()
    );
    return;
  }

  /*
   * A surface recedes into the medium; light added to the frame fades in it (\`uFogEnabled\` at 2,
   * \`drawFog.ts\`). What is behind an additive draw is already fogged, so mixing the draw toward
   * the medium's colour and adding it puts the haze into the frame twice — a glow by day drew as
   * a grey shape of itself, greyer the thicker the air.
   */
  /* And the sun's glow in the haze, which a surface takes after its fog and an added light never
     does: what is behind it already has it. */
  vec3 glow = vec3(0.0);
  if (uFogEnabled == 1) {
    glow = mediumGlow(distance(vWorldPos, uCameraPos), vWorldPos.y, normalize(vWorldPos - uCameraPos));
  }
  vec3 shaded = applyOutputTransform(
    uFogEnabled == 2 ? lit * (1.0 - fog)
      : mix(lit, mediumColorAt(upTo(distance(vWorldPos, uCameraPos), vWorldPos.y)), fog) + glow);

  /*
   * **Refraction: the scene behind this surface, bent and absorbed.**
   *
   * The offset is along the shading normal in screen space, which is the cheap approximation every
   * real-time renderer ships rather than a ray traced through two interfaces of a solid. What it
   * cannot do is show anything the frame had not already drawn, so a pane at the edge of the frame
   * refracts what is beside it -- and the clamp below is what keeps that from being worse than
   * that. Without it a sample walks off the edge and wraps, which reads as a tear rather than as
   * an approximation.
   *
   * **Beer-Lambert, with the caller stating what survives one metre** rather than an absorption
   * coefficient: pow(tint, d) is exp(d * log(tint)), so a tint of one is clear glass with no
   * special case and there is no log of zero at the API to trap on. What it costs is that a caller
   * holding coefficients from a reference converts them once.
   *
   * **The path length divides by the view angle, and that is the whole reason this is not a
   * tint.** A slab seen edge-on is more glass than the same slab seen face-on, which is what makes
   * a glass edge go green while its middle stays clear; a tint multiplied straight in gives the
   * same colour at every angle. The clamp is a floor on the grazing case rather than a tolerance:
   * dot reaches zero at the silhouette, and an unclamped divide takes the pixel to infinity and
   * then to a NaN, which takes the fragment with it. Twenty thicknesses is where it caps, so a
   * medium that should go opaque at a grazing angle stops getting darker there.
   *
   * **It replaces the surface's own shading rather than mixing with it, and the strength is the
   * offset alone.** Mixing by the strength was tried first and is wrong twice over: the offset and
   * the amount of background shown are different quantities, so one scalar cannot be both -- a
   * plausible offset of 0.025 UV then meant a 2.5% blend, and a pane of glass drew as flat paint
   * over the thing it was supposed to be showing. Found by this row's own check, where every bar
   * behind the pane vanished.
   *
   * What replacing costs is the surface's own highlight: glass here shows the scene behind it and
   * not a specular of its own, because by this line the shaded colour has the lighting, the fog and
   * the tone curve already folded into it and there is no specular left to keep. A caller wanting a
   * glint draws a second, non-refracting pass over the same geometry. What would change it is
   * splitting the specular out before the fog, which is a larger change to the one shader every
   * draw uses.
   */
  if (SURFACE_GLASS) {
    if (uSeeThrough.x > 0.0 || glassTransmission > 0.0) {
      /*
       * **Bent by the shading normal, so a normal map shimmers what is seen through it** — a heat
       * haze, a distortion sphere, a rippled pane. Until 4.8.6 this was the geometric normal and a
       * mapped surface refracted as a smooth lens. An unlit draw shaded no normal, so it reads the
       * map here, on a branch on uniforms alone, which keeps its derivatives legal.
       */
      vec3 refractN = shadingNormal;
      if (uLightingEnabled == 0 && uNormalStrength > 0.0) refractN = normalMapped(refractN, surfaceAt, frameAt, frameTangents);
      vec3 refractV = normalize(uCameraPos - vWorldPos);
      ivec2 snapSize = textureSize(uRefractScene, 0);
      vec2 screenUv = gl_FragCoord.xy / vec2(snapSize);
      /*
       * **The normal's sideways part as the eye sees it**: the shading normal in view space, its x
       * and y across the screen, y turned to the way this frame's rows run (w of the tint). It was the
       * normal's world x and y until 4.10.0, which on a quad facing the camera is the quad's own lean
       * against the world's axes: one offset over the whole quad, a lens, with a normal map's tilt a
       * small change on top. In view space a quad facing the eye bends by nothing but its map, which
       * is a shimmer, and a pane bends by how it leans toward the eye wherever the eye stands.
       */
      vec3 seenN = mat3(uView) * refractN;
      vec2 bend = vec2(seenN.x, seenN.y * uRefractTint.w);
      /* Where a point lets the picture through, it bends it less as well. Faded alone, a bend is laid over the picture unbent, and a line behind its rim is seen twice. Glass keeps its own: it is as thick there as anywhere. */
      if (glassTransmission <= 0.0) bend *= vAlpha;
      vec2 bent = clamp(screenUv + bend * uSeeThrough.x, vec2(0.0), vec2(1.0));
      /*
       * **An explicit level, and frost is what picks it** — the 2026-08-07 rule, and the reason a
       * frosted pane blurs rather than fades: the copy carries a mip chain on a frame that draws glass,
       * so a milkier pane reads a coarser level of it. Level 0 on a copy with one level is exactly what
       * \`texture()\` read here before, so plain refraction draws as it did.
       */
      /* Two short of the last level: a fully frosted pane still shows the large light and dark of what
         is behind it, where the chain's last level is one texel, the whole frame's average. */
      float levels = max(floor(log2(float(max(snapSize.x, snapSize.y)))) - 2.0, 0.0);
      vec3 behind = heldLight(
        textureLod(uRefractScene, bent, glassFrost * levels).rgb, ${LIGHT_MOST.toFixed(1)});
      /* Unsigned: a pane passes the same light seen from either side, and so does its Fresnel. */
      float cosView = max(abs(dot(refractN, refractV)), 0.05);
      float pathLength = uSeeThrough.y * vThickness / cosView;
      vec3 seen = behind * pow(uRefractTint.rgb, vec3(pathLength));
      if (glassTransmission > 0.0) {
        /*
         * **Glass keeps its own surface and shows what is behind over it**, by how much it lets
         * through and how little it reflects at this angle — Schlick's Fresnel at 0.04, the arithmetic
         * \`glass.ts\` states. So a clear pane keeps its highlight, and a pane seen edge-on is a mirror.
         * The glow of the lights behind it is added last, by how frosted it is.
         */
        float fresnel = 0.04 + 0.96 * pow(1.0 - cosView, 5.0);
        shaded = mix(shaded, seen * uGlassTint.rgb, glassTransmission * (1.0 - fresnel)) +
          applyOutputTransform(glassGlow * uGlassTint.rgb * (glassFrost * glassTransmission) * (1.0 - fog));
      } else {
        shaded = seen;
      }
    }
  }
  /*
   * The per-vertex alpha lane, folded in here rather than given an expression of its own so the
   * order-independent branch below inherits it through the same local. 1.0 when absent.
   *
   * **It did not need MeshData.colors widened to four floats**, which is how the consumer who
   * asked for it had costed the change -- widening colors moves every mesh producer, the
   * container layout and every baked asset. Alpha is a factor on the draw's opacity, not a
   * component of its albedo, so it rides a lane instead and nothing existing moves. Where the draw
   * spends it on the screen door instead (\`uWriteMode.z\`), it was spent at the top and is 1 here.
   */
  float alpha = uOpacity * coverage * (uWriteMode.z != 0.0 ? 1.0 : vAlpha);
  if (SURFACE_GLASS) {
    /*
     * Dust along the ground, mist over water: nothing where it meets what lies behind it, and all of it \`-uSeeThrough.x\` metres before that. Without it a sheet that is
     * laid through a floor has a line where they cross. The frame's depth is in the place glass has the frame's colour in, and the numbers that make metres of it are
     * where the bend's tint is: see TranslucentMeshOptions.softDepth.
     */
    if (uSeeThrough.x < 0.0) {
      float behind = textureLod(uRefractScene, gl_FragCoord.xy * uSeeThrough.yw, 0.0).r;
      if (!(${glslIsFarDepth('behind')})) {
        float ndc = ${glslSceneDepthToNdc('behind')};
        float away = abs((uRefractTint.x * ndc + uRefractTint.y) / (uRefractTint.z * ndc + uRefractTint.w));
        alpha *= clamp((away - 1.0 / gl_FragCoord.w) / -uSeeThrough.x, 0.0, 1.0);
      }
    }
  }

  /*
   * **Order-independent transparency, when this draw is accumulating into it.**
   *
   * The weight falls off with distance so a near layer counts for more than a far one, and it is
   * clamped at both ends: without a ceiling a fragment on the near plane takes a weight large
   * enough to swamp the others inside a 16-bit target, and without a floor a distant one rounds to
   * nothing and vanishes rather than fading. The same arithmetic is \`oitWeight\` in
   * \`orderIndependent.ts\`, where it is asserted against numbers.
   *
   * The output is premultiplied and weighted, against a blend of \`(ONE, ONE)\`, so the target ends
   * up holding the weighted sum of colour and the weighted sum of alpha. The revealage pass draws
   * the same geometry with this at 0, where the branch below is not taken at all.
   */
  if (SURFACE_EXTRAS) {
    if (uWriteMode.x != 0.0) {
      float z = distance(vWorldPos, uCameraPos) / 200.0;
      float falloff = 0.03 / (1e-5 + z * z * z * z);
      float w = alpha * clamp(falloff, 1e-2, 3e3);
      outColor = vec4(shaded * alpha * w, alpha * w);
      return;
    }
  }

  /* WebGL2's frame writes the reflection maps itself, with the fog already reckoned above. */
  if (REFLECTION_MAPS) {
    reflectionSurfaceOut(reflectedProbe, reflectedTint, reflectedRoughness, ormOcclusion, fog);
  }
  /* How many lamps lit it, in place of the picture: none dark, one blue, through green, to sixteen red. */
  if ((uLightFalloff & 2) != 0) {
    float share = clamp(float(lampsLit) / 16.0, 0.0, 1.0);
    vec3 heat = vec3(share, 1.0 - abs(share * 2.0 - 1.0), 1.0 - share);
    outColor = vec4(lampsLit == 0 ? vec3(0.02) : heat, 1.0);
    return;
  }
  outColor = vec4(shaded, alpha);
}
`;
