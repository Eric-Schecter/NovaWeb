struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) normal: vec3<f32>,
};

@group(0) @binding(2) var<uniform> color: vec4<f32>;

@fragment
fn main(input: VertexOutput) -> @location(0) vec4<f32> {
    let normal = (normalize(input.normal) + 1)/2;

    return vec4(normal + color.xyz * 0.1, 1);
}
