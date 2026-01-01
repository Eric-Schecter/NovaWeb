@group(0) @binding(3) var linearSampler: sampler;

@group(0) @binding(4) var diffuseTexture: texture_2d<f32>;
@group(0) @binding(5) var emissiveTexture: texture_2d<f32>;

struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) normal: vec3<f32>,
    @location(1) uv: vec2<f32>,
};

@fragment
fn main(input: VertexOutput) -> @location(0) vec4<f32> {
    let diffuse = textureSample(diffuseTexture, linearSampler, input.uv);

    let emissive = textureSample(emissiveTexture, linearSampler, input.uv);

    return diffuse + emissive;
}
