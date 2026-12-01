shader_type canvas_item;

varying vec4 tint;

void vertex() {
	tint = COLOR;
}

void fragment() {
	vec4 art = texture(TEXTURE, UV);
	if (art.a < 0.5) {
		discard;
	}
	COLOR = vec4(art.rgb, 1.0) * tint;
}
