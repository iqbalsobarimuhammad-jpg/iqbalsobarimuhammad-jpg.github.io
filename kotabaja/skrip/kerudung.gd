class_name Kerudung
## Kain kerudung yang jatuh mengikuti kepala, leher, bahu, dan dada; ikut rangka badan (skin yang sama dengan badan).
static var _c := {}; static var _bahan: ShaderMaterial
const N := 56; const M := 30   # kolom sekeliling, baris dari ubun-ubun ke tepi bawah
static func jaring(b: Dictionary, d: Dictionary) -> ArrayMesh:
	if _c.has(b.m): return _c[b.m]
	var K: PackedVector3Array = d.K; var B: PackedInt32Array = d.a[Mesh.ARRAY_BONES]; var W: PackedFloat32Array = d.a[Mesh.ARRAY_WEIGHTS]; var L: PackedFloat32Array = d.L; const Y0 := 1.24; const DY := .010; const JY := 50; var H := []   # H[arah][y] = jari-jari terluar badan
	for i in N: var x := PackedFloat32Array(); x.resize(JY); H.append(x)
	var dekat := PackedInt32Array(); var kepala := -1
	for v in K.size():
		var p := K[v]; if p.y < Y0 or p.y > Y0 + DY * (JY - 1) or absf(p.x) > .205 or (d.panjang and L[v] > .9 and p.y > 1.44): continue
		if p.y > 1.64 and absf(p.x) < .02 and kepala < 0: kepala = B[v * 4]
		if p.y < 1.56: dekat.append(v)
		var a := atan2(p.x, p.z) / TAU * N; var r := Vector2(p.x, p.z).length(); var k := int((p.y - Y0) / DY + .5)
		for da in [-1, 0, 1]:
			for dk in [0, 1]:
				var z := k + int(dk); var ih := posmod(int(roundf(a)) + int(da), N)
				if z < JY: H[ih][z] = maxf(H[ih][z], r)
	var V := PackedVector3Array(); var jalur := []
	for i in N:
		var a := TAU * i / N; var arah := Vector2(sin(a), cos(a)); var depan := smoothstep(.2, .9, arah.y); var blk := smoothstep(.2, .9, -arah.y); var T := [Vector3(0, 1.727, -.004)]; var r := 0.0; var y := 1.725; var lereng := .62 - .25 * blk
		while y > Y0 + .02:
			var e := Vector2(.0865, .1055); var s := 1.0 - pow((y - 1.612) / .1145, 2); var rk := 0.0
			if s > 0: rk = sqrt(s) / Vector2(arah.x / e.x, arah.y / e.y).length()
			var t := (y - Y0) / DY; var k := int(t); var ht: float = lerpf(H[i][mini(k, JY - 1)], H[i][mini(k + 1, JY - 1)], t - k); if y > 1.555 and y < 1.655 and arah.y > 0 and absf(arah.x) * .1 < .042: ht = 0.0
			if y < 1.53: var lk := (1.0 + pow(smoothstep(1.50, 1.43, y), 2) * .55) / Vector2(arah.x / .0560, arah.y / .0600).length(); ht = maxf(ht, lk + .004)
			r = maxf(maxf(rk, ht + .011), r - lereng * .005); T.append(Vector3(arah.x * r, y, arah.y * r))
			if absf(arah.x * r) > .150 or y < 1.318 + .055 * absf(arah.x): break
			y -= .005
		jalur.append(T)
	for i in N:   # tiap kolom dibagi rata menurut panjang kain
		var T: Array = jalur[i]; var S := PackedFloat32Array([0.0]); for k in range(1, T.size()): S.append(S[-1] + (T[k] as Vector3).distance_to(T[k - 1]))
		var k := 0
		for j in M:
			var s := S[-1] * j / (M - 1)
			while k < T.size() - 2 and S[k + 1] < s: k += 1
			V.append((T[k] as Vector3).lerp(T[k + 1], clampf((s - S[k]) / maxf(S[k + 1] - S[k], .0001), 0, 1)))
	for u in 3:   # haluskan
		var Q := V.duplicate()
		for i in N:
			for j in range(1, M):
				var o := i * M + j; var bw := o + 1 if j < M - 1 else o; var h: Vector3 = (V[posmod(i - 1, N) * M + j] + V[posmod(i + 1, N) * M + j] + V[o - 1] + V[bw]) * .25; var p := V[o].lerp(h, .5); var rl := Vector2(V[o].x, V[o].z).length(); var rb := Vector2(p.x, p.z).length()
				if rb < rl and rb > .01: p.x *= rl / rb; p.z *= rl / rb
				Q[o] = p
		V = Q
	for i in N: for j in M: var o := i * M + j; var p := V[o]; var t := smoothstep(1.52, 1.40, p.y); var a := TAU * i / N; var g := .0045 * t * sin(a * 9.0 + p.y * 14.0) + .0030 * t * sin(a * 17.0 - p.y * 9.0) + .0020 * sin(p.y * 70.0 + sin(a) * 5.0) * smoothstep(1.56, 1.50, p.y); var n := Vector3(p.x, 0, p.z).normalized(); V[o] = p + n * (g + .004 * t)
	var NN := PackedVector3Array(); NN.resize(V.size()); var I := PackedInt32Array(); var U := PackedVector2Array(); var U2 := PackedVector2Array(); var C := PackedColorArray(); var BB := PackedInt32Array(); var WW := PackedFloat32Array(); var A := PackedVector3Array()
	for ij in N * M:
		var i := ij / M; var j := ij % M
		var o := i * M + j; var p := V[o]; var kn := V[posmod(i + 1, N) * M + j] - V[posmod(i - 1, N) * M + j]; var bw := V[mini(o + 1, i * M + M - 1)] - V[maxi(o - 1, i * M)]; var n := bw.cross(kn).normalized() if j else Vector3.UP
		if n.dot(p - Vector3(0, minf(p.y - .02, 1.60), 0)) < 0: n = -n
		NN[o] = n; U.append(Vector2(float(i) / N, float(j) / M)); U2.append(Vector2(p.x, p.y)); C.append(Color(1 if p.z > .015 and p.y > 1.44 else 0, 0, 0)); A.append(Rupa.asal(p, b))
		if j < M - 1:
			var q := posmod(i + 1, N) * M + j
			for z in [o, q, o + 1, q, q + 1, o + 1]: I.append(z)
		var kpl := smoothstep(1.44, 1.525, p.y); var wt := {kepala: kpl}
		if kpl < 1.0:
			var bk := 9.0; var bv := -1
			for v in dekat:
				var ds := K[v].distance_squared_to(p)
				if ds < bk: bk = ds; bv = v
			for z in 4:
				var w: float = W[bv * 4 + z] * (1.0 - kpl)
				if w > 0: wt[B[bv * 4 + z]] = wt.get(B[bv * 4 + z], 0.0) + w
		var u := wt.keys(); u.sort_custom(func(x, y): return wt[x] > wt[y]); var jml := 0.0
		for z in mini(4, u.size()): jml += wt[u[z]]
		for z in 4: BB.append(u[z] if z < u.size() else 0); WW.append(wt[u[z]] / jml if z < u.size() else 0.0)
	var G := []; G.resize(Mesh.ARRAY_MAX); G[Mesh.ARRAY_VERTEX] = A; G[Mesh.ARRAY_NORMAL] = NN; G[Mesh.ARRAY_TEX_UV] = U; G[Mesh.ARRAY_TEX_UV2] = U2; G[Mesh.ARRAY_COLOR] = C; G[Mesh.ARRAY_BONES] = BB; G[Mesh.ARRAY_WEIGHTS] = WW; G[Mesh.ARRAY_INDEX] = I; var m := ArrayMesh.new(); m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, G); _c[b.m] = m; return m
static func pasang(o: Orang, b: Dictionary, d: Dictionary, ada: bool, w: Color) -> void:
	var x: MeshInstance3D = o.get_meta("kain") if o.has_meta("kain") else null
	if x: x.visible = ada
	if not ada: return
	if x == null:
		if _bahan == null: _bahan = ShaderMaterial.new(); _bahan.shader = load("res://aset/shader/kain.gdshader")
		x = MeshInstance3D.new(); x.mesh = jaring(b, d); x.material_override = _bahan; x.skin = o.badan.skin; o.badan.get_parent().add_child(x); x.transform = o.badan.transform; x.skeleton = x.get_path_to(o.luwes.get_parent()); x.custom_aabb = AABB(Vector3(-1, -.2, -1), Vector3(2, 2.3, 2)); o.set_meta("kain", x)
	x.set_instance_shader_parameter("warna", Rupa._v4(w.srgb_to_linear()))
