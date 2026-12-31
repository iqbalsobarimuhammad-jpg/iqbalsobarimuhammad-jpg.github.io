class_name Rambut
## Rambut dibuat helai per helai dari kulit kepala (ruang baku di Rupa). Satu gaya = arah tumbuh, panjang, gaya tarik, dan batas potong.
## [nama, harga]; urutannya juga urutan di daftar
const GAYA := {"asli": ["Potongan bawaan", 15000], "cepak": ["Cepak", 25000], "botak": ["Plontos", 20000], "pendek": ["Pendek rapi", 30000], "undercut": ["Undercut", 45000], "crop": ["Textured crop", 50000], "burst": ["Burst fade ikal", 60000], "jambul": ["Jambul", 45000], "sampir": ["Belah pinggir", 35000], "tengah": ["Belah tengah", 40000], "mangkok": ["Mangkok", 25000], "jabrik": ["Jabrik", 40000], "mohawk": ["Mohawk", 50000], "ikal": ["Ikal pendek", 55000], "kribo": ["Kribo", 75000], "mullet": ["Mullet", 45000], "gondrong": ["Gondrong", 30000], "gimbal": ["Gimbal", 120000], "cepol": ["Cepol", 35000], "jepit": ["Jepit badai", 40000], "kuncir": ["Kuncir pendek", 30000], "ekor": ["Kuncir kuda", 35000], "bob": ["Bob sebahu", 50000], "poni": ["Panjang berponi", 55000], "panjang": ["Panjang lurus", 45000], "gelombang": ["Panjang bergelombang", 65000]}
const CEPOL := Vector3(0, 1.700, -.098); const IKAT := {"cepol": Vector3(0, 1.690, -.080), "kuncir": Vector3(0, 1.605, -.100), "ekor": Vector3(0, 1.695, -.084), "jepit": Vector3(0, 1.655, -.092)}
static var _c := {}; static var _bahan: ShaderMaterial
static func helm_aman(n: String) -> bool: return n in ["asli", "cepak", "botak", "pendek"]
## ketebalan dasar yang ikut membentuk kepala, supaya sela helai tidak memperlihatkan kulit
static func isi(n: String) -> Callable:
	match n:
		"kribo": return func(d: Vector3) -> float: var q := Rupa.C + d * Rupa.R; return .36 * smoothstep(-.55, .05, d.y) * maxf(smoothstep(.045, .0, q.z), smoothstep(1.672, 1.702, q.y))
		"ikal": return func(d: Vector3) -> float: return .10 * smoothstep(-.2, .4, d.y)
		"burst": return func(d: Vector3) -> float: return .10 * smoothstep(.3, .75, d.y)
		"crop": return func(d: Vector3) -> float: return .05 * smoothstep(.3, .8, d.y)
		"jambul": return func(d: Vector3) -> float: return .07 * smoothstep(.35, .8, d.y)
		"undercut", "pendek", "sampir", "tengah", "mangkok", "mullet": return func(d: Vector3) -> float: return .035 * smoothstep(.1, .7, d.y)
		"gondrong", "bob", "poni", "panjang", "gelombang", "gimbal": return func(d: Vector3) -> float: return .04 * smoothstep(-.5, .3, d.y)
	return Callable()
## cukuran yang memudar: 0 = kulit, 1 = cepak penuh
const KUPING := Vector3(.080, 1.600, -.006)
static func _kuping(p: Vector3) -> float: return Vector3(absf(p.x) * .5 + KUPING.x * .5, p.y, p.z).distance_to(KUPING)
static func luntur(g: String, p: Vector3) -> float:
	match g:
		"crop": return smoothstep(1.590, 1.652, p.y)
		"undercut": return .35 + .65 * smoothstep(1.575, 1.640, p.y)
		"burst": return smoothstep(.028, .068, _kuping(p))
	return 1.0
static func _tekstur() -> ImageTexture:
	const W := 256; const H := 128; var r := RandomNumberGenerator.new(); r.seed = 7; var g := Image.create(W, H, false, Image.FORMAT_RGBA8); var K := []; for i in 4: for k in 26: K.append([i * 64 + r.randf_range(5, 59), r.randf_range(.9, 2.3), r.randf_range(.2, 1.0), r.randf_range(-2.5, 2.5), r.randf_range(.62, 1.05)])
	for y in H:
		var v := float(y) / H; var a := PackedFloat32Array(); var c := PackedFloat32Array(); a.resize(W); c.resize(W)
		for k: Array in K:
			var x: float = k[0] + k[3] * sin(v * 3.0 + k[2] * 9.0); var l: float = k[1] * (1.0 - .55 * v); if v > k[4]: continue
			for q in range(maxi(0, int(x - 3)), mini(W, int(x + 4))): var f := clampf(l - absf(q + .5 - x) + .5, 0, 1); if f > 0 and (f > a[q] or k[2] > c[q]): a[q] = maxf(a[q], f); c[q] = lerpf(c[q], k[2], f)
		for x in W: g.set_pixel(x, y, Color(c[x], c[x], c[x], a[x]))
	g.generate_mipmaps(); return ImageTexture.create_from_image(g)
static func bahan() -> ShaderMaterial:
	if _bahan == null: _bahan = ShaderMaterial.new(); _bahan.shader = load("res://aset/shader/rambut.gdshader"); _bahan.set_shader_parameter("helai", _tekstur())
	return _bahan
## satu akar p (n = arah keluar): d arah tumbuh (diratakan ke kulit), a berdiri, l panjang, b tarikan bumi, t tarikan lain, k/f ikal, y batas potong; {} = tidak ada helai
static func _helai(g: String, p: Vector3, n: Vector3, r: RandomNumberGenerator) -> Dictionary:
	var atas := smoothstep(1.650, 1.682, p.y); var x := absf(p.x); var sisi := signf(p.x) if x > .001 else 1.0; var bawah := Vector3(0, -1, 0); var pusar := p - Vector3(0, 1.72, -.035); pusar -= n * pusar.dot(n); pusar = pusar.normalized(); var depan := smoothstep(.02, .07, p.z)
	match g:
		"pendek": return {"d": pusar + Vector3(.25, 0, .1), "a": .16, "l": lerpf(.018, .044, atas), "b": 14}
		"undercut": return {} if atas < .45 else {"d": Vector3(-.22 - p.x * 2.0, 0, -1), "a": .13 + .16 * depan, "l": .105, "b": 15, "jaga": 1.06}
		"crop":
			if p.y < 1.640: return {}
			return {"d": Vector3(p.x * 4.0 + r.randf_range(-.45, .45), 0, .9), "a": .38 if atas > .5 else .16, "l": lerpf(.016, .044, atas), "b": 13, "y": 1.652, "w": .010, "n": 2, "jaga": 1.05, "buka": false}
		"burst":
			if _kuping(p) < .062 or p.y < 1.60 and p.z > -.05: return {}
			return {"d": pusar + Vector3(r.randf_range(-.8, .8), 0, r.randf_range(-.8, .8) + .3), "a": .5, "l": lerpf(.026, .062, atas) * (1.0 - .38 * depan), "b": 18, "k": .0085, "f": 210.0, "w": .008, "n": 2, "jaga": 1.09, "buka": false}
		"jambul":
			if atas < .35: return {"d": Vector3(0, -.8, -.5), "a": .06, "l": .026, "b": 8}
			return {"d": Vector3(0, .8, .2 + .4 * depan), "a": .55, "l": lerpf(.045, .080, depan), "b": 7, "t": Vector3(0, 0, -24)}
		"sampir":
			var ki := p.x > .030; if atas < .3: return {"d": Vector3(0, -.9, -.4), "a": .08, "l": .036, "b": 10}
			return {"d": Vector3(1.0 if ki else -1.0, 0, .30 * depan - .15), "a": .10 if ki else .34, "l": .050 if ki else .125, "b": 26, "y": 1.640}
		"tengah": return {"d": Vector3(sisi, 0, .25 * depan - .15), "a": .30, "l": lerpf(.045, .135, atas), "b": 25, "y": 1.628, "jaga": 1.06}
		"mangkok": return {"d": pusar, "a": .10, "l": .22, "b": 30, "y": 1.638 if p.z > .02 or pusar.z > .45 else 1.612, "jaga": 1.09, "buka": false}
		"jabrik": return {"d": Vector3(r.randf_range(-.6, .6), .5, r.randf_range(-.4, .6)), "a": 1.3, "l": lerpf(.014, .044, atas), "b": 0, "w": .008} if atas > .2 else {"d": Vector3(0, -.8, -.4), "a": .10, "l": .024, "b": 8}
		"mohawk": return {} if x > .020 or p.y < 1.62 and p.z > 0 else {"d": Vector3(r.randf_range(-.12, .12), .2, r.randf_range(-.2, .2)), "a": 2.5, "l": lerpf(.05, .085, atas), "b": 0, "w": .011, "n": 4}
		"ikal": return {"d": pusar + Vector3(r.randf_range(-.8, .8), 0, r.randf_range(-.8, .8)), "a": .55, "l": lerpf(.040, .072, atas), "b": 22, "k": .0095, "f": 190.0, "w": .008, "n": 2, "jaga": 1.10}
		"kribo": return {"d": Vector3(r.randf_range(-1, 1), r.randf_range(-1, 1), r.randf_range(-1, 1)), "a": .9, "l": .050, "b": 0, "k": .008, "f": 230.0, "w": .013, "jaga": 1.0, "n": 3}
		"mullet":
			if p.z < -.030 and p.y < 1.66: return {"d": bawah, "a": .12, "l": .17, "b": 12, "k": .003, "f": 45.0}
			return {"d": Vector3(sisi * .3, -.2, -.3) + pusar * .8, "a": .25, "l": lerpf(.026, .060, atas), "b": 14, "y": 1.640 if p.z > .03 else -9.0}
		"gondrong": return {"d": Vector3(sisi, -.1, -.22), "a": .22, "l": .30, "b": 30, "y": 1.455, "k": .003, "f": 38.0, "jaga": 1.055}
		"gimbal": return {"d": Vector3(sisi, 0, -.40), "a": .30, "l": .20, "b": 30, "w": .0085, "tali": true, "jaga": 1.08, "k": .002, "f": 40.0}
		"bob": return {"d": Vector3(1.0 if p.x > .022 else -1.0, -.1, -.10), "a": .20, "l": .27, "b": 30, "y": 1.512 + .012 * smoothstep(0, .08, -p.z), "jaga": 1.065, "masuk": 1.0}
		"poni":
			if p.z > .015 and x < .060 and p.y > 1.655: return {"d": Vector3(p.x * .8, 0, 1), "a": .16, "l": .11, "b": 34, "y": 1.630, "jaga": 1.10, "n": 2, "buka": false}
			return {"d": Vector3(sisi, -.1, -.20), "a": .18, "l": .46, "b": 30, "y": 1.345, "jaga": 1.055}
		"panjang": return {"d": Vector3(sisi, -.1, -.20), "a": .18, "l": .46, "b": 30, "y": 1.335, "jaga": 1.055}
		"gelombang": return {"d": Vector3(1.0 if p.x > .018 else -1.0, -.05, -.18), "a": .26, "l": .48, "b": 27, "y": 1.335, "jaga": 1.08, "k": .0075, "f": 42.0}
	if IKAT.has(g):   # ditarik ke satu ikatan
		var t: Vector3 = IKAT[g] - p; return {"d": t, "a": .06, "l": t.length() * 1.15, "b": 0, "ke": IKAT[g], "jaga": 1.03}
	return {}
static func buat(g: String, topi: bool, ringkas := false) -> ArrayMesh:
	var kunci := g + str(topi) + str(ringkas); if _c.has(kunci): return _c[kunci]
	var r := RandomNumberGenerator.new(); r.seed = 11; var V := PackedVector3Array(); var N := PackedVector3Array(); var U := PackedVector2Array(); var W := PackedColorArray(); var I := PackedInt32Array(); var J := 1300 if not ringkas else 380; var A := [V, N, U, W, I]; var bentuk := isi(g)
	if g not in ["asli", "cepak", "botak"]:
		for i in J:
			var y := 1.0 - 2.0 * (i + .5) / J; var f := i * 2.399963; var q := sqrt(1 - y * y); var a := (Vector3(cos(f) * q, y, sin(f) * q) + Vector3(r.randf_range(-.03, .03), r.randf_range(-.03, .03), r.randf_range(-.03, .03))).normalized(); var p := Rupa.C + a * Rupa.R
			if y < -.75 or Rupa.garis(p) < .5 or (topi and p.y > 1.650): continue
			var n := (a / Rupa.R).normalized(); var h := _helai(g, p, n, r); if h.is_empty(): continue
			var d0: Vector3 = h.d; d0 = (d0 - n * d0.dot(n)).normalized() + n * float(h.a); h.d = d0; h.kasar = ringkas; h.t = Vector3(0, -float(h.b), 0) + h.get("t", Vector3.ZERO)
			for k in h.get("n", 1): _pita(A, p + (n * .10 * (bentuk.call(a) if bentuk.is_valid() and not topi else 0.0)), n, h, r, a)
		A.append(A[0].size())
		if IKAT.has(g) and not (topi and IKAT[g].y > 1.64): _ikatan(A, g, r)
	if V.is_empty() and A[0].is_empty(): _c[kunci] = null; return null
	var B := []; B.resize(Mesh.ARRAY_MAX); B[Mesh.ARRAY_VERTEX] = A[0]; B[Mesh.ARRAY_NORMAL] = A[1]; B[Mesh.ARRAY_TEX_UV] = A[2]; B[Mesh.ARRAY_COLOR] = A[3]; B[Mesh.ARRAY_INDEX] = A[4]; B[Mesh.ARRAY_TEX_UV2] = _berat(g, A); var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, B); m.custom_aabb = AABB(Vector3(-.3, 1.1, -.4), Vector3(.6, .85, .7)); _c[kunci] = m; return m
## seberapa tiap titik ikut mengayun (UV2.x): ekor kuda paling bebas, rambut panjang mulai dari leher, poni sedikit
static func _berat(g: String, A: Array) -> PackedVector2Array:
	var U := PackedVector2Array(); var V: PackedVector3Array = A[0]; var C: PackedColorArray = A[3]; U.resize(V.size()); var ekor := g in ["ekor", "kuncir"]; var I: Vector3 = IKAT.get(g, Vector3.ZERO)
	for i in V.size():
		var p := V[i]; var w := pow(smoothstep(1.545, 1.34, p.y), 1.2)
		if ekor: w = pow(clampf(p.distance_to(I) / .29, 0, 1), 1.4) if p.z < -.078 and p.y < I.y + .02 and C[i].a > .99 and i >= A[5] else 0.0
		elif g in ["tengah", "sampir", "jambul", "poni", "bob"]: w = maxf(w, .16 * C[i].g * C[i].g)
		U[i] = Vector2(w, 0)
	return U
## satu pita mengikuti arah tumbuh, ditarik bumi, dan tidak menembus kepala, leher, atau bahu
static func _pita(A: Array, akar: Vector3, n0: Vector3, h: Dictionary, r: RandomNumberGenerator, _a: Vector3) -> void:
	var L: float = h.l * r.randf_range(.82, 1.12); var kasar: bool = h.get("kasar", false); var S := 3 if kasar else clampi(ceili(L / (.007 if float(h.get("k", 0.0)) > .005 and L < .1 else (.016 if float(h.get("k", 0.0)) > .005 else .022))), 3, 24); var d: Vector3 = (h.d as Vector3).normalized(); d = (d + Vector3(r.randf_range(-.10, .10), r.randf_range(-.10, .10), r.randf_range(-.10, .10))).normalized(); var p := akar; var dl := L / S; var w: float = h.get("w", .0125) * r.randf_range(.8, 1.25); var batas: float = float(h.get("y", -9.0)) + r.randf_range(-.007, .007); if kasar: w *= 2.0
	var lapis := r.randf(); var jaga: float = 1.0 + (float(h.get("jaga", 1.035)) - 1.0) * lerpf(.45, 1.15, lapis); var ikal: float = h.get("k", 0.0); var f: float = h.get("f", 0.0); var fase := r.randf() * TAU; var kol := r.randi() % 4; var warna := r.randf(); var tali: bool = h.get("tali", false); var T := []; var lalu := 0.0; var ke = h.get("ke")
	for k in S + 1:
		T.append(p); if k == S or p.y < batas: break
		if ke != null:
			var t: Vector3 = ke - p; var nn := ((p - Rupa.C) / Rupa.R / Rupa.R).normalized()
			if t.length() < .012: break
			t -= nn * t.dot(nn) * .8; d = d.lerp(t.normalized(), .5).normalized()
		d = (d + (h.t as Vector3) * dl * (.4 if batas < 1.60 and p.y > 1.640 and p.z > .02 else 1.0)).normalized(); p += d * dl; p = _luar(p, jaga, h.get("masuk", 0.0), h.get("buka", true)); lalu += dl; d = (p - T[-1]).normalized()
	if T.size() < 3: return
	var M := T.size(); var o: int = A[0].size(); var bentuk := []; var sisi_ := []; var luar_ := []
	for k in M:
		var arah: Vector3 = (T[mini(k + 1, M - 1)] - T[maxi(k - 1, 0)]).normalized(); var keluar := _normal(T[k]); var sp := arah.cross(keluar); sp = sp.normalized() if sp.length() > .1 else arah.cross(Vector3.RIGHT).normalized(); sisi_.append(sp); luar_.append(keluar)
		var s := k * dl; var mulai := minf(1.0, s / .02); bentuk.append(T[k] + (sp * cos(s * f + fase) + keluar * (sin(s * f + fase) * .7 + .4)) * ikal * mulai)
	for silang in (2 if tali else 1):
		var o2: int = A[0].size()
		for k in M:
			var v := float(k) / (M - 1); var l := w * (lerpf(1.0, .62, v * v) if not tali else 1.0 - .5 * smoothstep(.8, 1.0, v)); var sp: Vector3 = sisi_[k] if silang == 0 else luar_[k]; var nn: Vector3 = (luar_[k] * .85 + n0 * .15).normalized()
			for e in [-1.0, 1.0]: A[0].append(bentuk[k] + sp * l * .5 * e); A[1].append((nn + sp * e * (.55 if tali else .25)).normalized()); A[2].append(Vector2((kol + .5 + e * (.12 if tali else .46)) * .25, v * .97)); A[3].append(Color(warna, v if not tali else v * .72, lerpf(.35, 1.0, clampf(maxf(lapis, v * 1.3), 0, 1))))
			if k: var z := o2 + k * 2; for q in [z - 2, z, z - 1, z - 1, z, z + 1]: A[4].append(q)
static func _normal(p: Vector3) -> Vector3:
	if p.y > 1.56: return ((p - Rupa.C) / Rupa.R / Rupa.R).normalized()
	return Vector3(p.x, .012, p.z * .8).normalized()
static func _luar(p: Vector3, jaga: float, masuk: float, buka := true) -> Vector3:
	if p.z > .03 and p.y > 1.61: jaga = maxf(jaga, 1.075 if buka else 1.125)   # dahi
	var q := (p - Rupa.C) / Rupa.R; var l := q.length(); if l < jaga and l > .01: p = Rupa.C + q / l * jaga * Rupa.R
	if p.y < 1.615:   # telinga, rahang, leher
		var e := Vector2(.083, .080).lerp(Vector2(.064, .066), smoothstep(1.555, 1.50, p.y)) * (1.0 + (jaga - 1.0) * 1.6) * (1.0 - .06 * masuk * smoothstep(1.56, 1.51, p.y)); var a := Vector2(p.x, p.z + .004) / e; var j := a.length(); if j < 1 and j > .01: a = a / j * e; p.x = a.x; p.z = a.y - .004
	if buka and p.z > .030 and p.y > 1.49 and p.y < 1.652: var bk := lerpf(.040, .067, smoothstep(1.652, 1.605, p.y)); if absf(p.x) < bk and jaga > 1.045: p.x = lerpf(p.x, (signf(p.x) if absf(p.x) > .002 else 1.0) * bk, .45)   # helai panjang membuka muka
	if p.y < 1.485:   # bahu: jatuh ke depan atau ke belakang
		var t := smoothstep(1.485, 1.40, p.y); var z := lerpf(.055, .100, t) * jaga; p.x = clampf(p.x, -.112, .112)
		if p.z >= .012: p.z = maxf(p.z, z + .012)
		else: p.z = minf(p.z, -z - .008)
	return p
static func _ikatan(A: Array, g: String, r: RandomNumberGenerator) -> void:
	var I: Vector3 = IKAT[g]
	if g == "cepol":
		for i in 150:
			var y := 1.0 - 2.0 * (i + .5) / 150; var f := i * 2.399963; var q := sqrt(1 - y * y); var n := Vector3(cos(f) * q, y, sin(f) * q); var p := CEPOL + n * .033; var d := n.cross(Vector3(.2, .6, .8)).normalized(); var T := []; for k in 6: T.append(CEPOL + n.rotated(n.cross(d).normalized(), k * .30) * (.033 + .003 * sin(k * 1.2 + i)))
			_lurus(A, T, CEPOL, r, .012)
		return
	if g == "jepit":   # digulung ke atas lalu dicapit, ujungnya mekar di atas jepitan
		for i in 170:
			var a := r.randf_range(-1, 1); var x := a * .024; var p := Vector3(x, 1.560 + r.randf() * .035, -.088 - .016 * (1.0 - a * a)); var l := r.randf_range(.13, .20); var T := []; var d := Vector3(-a * .1, 1, -.12).normalized(); var mekar := r.randf_range(-1, 1)
			for k in 9: T.append(p); var f := k / 8.0; d = (d + Vector3(mekar * 2.6 * f * f, -5.5 * f * f, -2.2 * f * f + (.9 if f < .5 else 0.0)) * l).normalized(); p += d * l / 8; p.z = minf(p.z, -.088 - .014 * sin(minf(f * 2.0, 1.0) * PI))
			_lurus(A, T, Vector3.ZERO, r, .012)
		for ks in 10:   # helai lepas di sisi muka
			var s := -1.0 if ks < 5 else 1.0; var k := ks % 5; var p := Vector3(s * (.058 + r.randf() * .010), 1.680 - k * .004, .050 - r.randf() * .016); var T := []; var pj := r.randf_range(.0095, .0135); for q in 12: T.append(p + Vector3(s * (.016 * sin(q * .30) + .001 * q), -q * pj, .006 * sin(q * .45 + k)))
			_lurus(A, T, Vector3(0, 1.6, 0), r, .007)
		_capit(A); return
	var L := .17 if g == "kuncir" else .30
	for i in 150:
		var a := r.randf() * TAU; var b := sqrt(r.randf()) * .016; var p := I + Vector3(cos(a) * b, sin(a) * b, -.004); var d := Vector3(cos(a) * .30, .25 + sin(a) * .25 if g == "ekor" else -.3, -.9).normalized(); var T := []; var l := L * r.randf_range(.75, 1.05); var S := 12
		for k in S: T.append(p); d = (d + Vector3(-p.x * 5.0, -13.0, 0) * l / S).normalized(); p += d * l / S; p.z = minf(p.z, -.082 - .02 * smoothstep(1.50, 1.42, p.y) - .012 * (sin(a) * .5 + .5)); p.x = clampf(p.x, -.034, .034)
		_lurus(A, T, Vector3(0, 0, 0), r, .013)
## jepit rambut: dua rahang bergigi yang berengsel di tengah; COLOR.a rendah = plastik, bukan rambut
static func _capit(A: Array) -> void:
	var P := Vector3(0, 1.622, -.112)
	var lempeng := func(T: Array, w: Vector3) -> void:
		var o: int = A[0].size()
		for k in T.size():
			var n: Vector3 = Vector3((T[k] as Vector3).x * 9.0, 0, -1).normalized()
			for e in [-1.0, 1.0]: A[0].append(T[k] + w * e); A[1].append(n); A[2].append(Vector2(.5, .1)); A[3].append(Color(.5, 0, 1, .2))
			if k: var z := o + k * 2; for q in [z - 2, z, z - 1, z - 1, z, z + 1]: A[4].append(q)
	for s in [-1.0, 1.0]:
		for g in 6:
			var y := lerpf(-.034, .034, g / 5.0); var T := []
			for k in 7: var a := k / 6.0; T.append(P + Vector3(s * (.004 + .030 * sin(a * 2.3)), y * (1.0 - .30 * a), -.012 * cos(a * 1.4) + .026 * a * a)); 
			lempeng.call(T, Vector3(0, .0030, 0))
		var B := []; for k in 7: var a := k / 6.0; B.append(P + Vector3(s * (.009 + .007 * sin(a * PI)), lerpf(-.036, .036, a), -.0135 - .003 * sin(a * PI))); 
		lempeng.call(B, Vector3(s * .007, 0, .003))
		var S := []; for k in 4: S.append(P + Vector3(s * (.004 + k * .007), 0, -.014 - k * .007)); 
		lempeng.call(S, Vector3(0, .011, 0))
static func _lurus(A: Array, T: Array, pusat: Vector3, r: RandomNumberGenerator, w: float) -> void:
	var o: int = A[0].size(); var M := T.size(); var kol := r.randi() % 4; var warna := r.randf(); var lapis := r.randf_range(.5, 1.0)
	for k in M:
		var v := float(k) / (M - 1); var arah: Vector3 = (T[mini(k + 1, M - 1)] - T[maxi(k - 1, 0)]).normalized(); var n: Vector3 = (T[k] - pusat).normalized() if pusat != Vector3.ZERO else Vector3(T[k].x * 18.0, .05, -1).normalized(); var s := arah.cross(n).normalized()
		for e in [-1.0, 1.0]: A[0].append(T[k] + s * w * .5 * e); A[1].append((n + s * e * .3).normalized()); A[2].append(Vector2((kol + .5 + e * .46) * .25, v * .97)); A[3].append(Color(warna, v if pusat == Vector3.ZERO else v * .7, lapis))
		if k: var z := o + k * 2; for q in [z - 2, z, z - 1, z - 1, z, z + 1]: A[4].append(q)
## pasang ke orang (di tulang kepala); gaya "" atau tanpa helai = lepas
static func pasang(o: Orang, b: Dictionary, g: String, topi: String, warna: Color, lebar := 0.0, ringkas := false) -> void:
	var m := buat(g, topi != "", ringkas) if topi != "kerudung" else null; var x: MeshInstance3D = o.get_meta("helai") if o.has_meta("helai") else null
	o.set_meta("berhelai", m != null)
	if m == null:
		if x: x.visible = false
		return
	if x == null:
		var r: Skeleton3D = o.luwes.get_parent(); var t := tulang(r); var a := BoneAttachment3D.new(); a.bone_name = r.get_bone_name(t); r.add_child(a); x = MeshInstance3D.new(); x.material_override = bahan(); x.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; a.add_child(x); if ringkas: x.visibility_range_end = 45.0
		o.set_meta("helai", x); o.set_meta("balik", r.get_bone_global_rest(t).affine_inverse())
	x.visible = true; x.mesh = m; x.transform = o.get_meta("balik") * Rupa.letak(b) * Transform3D(Basis.from_scale(Vector3(1 + .075 * lebar, 1, 1)), Vector3.ZERO); x.set_instance_shader_parameter("warna", Rupa._v4(warna if warna.a > 0 else Color(.010, .0085, .008)))
## helm menutup rambut: helai yang tebal disembunyikan selama helm dipakai
static func helm(o: Orang) -> void:
	if o.get_meta("berhelai", false): (o.get_meta("helai") as Node3D).visible = not (o.helm.visible or (o.proyek != null and o.proyek.visible))
static func tulang(r: Skeleton3D) -> int:
	for b in r.get_bone_count(): if r.get_bone_name(b).replace("_", ".") == "DEF-head": return b
	return -1
