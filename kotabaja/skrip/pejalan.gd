class_name Pejalan extends Node3D
var dunia: Dunia; var utama: Node; var O: Array = []; var acak := RandomNumberGenerator.new(); var jumlah := 26
class Isi:
	var o: Orang
	var c: Curve3D
	var s: float
	var arah := 1.0
	var v := 1.3
	var diam := false
	var jeda := 0.0
	var hindar := 0.0
func siap(d: Dunia, u: Node) -> void:
	dunia = d; utama = u; acak.seed = 5; var jalur := []
	for r in d.D.jalan_kaki: var c := Curve3D.new(); c.bake_interval = 1.0; for p in r: c.add_point(Vector3(p[0], 0, p[1])); jalur.append(c)
	var dekat := jalur.filter(func(c): return Vector2(c.sample_baked(c.get_baked_length() / 2).x, c.sample_baked(c.get_baked_length() / 2).z).distance_to(d.pusat) < 190)
	for i in 20: var q := Isi.new(); q.o = _orang(i); q.c = dekat[acak.randi() % dekat.size()]; q.s = acak.randf() * q.c.get_baked_length(); q.arah = 1.0 if acak.randf() < .5 else -1.0; q.v = acak.randf_range(1.05, 1.45); O.append(q); q.o.main_("Walk", q.v / 1.25)
	var bangku: Array = d.D.letak.bangku.duplicate(); bangku.sort_custom(func(a, b): return Vector2(a[0], a[2]).distance_to(d.pusat) < Vector2(b[0], b[2]).distance_to(d.pusat))
	for i in 7: var b: Array = bangku[i * 3]; var q := Isi.new(); q.diam = true; q.o = _orang(i + 3); var z := Basis(Vector3.UP, b[3]); q.o.position = Vector3(b[0], b[1], b[2]) + z * Vector3(.35 if i % 2 else -.35, 0, .1); q.o.rotation.y = b[3]; q.o.main_("Sitting_Idle" if i % 3 else "Sitting_Talking"); O.append(q)
	for i in 3:   # kelompok ngobrol di plaza
		var l: Curve3D = jalur[jalur.size() - 1 - i % 2]; var p := l.sample_baked(l.get_baked_length() * (.16 + .3 * i))
		for k in 3: var q := Isi.new(); q.diam = true; q.o = _orang(i * 3 + k); var a := TAU * k / 3 + i; q.o.position = p + Vector3(cos(a), 0, sin(a)) * .75; q.o.position.y = d.tinggi(p.x, p.z); q.o.rotation.y = atan2(-cos(a), -sin(a)); q.o.main_("Idle_Talking" if k != 1 else "Idle"); q.o.A.seek(acak.randf() * 2); O.append(q)
func _orang(i: int) -> Orang:
	var o := Orang.buat(["wanita1", "pria1", "wanita2", "bapak", "pria2", "wanita1", "pria1", "wanita2"][i % 8], dunia.gabung, acak); add_child(o); return o
func atur(n: int) -> void:
	jumlah = n
	for i in O.size(): O[i].o.visible = O[i].diam or i < n; O[i].o.A.active = O[i].o.visible
func _physics_process(dt: float) -> void:
	var pp: Vector3 = utama.pemain.global_position; var f := Engine.get_physics_frames()
	for i in O.size():
		var q: Isi = O[i]
		if not q.o.visible: continue
		var j := q.o.position.distance_to(pp)
		if (f + i) % 20 == 0: q.o.A.active = j < 85.0
		if q.diam: continue
		if q.jeda > 0: q.jeda -= dt; if q.jeda <= 0: q.o.main_("Walk", q.v / 1.25); continue
		q.s += q.v * q.arah * dt
		if q.s <= .5 or q.s >= q.c.get_baked_length() - .5: q.arah = -q.arah; q.s = clampf(q.s, .6, q.c.get_baked_length() - .6)
		var p := q.c.sample_baked(q.s); var t := (q.c.sample_baked(clampf(q.s + q.arah * .8, 0, q.c.get_baked_length())) - p).normalized(); var ke := pp - q.o.position; var h := 0.0
		if j < 2.4 and ke.dot(t) > 0: h = .8
		if j < .9 and ke.dot(t) > 0: q.jeda = 1.4; q.o.main_("Idle"); continue
		q.hindar = lerpf(q.hindar, h, dt * 3); p += Vector3(-t.z, 0, t.x) * (.35 * q.arah + q.hindar * (1.0 if q.arah > 0 else -1.0)); p.y = dunia.tinggi(p.x, p.z); q.o.position = p
		if t.length() > .5: q.o.rotation.y = lerp_angle(q.o.rotation.y, atan2(t.x, t.z), minf(1, dt * 5))
