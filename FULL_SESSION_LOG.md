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
