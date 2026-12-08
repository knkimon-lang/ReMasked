// Copyright 2022-2024 Citra Emulator Project / Azahar Emulator Project
// Licensed under GPLv2 or any later version
// Refer to the license.txt file included.

#version 450 core
#extension GL_ARB_separate_shader_objects : enable

layout (location = 0) in vec2 frag_tex_coord;
layout (location = 0) out vec4 color;

layout (push_constant, std140) uniform DrawInfo {
    mat4 modelview_matrix;
    vec4 i_resolution;
    vec4 o_resolution;
    int screen_id_l;
    int screen_id_r;
    int layer;
    int reverse_interlaced;
    float opacity;
};

layout (set = 0, binding = 0) uniform sampler2D screen_textures[3];

vec4 GetScreen(int screen_id) {
#ifdef ARRAY_DYNAMIC_INDEX
    return textureLod(screen_textures[screen_id], frag_tex_coord, 0.0);
#else
    // Vulkan path uses a constant-index fallback when dynamic array indexing is unavailable.
    switch (screen_id) {
    case 0:
        return textureLod(screen_textures[0], frag_tex_coord, 0.0);
    case 1:
        return textureLod(screen_textures[1], frag_tex_coord, 0.0);
    case 2:
    default:
        return textureLod(screen_textures[2], frag_tex_coord, 0.0);
    }
#endif
}

void main() {
    vec4 source = GetScreen(screen_id_l);
    float luminance = dot(source.rgb, vec3(0.2126, 0.7152, 0.0722));
    vec3 clearer = source.rgb * 1.0404 - luminance * 0.0204 + 0.49;
    color = vec4(clearer, source.a) * opacity;
}
