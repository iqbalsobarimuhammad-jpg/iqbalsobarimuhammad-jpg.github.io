extends SceneTree
## Gerakan tambahan (renang, jongkok, guling) dari pustaka Quaternius (CC0) jadi satu pustaka yang dipakai semua badan: rangkanya sama, tinggi panggul disesuaikan waktu dipasang.
## godot --headless --path . -s alat/tambah_gerak.gd -- <AnimationLibrary_Godot_Standard.glb>
const AMBIL := {"Swim_Fwd_Loop": "Renang", "Swim_Idle_Loop": "Apung", "Crouch_Idle_Loop": "Jongkok", "Crouch_Fwd_Loop": "JongkokJalan", "Roll": "Guling", "PickUp_Table": "AmbilBarang", "Sitting_Idle_Loop": "Duduk"}
func _initialize() -> void:
	var d := GLTFDocument.new(); var s := GLTFState.new(); if d.append_from_file(OS.get_cmdline_user_args()[0], s) != OK: push_error("glb"); quit(1); return
	var g := d.generate_scene(s, 30.0); var A: AnimationPlayer = g.find_children("*", "AnimationPlayer", true, false)[0]; var L := AnimationLibrary.new(); var r: Skeleton3D = g.find_children("*", "Skeleton3D", true, false)[0]
	for n in A.get_animation_list():
		var nm := str(n).get_file(); if not AMBIL.has(nm) and not AMBIL.has(nm + "_Loop") and not AMBIL.has(nm.replace("-loop", "_Loop")): continue
		var ke: String = AMBIL.get(nm, AMBIL.get(nm + "_Loop", "")); var a := A.get_animation(n); var b := Animation.new(); b.length = a.length; b.loop_mode = Animation.LOOP_NONE if ke in ["Guling", "AmbilBarang"] else Animation.LOOP_LINEAR
		for i in a.get_track_count():
			var t := str(a.track_get_path(i)).get_slice(":", 1); var j := a.track_get_type(i); if not t.begins_with("DEF-") or j == Animation.TYPE_SCALE_3D or (j == Animation.TYPE_POSITION_3D and t != "DEF-hips"): continue
			var k := b.add_track(j); b.track_set_path(k, NodePath("Orang/Skeleton3D:" + t)); var tetap := true; var a0 = a.track_get_key_value(i, 0)
			for q in a.track_get_key_count(i): if (a.track_get_key_value(i, q) - a0).length() > .0004 if j == Animation.TYPE_POSITION_3D else (a.track_get_key_value(i, q) as Quaternion).angle_to(a0) > .002: tetap = false
			for q in a.track_get_key_count(i):
				if tetap and q > 0: break
				if j == Animation.TYPE_POSITION_3D: b.position_track_insert_key(k, a.track_get_key_time(i, q), a.track_get_key_value(i, q))
				else: b.rotation_track_insert_key(k, a.track_get_key_time(i, q), a.track_get_key_value(i, q))
		L.add_animation(ke, b); print(ke, " ", b.length, " ", b.get_track_count())
	var h := r.find_bone("DEF-hips"); L.set_meta("panggul", r.get_bone_global_rest(h).origin.y); L.set_meta("istirahat", r.get_bone_rest(h).origin); print("panggul ", r.get_bone_rest(h).origin, r.get_bone_global_rest(h).origin, " ", ResourceSaver.save(L, "res://aset/orang/tambahan.res", ResourceSaver.FLAG_COMPRESS)); g.free(); quit()
