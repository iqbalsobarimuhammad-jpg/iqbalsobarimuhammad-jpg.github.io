class_name Rupa
## Pilihan rupa tokoh utama: tiga dasar badan, ukuran muka dan badan, warna kulit, kumis dan jenggot. Yang memasangkannya: Diri.
const DASAR := [{"n": "Cowok 1", "m": "pp_1", "mata": Vector3(0, 1.6005, .10), "t": 1.71, "p": false}, {"n": "Cowok 2", "m": "pp_2", "mata": Vector3(0, 1.628, .10), "t": 1.74, "p": false}, {"n": "Cewek", "m": "pp_3", "mata": Vector3(0, 1.49, .10), "t": 1.60, "p": true}]
const KULIT := [Color(0, 0, 0, 0), Color(.700, .420, .310), Color(.600, .335, .220), Color(.480, .250, .150), Color(.375, .180, .100), Color(.270, .122, .066), Color(.180, .078, .043), Color(.095, .042, .026)]
## [kunci, nama]; nilai -1..1
const MUKA := [["lebar", "Lebar muka"], ["rahang", "Rahang"], ["dagu", "Panjang dagu"], ["pipi", "Pipi"], ["mancung", "Hidung mancung"], ["hidung", "Lebar hidung"], ["mata", "Besar mata"], ["miring", "Sudut mata"], ["bibir", "Tebal bibir"], ["telinga", "Telinga"]]
const BADAN := [["gemuk", "Kurus - gemuk"], ["otot", "Biasa - kekar"]]
const TUBUH := [["biasa", "Biasa", 0.0, 0.0], ["kurus", "Kurus", -1.0, -.25], ["atletis", "Atletis", -.25, .5], ["kekar", "Kekar", .25, 1.0], ["gempal", "Gempal", 1.0, .25]]   # nama, gemuk, otot
const EKSPRESI := ["mulut", "senyum", "alis", "kerut"]   # bentuk campur di jaring badan
const JENGGOT := {"asli": "Biarkan", "bersih": "Cukur bersih", "tipis": "Kumis tipis", "tebal": "Kumis tebal", "kambing": "Jenggot dagu", "bulat": "Kumis dan jenggot", "brewok_t": "Brewok tipis", "brewok": "Brewok tebal"}
static func ada(b: int) -> bool: return Tokoh.ada(DASAR[b].m)
static func _v4(c: Color) -> Vector4: return Vector4(c.r, c.g, c.b, c.a)   # apa adanya: warna di parameter per benda selalu dianggap sRGB
