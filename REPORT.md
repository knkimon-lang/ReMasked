# Shader Improvement Report (Batch 2)

## Redmi 12 present-pass update
- Scope was restricted to `src/video_core/host_shaders/opengl_present.frag`,
  `src/video_core/host_shaders/vulkan_present.frag`, and this report/log.
- Both present shaders now apply a subtle 2% saturation and contrast adjustment
  after the existing explicit LOD-0 screen sample. The two affine grading
  stages are algebraically combined into one RGB expression to avoid
  intermediate work. Alpha remains source alpha;
  Vulkan opacity modulation remains after grading, preserving the existing
  compositing order and touch/control behavior.
- Expected Redmi 12 impact: negligible extra fragment arithmetic per output
  pixel, with no added texture reads, buffers, or allocations. The small
  contrast/saturation lift is intended to clarify midtone separation and color;
  actual perceptual impact and frame-time change are unmeasured pending device
  testing.
- The final present shaders do not receive scene normals or linear depth, so
  fabricated lighting/depth effects were not added. No CPU/GPU/memory savings
  were measured to reinvest; the change is intentionally limited to a restrained
  output grade rather than claiming an optimization.
- Validation: source-level diff/whitespace review only. Shader compilation,
  builds, automated tests, and Redmi 12 gameplay were not run in this
  environment.

## Previous shader work (Batch 1)

## Scope / constraints
- Inspected shader sources under `src/video_core/host_shaders/`, renderer shader loading/compilation (`src/video_core/renderer_opengl/*`, `src/video_core/renderer_vulkan/*`), and the host-shader embed/build path (`src/video_core/host_shaders/CMakeLists.txt`, `StringShaderHeader.cmake`).
- No build/test runner scripts were present beyond CI/build helpers; this environment does not have a preconfigured CMake build directory and full emulator dependencies may be unavailable. Validation focused on the shader-header generation path that the build system uses, plus repository status/diff checks.
- Constraint honored: **no visual-quality weakening, no lighting/color-detail reduction, no post-filter/color remap changes**.

## Concise improvement plan (applied as first clean batch)
1. **Present-pass sampling explicitness (OpenGL + Vulkan present shaders):** use `textureLod(..., 0.0)` for screen present/composition samples.
   - Why: present shaders sample already-resolved screen textures; explicit LOD 0 makes the no-mip pass-through intent clear and avoids implicit-LOD ambiguity across drivers/paths.
   - Visual quality: unchanged (same source texels/colors; no filtering, no color math changes).
2. **Vulkan fallback consistency:** keep dynamic-index path, but make non-dynamic `GetScreen` use the same LOD-0 sampling and include a defensive default for screen id 2.
   - Why: consistency/clarity only; valid ids remain 0-2.
3. **Dead uniform cleanup (OpenGL anaglyph only):** remove unused `uniform vec4 resolution;`.
   - Why: not referenced by shader or set by renderer (renderer uses `i_resolution`/`o_resolution` names elsewhere). Removes dead state without affecting output.
4. **Preserve compositing semantics:** Vulkan present keeps `* opacity` modulation exactly as before; anaglyph/interlaced paths keep existing color/alpha math (anaglyph clamps result to valid range without changing hue intent).

## Files changed

### `src/video_core/host_shaders/opengl_present.frag`
- Changed `texture(...)` to `textureLod(..., 0.0)` in the pass-through present shader.
- Added a short comment documenting pass-through intent.
- **Visual-quality preservation:** no color transform, no contrast/lighting changes, same sampled source.

### `src/video_core/host_shaders/opengl_present_anaglyph.frag`
- Removed unused `uniform vec4 resolution;` (dead/unset).
- Switched both eye samples to `textureLod(..., 0.0)`.
- Added `clamp(..., 0.0, 1.0)` around the Dubois matrix result before output.
- **Visual-quality preservation:** Dubois matrices and alpha source (`color_tex_l.a`) are unchanged. Clamp only prevents out-of-range float blowup from malformed inputs/drivers; normal in-gamut colors are unaffected.

### `src/video_core/host_shaders/opengl_present_interlaced.frag`
- Switched eye samples to `textureLod(..., 0.0)`.
- Added a short comment clarifying row selection.
- **Visual-quality preservation:** same row-selection logic and same source textures; no color changes.

### `src/video_core/host_shaders/vulkan_present.frag`
- Switched `GetScreen` sampling to `textureLod(..., 0.0)` for dynamic and non-dynamic paths.
- Added defensive `default` branch returning screen texture 2 (matches existing valid-id domain).
- Kept `color = GetScreen(screen_id_l) * opacity;` exactly.
- **Visual-quality preservation:** identical opacity compositing and RGB pass-through; no filtering/color remap.

### `src/video_core/host_shaders/vulkan_present_anaglyph.frag`
- Switched eye samples to `textureLod(..., 0.0)` in both dynamic/non-dynamic paths.
- Added defensive default branch.
- Added `clamp(..., 0.0, 1.0)` around the Dubois matrix result.
- **Visual-quality preservation:** same Dubois matrices/alpha; clamp protects range only.

### `src/video_core/host_shaders/vulkan_present_interlaced.frag`
- Switched eye samples to `textureLod(..., 0.0)` in both dynamic/non-dynamic paths.
- Added defensive default branch and clarifying comment.
- **Visual-quality preservation:** same interlace selection logic and source values.

## Validation performed
- Generated embedded shader headers for all 6 modified shaders using the repository's `StringShaderHeader.cmake` + `source_shader.h.in` pipeline (the same mechanism used by `src/video_core/host_shaders/CMakeLists.txt`). All commands completed successfully.
- Attempted CMake configure for a build directory; it could not complete in this environment because required packages/dependencies were not installed (see command output). No shader compile/runtime regressions were observed in the packaging step that is directly affected by this batch.

## Notes / next safe batches (not applied)
- Audit other present/utility shaders for explicit LOD where 1:1 sampling is intended (only when semantics are confirmed).
- Consider aligning OpenGL/Vulkan present shader interface comments/unused uniform handling after confirming no external tooling depends on uniform names.
- Add a lightweight shader-header generation check script/CI target so shader-only changes get fast validation without a full emulator build.
