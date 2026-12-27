"""Gambar uji GLB buatan roda.py dan kabin.py dengan warna PALET dari js/ertiga.js (Cycles, 2 utas).
python lihat.py keluar.png --glb a.glb b.glb --mata x y z --tuju x y z [--fov 50] [--orto lebar] [--uk 900 600] [--roda] [--polos] [--buang nama ...]"""
import argparse, re, os, json, math, numpy as np, bpy
from mathutils import Matrix, Vector
a = argparse.ArgumentParser(); a.add_argument('keluar'); a.add_argument('--glb', nargs='+'); a.add_argument('--mata', nargs=3, type=float); a.add_argument('--tuju', nargs=3, type=float); a.add_argument('--fov', type=float, default=50); a.add_argument('--orto', type=float); a.add_argument('--uk', nargs=2, type=int, default=(900, 600)); a.add_argument('--sampel', type=int, default=24); a.add_argument('--roda', action='store_true'); a.add_argument('--polos', action='store_true'); a.add_argument('--buang', nargs='*', default=[]); a.add_argument('--langit', type=float, default=1.); a.add_argument('--setir', type=float, nargs=6); a.add_argument('--panel'); a.add_argument('--hanya', nargs='*'); a = a.parse_args()
js = open(os.path.dirname(os.path.abspath(__file__))+'/../../js/ertiga.js').read(); s = js[js.index('const PALET'):]; s = s[s.index('=')+1:s.index(';\n')]; P = json.loads(s)
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def citra(n, f, warna):
    i = bpy.data.images.new(n, 64, 1); i.colorspace_settings.name = 'sRGB' if warna else 'Non-Color'; i.pixels = [v for k in range(64) for v in ([*[c/255 for c in f(P[k])], 1] if k < len(P) else [0, 0, 0, 1])]; return i
W, F = citra('w', lambda p: p[0], True), citra('f', lambda p: (0, p[1], p[2]), False)
def bahan(m, jenis):
    m.use_nodes = True; t = m.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputMaterial'); b = t.nodes.new('ShaderNodeBsdfPrincipled'); t.links.new(b.outputs[0], o.inputs[0]); c = t.nodes.new('ShaderNodeVertexColor'); mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; t.links.new(c.outputs[0], mx.inputs[7]); t.links.new(mx.outputs[2], b.inputs['Base Color'])
    if a.polos: mx.inputs[6].default_value = (.6, .6, .6, 1); return
    i = t.nodes.new('ShaderNodeTexImage'); i.interpolation = 'Closest' if jenis != 'panel' else 'Linear'; i.image = W if jenis != 'panel' or not a.panel else bpy.data.images.load(os.path.abspath(a.panel)); t.links.new(i.outputs[0], mx.inputs[6])
    if jenis == 'panel': b.inputs['Roughness'].default_value = .5; t.links.new(i.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = .22; return
    g = t.nodes.new('ShaderNodeTexImage'); g.interpolation = 'Closest'; g.image = F; p = t.nodes.new('ShaderNodeSeparateColor'); t.links.new(g.outputs[0], p.inputs[0]); t.links.new(p.outputs[1], b.inputs['Roughness']); t.links.new(p.outputs[2], b.inputs['Metallic'])
for f in a.glb: bpy.ops.import_scene.gltf(filepath=os.path.abspath(f))
for m in bpy.data.materials: bahan(m, m.name.split('.')[0])
BL = lambda p: Vector((p[0], -p[2], p[1])); obj = {o.name: o for o in S.objects if o.type == 'MESH'}; K = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))
def pindah(o, t, R=Matrix.Identity(3)): o.matrix_world = Matrix.Translation(BL(t))@((K@R@K.transposed()).to_4x4())@o.matrix_world # R dalam sumbu model
for n, o in list(obj.items()):
    if n in a.buang or a.hanya and n not in a.hanya: bpy.data.objects.remove(o); del obj[n]
if a.roda:
    Y = Matrix.Rotation(math.pi, 3, 'Y')
    for k, (x, z) in dict(F=(1.3275, .7025), R=(-1.3275, .7075)).items():
        for s in (1, -1):
            w = obj['wheel'].copy(); S.collection.objects.link(w); pindah(w, (x, .307, z*s), Matrix.Identity(3) if s > 0 else Y); n = 'knuckle_'+k+('' if s > 0 else '_L')
            if n in obj: pindah(obj[n], (x, .307, z*s))
    bpy.data.objects.remove(obj['wheel'])
if a.setir and 'steering_wheel' in obj:
    c, z = a.setir[:3], Vector(a.setir[3:]).normalized(); R = Matrix(((0, z.y, z.x), (0, -z.x, z.y), (1, 0, 0))); pindah(obj['steering_wheel'], c, R)
for o in S.objects:
    if o.type == 'MESH':
        for m in o.data.materials: m.use_backface_culling = True
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.78, .86, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = a.langit
l = bpy.data.lights.new('m', 'SUN'); l.energy = 2.5*a.langit; l.angle = .05; lo = bpy.data.objects.new('m', l); lo.rotation_euler = (.75, .35, .4); S.collection.objects.link(lo)
C = bpy.data.cameras.new('k'); k = bpy.data.objects.new('k', C); S.collection.objects.link(k); S.camera = k; C.clip_start = .02; d = BL(a.tuju)-BL(a.mata); k.location = BL(a.mata); k.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler(); C.sensor_fit = 'VERTICAL'; C.angle = math.radians(a.fov)
if a.orto: C.type = 'ORTHO'; C.sensor_fit = 'HORIZONTAL'; C.ortho_scale = a.orto
S.render.engine = 'CYCLES'; S.cycles.samples = a.sampel; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.render.threads_mode = 'FIXED'; S.render.threads = 2; S.render.resolution_x, S.render.resolution_y = a.uk; S.render.film_transparent = False; S.view_settings.view_transform = 'Standard'; S.render.filepath = os.path.abspath(a.keluar); bpy.ops.render.render(write_still=True)
