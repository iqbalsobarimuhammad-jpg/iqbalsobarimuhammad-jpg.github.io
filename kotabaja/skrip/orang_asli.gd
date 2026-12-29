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
## [jaring, bahan]
static func ambil(n: String) -> Array:
	if _j.has(n): return _j[n]
	var d := _buka(n); var h := ArrayMesh.new(); h.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, d.a, [], d.l)
	if not _t.has(d.sumber):
		var t := _buka("t_" + d.sumber); var b := ShaderMaterial.new(); b.shader = load("res://aset/shader/orang.gdshader"); b.set_shader_parameter("terang", Vector2(d.lum[0], d.lum[1]))
		for k in t: b.set_shader_parameter("tex_" + k, ImageTexture.create_from_image(Image.create_from_data(t[k][0], t[k][0], true, t[k][1], t[k][2])))
		_t[d.sumber] = b
	_j[n] = [h, _t[d.sumber]]; return _j[n]
