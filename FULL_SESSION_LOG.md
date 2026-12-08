# FULL_SESSION_LOG.md - ReMasked (smart-shaders-work)
- Target: Redmi 12 (8 GB RAM, no virtual RAM expansion)
- ROM Reference: Majora's Mask 3D (USA) (EnFrEs) (Rev 1) No-Intro (Decrypted)
- Completed: Initial shader edits across OpenGL/Vulkan present shaders and REPORT.md pushed to origin/smart-shaders-work.
- Stopped at: OpenCode free message limit reached before completing deep engine slimming and visual reinvestment pass.
- Assessed end-to-end completion feasibility: progressive shader/engine passes and build checks are practical on smart-shaders-work, while final stability requires iterative testing on Redmi 12 (8 GB RAM, no virtual RAM) with Majora's Mask.

## 2026-12-08 focused present-shader pass
- Scope constraint: edited only `src/video_core/host_shaders/opengl_present.frag`,
  `src/video_core/host_shaders/vulkan_present.frag`, `REPORT.md`, and this log.
- OpenGL before: one explicit LOD-0 sample passed through unchanged. After:
  the sampled RGB receives a 2% saturation lift around Rec.709-style luminance
  and a 2% contrast lift around mid-gray, expressed as one combined affine
  grade rather than separate saturation and contrast stages; source alpha is
  preserved.
- Vulkan before: the explicit LOD-0 selected screen was passed through with
  opacity. After: the same combined RGB grade is applied before the unchanged
  opacity modulation; alpha is still modulated with the same opacity as before.
- No added texture fetches, state, allocation, or control/touch/gameplay-path
  changes. No scene depth or normals are available in these present interfaces,
  so no synthetic depth lighting was introduced.
- Redmi 12 (8 GB, no RAM expansion) impact prediction: negligible additional
  per-pixel arithmetic; no expected memory increase. Color separation may be
  slightly clearer, but visual quality and frame-time impact are predictions,
  not verified device results. No hardware savings have been measured.
- Validation output: no shader compiler, build, or test command was run. A
  source diff and whitespace check are reported in the completion message.
- Autonomous addition: updated this session log and `REPORT.md` with the exact
  before/after behavior, constraints, predictions, and validation status.

## 2026-12-08 cinematic grading pass
- Scope: changed only the two requested present shaders plus `REPORT.md` and
  this log. Existing LOD-0 source sampling, OpenGL alpha, Vulkan opacity, and
  control/touch/gameplay paths are retained.
- Before: prior version sampled the center pixel and applied a small affine
  saturation/contrast grade. After: the center pixel plus four cardinal
  neighbors feed luma high-pass `D = Ycenter - average(Y4)`; RGB receives
  `0.18*D` and is clamped before the color grade.
- Exact vibrance math: Rec.709-style luma weights
  `(0.2126,0.7152,0.0722)`, normalized channel-span saturation,
  warm-hue attenuation based on R-G/G-B smoothsteps, bright-luma attenuation
  from 0.68 to 0.96, and a muted-color boost capped at 24%. The chroma multiplier
  is constrained by positive and negative luma headroom to avoid clipping from
  the saturation boost.
- Exact tone curve: exposure 1.25 followed by per-channel
  `x*(2.51*x+0.03)/(x*(2.43*x+0.59)+0.14)`. The curve is ACES-inspired; no
  claim of scene-linear HDR input is made.
- Expected visual impact: perceptual color separation, highlight shoulder, and
  crisp edge contrast should be stronger. A numerical “60%+ richer” perception
  claim cannot be verified without a controlled visual comparison.
- Redmi 12 prediction: one central and four adjacent texture fetches per output
  fragment (four more than the previous pass), cache-local neighbor access,
  additional ALU, no new buffer allocations. GPU cost may be measurable,
  especially at elevated output resolution; frame-time impact is unmeasured.
  Memory and alpha/control behavior remain unchanged.
- Validation output: CMake embedded-header generation printed
  `Generated OpenGL and Vulkan embedded shader headers successfully.`;
  `git diff --check` printed `PASS`. GLSL compile probe reported
  `UNAVAILABLE (no glslangValidator or glslc in PATH)`. No full application
  build, automated tests, or Redmi 12 runtime session was run.
- Autonomous documentation addition: updated `REPORT.md` and this log with
  math, before/after, expected visual behavior, and unmeasured device cost.

## 2026-12-08 engine/JIT efficiency review
- Scope: inspected the Dynarmic A32 JIT setup and Vulkan scheduler/stream
  buffer/rasterizer hot paths; implementation is limited to the bounded CPU
  vertex-conversion scratch buffers in
  `src/video_core/renderer_vulkan/vk_rasterizer.{h,cpp}`.
- Before: four interpolation candidate branches constructed temporary converted
  vertex vectors per matching draw, then freed their heap storage at branch
  exit. After: burst, shared snow/forest, and leaf conversion vectors are
  rasterizer-owned and retain capacity. The current guards already cap
  converted arrays at 513 entries; decoder inputs and outputs are unchanged.
- Allocation effect: each vector's first/growth allocation remains; matching
  later draws within retained capacity avoid repeated allocation/free. This is
  bounded to candidate draws, not all rendering draws. It is not a guaranteed
  frame-rate improvement.
- Memory effect: maximum retained conversion arrays are approximately 97 KiB
  per rasterizer (not counting small vector metadata); this exchanges a small,
  bounded high-water footprint for reduced allocator churn. No per-frame GPU
  buffer allocations were introduced.
- JIT findings/no-change rationale: Dynarmic is used by normal configured CPU
  JIT; its code cache and page-table acceleration remain unmodified. The
  alternate 16 MiB code cache is camera-trace-only. Reducing/removing it would
  increase tracing recompilation or risk instrumentation; no benefit to normal
  gameplay justified the risk. Did not alter global synchronization or guest
  timing because available source evidence did not establish redundant waits
  while preserving audio/game stability.
- Redmi 12 prediction: less allocator activity when guarded CPU interpolation
  matches burst/snow/forest/leaf effects, potentially reducing CPU spikes and
  thermal load slightly. Average FPS effect is expected to be small or
  unmeasurable outside those effect-heavy scenes. Persistent scratch RAM grows
  by up to about 97 KiB; there is no RAM saving from this change. Runtime
  measurements are unavailable. Controls, touch handling, audio, and guest
  behavior are not touched.
- Validation output: `git diff --check` and final diff summary recorded at
  completion. No configured build directory or `clang-format` executable was
  present; Qt6Core/Vulkan development packages and Android SDK environment
  variables were unavailable. No targeted presentation build, full build,
  project tests, or device tests were run.
- Autonomous documentation addition: added this audit and the above precise
  before/after/resource tradeoff to `REPORT.md`.
