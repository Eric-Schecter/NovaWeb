@group(0) @binding(3) var linearSampler: sampler;

@group(0) @binding(4) var diffuseTexture: texture_2d<f32>;
@group(0) @binding(5) var emissiveTexture: texture_2d<f32>;

struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) normal: vec3<f32>,
    @location(1) uv: vec2<f32>,
};

// fn tonemap(x: vec3<f32>) -> vec3<f32>
// {
//     return x / (x + 1.0); // Reinhard tonemap
// }

fn tonemap(color: vec3<f32>) -> vec3<f32> {
    let m1 = mat3x3<f32>(
        vec3<f32>( 0.59719, 0.07600, 0.02840),
        vec3<f32>( 0.35458, 0.90834, 0.13383),
        vec3<f32>( 0.04823, 0.01566, 0.83777)
    );
    let v = color* m1;

    let a = v * (v + vec3<f32>(0.0245786)) - vec3<f32>(0.000090537);
    let b = v * (vec3<f32>(0.983729) * v + vec3<f32>(0.4329510)) + vec3<f32>(0.238081);

    let m2 = mat3x3<f32>(
        vec3<f32>( 1.60475, -0.10208, -0.00327),
        vec3<f32>(-0.53108,  1.10813, -0.07276),
        vec3<f32>(-0.07367, -0.00605,  1.07602)
    );
    let tonemapped = (a / b) * m2;

    return clamp(tonemapped, vec3<f32>(0.0), vec3<f32>(1.0));
}

@fragment
fn main(input: VertexOutput) -> @location(0) vec4<f32> {
    let diffuse = textureSample(diffuseTexture, linearSampler, input.uv);

    let emissive = textureSample(emissiveTexture, linearSampler, input.uv);

    return diffuse + emissive;

    // return vec4<f32>(tonemap(diffuse.rgb), diffuse.a) + emissive;

    // let tonemapped = diffuse.rgb / (diffuse.rgb + vec3<f32>(1.0));
    // let gammaCorrected = pow(tonemapped, vec3<f32>(1.0 / 2.2));

    // return vec4<f32>(gammaCorrected, diffuse.a);
}
