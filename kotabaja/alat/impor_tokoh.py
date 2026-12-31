"""Tulis setelan impor untuk aset/tokoh: glb membawa gerakan, gambar dikompres untuk kartu grafis. Jalankan sebelum godot --import."""
import glob, os, re
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'aset'); ambil = lambda p: open(p).read().split('[params]')[1]
G = ambil(D + '/tokoh/tk_ibu.glb.import').replace('meshes/ensure_tangents=true', 'meshes/ensure_tangents=false').replace('meshes/generate_lods=true', 'meshes/generate_lods=false')
for f in glob.glob(D + '/tokoh/*.glb') + glob.glob(D + '/tokoh/*.png'):
    i = f + '.import'; glb = f.endswith('.glb'); s = open(i).read() if os.path.exists(i) else '[remap]\n\nimporter="%s"\n\n[deps]\n\n[params]\n\n' % ('scene' if glb else 'texture'); a, b = s.split('[params]')
    if glb: b = G
    else:
        for k, v in {'compress/mode': 2, 'compress/high_quality': 'false', 'compress/normal_map': 1 if f.endswith('_n.png') else 2, 'mipmaps/generate': 'true', 'detect_3d/compress_to': 0}.items(): b = re.sub(r'(?m)^' + k + '=.*$', '%s=%s' % (k, v), b) if re.search(r'(?m)^' + k + '=', b) else b + '%s=%s\n' % (k, v)
    if a + '[params]' + b != s: open(i, 'w').write(a + '[params]' + b)
