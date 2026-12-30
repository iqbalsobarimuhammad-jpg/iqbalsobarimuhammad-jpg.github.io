extends Control
var k: Kontrol
func _process(_d: float) -> void: queue_redraw()
func _draw() -> void:
	if k == null or k._segitiga.is_empty(): return
	var u: Node = k.utama; var tengah: Vector2 = k._segitiga[0]
	var G := []; var diri := Vector2(u.pemain.global_position.x, u.pemain.global_position.z); var L: Array = u.TUJUAN.filter(func(t): return diri.distance_to(Vector2(t[1], t[2])) < 3500.0)
	for n in u.GEDUNG: var z: Array = u.dunia.D.tempat[n].p; var j := diri.distance_to(Vector2(z[0], z[1])); if j < 420.0 or n not in ["tk", "sd", "smp", "sma"]: G.append([u.GEDUNG[n][0], z[0], z[1], u.GEDUNG[n][1], j])
	G.sort_custom(func(a, b): return a[4] < b[4])
	for i in G.size(): if i < 6 or G[i][4] < 420.0 or G[i][0] == "R": L.push_front(G[i])   # yang terdekat saja, ditambah rumah
	for t in L:   # penunjuk arah tempat penting di tepi peta mini
		var q := ((Vector2(t[1], t[2]) - Vector2(u.pemain.global_position.x, u.pemain.global_position.z)).rotated(u.yaw) * 150.0 / Kontrol.LINGKUP).limit_length(67.0)
		var r := 11.0 if t[0].length() < 3 else 13.5; draw_circle(tengah + q, r, Color(.05, .06, .08, .9)); draw_circle(tengah + q, r - 2.0, t[3]); draw_string(k.F, tengah + q + Vector2(-k.F.get_string_size(t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 13 if t[0].length() < 3 else 10).x / 2, 5), t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 13 if t[0].length() < 3 else 10, Color.WHITE)
	var p: Vector2 = k._segitiga[0]; var d: Vector2 = k._segitiga[1]; var s := Vector2(-d.y, d.x); draw_colored_polygon(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9]), Kontrol.AKSEN); draw_polyline(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9, p + d * 13]), Color(.1, .08, .02), 2.0, true)
