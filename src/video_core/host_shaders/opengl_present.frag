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

float Luminance(vec3 rgb) {
    return dot(rgb, vec3(0.2126, 0.7152, 0.0722));
}

vec3 FilmicGrade(vec3 rgb) {
    float luminance = Luminance(rgb);
    float minimum_channel = min(rgb.r, min(rgb.g, rgb.b));
    float maximum_channel = max(rgb.r, max(rgb.g, rgb.b));
    float saturation = (maximum_channel - minimum_channel) / max(maximum_channel, 1e-4);

    float warm_color = smoothstep(0.025, 0.11, rgb.r - rgb.g) *
                       (1.0 - smoothstep(0.03, 0.14, rgb.g - rgb.b));
    float vibrance = 0.24 * (1.0 - saturation) *
                     (1.0 - smoothstep(0.68, 0.96, luminance)) *
                     (1.0 - 0.7 * warm_color);

    vec3 chroma = rgb - vec3(luminance);
    float positive_chroma = max(max(chroma.r, chroma.g), max(chroma.b, 0.0));
    float negative_chroma = max(max(-chroma.r, -chroma.g), max(-chroma.b, 0.0));
    float gamut_headroom = min((1.0 - luminance) / max(positive_chroma, 1e-4),
                               luminance / max(negative_chroma, 1e-4));
    float saturation_scale = min(1.0 + vibrance, gamut_headroom);
    vec3 vibrant = vec3(luminance) + chroma * saturation_scale;

    vec3 exposed = max(vibrant, vec3(0.0)) * 1.25;
    return (exposed * (2.51 * exposed + 0.03)) /
           (exposed * (2.43 * exposed + 0.59) + 0.14);
}

void main() {
    vec4 source = textureLod(color_texture, frag_tex_coord, 0.0);
    vec2 texel_size = 1.0 / vec2(textureSize(color_texture, 0));
    float neighbor_luminance =
        Luminance(textureLod(color_texture, frag_tex_coord + vec2(texel_size.x, 0.0), 0.0).rgb) +
        Luminance(textureLod(color_texture, frag_tex_coord - vec2(texel_size.x, 0.0), 0.0).rgb) +
        Luminance(textureLod(color_texture, frag_tex_coord + vec2(0.0, texel_size.y), 0.0).rgb) +
        Luminance(textureLod(color_texture, frag_tex_coord - vec2(0.0, texel_size.y), 0.0).rgb);
    float detail = Luminance(source.rgb) - 0.25 * neighbor_luminance;
    vec3 sharpened = clamp(source.rgb + vec3(detail * 0.18), 0.0, 1.0);
    color = vec4(FilmicGrade(sharpened), source.a);
}
