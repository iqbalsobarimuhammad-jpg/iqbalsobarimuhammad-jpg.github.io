class_name OrangAsli
## Pembuka model orang hasil pindai yang terkunci. Kalau berkasnya tidak ada (mis. salinan repo publik), game memakai orang buatan sendiri.
const F := "res://aset/orang_rp/"
static var _kunci := ""; static var _j := {}; static var _t := {}
static func ada(n: String) -> bool:
	if _kunci == "": _kunci = load(F + "kunci.gd").K if ResourceLoader.exists(F + "kunci.gd") else "-"; print("orang hasil pindai: ", "ada" if _kunci != "-" else "tidak ada, pakai orang buatan sendiri")
	return _kunci != "-" and FileAccess.file_exists(F + n + ".bin")
static func _buka(n: String) -> Dictionary:
	var f := FileAccess.open_encrypted_with_pass(F + n + ".bin", FileAccess.READ, _kunci)
	if f == null: return {}
	var z: Array = f.get_var(); return bytes_to_var((z[1] as PackedByteArray).decompress(z[0], FileAccess.COMPRESSION_ZSTD))
## badan pemain bisa ganti motif baju dan potongan rambut: UV2 = letak saat tegak (x, y) untuk motif, COLOR.r = bagian rambut
static func _tandai(d: Dictionary) -> void:
	var P: PackedVector3Array = d.a[Mesh.ARRAY_VERTEX]; var U := PackedVector2Array(); var C := PackedColorArray(); U.resize(P.size()); C.resize(P.size())
	for i in P.size():
		var p := P[i]; U[i] = Vector2(p.x, p.y); var r := 0.0; var muka := smoothstep(.040, .062, p.z)   # di muka garis rambut mulai lebih tinggi, alis tidak ikut
		if absf(p.x) < .13 and p.y > 1.49: r = lerpf(smoothstep(1.50, 1.53, p.y) * (1.0 if p.z < .012 or p.y > 1.60 else 0.0), smoothstep(1.662, 1.676, p.y), muka)
		C[i] = Color(r, 0, 0)
	d.a[Mesh.ARRAY_TEX_UV2] = U; d.a[Mesh.ARRAY_COLOR] = C
## rambut dipangkas: titik rambut ditarik ke bentuk batok kepala. tebal: 1,05 cepak, 1,0 plontos
static func pangkas(tebal: float) -> Mesh:
	var n := "rp_pemain_%d" % roundi(tebal * 100); if _j.has(n): return _j[n]
	var d := _buka("rp_pemain"); _tandai(d); var P: PackedVector3Array = d.a[Mesh.ARRAY_VERTEX]; var N: PackedVector3Array = d.a[Mesh.ARRAY_NORMAL]; var C: PackedColorArray = d.a[Mesh.ARRAY_COLOR]; const c := Vector3(0, 1.612, .002); const R := Vector3(.0785, .103, .0965)
	for i in P.size():
		var r := C[i].r * smoothstep(1.52, 1.575, P[i].y); if r <= 0: continue
		if absf(P[i].x) > .076 and P[i].y < 1.637 and P[i].z > -.040 and P[i].z < .030: continue   # telinga
		var q := (P[i] - c) / R; var l := q.length(); if l > tebal: P[i] = P[i].lerp(c + q / l * tebal * R, r)
		N[i] = N[i].lerp((q / R).normalized(), r * .92).normalized()
	d.a[Mesh.ARRAY_VERTEX] = P; d.a[Mesh.ARRAY_NORMAL] = N; var h := ArrayMesh.new(); h.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, d.a, [], d.l); _j[n] = h; return h
## [jaring, bahan]
static func ambil(n: String) -> Array:
	if _j.has(n): return _j[n]
	var d := _buka(n); if n == "rp_pemain": _tandai(d)
	var h := ArrayMesh.new(); h.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, d.a, [], d.l)
	if not _t.has(d.sumber):
		var t := _buka("t_" + d.sumber); var b := ShaderMaterial.new(); b.shader = load("res://aset/shader/orang.gdshader"); b.set_shader_parameter("terang", Vector2(d.lum[0], d.lum[1]))
		for k in t: b.set_shader_parameter("tex_" + k, ImageTexture.create_from_image(Image.create_from_data(t[k][0], t[k][0], true, t[k][1], t[k][2])))
		_t[d.sumber] = b
	_j[n] = [h, _t[d.sumber]]; return _j[n]
