extends Control
var k: Kontrol
func _process(_d: float) -> void: queue_redraw()
func _draw() -> void:
	if k == null or k._segitiga.is_empty(): return
	var u: Node = k.utama; var tengah: Vector2 = k._segitiga[0]
	_tarung(u)
	_daerah(u, tengah)
	var G := []; var diri := Vector2(u.pemain.global_position.x, u.pemain.global_position.z); var L: Array = u.TUJUAN.filter(func(t): return diri.distance_to(Vector2(t[1], t[2])) < 3500.0)
	for n in u.GEDUNG: var z: Array = u.dunia.D.tempat[n].p; var j := diri.distance_to(Vector2(z[0], z[1])); if j < 420.0 or n not in ["tk", "sd", "smp", "sma"]: G.append([u.GEDUNG[n][0], z[0], z[1], u.GEDUNG[n][1], j])
	for t in u.niaga.tempat(): var j := diri.distance_to(t[1]); if j < 260.0: L.push_front([t[0], t[1].x, t[1].y, t[3]])
	for t in u.bensin.tempat(): var j := diri.distance_to(t[1]); if j < 420.0 or u.pemain.motor and u.pemain.motor.bensin >= 0 and u.pemain.motor.bensin < 15.0 and t[1] == u.bensin.terdekat(u.pemain.global_position)[1]: L.append([t[0], t[1].x, t[1].y, t[3]])
	for t in u.laut.tempat(): if diri.distance_to(t[1]) < 420.0: L.append([t[0], t[1].x, t[1].y, t[3]])
	for t in u.geng.tempat(): if diri.distance_to(t[1]) < 420.0: L.append([t[0], t[1].x, t[1].y, t[3]])
	for t in u.sampingan.tempat(): if diri.distance_to(t[1]) < 600.0: L.append([t[0], t[1].x, t[1].y, t[3]])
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
	if u.sampingan.copet and is_instance_valid(u.sampingan.copet.o): L.append(["!", u.sampingan.copet.o.global_position.x, u.sampingan.copet.o.global_position.z, Color(.85, .08, .06)])
	for x in u.sampingan.L: L.append(["", x.k.position.x, x.k.position.z, Color(.80, .20, .55)])
	for m in u.geng.M: L.append(["", m.x.k.position.x, m.x.k.position.z, Color(.16, .66, .34)])
	for x in u.hukum.U: L.append(["!!", x.k.position.x, x.k.position.z, Color(.85, .08, .06) if fmod(u.hukum.kedip * 2.0, 1.0) < .5 else Color(.08, .20, .85)])
	for t in L:   # penunjuk arah tempat penting di tepi peta mini
		var q := ((Vector2(t[1], t[2]) - Vector2(u.pemain.global_position.x, u.pemain.global_position.z)).rotated(u.yaw) * 150.0 / Kontrol.LINGKUP).limit_length(67.0)
		var r := 11.0 if t[0].length() < 3 else 13.5; draw_circle(tengah + q, r, Color(.05, .06, .08, .9)); draw_circle(tengah + q, r - 2.0, t[3]); draw_string(k.F, tengah + q + Vector2(-k.F.get_string_size(t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 13 if t[0].length() < 3 else 10).x / 2, 5), t[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 13 if t[0].length() < 3 else 10, Color.WHITE)
	var p: Vector2 = k._segitiga[0]; var d: Vector2 = k._segitiga[1]; var s := Vector2(-d.y, d.x); draw_colored_polygon(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9]), Kontrol.AKSEN); draw_polyline(PackedVector2Array([p + d * 13, p - d * 9 + s * 9, p - d * 4, p - d * 9 - s * 9, p + d * 13]), Color(.1, .08, .02), 2.0, true)

## daerah pencarian polisi, dipotong tepi peta bulat
static func lingkaran(p: Vector2, r: float, n := 40) -> PackedVector2Array:
	var A := PackedVector2Array(); for i in n: A.append(p + Vector2.from_angle(TAU * i / n) * r)
	return A
static func warna_daerah(H: Hukum) -> Color: return Color(.95, .16, .10) if H.tahu else Color(1.0, .70, .14)
func _daerah(u: Node, tengah: Vector2) -> void:
	var H: Hukum = u.hukum; if H.bintang == 0: return
	var z := 150.0 / Kontrol.LINGKUP; var c := tengah + (Vector2(H.titik.x, H.titik.z) - Vector2(u.pemain.global_position.x, u.pemain.global_position.z)).rotated(u.yaw) * z; var w := warna_daerah(H)
	for A in Geometry2D.intersect_polygons(lingkaran(c, H.luas() * z, 56), lingkaran(tengah, 71.0)): draw_colored_polygon(A, Color(w, .20 + .08 * sin(H.kedip * 5.0)))
	for A in Geometry2D.intersect_polyline_with_polygon(lingkaran(c, H.luas() * z, 56), lingkaran(tengah, 71.0)): draw_polyline(A, Color(w, .9), 2.5)
func _batang(P: Vector3, isi: float, u: Node, w: Color, jauh := 45.0) -> void:
	if P.distance_to(u.kamera.global_position) > jauh or u.kamera.is_position_behind(P): return
	var q: Vector2 = u.kamera.unproject_position(P); draw_rect(Rect2(q.x - 34, q.y - 5, 68, 9), Color(.03, .04, .05, .8)); draw_rect(Rect2(q.x - 32, q.y - 3, 64 * clampf(isi, 0, 1), 5), w)
## layar merah saat kena pukul, darah lawan di atas kepalanya, dan titik bidik
func _tarung(u: Node) -> void:
	var K: Kelahi = u.kelahi; if K == null or not K.aktif: return
	var size := get_viewport_rect().size
	if K.kilat > .01: for i in 5: var t := 26.0 - i * 5; draw_rect(Rect2(t / 2, t / 2, size.x - t, size.y - t), Color(.85, .04, .02, K.kilat * .32), false, t)
	for x in u.hukum.U:
		if x.darah < x.penuh and not x.mogok: _batang(x.k.get_global_transform_interpolated().origin + Vector3(0, 2.1, 0), x.darah / x.penuh, u, Color(.30, .62, 1.0))
		if x.o and x.nyawa < (200.0 if x.khusus else 130.0) and not K.F.any(func(f): return f.o == x.o): _batang(x.o.get_global_transform_interpolated().origin + Vector3(0, 1.95, 0), x.nyawa / (200.0 if x.khusus else 130.0), u, Color(.30, .62, 1.0))
	if u.hukum.pegang > .15: var a: float = float(u.hukum.pegang) / Hukum.TERKEPUNG; var c := Vector2(size.x / 2, size.y * .30); draw_rect(Rect2(c.x - 122, c.y - 8, 244, 16), Color(.03, .04, .05, .8)); draw_rect(Rect2(c.x - 119, c.y - 5, 238 * clampf(a, 0, 1), 10), Color(.95, .20, .12)); var t := "Terkepung! Terus bergerak"; var l := k.F.get_string_size(t, 0, -1, 22).x; draw_string_outline(k.F, c + Vector2(-l / 2, -18), t, 0, -1, 22, 6, Color(0, 0, 0, .7)); draw_string(k.F, c + Vector2(-l / 2, -18), t, 0, -1, 22, Color.WHITE)
	for f in K.F:
		if f.mode != "lawan" and (f.mode != "geng" or f.darah >= f.penuh and f.sasar == null) or not is_instance_valid(f.o): continue
		var P := f.o.get_global_transform_interpolated().origin + Vector3(0, 1.95, 0); if P.distance_to(u.kamera.global_position) > 22 or u.kamera.is_position_behind(P): continue
		var q: Vector2 = u.kamera.unproject_position(P); var penuh := (200.0 if f.asal.khusus else 130.0) if f.asal is Hukum.Unit else (110.0 if f.preman else f.penuh); draw_rect(Rect2(q.x - 34, q.y - 5, 68, 9), Color(.03, .04, .05, .8)); draw_rect(Rect2(q.x - 32, q.y - 3, 64 * clampf(f.darah / penuh, 0, 1), 5), Color(.24, .74, .36) if u.geng.kawan(f) else Color(.92, .22, .14))
	if K.api() and u.pemain.motor == null and not u.cerita.kunci():
		var c := size / 2; for a in 4: var d := Vector2.from_angle(a * PI / 2); draw_line(c + d * 9, c + d * 19, Color(0, 0, 0, .5), 5); draw_line(c + d * 9, c + d * 19, Color(1, 1, 1, .9), 2.5)
		if k.tombol.has("senjata"): var t := str(K.peluru(K.pakai)); var q: Vector2 = k.tombol.senjata[0] + Vector2(-k.F.get_string_size(t, 0, -1, 24).x / 2, -52); draw_string_outline(k.F, q, t, 0, -1, 24, 6, Color(0, 0, 0, .7)); draw_string(k.F, q, t, 0, -1, 24, Color.WHITE)
