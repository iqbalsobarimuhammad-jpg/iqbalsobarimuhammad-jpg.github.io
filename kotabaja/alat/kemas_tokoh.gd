extends SceneTree
## Kemas keluaran alat/tokoh.py jadi jaring siap pakai (LOD, bentuk raut) di aset/tokoh.
## godot --headless --path . -s alat/kemas_tokoh.gd -- <folder mentah> [nama,nama]
const TUJUAN := "res://aset/tokoh/"
func _initialize() -> void:
	var a := OS.get_cmdline_user_args(); var asal := a[0] + "/"; DirAccess.make_dir_recursive_absolute(ProjectSettings.globalize_path(TUJUAN))
	for n in DirAccess.get_files_at(asal):
		if n.ends_with(".json") and (a.size() < 2 or n.get_basename().trim_suffix("_rambut").trim_suffix("_baju") in a[1].split(",") or Array(a[1].split(",")).any(func(x): return x.ends_with("*") and n.begins_with(x.trim_suffix("*")))): _kemas(asal, n.get_basename())
	quit()
func _kemas(asal: String, nama: String) -> void:
	var j: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(asal + nama + ".json")); var f := FileAccess.open(asal + nama + ".raw", FileAccess.READ); var im := ImporterMesh.new(); im.set_blend_shape_mode(Mesh.BLEND_SHAPE_MODE_NORMALIZED); var ringkas := []
	var ada_raut: bool = j.bagian.any(func(b): return b.raut)
	if ada_raut: for e in j.raut: im.add_blend_shape(e)
	for b: Dictionary in j.bagian:
		f.seek(int(b.mulai)); var n := int(b.titik); var m := int(b.segitiga); var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = _v3(f, n); A[Mesh.ARRAY_NORMAL] = _v3(f, n); A[Mesh.ARRAY_TEX_UV] = _v2(f, n); A[Mesh.ARRAY_TEX_UV2] = _v2(f, n); var c := f.get_buffer(n * 16).to_float32_array(); var C := PackedColorArray(); C.resize(n); for i in n: C[i] = Color(c[i * 4], c[i * 4 + 1], c[i * 4 + 2], c[i * 4 + 3])
		A[Mesh.ARRAY_COLOR] = C; A[Mesh.ARRAY_BONES] = f.get_buffer(n * 16).to_int32_array(); A[Mesh.ARRAY_WEIGHTS] = f.get_buffer(n * 16).to_float32_array(); A[Mesh.ARRAY_INDEX] = f.get_buffer(m * 12).to_int32_array()
		var st := SurfaceTool.new(); st.create_from_arrays(A); st.generate_tangents(); var B := st.commit_to_arrays(); A[Mesh.ARRAY_TANGENT] = B[Mesh.ARRAY_TANGENT]; var bs := []
		if ada_raut: for e in j.raut:
			var x := []; x.resize(Mesh.ARRAY_MAX); x[Mesh.ARRAY_VERTEX] = _v3(f, n) if b.raut else A[Mesh.ARRAY_VERTEX]; x[Mesh.ARRAY_NORMAL] = _normal(x[Mesh.ARRAY_VERTEX], A) if b.raut else A[Mesh.ARRAY_NORMAL]; x[Mesh.ARRAY_TANGENT] = A[Mesh.ARRAY_TANGENT]; bs.append(x)
		if (not ada_raut or j.get("pangkas", 0) > 0) and b.bahan != "helai":
			var ambil := PackedInt32Array(); A = _pangkas(A, .5 if b.bahan == "pakaian" else .42, ambil); m = A[Mesh.ARRAY_INDEX].size() / 3
			for x in bs:
				for k in [Mesh.ARRAY_VERTEX, Mesh.ARRAY_NORMAL, Mesh.ARRAY_TANGENT]:
					var l = x[k]; var per: int = l.size() / n; var q = l.duplicate(); q.resize(ambil.size() * per); var t := 0
					for v in ambil: for e in per: q[t] = l[v * per + e]; t += 1
					x[k] = q
		im.add_surface(Mesh.PRIMITIVE_TRIANGLES, A, bs, {}, null, b.bahan); ringkas.append("%s %d" % [b.bahan, m])
	im.generate_lods(30.0, 60.0, []); var h := im.get_mesh(); preload("res://alat/padat.gd").simpan(h, TUJUAN + nama + ".bin")
	for k in ["w", "n", "a", "c"]: if FileAccess.file_exists(asal + nama + "_" + k + ".png"): DirAccess.copy_absolute(asal + nama + "_" + k + ".png", ProjectSettings.globalize_path(TUJUAN + nama + "_" + k + ".png"))
	print("kemas ", nama, " ", ringkas, " LOD ", range(im.get_surface_count()).map(func(s): return im.get_surface_lod_count(s)), " ", FileAccess.get_file_as_bytes(TUJUAN + nama + ".bin").size() / 1024, " KB")
## kerapatan hasil simulasi kain lebih dari cukup untuk HP: pakai tingkat LOD yang sisa segitiganya mendekati bagian yang diminta
func _pangkas(A: Array, sisa: float, ambil := PackedInt32Array()) -> Array:
	var im := ImporterMesh.new(); im.add_surface(Mesh.PRIMITIVE_TRIANGLES, A); im.generate_lods(20.0, 60.0, []); var I: PackedInt32Array = A[Mesh.ARRAY_INDEX]; var n0 := I.size()
	for l in im.get_surface_lod_count(0): var q := im.get_surface_lod_indices(0, l); if q.size() >= n0 * sisa * .8: I = q
	A = im.get_surface_arrays(0); var peta := {}; var J := PackedInt32Array()
	for v in I:
		if not peta.has(v): peta[v] = ambil.size(); ambil.append(v)
		J.append(peta[v])
	var B := []; B.resize(Mesh.ARRAY_MAX)
	for k in Mesh.ARRAY_MAX:
		if A[k] == null or k == Mesh.ARRAY_INDEX: continue
		var per: int = A[k].size() / A[Mesh.ARRAY_VERTEX].size(); var x = A[k].duplicate(); x.resize(ambil.size() * per); var t := 0
		for v in ambil: for e in per: x[t] = A[k][v * per + e]; t += 1
		B[k] = x
	B[Mesh.ARRAY_INDEX] = J; return B
## arah permukaan sewaktu beraut: selisih arah segitiga ditambahkan ke arah asli
func _normal(P: PackedVector3Array, A: Array) -> PackedVector3Array:
	var Q: PackedVector3Array = A[Mesh.ARRAY_VERTEX]; var I: PackedInt32Array = A[Mesh.ARRAY_INDEX]; var N: PackedVector3Array = A[Mesh.ARRAY_NORMAL].duplicate(); var D := PackedVector3Array(); D.resize(P.size()); var S := PackedVector3Array(); S.resize(P.size()); var id := {}; var w := PackedInt32Array(); w.resize(P.size())
	for i in P.size(): w[i] = id.get_or_add(Vector3i(Q[i] * 40000), i)
	for k in range(0, I.size(), 3):
		var a := I[k]; var b := I[k + 1]; var c := I[k + 2]; var n1 := (P[c] - P[a]).cross(P[b] - P[a]); var n0 := (Q[c] - Q[a]).cross(Q[b] - Q[a]); for v in [a, b, c]: D[w[v]] += n1; S[w[v]] += n0
	for i in P.size(): if P[i].distance_squared_to(Q[i]) > 1e-10 or D[w[i]].distance_squared_to(S[w[i]]) > 1e-14: N[i] = (N[i] + D[w[i]].normalized() - S[w[i]].normalized()).normalized()
	return N
func _v3(f: FileAccess, n: int) -> PackedVector3Array:
	var a := f.get_buffer(n * 12).to_float32_array(); var o := PackedVector3Array(); o.resize(n); for i in n: o[i] = Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2])
	return o
func _v2(f: FileAccess, n: int) -> PackedVector2Array:
	var a := f.get_buffer(n * 8).to_float32_array(); var o := PackedVector2Array(); o.resize(n); for i in n: o[i] = Vector2(a[i * 2], a[i * 2 + 1])
	return o
