class_name Luwes extends SkeletonModifier3D
## Lapisan hidup di atas klip: badan condong, kepala menoleh, kaki menapak ke tanah yang tidak rata, badan mengeper saat mendarat.
var tanah := Callable(); var condong := Vector2.ZERO; var tengok := Vector2.ZERO; var turun := 0.0; var tapak := 0.0; var akar: Node3D; var pegang := false
var _t := Vector2.ZERO; var _p := 0.0; var _k := [0.0, 0.0]; var B := {}
func _siap(s: Skeleton3D) -> void:
	for n in ["hips", "spine.001", "spine.002", "spine.003", "neck", "head", "thigh.L", "shin.L", "foot.L", "thigh.R", "shin.R", "foot.R", "upper_arm.L", "forearm.L", "hand.L", "upper_arm.R", "forearm.R", "hand.R"]:
		var i := s.find_bone("DEF-" + n); B[n] = i if i >= 0 else s.find_bone("DEF-" + n.replace(".", "_"))
func _putar(s: Skeleton3D, b: int, r: Basis) -> void:   # r = putaran dalam ruang rangka
	var g := s.get_bone_global_pose(b).basis.orthonormalized(); var p := s.get_bone_global_pose(s.get_bone_parent(b)).basis.orthonormalized(); s.set_bone_pose_rotation(b, (p.inverse() * r * g).get_rotation_quaternion())
func _process_modification_with_delta(dt: float) -> void:
	var s := get_skeleton()
	if B.is_empty(): _siap(s)
	var G := [s.get_bone_global_pose(B["hand.L"]).origin, s.get_bone_global_pose(B["hand.R"]).origin] if pegang else []
	_t = _t.lerp(tengok, 1 - exp(-dt * 6.0))
	if condong != Vector2.ZERO:
		for n in ["spine.001", "spine.002", "spine.003"]: _putar(s, B[n], Basis(Vector3.RIGHT, condong.x / 3) * Basis(Vector3.BACK, condong.y / 3))
	if _t.length_squared() > .0004:
		_putar(s, B["spine.003"], Basis(Vector3.UP, _t.x * .18)); _putar(s, B["neck"], Basis(Vector3.UP, _t.x * .32) * Basis(Vector3.RIGHT, _t.y * .4)); _putar(s, B["head"], Basis(Vector3.UP, _t.x * .5) * Basis(Vector3.RIGHT, _t.y * .6))
	if pegang: _ik(s, ["upper_arm.L", "forearm.L", "hand.L"], G[0]); _ik(s, ["upper_arm.R", "forearm.R", "hand.R"], G[1])   # tangan tetap di setang
	if tapak > .01 and tanah.is_valid():
		var w := akar.global_transform; var y0 := w.origin.y; var L := [0.0, 0.0]; var C := []
		for i in 2:
			var c := s.get_bone_global_pose(B["foot.L" if i == 0 else "foot.R"]).origin; C.append(c); var q := w * (c + Vector3(0, 0, .05)); L[i] = clampf(tanah.call(q.x, q.z) - y0, -.45, .45) * tapak
			_k[i] = lerpf(_k[i], L[i], 1 - exp(-dt * 22.0))
		_p = lerpf(_p, minf(0, minf(_k[0], _k[1])) - turun, 1 - exp(-dt * 16.0))
		if absf(_p) + absf(_k[0]) + absf(_k[1]) > .004:
			var h := s.get_bone_pose_position(B.hips); var par := s.get_bone_global_pose(s.get_bone_parent(B.hips)).basis; s.set_bone_pose_position(B.hips, h + par.inverse() * Vector3(0, _p, 0))
			for i in 2: _ik(s, ["thigh.L", "shin.L", "foot.L"] if i == 0 else ["thigh.R", "shin.R", "foot.R"], C[i] + Vector3(0, _k[i], 0))
func _ik(s: Skeleton3D, k: Array, T: Vector3) -> void:
	var bt: int = B[k[0]]; var bs: int = B[k[1]]; var bf: int = B[k[2]]; var gf := s.get_bone_global_pose(bf).basis; var A := s.get_bone_global_pose(bt).origin; var K := s.get_bone_global_pose(bs).origin; var C := s.get_bone_global_pose(bf).origin
	var a := A.distance_to(K); var c := K.distance_to(C); var d := T - A; var L := clampf(d.length(), .1, (a + c) * .999); var u := d.normalized(); var x := (a * a - c * c + L * L) / (2 * L); var t := sqrt(maxf(a * a - x * x, 0)); var po := K - A; po = po - u * po.dot(u) + (Vector3(0, 0, .02) if k[0].begins_with("th") else Vector3(0, -.02, -.01)); po = (po - u * po.dot(u)).normalized(); var K2 := A + u * x + po * t; var T2 := A + u * L
	var r1 := Basis(Quaternion((K - A).normalized(), (K2 - A).normalized())); _putar(s, bt, r1); var C2 := s.get_bone_global_pose(bf).origin; var K3 := s.get_bone_global_pose(bs).origin; _putar(s, bs, Basis(Quaternion((C2 - K3).normalized(), (T2 - K3).normalized())))
	var p := s.get_bone_global_pose(bs).basis.orthonormalized(); s.set_bone_pose_rotation(bf, (p.inverse() * gf.orthonormalized()).get_rotation_quaternion())
