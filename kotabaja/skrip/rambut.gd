class_name Rambut
## Daftar potongan rambut. Bentuknya dibuat alat/tokoh_rambut.py; tidak semua potongan ada untuk semua badan (Diri.ada_rambut).
## [nama, harga]; urutannya juga urutan di daftar
const GAYA := {"asli": ["Potongan bawaan", 15000], "cepak": ["Cepak", 25000], "botak": ["Plontos", 20000], "pendek": ["Pendek rapi", 30000], "undercut": ["Undercut", 45000], "crop": ["Textured crop", 50000], "burst": ["Burst fade ikal", 60000], "jambul": ["Jambul", 45000], "sampir": ["Belah pinggir", 35000], "tengah": ["Belah tengah", 40000], "mangkok": ["Mangkok", 25000], "jabrik": ["Jabrik", 40000], "mohawk": ["Mohawk", 50000], "ikal": ["Ikal pendek", 55000], "kribo": ["Kribo", 75000], "mullet": ["Mullet", 45000], "gondrong": ["Gondrong", 30000], "gimbal": ["Gimbal", 120000], "cepol": ["Cepol", 35000], "jepit": ["Jepit badai", 40000], "kuncir": ["Kuncir pendek", 30000], "ekor": ["Kuncir kuda", 35000], "bob": ["Bob sebahu", 50000], "poni": ["Panjang berponi", 55000], "panjang": ["Panjang lurus", 45000], "gelombang": ["Panjang bergelombang", 65000]}
## rambut disembunyikan selama memakai helm
static func helm(o: Orang) -> void:
	if o.get_meta("berhelai", false): (o.get_meta("helai") as Node3D).visible = not (o.helm.visible or (o.proyek != null and o.proyek.visible))
static func daftar(b: int) -> Array: return GAYA.keys().filter(func(n): return Diri.ada_rambut(b, n))
