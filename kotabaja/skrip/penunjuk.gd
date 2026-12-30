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
	for gr in [[u.lintas_tanda, Color(.25, .75, 1.0), Color(.02, .08, .14, .8)], [u.cerita.lintas if u.cerita and u.cerita.aktif else PackedVector2Array(), Kontrol.AKSEN, Color(.10, .08, .02, .8)]]:   # garis petunjuk jalan: tujuan pilihan sendiri dan misi
		if gr[0].size() < 2: continue
		var A := PackedVector2Array(); for q in gr[0]: A.append(tengah + (q - diri).rotated(u.yaw) * 150.0 / Kontrol.LINGKUP)
		for i in A.size() - 1:
			if A[i].distance_to(tengah) > 150 and A[i + 1].distance_to(tengah) > 150: continue
			var a: Vector2 = A[i]; var b: Vector2 = A[i + 1]
			if a.distance_to(tengah) > 70:
				var f := Geometry2D.segment_intersects_circle(a, b, tengah, 70); if f < 0: continue
				a = a.lerp(b, f)
			if b.distance_to(tengah) > 70:
				var f := Geometry2D.segment_intersects_circle(b, a, tengah, 70); if f >= 0: b = b.lerp(a, f)
			draw_line(a, b, gr[2], 8.0); draw_line(a, b, gr[1], 5.0)
	if u.cerita and u.cerita.aktif and u.cerita.tuju != null: L.append(["!", u.cerita.tuju.x, u.cerita.tuju.z, Color(.92, .52, .04)])
	if u.tanda != null: L.append(["•", u.tanda.x, u.tanda.z, Color(.10, .52, .85)])
	for x in u.hukum.U: L.append(["!!", x.k.position.x, x.k.position.z, Color(.85, .08, .06) if fmod(u.hukum.kedip * 2.0, 1.0) < .5 else Color(.08, .20, .85)])
	for t in L:   # penunjuk arah tempat penting di tepi peta mini
		var q := ((Vector2(t[1], t[2]) - Vector2(u.pemain.global_position.x, u.pemain.global_position.z)).rotated(u.yaw) * 150.0 / Kontrol.LINGKUP).limit_length(67.0)
		var r := 11.0 if t[0].length() < 3 else 13.5; draw_circle(tengah + q, r, Color(.05, .06, .08, .9)); draw_circle(tengah + q, r - 2.0, t[3]); draw_string(k.F, tengah + q + Vector2(-k.F.get_string_size(t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 13 if t[0].length() < 3 else 10).x / 2, 5), t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 13 if t[0].length() < 3 else 10, Color.WHITE)
	var p: Vector2 = k._segitiga[0]; var d: Vector2 = k._segitiga[1]; var s := Vector2(-d.y, d.x); draw_colored_polygon(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9]), Kontrol.AKSEN); draw_polyline(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9, p + d * 13]), Color(.1, .08, .02), 2.0, true)
