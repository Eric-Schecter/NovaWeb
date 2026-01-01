struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) normal: vec3<f32>,
};

@fragment
fn main(input: VertexOutput) -> @location(0) vec4<f32> {
    let normal = (normalize(input.normal) + 1)/2;

    return vec4(normal, 1);
}
