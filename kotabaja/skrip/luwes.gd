class_name Luwes extends SkeletonModifier3D
## Lapisan hidup di atas klip: badan condong, kepala menoleh, kaki menapak ke tanah yang tidak rata, badan mengeper saat mendarat.
var tanah := Callable(); var condong := Vector2.ZERO; var tengok := Vector2.ZERO; var turun := 0.0; var tapak := 0.0; var akar: Node3D; var pegang := false
var angkat := 0.0; var bidik := 0.0; var payung := 0.0; var laras := false; const LARAS := [Vector3(-.03, 1.36, .50), Vector3(-.11, 1.32, .27)]   # letak pegangan senjata di depan badan (kanan orang = -x)
var _t := Vector2.ZERO; var _p := 0.0; var _k := [0.0, 0.0]; var B := {}
func _siap(s: Skeleton3D) -> void:
	for n in ["hips", "spine.001", "spine.002", "spine.003", "neck", "head", "thigh.L", "shin.L", "foot.L", "thigh.R", "shin.R", "foot.R", "upper_arm.L", "forearm.L", "hand.L", "upper_arm.R", "forearm.R", "hand.R"]:
		var i := s.find_bone("DEF-" + n); B[n] = i if i >= 0 else s.find_bone("DEF-" + n.replace(".", "_"))
var _lebur := 1.0; var _lama := .1; var _sikap := []; var _pinggul := Vector3.ZERO
func lebur(lama: float) -> void:
	var s := get_skeleton()
	if B.is_empty(): _siap(s)
	_sikap = range(s.get_bone_count()).map(func(b): return s.get_bone_pose_rotation(b)); _pinggul = s.get_bone_pose_position(B.hips); _lama = maxf(lama, .01); _lebur = 0.0
func _putar(s: Skeleton3D, b: int, r: Basis) -> void:   # r = putaran dalam ruang rangka
	var g := s.get_bone_global_pose(b).basis.orthonormalized(); var p := s.get_bone_global_pose(s.get_bone_parent(b)).basis.orthonormalized(); s.set_bone_pose_rotation(b, (p.inverse() * r * g).get_rotation_quaternion())
func _process_modification_with_delta(dt: float) -> void:
	var s := get_skeleton()
	if B.is_empty(): _siap(s)
	if _lebur < 1.0:   # peralihan gerak: dari sikap terakhir menuju klip baru, sendi demi sendi
		_lebur = minf(1.0, _lebur + dt / _lama); var w := smoothstep(0, 1, _lebur); for b in _sikap.size(): s.set_bone_pose_rotation(b, (_sikap[b] as Quaternion).slerp(s.get_bone_pose_rotation(b), w))
		s.set_bone_pose_position(B.hips, _pinggul.lerp(s.get_bone_pose_position(B.hips), w))
	var G := [s.get_bone_global_pose(B["hand.L"]).origin, s.get_bone_global_pose(B["hand.R"]).origin] if pegang else []
	_t = _t.lerp(tengok, 1 - exp(-dt * 6.0))
	if condong != Vector2.ZERO:
		for n in ["spine.001", "spine.002", "spine.003"]: _putar(s, B[n], Basis(Vector3.RIGHT, condong.x / 3) * Basis(Vector3.BACK, condong.y / 3))
	if _t.length_squared() > .0004:
		_putar(s, B["spine.003"], Basis(Vector3.UP, _t.x * .18)); _putar(s, B["neck"], Basis(Vector3.UP, _t.x * .32) * Basis(Vector3.RIGHT, _t.y * .4)); _putar(s, B["head"], Basis(Vector3.UP, _t.x * .5) * Basis(Vector3.RIGHT, _t.y * .6))
	if pegang: _ik(s, ["upper_arm.L", "forearm.L", "hand.L"], G[0]); _ik(s, ["upper_arm.R", "forearm.R", "hand.R"], G[1])   # tangan tetap di setang
	if angkat > .01:   # angkat tangan
		var m := s.global_transform.affine_inverse() * akar.global_transform; for i in 2: var kk := ["upper_arm.L", "forearm.L", "hand.L"] if i == 0 else ["upper_arm.R", "forearm.R", "hand.R"]; _ik(s, kk, s.get_bone_global_pose(B[kk[2]]).origin.lerp(m * Vector3(.30 if i == 0 else -.30, 1.70, .16), smoothstep(0, 1, angkat)))
	if bidik > .01:   # kedua tangan memegang senjata yang terarah lurus ke depan badan
		var m := s.global_transform.affine_inverse() * akar.global_transform; var P: Vector3 = LARAS[1 if laras else 0]; var z := [P + (Vector3(.055, -.012, .27) if laras else Vector3(.045, -.02, -.085)), P + Vector3(-.012, -.012, -.085)]
		for i in 2: var kk := ["upper_arm.L", "forearm.L", "hand.L"] if i == 0 else ["upper_arm.R", "forearm.R", "hand.R"]; _ik(s, kk, s.get_bone_global_pose(B[kk[2]]).origin.lerp(m * z[i], bidik)); var mb := m.basis.orthonormalized(); _putar(s, B[kk[2]], mb * Basis(Vector3.RIGHT, -1.45 * bidik) * mb.inverse())
	if payung > .01 and bidik < .01:   # tangan kanan memegang gagang payung di depan dada
		var m := s.global_transform.affine_inverse() * akar.global_transform; var w := smoothstep(0, 1, payung); _ik(s, ["upper_arm.R", "forearm.R", "hand.R"], s.get_bone_global_pose(B["hand.R"]).origin.lerp(m * Vector3(-.165, 1.20, .235), w)); var mb := m.basis.orthonormalized(); _putar(s, B["hand.R"], mb * Basis(Vector3.RIGHT, -.9 * w) * mb.inverse())
	if bidik > .3 or genggam or payung > .4: _kepal(s)
	if tapak > .01 and tanah.is_valid():
		var w := akar.global_transform; var y0 := w.origin.y; var L := [0.0, 0.0]; var C := []
		for i in 2:
			var c := s.get_bone_global_pose(B["foot.L" if i == 0 else "foot.R"]).origin; C.append(c); var q := w * (c + Vector3(0, 0, .05)); L[i] = clampf(tanah.call(q.x, q.z) - y0, -.45, .45) * tapak
			_k[i] = lerpf(_k[i], L[i], 1 - exp(-dt * 22.0))
		_p = lerpf(_p, minf(0, minf(_k[0], _k[1])) - turun, 1 - exp(-dt * 16.0))
		if absf(_p) + absf(_k[0]) + absf(_k[1]) > .004:
			var h := s.get_bone_pose_position(B.hips); var par := s.get_bone_global_pose(s.get_bone_parent(B.hips)).basis; s.set_bone_pose_position(B.hips, h + par.inverse() * Vector3(0, _p, 0))
			for i in 2: _ik(s, ["thigh.L", "shin.L", "foot.L"] if i == 0 else ["thigh.R", "shin.R", "foot.R"], C[i] + Vector3(0, _k[i], 0))
## jari mengepal mengikuti sikap jari pada klip pukulan
var genggam := false; static var _jari := {}
func _kepal(s: Skeleton3D) -> void:
	if _jari.is_empty():
		var k: Animation = Kelahi.klip("Punch_Jab"); if k == null: return
		for i in k.get_track_count():
			var n := str(k.track_get_path(i)).get_slice(":", 1); if k.track_get_type(i) == Animation.TYPE_ROTATION_3D and (n.contains("f_") or n.contains("thumb")): _jari[n] = k.rotation_track_interpolate(i, .05)
	for n in _jari:
		if (genggam or payung > .4) and bidik < .3 and not (n as String).ends_with("R"): continue
		var b := s.find_bone(n); if b >= 0: s.set_bone_pose_rotation(b, _jari[n])
func _ik(s: Skeleton3D, k: Array, T: Vector3) -> void:
	var bt: int = B[k[0]]; var bs: int = B[k[1]]; var bf: int = B[k[2]]; var gf := s.get_bone_global_pose(bf).basis; var A := s.get_bone_global_pose(bt).origin; var K := s.get_bone_global_pose(bs).origin; var C := s.get_bone_global_pose(bf).origin
	var a := A.distance_to(K); var c := K.distance_to(C); var d := T - A; var L := clampf(d.length(), .1, (a + c) * .999); var u := d.normalized(); var x := (a * a - c * c + L * L) / (2 * L); var t := sqrt(maxf(a * a - x * x, 0)); var po := K - A; po = po - u * po.dot(u) + (Vector3(0, 0, .02) if k[0].begins_with("th") else Vector3(0, -.02, -.01)); po = (po - u * po.dot(u)).normalized(); var K2 := A + u * x + po * t; var T2 := A + u * L
	var r1 := Basis(Quaternion((K - A).normalized(), (K2 - A).normalized())); _putar(s, bt, r1); var C2 := s.get_bone_global_pose(bf).origin; var K3 := s.get_bone_global_pose(bs).origin; _putar(s, bs, Basis(Quaternion((C2 - K3).normalized(), (T2 - K3).normalized())))
	var p := s.get_bone_global_pose(bs).basis.orthonormalized(); s.set_bone_pose_rotation(bf, (p.inverse() * gf.orthonormalized()).get_rotation_quaternion())
