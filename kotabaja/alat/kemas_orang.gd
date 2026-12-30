extends SceneTree
## Kemas orang hasil pindai jadi berkas terkunci (AES) di aset/orang_rp. Kunci acak dibuat di sini dan ikut diabaikan git.
## godot --headless --path . -s alat/kemas_orang.gd -- <folder mentah dari orang_asli.py>
const TUJUAN := "res://aset/orang_rp/"
func _initialize() -> void:
	var asal: String = OS.get_cmdline_user_args()[0] + "/"; var kunci := Crypto.new().generate_random_bytes(24).hex_encode(); var f := FileAccess.open(TUJUAN + "kunci.gd", FileAccess.WRITE); f.store_string("extends RefCounted\nconst K := \"%s\"\n" % kunci); f.close(); var sudah := {}
	for n in DirAccess.get_files_at(asal):
		if not n.ends_with(".json"): continue
		var nama := n.get_basename(); var j: Dictionary = JSON.parse_string(FileAccess.get_file_as_string(asal + n)); var h := jaring(asal + nama + ".raw", int(j.titik), int(j.segitiga), j.rangka); h.lum = j.lum; if j.get("rambut", false): h.rambut = _rambut(asal + nama + ".raw", int(j.titik), h)
		h.sumber = j.sumber; tulis(nama, h, kunci)
		if sudah.has(j.sumber): continue
		sudah[j.sumber] = 1; tulis("t_" + j.sumber, {"w": gambar(asal + nama + "_w.png", Image.COMPRESS_SOURCE_SRGB, 1024 if nama == "rp_hijab" else 2048), "n": gambar(asal + nama + "_n.png", Image.COMPRESS_SOURCE_NORMAL, 512 if j.sumber == "posed" else 1024), "k": gambar(asal + nama + "_k.png", Image.COMPRESS_SOURCE_GENERIC, 512)}, kunci)
	quit()
## urutan titik berubah sewaktu LOD dibuat, jadi tandanya dicocokkan lewat letak titik
func _rambut(p: String, n: int, h: Dictionary) -> PackedByteArray:
	var f := FileAccess.open(p, FileAccess.READ); var P := f.get_buffer(n * 12).to_float32_array(); f.seek(f.get_length() - n); var r := f.get_buffer(n); var C := {}; for i in n: C[Vector3i((Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) * 20000).round())] = r[i]
	var o := PackedByteArray(); var hilang := 0
	for q: Vector3 in h.a[Mesh.ARRAY_VERTEX]:
		var k := Vector3i((q * 20000).round()); if not C.has(k): hilang += 1
		o.append(C.get(k, 0))
	print("titik rambut ", o.count(1), " dari ", o.size(), ", tidak ketemu ", hilang); return o
func tulis(nama: String, isi: Dictionary, kunci: String) -> void:
	var f := FileAccess.open_encrypted_with_pass(TUJUAN + nama + ".bin", FileAccess.WRITE, kunci); var b := var_to_bytes(isi); f.store_var([b.size(), b.compress(FileAccess.COMPRESSION_ZSTD)]); f.close(); print("kemas ", nama, " ", FileAccess.get_file_as_bytes(TUJUAN + nama + ".bin").size() / 1024, " KB")
func gambar(p: String, s: int, maks: int) -> Array:
	var g := Image.load_from_file(p); if g.get_width() > maks: g.resize(maks, maks, Image.INTERPOLATE_LANCZOS)
	g.generate_mipmaps(s == Image.COMPRESS_SOURCE_NORMAL); if g.compress(Image.COMPRESS_ETC2, s) != OK: push_error("gagal kompres " + p)
	return [g.get_width(), g.get_format(), g.get_data()]
func jaring(p: String, n: int, m: int, rangka: bool) -> Dictionary:
	var f := FileAccess.open(p, FileAccess.READ)
	var v3 := func() -> PackedVector3Array:
		var a := f.get_buffer(n * 12).to_float32_array(); var o := PackedVector3Array(); o.resize(n)
		for i in n: o[i] = Vector3(a[i * 3], a[i * 3 + 1], a[i * 3 + 2])
		return o
	var A := []; A.resize(Mesh.ARRAY_MAX); A[Mesh.ARRAY_VERTEX] = v3.call(); A[Mesh.ARRAY_NORMAL] = v3.call(); var u := f.get_buffer(n * 8).to_float32_array(); var U := PackedVector2Array(); U.resize(n); for i in n: U[i] = Vector2(u[i * 2], u[i * 2 + 1])
	A[Mesh.ARRAY_TEX_UV] = U; var b := f.get_buffer(n * 16).to_int32_array(); var w := f.get_buffer(n * 16).to_float32_array(); if rangka: A[Mesh.ARRAY_BONES] = b; A[Mesh.ARRAY_WEIGHTS] = w
	A[Mesh.ARRAY_INDEX] = f.get_buffer(m * 12).to_int32_array(); var st := SurfaceTool.new(); st.create_from_arrays(A); st.generate_tangents(); A = st.commit_to_arrays()
	var im := ImporterMesh.new(); im.add_surface(Mesh.PRIMITIVE_TRIANGLES, A); im.generate_lods(25.0, 60.0, []); var L := {}
	for i in im.get_surface_lod_count(0): L[im.get_surface_lod_size(0, i)] = im.get_surface_lod_indices(0, i)
	print(p.get_file(), " LOD ", L.values().map(func(x): return x.size() / 3)); return {"a": im.get_surface_arrays(0), "l": L}
