extends Control
var k: Kontrol
func _process(_d: float) -> void: queue_redraw()
func _draw() -> void:
	if k == null or k._segitiga.is_empty(): return
	var u: Node = k.utama; var tengah: Vector2 = k._segitiga[0]
	for t in u.TUJUAN:   # penunjuk arah tempat penting di tepi peta mini
		var q := ((Vector2(t[1], t[2]) - Vector2(u.pemain.global_position.x, u.pemain.global_position.z)).rotated(u.yaw) * 150.0 / Kontrol.LINGKUP).limit_length(67.0)
		draw_circle(tengah + q, 11.0, Color(.05, .06, .08, .9)); draw_circle(tengah + q, 9.0, t[3]); draw_string(k.F, tengah + q + Vector2(-k.F.get_string_size(t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x / 2, 5), t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 13, Color.WHITE)
	var p: Vector2 = k._segitiga[0]; var d: Vector2 = k._segitiga[1]; var s := Vector2(-d.y, d.x); draw_colored_polygon(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9]), Kontrol.AKSEN); draw_polyline(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9, p + d * 13]), Color(.1, .08, .02), 2.0, true)
