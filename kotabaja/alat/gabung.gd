extends SceneTree
## Satukan semua bahan tiap model jadi satu permukaan (hemat gambar) + buat LOD. Jalankan:
## godot --headless --path . -s alat/gabung.gd
const CELAH := {"cat": 1, "kulit": 2, "baju": 3, "celana": 4, "kerudung": 5, "helm": 6, "lampu_depan": 7, "lampu_belakang": 8, "lampu_hangat": 9, "lampu_putih": 10, "strip": 11, "kaca_hijau": 12}
func _initialize() -> void:
	var B: Node = load("res://skrip/bahan.gd").new(); var jumlah := 0
	for f in ["model/heli", "model/mpv", "model/hatch", "model/angkot", "model/truk", "model/sedan", "model/taksi", "model/balap", "model/pikap", "model/bullet", "model/safari", "model/cargo", "model/bus", "model/tronton", "model/forklift", "model/lok", "model/kios", "model/perahu", "model/gerbong", "model/ekskavator", "model/listrik", "model/matic", "model/bebek", "model/sport", "model/perabot", "model/landmark", "model/masjid"] + Array(DirAccess.get_files_at("res://aset/tokoh")).filter(func(x): return x.ends_with(".glb")).map(func(x): return "tokoh/" + x.get_basename()):
		if not ResourceLoader.exists("res://aset/%s.glb" % f): continue
		if OS.get_environment("HANYA") != "" and not f.get_file() in OS.get_environment("HANYA").split(","): continue
		var s: Node = load("res://aset/%s.glb" % f).instantiate(); var nama: String = f.get_file()
		for m in s.find_children("*", "MeshInstance3D", true, false):
			if (f.begins_with("orang_rp/") or f.begins_with("tokoh/")) and m.name == "badan": continue   # badannya dikunci terpisah (kemas_orang.gd)
			var h := satukan(m.mesh, B, nama == "perabot" or nama in ["landmark", "masjid"], nama in ["pemain", "pria1", "pria2", "bapak", "wanita1", "wanita2"] or nama.begins_with("rp_") or nama.begins_with("tk_") or nama.begins_with("pp_")); var p := "res://aset/%s/%s_%s.res" % ["orang_rp" if nama.begins_with("rp_") else ("tokoh" if nama.begins_with("tk") or nama.begins_with("pp_") else "gabung"), nama, m.name]
			if ResourceSaver.save(h, p, ResourceSaver.FLAG_COMPRESS) != OK: push_error("gagal simpan " + p)
			jumlah += 1
		if f.begins_with("model/") and not nama in ["perabot", "landmark", "masjid", "kios", "perahu", "heli"]:   # versi satu jaring (roda ikut) untuk jarak jauh & parkir
			var L := []
			for m in s.find_children("*", "MeshInstance3D", true, false):
				if m.name == "garpu" or m.name.begins_with("roda") or m.name == "stang" or m.name == nama or (m.name == "badan" and s.find_child(nama, true, false) == null): L.append([m.mesh, m.transform])
			if L.size(): ResourceSaver.save(satukan(L[0][0], B, false, false, L), "res://aset/gabung/%s_utuh.res" % nama, ResourceSaver.FLAG_COMPRESS)
		s.free()
	print("gabung ", jumlah, " jaring"); B.free(); quit()
func satukan(m: Mesh, B: Node, polos: bool, rangka: bool, banyak := []) -> ArrayMesh:
	var A := []; A.resize(Mesh.ARRAY_MAX); var P := PackedVector3Array(); var N := PackedVector3Array(); var C := PackedColorArray(); var U := PackedVector2Array(); var U2 := PackedVector2Array(); var I := PackedInt32Array(); var T := PackedInt32Array(); var W := PackedFloat32Array()
	if banyak.is_empty(): banyak = [[m, Transform3D.IDENTITY]]
	for satu in banyak: for i in satu[0].get_surface_count():
		m = satu[0]; var tr: Transform3D = satu[1]; var a := m.surface_get_arrays(i); var n: String = m.surface_get_material(i).resource_name; var d: Array = B.DASAR.get(n, [Color.WHITE, 0.0, .7]); var w: Color = d[0]
		match n:
			"cat": d = [w, .25, .24]
			"kulit": d = [w, 0.0, .55]
			"baju", "kerudung", "celana": d = [w, 0.0, .88]; w = Color.WHITE
			"helm": w = Color.WHITE
			"lampu_depan": w = Color(.85, .87, .9); d = [w, 0.0, .1]
			"lampu_belakang": w = Color(.42, .02, .02); d = [w, 0.0, .15]
			"strip": d = [w, .15, .3]; w = Color.WHITE
			"lampu_hangat", "lampu_putih": w = Color(.9, .86, .76); d = [w, 0.0, .3]
			"daun": w = Color(.10, .20, .045); d = [w, 0.0, .85]
			"daun_merah": w = Color(.24, .05, .06); d = [w, 0.0, .85]
		if n == "cat": w = Color.WHITE
		var mulai := P.size(); var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; for x in v: P.append(tr * x)
		for x in a[Mesh.ARRAY_NORMAL]: N.append(tr.basis * x)
		var c = null if polos else a[Mesh.ARRAY_COLOR]; var u = a[Mesh.ARRAY_TEX_UV]; var sl: float = CELAH.get(n, 0) / 16.0
		for k in v.size():
			var g: Color = c[k] if c else Color.WHITE
			C.append(Color(sqrt(clampf(w.r * g.r, 0, 1)), sqrt(clampf(w.g * g.g, 0, 1)), sqrt(clampf(w.b * g.b, 0, 1)), sl)); U.append(u[k] if u else Vector2.ZERO); U2.append(Vector2(d[1], d[2]))
		for x in a[Mesh.ARRAY_INDEX]: I.append(x + mulai)
		if a[Mesh.ARRAY_BONES]: T.append_array(a[Mesh.ARRAY_BONES]); W.append_array(a[Mesh.ARRAY_WEIGHTS])
	A[Mesh.ARRAY_VERTEX] = P; A[Mesh.ARRAY_NORMAL] = N; A[Mesh.ARRAY_COLOR] = C; A[Mesh.ARRAY_TEX_UV] = U; A[Mesh.ARRAY_TEX_UV2] = U2; A[Mesh.ARRAY_INDEX] = I
	if T.size(): A[Mesh.ARRAY_BONES] = T; A[Mesh.ARRAY_WEIGHTS] = W
	if not rangka: return ber_lod(A)
	var im := ImporterMesh.new(); im.add_surface(Mesh.PRIMITIVE_TRIANGLES, A); im.generate_lods(25.0, 60.0, []); return im.get_mesh()

## LOD berdasarkan posisi saja; warna/normal dipilih dari titik asal yang paling cocok
func ber_lod(A: Array) -> ArrayMesh:   # tiap bahan dipisah supaya batas kaca dan cat tetap lurus
	var P: PackedVector3Array = A[0]; var N: PackedVector3Array = A[1]; var C: PackedColorArray = A[3]; var I: PackedInt32Array = A[12]; var id := {}; var unik := PackedVector3Array(); var asal := []; var J := PackedInt32Array(); var kotak := AABB(P[0], Vector3.ZERO)
	var ke := PackedInt32Array()
	for i in P.size():
		var k := Vector4i(roundi(P[i].x * 2000), roundi(P[i].y * 2000), roundi(P[i].z * 2000), C[i].a8); kotak = kotak.expand(P[i])
		if not id.has(k): id[k] = unik.size(); unik.append(P[i]); asal.append([])
		ke.append(id[k]); asal[id[k]].append(i)
	for k in range(0, I.size(), 3):
		var a := ke[I[k]]; var b := ke[I[k + 1]]; var c := ke[I[k + 2]]
		if a != b and b != c and a != c: J.append(a); J.append(b); J.append(c)
	var X := []; X.resize(Mesh.ARRAY_MAX); X[0] = unik; X[12] = J; var st := SurfaceTool.new(); st.create_from_arrays(X); var lods := {}; var besar := kotak.get_longest_axis_size(); var lalu := I.size()
	for q in [[.006, .40, .010], [.022, .14, .045], [.07, .045, .16]]:
		var R := st.generate_lod(q[0] * 1.6, int(I.size() * q[1] / 3) * 3)
		if R.size() < 12 or R.size() > lalu * .85: continue
		lalu = R.size(); var O := PackedInt32Array()
		for k in range(0, R.size(), 3):
			var n := -(unik[R[k + 1]] - unik[R[k]]).cross(unik[R[k + 2]] - unik[R[k]]).normalized(); var suara := {}
			for j in 3: for t in asal[R[k + j]]: if N[t].dot(n) > .2: suara[C[t].to_rgba32()] = suara.get(C[t].to_rgba32(), 0) + 1
			var juara := 0; var top := 0
			for w in suara: if suara[w] > top: top = suara[w]; juara = w
			for j in 3:
				var pilih: int = asal[R[k + j]][0]; var nilai := -9.0
				for t in asal[R[k + j]]: var s := N[t].dot(n) + (1.0 if C[t].to_rgba32() == juara else (.5 if C[t].a8 == (juara & 255) else 0.0)); if s > nilai: nilai = s; pilih = t
				O.append(pilih)
		lods[q[2] * besar / 4.0 + .002] = O
	var h := ArrayMesh.new(); h.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, A, [], lods); return h
