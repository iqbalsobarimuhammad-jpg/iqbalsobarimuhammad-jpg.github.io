class_name Lemas extends SkeletonModifier3D
## Tubuh lemas: lima belas titik (sendi) dengan jarak tulang tetap, jatuh menurut gravitasi, tertahan tanah, tembok, dan kendaraan.
## Dipakai waktu terpental. Sesudah diam, tubuh melebur kembali ke gerakan biasa (bangun).
const N := ["hips", "neck", "head", "upper_arm.L", "forearm.L", "hand.L", "upper_arm.R", "forearm.R", "hand.R", "thigh.L", "shin.L", "foot.L", "thigh.R", "shin.R", "foot.R"]
const JARI := [.12, .12, .11, .09, .055, .045, .09, .055, .045, .10, .07, .06, .10, .07, .06]
const KAKU := [[0, 1], [0, 3], [0, 6], [0, 9], [0, 12], [1, 3], [1, 6], [1, 9], [1, 12], [3, 6], [3, 9], [3, 12], [6, 9], [6, 12], [9, 12], [1, 2], [3, 4], [4, 5], [6, 7], [7, 8], [9, 10], [10, 11], [12, 13], [13, 14]]
const RENGGANG := [[3, 5, .30], [6, 8, .30], [9, 11, .42], [12, 14, .42], [10, 13, .15], [11, 14, .13], [5, 8, .12], [5, 0, .20], [8, 0, .20], [10, 1, .42], [13, 1, .42], [2, 3, .17], [2, 6, .17], [2, 0, .50], [4, 0, .22], [7, 0, .22]]
var o: Orang; var tanah: Callable; var P := PackedVector3Array(); var L := PackedVector3Array(); var _T := PackedVector3Array(); var _pj := []; var B := {}; var waktu := 0.0; var tenang := 0.0; var diam := false; var pukulan := 0.0; var bobot := 1.0; var halang: Array[Kendaraan] = []; var _buang: Array[RID] = []; var _dekat := []; var _bangun := -1.0; const LAMA_BANGUN := 1.35
static func pasang(orang: Orang, tn: Callable) -> Lemas:
	if orang.has_meta("lemas"): (orang.get_meta("lemas") as Node).free()
	var x := Lemas.new(); x.o = orang; x.tanah = tn; orang.luwes.get_parent().add_child(x); orang.set_meta("lemas", x); return x
## v kecepatan badan (m/dtk), putar kecepatan putar (rad/dtk) terhadap titik beratnya
func mulai(v: Vector3, putar: Vector3, H: Array[Kendaraan], dt: float) -> void:
	var s := get_skeleton(); halang = H; for n in N + ["spine.001", "spine.002", "spine.003", "shoulder.L", "shoulder.R"]: var i := s.find_bone("DEF-" + n); B[n] = i if i >= 0 else s.find_bone("DEF-" + n.replace(".", "_"))
	var g := s.global_transform; var c := Vector3.ZERO; for i in 15: P.append(g * _titik(s, i, s.get_bone_global_pose(B[N[i]]))); c += P[i] / 15.0
	for i in 15: L.append(P[i] - (v + putar.cross(P[i] - c)) * dt)
	var sk := g.basis.get_scale().x; for k in KAKU: _pj.append((_titik(s, k[0], s.get_bone_global_rest(B[N[k[0]]])) - _titik(s, k[1], s.get_bone_global_rest(B[N[k[1]]]))).length() * sk)
	for k in halang: for b in k.find_children("*", "CollisionObject3D", true, false): _buang.append(b.get_rid())
	_T = P.duplicate(); o.luwes.active = false; if o.T == null: o.A.active = true
	active = true; influence = 1.0
static func _titik(_s: Skeleton3D, i: int, t: Transform3D) -> Vector3: return t.origin + t.basis.orthonormalized() * Vector3(0, .13, .02) if i == 2 else t.origin
func laju() -> Vector3: return (P[0] - L[0]) * Engine.physics_ticks_per_second
func langkah(dt: float) -> void:
	_T = P.duplicate()
	if _bangun >= 0: _bangun += dt; bobot = 1.0 - smoothstep(0.0, 1.0, _bangun / LAMA_BANGUN); return
	waktu += dt; var W := o.get_world_3d().direct_space_state; pukulan = 0; var gerak := 0.0
	for i in 15:
		var v := (P[i] - L[i]) * .9985; var lama := P[i]; var baru := lama + v + Vector3(0, -9.8 * dt * dt, 0)
		L[i] = lama; P[i] = baru
	_dekat.clear()
	for k in halang: if is_instance_valid(k) and k.global_position.distance_to(P[0]) < float(Kendaraan.PANJANG[k.jenis]) + 2.2: _dekat.append([k, k.global_transform.affine_inverse()])
	for u in 9:
		for k in KAKU.size(): var a: int = KAKU[k][0]; var b: int = KAKU[k][1]; var d := P[b] - P[a]; var j := maxf(d.length(), .001); var g := d * (.5 * (j - float(_pj[k])) / j); P[a] += g; P[b] -= g
		for k in RENGGANG: var d: Vector3 = P[k[1]] - P[k[0]]; var j := maxf(d.length(), .001); if j < k[2]: var g: Vector3 = d * (.5 * (j - float(k[2])) / j); P[k[0]] += g; P[k[1]] -= g
		_lutut(); for i in 15: _tahan(i, dt, u == 0)
	for i in 15: _dinding(W, i, dt)   # paling akhir, supaya tarikan sendi tidak menyeret badan menembus tembok
	for i in 15: gerak += (P[i] - L[i]).length() / dt / 15.0
	tenang = tenang + dt if gerak < .45 else 0.0
	if tenang > .35 or waktu > 6.0: diam = true
func _dinding(W: PhysicsDirectSpaceState3D, i: int, dt: float) -> void:
	var a := _T[i]; var g := P[i] - a; var j := g.length(); if j < .004: return
	var q := PhysicsRayQueryParameters3D.create(a, P[i] + g / j * float(JARI[i]), 2); q.exclude = _buang; q.hit_from_inside = false; var h := W.intersect_ray(q)
	if h.is_empty() or absf(h.normal.y) > .75: return
	var n: Vector3 = h.normal; if n.dot(g) > 0: n = -n
	var v := P[i] - L[i]; var vn := v.dot(n); if i < 3 and vn < 0: pukulan = maxf(pukulan, -vn / dt)
	P[i] += n * maxf(0.0, float(JARI[i]) - (P[i] - h.position).dot(n)); if vn < 0: v = (v - n * vn * 1.18) * .8
	L[i] = P[i] - v
## lutut hanya menekuk ke belakang, siku ke depan
func _lutut() -> void:
	var m := _badan(9, 12)
	for z in [[9, 10, 11, 1.0], [12, 13, 14, 1.0], [3, 4, 5, -1.0], [6, 7, 8, -1.0]]:
		var t := (P[z[0]] + P[z[2]]) * .5; var g: float = (P[z[1]] - t).dot(m.z) * z[3]
		if g < 0: P[z[1]] -= m.z * z[3] * g * .30; P[z[0]] += m.z * z[3] * g * .10; P[z[2]] += m.z * z[3] * g * .10
func _badan(a: int, b: int) -> Basis:
	var y := (P[1] - P[0]).normalized(); var x := P[a] - P[b]; x = (x - y * x.dot(y)).normalized(); if x.length() < .5: x = Vector3.RIGHT
	return Basis(x, y, x.cross(y))
func _tahan(i: int, dt: float, awal: bool) -> void:
	var p := P[i]; var y: float = tanah.call(p.x, p.z, p.y); var r: float = JARI[i]
	if p.y < y + r:
		var v := p - L[i]; if awal and i < 3: pukulan = maxf(pukulan, -v.y / dt)
		P[i].y = y + r; var d := Vector3(v.x, 0, v.z); var j := d.length(); var rem := minf(1.0, (.62 * (9.8 * dt * dt + absf(minf(v.y, 0)) * .5) + .0004) / maxf(j, .00001)) if awal else 0.0; L[i] = Vector3(P[i].x - d.x * (1 - rem), P[i].y + maxf(-v.y, 0) * -.12, P[i].z - d.z * (1 - rem))
	for z in _dekat:
		var k: Kendaraan = z[0]; var q: Vector3 = (z[1] as Transform3D) * P[i]; var pj: float = Kendaraan.PANJANG[k.jenis] * .97 + r; var lb: float = float(Kendaraan.LEBAR.get(k.jenis, .35)) * .97 + r; if absf(q.x) > pj or absf(q.z) > lb: continue
		var t := Tabrakan.tinggi_di(k, q.x) + r; if q.y > t or q.y < -.2: continue
		var ke := q; var atas := t - q.y; var ujung := pj - absf(q.x); var sisi := lb - absf(q.z); var v := P[i] - L[i]; var n := Vector3.UP
		if atas < minf(ujung, sisi) + .12: ke.y = t
		elif ujung < sisi: ke.x = signf(q.x) * pj; n = k.global_basis.x * signf(q.x)
		else: ke.z = signf(q.z) * lb; n = k.global_basis.z * signf(q.z)
		P[i] = k.global_transform * ke; var vn := v.dot(n); if vn < 0: if awal and i < 3: pukulan = maxf(pukulan, -vn / dt)
		L[i] = P[i] - (v - n * vn * 1.12) * .965
func bangun() -> void: _bangun = 0.0; o.luwes.active = true
func selesai() -> bool: return _bangun >= LAMA_BANGUN
func lepas() -> void: active = false; o.luwes.active = true; o.remove_meta("lemas"); queue_free()
## arah hadap sesudah bangun: telentang = duduk menghadap kaki, telungkup = menghadap kepala
func hadap() -> float: var m := _badan(9, 12); var k := m.y if m.z.y < 0 else -m.y; return atan2(k.x, k.z)
static func _ke(R: Basis, d0: Vector3, d: Vector3) -> Basis:
	var a := (R * d0).normalized(); var b := d.normalized(); if a.dot(b) < -.9995: return Basis(a.cross(Vector3.UP if absf(a.y) < .9 else Vector3.RIGHT).normalized(), PI) * R
	return Basis(Quaternion(a, b)) * R
func _process_modification_with_delta(_dt: float) -> void:
	if P.size() < 15: return
	var s := get_skeleton(); var f := Engine.get_physics_interpolation_fraction(); var M := s.get_global_transform_interpolated().affine_inverse(); var Q := PackedVector3Array(); for i in 15: Q.append(M * _T[i].lerp(P[i], f))
	var y := (Q[1] - Q[0]).normalized(); var bs := func(a: int, b: int) -> Basis: var x := Q[a] - Q[b]; x = (x - y * x.dot(y)).normalized(); return Basis(x, y, x.cross(y))
	var Rh: Basis = bs.call(9, 12); var Rc: Basis = bs.call(3, 6); var R := {"hips": Rh, "neck": Rc, "shoulder.L": Rc, "shoulder.R": Rc}; var qa := Rh.get_rotation_quaternion(); var qb := Rc.get_rotation_quaternion(); for i in 3: R["spine.00%d" % (i + 1)] = Basis(qa.slerp(qb, (i + 1) / 3.0))
	var rest := func(n: String) -> Transform3D: return s.get_bone_global_rest(B[n])
	R["head"] = _ke(Rc, Vector3(0, .13, .02), Q[2] - Q[1] - Rc * ((rest.call("head") as Transform3D).origin - (rest.call("neck") as Transform3D).origin))
	for z in [["upper_arm.L", "forearm.L", "hand.L", 3, Rc], ["upper_arm.R", "forearm.R", "hand.R", 6, Rc], ["thigh.L", "shin.L", "foot.L", 9, Rh], ["thigh.R", "shin.R", "foot.R", 12, Rh]]:
		var a: Vector3 = rest.call(z[0]).origin; var b: Vector3 = rest.call(z[1]).origin; var c: Vector3 = rest.call(z[2]).origin; var i: int = z[3]; R[z[0]] = _ke(z[4], b - a, Q[i + 1] - Q[i]); R[z[1]] = _ke(R[z[0]], c - b, Q[i + 2] - Q[i + 1]); R[z[2]] = R[z[1]]
	var ih: int = B["hips"]; var ind := s.get_bone_global_pose(s.get_bone_parent(ih)); var asli := {}; for n in R: asli[n] = s.get_bone_pose_rotation(B[n])
	var gl := {-1: Basis.IDENTITY, s.get_bone_parent(ih): ind.basis.orthonormalized()}
	for n in ["hips", "spine.001", "spine.002", "spine.003", "neck", "head", "shoulder.L", "upper_arm.L", "forearm.L", "hand.L", "shoulder.R", "upper_arm.R", "forearm.R", "hand.R", "thigh.L", "shin.L", "foot.L", "thigh.R", "shin.R", "foot.R"]:
		var i: int = B[n]; var g: Basis = (R[n] as Basis) * s.get_bone_global_rest(i).basis.orthonormalized(); gl[i] = g; var q := ((gl[s.get_bone_parent(i)] as Basis).inverse() * g).get_rotation_quaternion(); s.set_bone_pose_rotation(i, (asli[n] as Quaternion).slerp(q, bobot))
	s.set_bone_pose_position(ih, s.get_bone_pose_position(ih).lerp(ind.affine_inverse() * Q[0], bobot))
