// Copyright 2023 Citra Emulator Project
// Licensed under GPLv2 or any later version
// Refer to the license.txt file included.

//? #version 430 core

layout(location = 0) in vec2 frag_tex_coord;
layout(location = 0) out vec4 color;

layout(binding = 0) uniform sampler2D color_texture;

uniform vec4 i_resolution;
uniform vec4 o_resolution;
uniform int layer;

void main() {
    vec4 source = textureLod(color_texture, frag_tex_coord, 0.0);
    float luminance = dot(source.rgb, vec3(0.2126, 0.7152, 0.0722));
    vec3 clearer = source.rgb * 1.0404 - luminance * 0.0204 + 0.49;
    color = vec4(clearer, source.a);
}
