class_name Rupa
## Rupa tokoh utama: tiga dasar badan, bentuk muka dan badan, warna kulit, kumis dan jenggot, rambut.
## Semua ukuran kepala memakai "ruang baku" (kepala dasar pertama: mata 1,613 m). Tiap dasar punya letak mata dan ukuran sendiri.
const DASAR := [
	{"n": "Cowok 1", "m": "rp_pemain", "mata": Vector3(0, 1.613, .090), "s": 1.0, "t": 1.74, "kulit": Color(.533, .240, .167), "p": false, "asia": 1.0, "kilap": .006},
	{"n": "Cowok 2", "m": "rp_pemain2", "mata": Vector3(0, 1.632, .103), "s": 1.0, "t": 1.76, "kulit": Color(.520, .235, .140), "p": false, "asia": 1.7, "kilap": .030},
	{"n": "Cewek", "m": "rp_pemain3", "mata": Vector3(0, 1.538, .101), "s": .94, "t": 1.65, "kulit": Color(.560, .260, .135), "p": true, "asia": .45, "kilap": .060}]
## orang di jalan dari pindaian yang sama: [dasar, tinggi]
const WARGA := {"rp_pria1": [1, 1.76], "rp_pria2": [0, 1.71], "rp_wanita": [2, 1.63]}
const MATA := Vector3(0, 1.613, .090); const C := Vector3(0, 1.612, .002); const R := Vector3(.0785, .103, .0965)
const KULIT := [Color(0, 0, 0, 0), Color(.700, .420, .310), Color(.600, .335, .220), Color(.480, .250, .150), Color(.375, .180, .100), Color(.270, .122, .066), Color(.180, .078, .043), Color(.095, .042, .026)]
## [kunci, nama]; nilai -1..1
const MUKA := [["lebar", "Lebar muka"], ["rahang", "Rahang"], ["dagu", "Panjang dagu"], ["pipi", "Pipi"], ["mancung", "Hidung mancung"], ["hidung", "Lebar hidung"], ["mata", "Besar mata"], ["miring", "Sudut mata"], ["bibir", "Tebal bibir"], ["telinga", "Telinga"]]
const BADAN := [["gemuk", "Kurus - gemuk"], ["tinggi", "Pendek - tinggi"]]
const JENGGOT := {"asli": "Biarkan", "bersih": "Cukur bersih", "tipis": "Kumis tipis", "tebal": "Kumis tebal", "kambing": "Jenggot dagu", "bulat": "Kumis dan jenggot", "brewok_t": "Brewok tipis", "brewok": "Brewok tebal"}
static var _d := {}
static func ada(b: int) -> bool: return OrangAsli.ada(DASAR[b].m)
static func baku(p: Vector3, b: Dictionary) -> Vector3: return (p - b.mata) / b.s + MATA
static func asal(q: Vector3, b: Dictionary) -> Vector3: return (q - MATA) * b.s + b.mata
static func letak(b: Dictionary) -> Transform3D: return Transform3D(Basis.from_scale(Vector3.ONE * b.s), b.mata - MATA * b.s)
static func bulat(x: float, a: float) -> float: return exp(-x * x / (a * a))
## seberapa sebuah titik kulit kepala ada di daerah tumbuh rambut (0..1)
static func garis(p: Vector3) -> float:
	var y := 1.562
	if p.z > .056 or absf(p.x) < .046 and p.z > .02: y = 1.670 + maxf(0, absf(p.x) - .036) * .10
	elif p.z > .040: y = lerpf(1.612, 1.670, smoothstep(.040, .056, p.z))
	elif p.z > -.016: y = 1.612 if absf(p.x) > .03 else 1.60
	elif p.z > -.030: y = lerpf(1.562, 1.612, smoothstep(-.030, -.016, p.z))
	return smoothstep(y - .006, y + .007, p.y)
## bekas helai rambut yang ikut terpindai di pelipis dan rahang diratakan jadi kulit
static func _halus(a: Array, P: PackedVector3Array, K: PackedVector3Array, L: PackedFloat32Array, b: Dictionary) -> void:
	var N: PackedVector3Array = a[Mesh.ARRAY_NORMAL]; var I: PackedInt32Array = a[Mesh.ARRAY_INDEX]; var id := {}; var wakil := PackedInt32Array(); wakil.resize(P.size()); var T := {}; var B := PackedFloat32Array(); B.resize(P.size())
	for v in P.size(): var q := Vector3i(P[v] * 20000.0); wakil[v] = id.get_or_add(q, v)
	for v in P.size():   # seberapa boleh diratakan: pelipis, dahi atas, rahang; mata, alis tengah, hidung, mulut tidak
		var p := K[v]; var x := absf(p.x); if L[v] > .9 or p.y < 1.50 or p.z > .096: continue
		B[v] = smoothstep(.043, .054, x) if p.y > 1.598 and p.y < 1.626 else maxf(smoothstep(.034, .048, x), smoothstep(1.645, 1.656, p.y))
	for k in range(0, I.size(), 3):
		var t := [wakil[I[k]], wakil[I[k + 1]], wakil[I[k + 2]]]; if K[t[0]].y < 1.46 or B[t[0]] + B[t[1]] + B[t[2]] <= 0: continue
		for z in 3: var s: Dictionary = T.get_or_add(t[z], {}); s[t[(z + 1) % 3]] = true; s[t[(z + 2) % 3]] = true
	for u in 9:
		var Q := {}
		for v: int in T:
			if B[v] <= 0: continue
			var j := Vector3.ZERO; var n := 0
			for w: int in T[v]: if L[w] < .9: j += P[w]; n += 1
			if n > 2: Q[v] = P[v].lerp(j / n, .55 * B[v])
		for v: int in Q: P[v] = Q[v]
	var M := {}
	for k in range(0, I.size(), 3):
		var x := wakil[I[k]]; var y := wakil[I[k + 1]]; var z := wakil[I[k + 2]]; if not (T.has(x) and T.has(y) and T.has(z)): continue
		var n := (P[z] - P[x]).cross(P[y] - P[x]); for v in [x, y, z]: M[v] = M.get(v, Vector3.ZERO) + n
	for v in P.size():
		var w := wakil[v]
		if B[w] > 0:
			P[v] = P[w]; K[v] = baku(P[v], b)
			if M.has(w): N[v] = N[v].lerp((M[w] as Vector3).normalized(), B[w]).normalized()
	a[Mesh.ARRAY_NORMAL] = N; a[Mesh.ARRAY_VERTEX] = P
## isi awal per dasar: letak baku, tanda kulit, rambut, jenggot
static func _siapkan(b: Dictionary) -> Dictionary:
	if _d.has(b.m): return _d[b.m]
	var d := OrangAsli._buka(b.m); var P: PackedVector3Array = d.a[Mesh.ARRAY_VERTEX]; var n := P.size(); var K := PackedVector3Array(); var L := PackedFloat32Array(); var U := PackedVector2Array(); var T := PackedByteArray(); var kepala := PackedInt32Array(); var badan := PackedInt32Array(); K.resize(n); L.resize(n); U.resize(n); T.resize(n * 4); var panjang: PackedByteArray = d.get("rambut", PackedByteArray())
	for v in n:
		var p := baku(P[v], b); K[v] = p; U[v] = Vector2(P[v].x, P[v].y) * (1.74 / float(b.t)); var r := 0.0; var muka := smoothstep(.040, .062, p.z); var pj := panjang.size() > 0 and panjang[v] == 1
		if panjang.size(): r = 1.0 if pj else 0.0
		elif absf(p.x) < .13 and p.y > 1.49: r = lerpf(smoothstep(1.50, 1.53, p.y) * (1.0 if p.z < .012 or p.y > 1.60 else 0.0), smoothstep(1.652, 1.674, p.y), muka)
		if panjang.size() and not pj and p.y > 1.50 and p.z < .092 and (absf(p.x) > (.0425 if p.y > 1.622 and p.y < 1.638 else (.031 if p.y > 1.638 else .0405)) or p.y > 1.650): r = .5   # sisa helai rambut yang tergambar di pipi dan dahi
		L[v] = r; var lengan := absf(P[v].x) > .17 and P[v].y > 1.0; T[v * 4] = 255 if (lengan or p.y > 1.36) and not pj else 0
		if absf(p.x) < .085 and p.y > 1.485 and p.y < 1.600 and p.z > -.004:   # daerah jenggot: rahang, dagu, atas bibir; bibirnya sendiri tidak
			var bibir := maxf(0, 1.0 - pow(p.x / .027, 2) - pow((p.y - 1.549) / .0105, 2)) if p.z > .08 else 0.0; var atas := lerpf(1.596, 1.572, smoothstep(.02, .06, p.z)); T[v * 4 + 1] = roundi(255.0 * smoothstep(atas + .012, atas - .012, p.y) * smoothstep(1.494, 1.514, p.y - maxf(0, .05 - p.z) * .75) * (1.0 - smoothstep(0, .35, bibir)) * smoothstep(-.004, .012, p.z))
		if pj and p.y < 1.462: T[v * 4 + 2] = 255   # rambut di atas baju: nanti jadi kain
		if lengan: T[v * 4 + 3] = roundi(255.0 * smoothstep(.70, .67, absf(P[v].x)))
		elif P[v].y > 1.0 and p.y < 1.47: T[v * 4 + 3] = 255
		if p.y > 1.44: kepala.append(v)
		if p.y < 1.50: badan.append(v)
	if panjang.size(): _halus(d.a, P, K, L, b)
	_d[b.m] = {"a": d.a, "l": d.l, "P": P, "N": d.a[Mesh.ARRAY_NORMAL], "K": K, "L": L, "U": U, "T": T, "kepala": kepala, "badan": badan, "panjang": panjang.size() > 0}; return _d[b.m]
static var _t := {}
static func _telinga() -> Dictionary:   # daun telinga dari dasar pertama, untuk dasar yang telinganya tidak ikut terpindai
	if _t.size(): return _t
	var d := _siapkan(DASAR[0]); var K: PackedVector3Array = d.K; var I: PackedInt32Array = d.a[Mesh.ARRAY_INDEX]; var peta := {}; var p := PackedVector3Array(); var n := PackedVector3Array(); var x := PackedInt32Array()
	for k in range(0, I.size(), 3):
		var ya := true
		for z in 3: var q := K[I[k + z]]; ya = ya and absf(q.x) > .066 and q.y > 1.552 and q.y < 1.634 and q.z > -.045 and q.z < .022
		if not ya: continue
		for z in 3:
			var v := I[k + z]
			if not peta.has(v): peta[v] = p.size(); p.append(K[v]); n.append(d.N[v])
			x.append(peta[v])
	_t = {"p": p, "n": n, "i": x}; return _t
static func _janggut(j: String, p: Vector3) -> float:   # kepadatan bulu di satu titik
	var x := absf(p.x); var kumis := smoothstep(.034, .026, x) * smoothstep(1.550, 1.558, p.y + x * .10) * smoothstep(1.576, 1.566, p.y + x * .24) * smoothstep(.075, .085, p.z); var tepi := smoothstep(.040, .033, x) * smoothstep(.024, .030, x) * smoothstep(1.568, 1.560, p.y) * smoothstep(.06, .075, p.z); var dagu := smoothstep(.036, .028, x) * smoothstep(1.538, 1.531, p.y) * smoothstep(.045, .060, p.z)
	match j:
		"tipis": return kumis * .55
		"tebal": return kumis
		"kambing": return dagu * smoothstep(.028, .018, x) * 1.0
		"bulat": return maxf(maxf(kumis, tepi), dagu)
		"brewok_t": return .55
		"brewok": return 1.0
	return 0.0
## jaring badan lengkap sesuai pilihan. g: dasar, muka{}, badan{}, rambut, jenggot
static func bangun(b: Dictionary, g: Dictionary) -> ArrayMesh:
	var d := _siapkan(b); var P: PackedVector3Array = d.P.duplicate(); var N: PackedVector3Array = d.N.duplicate(); var K: PackedVector3Array = d.K; var L: PackedFloat32Array = d.L; var T: PackedByteArray = d.T.duplicate(); var n := P.size(); var W := PackedColorArray(); W.resize(n); var s: float = b.s
	var ganti: bool = g.rambut != "asli"; var isi: Callable = Rambut.isi(g.rambut) if g.get("topi", "") == "" else Callable(); var m: Dictionary = g.get("muka", {}); var j: String = g.get("jenggot", "asli"); var bd: Dictionary = g.get("badan", {}); var gemuk: float = bd.get("gemuk", 0.0)
	for v in n: W[v] = Color(L[v], 0, 0)
	if ganti:
		for v: int in d.kepala if not d.panjang else range(n):
			var l := L[v]; var p := K[v]
			if p.y > 1.52 and p.y < 1.80:
				var ds := p - C; var arah := (ds / R).normalized(); var h := garis(C + arah * R); W[v].g = h
				if l > (.9 if d.panjang else 0.0) and not (not d.panjang and absf(p.x) > .076 and p.y < 1.637 and p.z > -.040 and p.z < .030):
					var r := l if d.panjang else l * smoothstep(1.52, 1.575, p.y); var tebal: float = 1.0 + (isi.call(arah) if h > .3 and isi.is_valid() else 0.0) * h; var q := ds / R; var pj := q.length()
					if d.panjang: pj *= 1.0 + .13 * bulat(p.y - 1.592, .042) * bulat(p.z + .008, .040)   # tempat telinga
					if d.panjang and p.y < 1.60:   # sisi dan belakang: rahang dan leher
						var lr := Vector2(.0560, .0600); var bawah := smoothstep(1.60, 1.52, p.y); var a := Vector2(p.x, p.z + .004); var e := (a / lr).length(); var z := Vector3(p.x, p.y, p.z); if e > .01: a = a / e; z = Vector3(a.x, p.y, a.y - .004)
						var k1 := C + q / pj * tebal * R; k1.y = lerpf(k1.y, p.y, bawah); P[v] = asal(k1.lerp(z, bawah * .8), b)
					elif pj > tebal or isi.is_valid(): P[v] = P[v].lerp(asal(C + q / pj * tebal * R, b), r)
					N[v] = N[v].lerp((q / R).normalized(), r * .92).normalized()
			elif d.panjang and l > .5 and p.y > 1.43:   # rambut di leher: rapatkan ke leher
				var a := Vector2(p.x, p.z + .004); var e := (a / Vector2(.0560, .0600)).length(); var lebar := 1.0 + pow(smoothstep(1.50, 1.43, p.y), 2) * .55
				if e > lebar: a = a / e * lebar; P[v] = asal(Vector3(a.x, p.y, a.y - .004), b)
				N[v] = Vector3(a.x, .1, a.y).normalized()
			elif d.panjang and l > .5: P[v] -= N[v] * .012
	if j != "asli":
		for v: int in d.kepala:
			var t := T[v * 4 + 1] / 255.0; if t <= 0: continue
			var r := _janggut(j, K[v]) * t; W[v].b = r; P[v] += N[v] * r * .0035
	if b.asia > 0: _asia(P, K, d.kepala, s, b.asia)
	if m.size(): _muka(P, K, d.kepala, m, s)
	if gemuk != 0.0:
		for v: int in d.badan:
			var p := K[v]; var y := P[v].y / float(b.t); var x := absf(P[v].x) / float(b.t); var kuat := .0
			if x > .40 or y < .06: continue
			if x > .11: kuat = .010 * smoothstep(.40, .33, x)   # lengan
			elif y > .50: kuat = .016 + .030 * bulat(y - .60, .075) * smoothstep(-.4, .7, N[v].z) + .010 * bulat(y - .60, .08)
			else: kuat = .014 * smoothstep(.08, .22, y)
			kuat *= smoothstep(.86, .80, y); P[v] += N[v] * kuat * (gemuk if gemuk > 0 else gemuk * .55)
	var lod: Dictionary = d.l; var A: Array = d.a.duplicate()
	if d.panjang and ganti and g.rambut != "botak_":
		var t := _telinga(); var o := P.size(); var pipi := 0; var dk := 9.0
		for v in n: var e := K[v].distance_squared_to(Vector3(.040, 1.572, .080)); if e < dk: dk = e; pipi = v
		var tulang := -1; for v in n: if K[v].y > 1.66: tulang = A[Mesh.ARRAY_BONES][v * 4]; break
		var pj: int = t.p.size(); var uv: PackedVector2Array = A[Mesh.ARRAY_TEX_UV].duplicate(); var u2: PackedVector2Array = d.U.duplicate(); var tg: PackedFloat32Array = A[Mesh.ARRAY_TANGENT].duplicate(); var bn: PackedInt32Array = A[Mesh.ARRAY_BONES].duplicate(); var wt: PackedFloat32Array = A[Mesh.ARRAY_WEIGHTS].duplicate()
		for v in pj: P.append(asal(t.p[v] * Vector3(.955, 1, 1), b)); N.append(t.n[v]); uv.append(uv[pipi]); u2.append(Vector2(0, 1.6)); tg.append_array([1.0, 0.0, 0.0, 1.0]); bn.append_array([tulang, 0, 0, 0]); wt.append_array([1.0, 0.0, 0.0, 0.0]); W.append(Color(0, 0, 0)); T.append_array([255, 0, 0, 0])
		var ti := PackedInt32Array(); for v in t.i: ti.append(v + o)
		A[Mesh.ARRAY_TEX_UV] = uv; d = d.duplicate(); d.U = u2; A[Mesh.ARRAY_TANGENT] = tg; A[Mesh.ARRAY_BONES] = bn; A[Mesh.ARRAY_WEIGHTS] = wt; var ix: PackedInt32Array = A[Mesh.ARRAY_INDEX].duplicate(); ix.append_array(ti); A[Mesh.ARRAY_INDEX] = ix; lod = {}
		for k in d.l: var x: PackedInt32Array = d.l[k].duplicate(); x.append_array(ti); lod[k] = x
	A[Mesh.ARRAY_VERTEX] = P; A[Mesh.ARRAY_NORMAL] = N; A[Mesh.ARRAY_TEX_UV2] = d.U; A[Mesh.ARRAY_COLOR] = W; A[Mesh.ARRAY_CUSTOM0] = T
	var h := ArrayMesh.new(); h.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A, [], lod, Mesh.ARRAY_CUSTOM_RGBA8_UNORM << Mesh.ARRAY_FORMAT_CUSTOM0_SHIFT); return h
## wajah hasil pindai aslinya orang Eropa; ini menggesernya jadi wajah Asia Tenggara: batang hidung rendah, cuping lebar, mata lebih datar, tulang pipi maju
static func _asia(P: PackedVector3Array, K: PackedVector3Array, kepala: PackedInt32Array, s: float, kuat: float) -> void:
	for v in kepala:
		var p := K[v]; if p.y < 1.49 or p.y > 1.68 or p.z < .0: continue
		var x := absf(p.x); var tanda := signf(p.x); var t := Vector3.ZERO; var h := bulat(x, .013)
		t.z -= .0095 * h * bulat(p.y - 1.606, .016) * smoothstep(.080, .100, p.z)   # batang hidung
		var ujung := bulat(x, .016) * bulat(p.y - 1.581, .012) * smoothstep(.098, .112, p.z); t.z -= .0085 * ujung; t.y += .0022 * ujung
		var cuping := bulat(p.y - 1.576, .011) * bulat(x - .013, .010) * smoothstep(.088, .100, p.z); t.x += tanda * .0042 * cuping
		t.z -= .0030 * bulat(p.y - 1.634, .012) * smoothstep(.05, .0, x)   # tulang alis
		t += Vector3(tanda * .0032, .001, .0042) * bulat(x - .052, .019) * bulat(p.y - 1.588, .017) * smoothstep(.03, .06, p.z)   # tulang pipi
		var o := Vector2(x - .028, p.y - 1.613); var a := bulat(o.length(), .017)
		t.z += .0026 * bulat(o.x, .018) * bulat(p.y - 1.6225, .006); t.y -= .0024 * bulat(o.x, .018) * bulat(p.y - 1.6205, .0045)   # kelopak lebih penuh, lipatan rendah
		t.y += .0016 * a * clampf(o.x / .012, -1, 1); t.y -= .0012 * bulat(o.x + .014, .006) * bulat(p.y - 1.614, .006)
		var bibir := bulat(x, .022) * bulat(p.y - 1.548, .012) * smoothstep(.085, .098, p.z); t.y += (p.y - 1.548) * .22 * bibir; t.z += .0016 * bibir
		t.y += .0035 * smoothstep(1.545, 1.505, p.y) * smoothstep(.0, .05, p.z)   # dagu lebih pendek
		P[v] += t * s * kuat
static func _muka(P: PackedVector3Array, K: PackedVector3Array, kepala: PackedInt32Array, m: Dictionary, s: float) -> void:
	var lebar: float = m.get("lebar", 0); var rahang: float = m.get("rahang", 0); var dagu: float = m.get("dagu", 0); var pipi: float = m.get("pipi", 0); var mancung: float = m.get("mancung", 0); var hidung: float = m.get("hidung", 0); var mata: float = m.get("mata", 0); var miring: float = m.get("miring", 0); var bibir: float = m.get("bibir", 0); var telinga: float = m.get("telinga", 0)
	for v in kepala:
		var p := K[v]; if p.y < 1.45: continue
		var t := Vector3.ZERO; var tanda := signf(p.x); var x := absf(p.x)
		t.x += p.x * .075 * lebar * smoothstep(1.49, 1.53, p.y)
		if p.y < 1.62 and p.z > -.03:
			var j := bulat(p.y - 1.532, .026) * smoothstep(-.030, .015, p.z) * smoothstep(.0, .045, x); t.x += tanda * .0085 * rahang * j; t.y -= .003 * rahang * j
			var c := smoothstep(1.550, 1.505, p.y) * smoothstep(.0, .05, p.z) * smoothstep(1.480, 1.500, p.y); t.y -= .0095 * dagu * c; t.z += .003 * dagu * c
			var q := bulat(x - .050, .020) * bulat(p.y - 1.566, .022) * smoothstep(.02, .05, p.z); t += Vector3(tanda * .0065, 0, .0055) * pipi * q
			var w := bulat(p.y - 1.576, .012) * bulat(x - .012, .0095) * smoothstep(.092, .102, p.z); t.x += tanda * .0045 * hidung * w
			var h := bulat(x, .012) * (bulat(p.y - 1.583, .013) + .6 * bulat(p.y - 1.600, .012)) * smoothstep(.094, .106, p.z); t.z += .0075 * mancung * h
			var b := bulat(x, .021) * bulat(p.y - 1.548, .013) * smoothstep(.085, .098, p.z); t.y += (p.y - 1.548) * .55 * bibir * b; t.z += .0028 * bibir * b
			var e := smoothstep(.072, .080, x) * smoothstep(.030, .018, p.z) * smoothstep(1.552, 1.562, p.y); t += Vector3(tanda * .009, 0, .004) * telinga * e
		if p.z > .055 and absf(p.y - 1.613) < .04:
			var o := Vector2(x - .028, p.y - 1.613); var a := bulat(o.length(), .019); t.x += tanda * o.x * .20 * mata * a; t.y += o.y * .34 * mata * a + .0048 * miring * a * clampf(o.x / .012, -1, 1)
		P[v] += t * s
## alat bantu: pasang rupa ke orang mana pun (layar bikin tokoh, foto uji)
static func pasang(o: Orang, g0: Dictionary) -> void:
	var g := Gaya.AWAL.duplicate(true); g.merge(g0, true); if g0.is_empty() and o.jenis == "rp_pemain": return
	terapkan(o, g)
static func _v4(c: Color) -> Vector4: return Vector4(c.r, c.g, c.b, c.a)   # apa adanya: warna di parameter per benda selalu dianggap sRGB
static func dasar_dari(o: Orang) -> int:
	for i in DASAR.size(): if DASAR[i].m == o.jenis: return i
	return -1
static func terapkan(o: Orang, g: Dictionary) -> void:
	var i := dasar_dari(o); if i < 0: return
	_kenakan(o, DASAR[i], g)
static func _kenakan(o: Orang, b: Dictionary, g: Dictionary) -> void:
	var bungkus: bool = g.topi == "kerudung"; var h := g.duplicate(); var d := _siapkan(b); if bungkus: h.rambut = "botak"
	elif g.topi != "" and g.rambut == "asli" and not b.p: h.rambut = "cepak"
	var kunci := JSON.stringify([b.m, h.rambut, g.get("muka", {}), g.get("badan", {}), g.get("jenggot", "asli"), g.topi != ""]); var m := o.badan
	if o.get_meta("rupa", "") != kunci:
		o.set_meta("rupa", kunci)
		if g.has("bersama"):
			if not _warga.has(kunci): _warga[kunci] = bangun(b, h)
			m.mesh = _warga[kunci]
		else: m.mesh = bangun(b, h)
	var w: Color = KULIT[int(g.get("kulit", 0)) % KULIT.size()]; var c: Color = Gaya.CAT_RAMBUT[int(g.cat) % Gaya.CAT_RAMBUT.size()]; if c.a == 0 and b.kilap > .01: c = Color(.011, .009, .0085)
	for z in [["w_kulit", _v4(w)], ["w_rambut", _v4(c)], ["kulit0", _v4(Color(b.kulit, 1.0 if d.panjang else 0.0))], ["kilap", b.kilap], ["jenggot", 0.0 if g.get("jenggot", "asli") == "asli" else 1.0], ["cukur", 0.0 if h.rambut == "asli" else (1.0 if h.rambut == "botak" else (.5 if h.rambut == "cepak" else .3))], ["lengan", 1.0 if bungkus else 0.0]]: m.set_instance_shader_parameter(z[0], z[1])
	Kerudung.pasang(o, b, d, bungkus, Gaya.WARNA[int(g.get("wt", 0)) % Gaya.WARNA.size()]); Rambut.pasang(o, b, h.rambut, g.topi, c, float(g.get("muka", {}).get("lebar", 0.0)), g.has("bersama"))
static var _warga := {}
## orang di jalan: wajah, kulit sawo matang, rambut hitam, kumis, atau kerudung yang berbeda-beda; jaringnya dipakai bersama
static func warga(o: Orang, a: RandomNumberGenerator) -> void:
	if not WARGA.has(o.jenis): return
	var z: Array = WARGA[o.jenis]; var b: Dictionary = DASAR[z[0]].duplicate(); var s: float = z[1] / b.t; b.m = o.jenis; b.mata *= s; b.s *= s; b.t = z[1]; b.asia += .25; var g := {"topi": "", "rambut": "asli", "cat": 0, "kulit": 3 + a.randi() % 3, "jenggot": "asli", "bersama": true}
	if b.p: g.kulit = 2 + a.randi() % 3; g.wt = [0, 1, 3, 5, 9, 11, 13, 14][a.randi() % 8]; g.topi = "kerudung" if a.randf() < .65 else ""
	else: var p: Array = [["asli", "bersih"], ["cepak", "tipis"], ["pendek", "bersih"], ["sampir", "tipis"], ["undercut", "kambing"]][a.randi() % 5]; g.rambut = p[0]; g.jenggot = p[1]; g.muka = {"lebar": .5} if p[0] in ["cepak", "sampir"] else {"pipi": .4}
	_kenakan(o, b, g)
