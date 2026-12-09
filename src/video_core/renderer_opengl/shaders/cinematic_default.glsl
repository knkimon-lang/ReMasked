uniform float uniform_slot_0;
uniform float uniform_slot_1;
uniform float uniform_slot_2;
uniform float uniform_slot_3;

float3 ACES(float3 color) {
    const float a = 2.51;
    const float b = 0.03;
    const float c = 2.43;
    const float d = 0.59;
    const float e = 0.14;
    return clamp((color * (a * color + b)) /
                 (color * (c * color + d) + e),
                 0.0, 1.0);
}

void main() {
    highp vec2 uv = GetCoordinates();
    mediump vec3 color = texture(color_texture, uv).rgb;

    mediump vec3 rgbM = color;
    mediump vec3 rgbNW = texture(color_texture, uv + GetInvResolution() * vec2(-1.0, -1.0)).rgb;
    mediump vec3 rgbN = texture(color_texture, uv + GetInvResolution() * vec2(0.0, -1.0)).rgb;
    mediump vec3 rgbNE = texture(color_texture, uv + GetInvResolution() * vec2(1.0, -1.0)).rgb;
    mediump vec3 rgbW = texture(color_texture, uv + GetInvResolution() * vec2(-1.0, 0.0)).rgb;
    mediump vec3 rgbE = texture(color_texture, uv + GetInvResolution() * vec2(1.0, 0.0)).rgb;
    mediump vec3 rgbSW = texture(color_texture, uv + GetInvResolution() * vec2(-1.0, 1.0)).rgb;
    mediump vec3 rgbS = texture(color_texture, uv + GetInvResolution() * vec2(0.0, 1.0)).rgb;
    mediump vec3 rgbSE = texture(color_texture, uv + GetInvResolution() * vec2(1.0, 1.0)).rgb;

    mediump vec3 minimum = min(rgbM, min(rgbN, min(rgbE, min(rgbS, rgbW))));
    minimum = min(minimum, min(rgbNW, min(rgbNE, min(rgbSW, rgbSE))));
    mediump vec3 maximum = max(rgbM, max(rgbN, max(rgbE, max(rgbS, rgbW))));
    maximum = max(maximum, max(rgbNW, max(rgbNE, max(rgbSW, rgbSE))));

    mediump vec3 average =
        (rgbNW + rgbN + rgbNE + rgbW + rgbM + rgbE + rgbSW + rgbS + rgbSE) * 0.111111;
    mediump vec3 contrast = (maximum - minimum);
    mediump vec3 detail_mask = clamp(contrast / (maximum + 0.0625), 0.0, 1.0);
    float sharpness = clamp(uniform_slot_3, 0.0, 1.0);
    rgbM = clamp(rgbM + (rgbM - average) * detail_mask * sharpness * 1.5, 0.0, 1.0);

    mediump vec3 exposed = rgbM * max(uniform_slot_0, 0.0);
    mediump vec3 aces = ACES(exposed);

    mediump float luminance = dot(aces, vec3(0.2126, 0.7152, 0.0722));
    mediump vec3 saturated =
        mix(vec3(luminance), aces, max(uniform_slot_1, 0.0));

    highp vec2 vignette_uv = abs(uv * 2.0 - 1.0);
    highp float vignette_distance = max(vignette_uv.x, vignette_uv.y);
    mediump float vignette =
        1.0 - clamp(uniform_slot_2, 0.0, 1.0) *
                  smoothstep(0.55, 1.0, vignette_distance);
    saturated *= vignette;

    mediump float bayer[16];
    bayer[0] = 0.0;  bayer[1] = 8.0;  bayer[2] = 2.0;  bayer[3] = 10.0;
    bayer[4] = 12.0; bayer[5] = 4.0;  bayer[6] = 14.0; bayer[7] = 6.0;
    bayer[8] = 3.0;  bayer[9] = 11.0; bayer[10] = 1.0; bayer[11] = 9.0;
    bayer[12] = 15.0; bayer[13] = 7.0; bayer[14] = 13.0; bayer[15] = 5.0;

    int pixel_x = int(mod(gl_FragCoord.x, 4.0));
    int pixel_y = int(mod(gl_FragCoord.y, 4.0));
    int bayer_index = pixel_y * 4 + pixel_x;
    float dither = (bayer[bayer_index] / 16.0 - 0.5) / 255.0;
    SetOutput(float4(clamp(saturated + dither, 0.0, 1.0), 1.0));
}
