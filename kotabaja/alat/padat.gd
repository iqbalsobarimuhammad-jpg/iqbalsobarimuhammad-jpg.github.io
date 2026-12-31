extends SceneTree
## Padatkan jaring tokoh: .res -> .bin (posisi dibulatkan .12 mm, lalu seluruh isinya dimampatkan sekaligus). Dibaca Tokoh.muat
## godot --headless --path . -s alat/padat.gd -- <awalan,awalan>   (kosong = semua; "0/4" = seperempat pertama)
const F := "res://aset/tokoh/"
func _initialize() -> void:
	var a := OS.get_cmdline_user_args(); var L := Array(DirAccess.get_files_at(F)).filter(func(n): return n.ends_with(".res") and not n.ends_with("_helm.res")); L.sort(); var asal := 0; var jadi := 0
	if a.size() and "/" in a[0]:
		var p := a[0].split("/"); L = range(L.size()).filter(func(i): return i % int(p[1]) == int(p[0])).map(func(i): return L[i])
	elif a.size(): L = L.filter(func(n): return Array(a[0].split(",")).any(func(x): return n.begins_with(x)))
	for n in L: asal += FileAccess.get_file_as_bytes(F + n).size(); jadi += simpan(load(F + n), F + n.get_basename() + ".bin")
	print("padat ", L.size(), " jaring ", asal / 1024, " -> ", jadi / 1024, " KB"); quit()
static func simpan(m: ArrayMesh, ke: String) -> int:
	var S: Array = m.get("_surfaces").duplicate(true)
	for s in S:
		if not int(s.format) & RenderingServer.ARRAY_FLAG_COMPRESS_ATTRIBUTES:
			s.vertex_data = _titik(s.vertex_data, s.vertex_count); if s.has("blend_shapes") and s.blend_shapes.size(): s.blend_shapes = _titik(s.blend_shapes, s.vertex_count)
			s.attribute_data = _uv(s.attribute_data, s.vertex_count)
		s.erase("material")
	var N := []; for i in m.get_blend_shape_count(): N.append(m.get_blend_shape_name(i))
	var b := var_to_bytes([N, m.blend_shape_mode, S]); var f := FileAccess.open(ke, FileAccess.WRITE); f.store_32(b.size()); var z := b.compress(FileAccess.COMPRESSION_ZSTD); f.store_buffer(z); return z.size() + 4
## tiap blok = posisi (3 float per titik) lalu normal dan tangen (4 x 16 bit per titik)
static func _titik(b: PackedByteArray, n: int) -> PackedByteArray:
	var blok := n * 20; assert(b.size() % blok == 0)
	var H := PackedByteArray()
	for q in b.size() / blok:
		var P := b.slice(q * blok, q * blok + n * 12).to_float32_array()
		for i in P.size(): P[i] = roundf(P[i] * 8192.0) / 8192.0
		H.append_array(P.to_byte_array()); var N := b.slice(q * blok + n * 12, (q + 1) * blok)
		for i in range(0, N.size(), 2): N[i] = N[i] & 0xC0
		H.append_array(N)
	return H
static func _uv(b: PackedByteArray, n: int) -> PackedByteArray:
	if b.size() != n * 20: return b
	for i in n:
		for k in 4: var o := i * 20 + 4 + k * 4; b.encode_float(o, roundf(b.decode_float(o) * 8192.0) / 8192.0)
	return b
