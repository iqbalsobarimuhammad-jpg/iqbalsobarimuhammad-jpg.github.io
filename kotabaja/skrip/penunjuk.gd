extends Control
var k: Kontrol
func _process(_d: float) -> void: queue_redraw()
func _draw() -> void:
	if k == null or k._segitiga.is_empty(): return
	var p: Vector2 = k._segitiga[0]; var d: Vector2 = k._segitiga[1]; var s := Vector2(-d.y, d.x); draw_colored_polygon(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9]), Kontrol.AKSEN); draw_polyline(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9, p + d * 13]), Color(.1, .08, .02), 2.0, true)
