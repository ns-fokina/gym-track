# Black-and-white line drawings (Everkinetic, CC BY-SA 4.0) + muscle map with main muscles in red
import json, sys
from PIL import Image
sys.path.insert(0, '/home/user/tools')
from bodymap import draw
EK = {
 'u_vrow':'0025','u_srow':'0025','u_mrow':'0025','u_latpd_m':'0093','u_latpd_c':'0093','u_cgpd':'0096',
 'u_latraise':'0018','u_frontraise':'0033','u_platefront':'0033','u_ropepd':'0206','u_tripd':'0205','u_tri1':'0166',
 'u_tribent':'0164','u_declcrunch':'0292','u_benchlr':'0021','u_captain':'0287','u_bandpu':'0087','u_kneepu':'0077',
 'u_isorow':'0029','u_landmine':'0029','u_bbrow':'0026','u_sapd':'0092','u_plank':'0113','u_levpress':'0004',
 'u_crunch':'0291','u_scissor':'0116','u_russian':'0289','u_upright':'0016','u_ohp':'0004','u_facepull':'0035','u_curl1':'0247',
 'g_abd_fwd':'0156','g_abd_up':'0156','g_abd':'0156','g_hack':'0123','g_cableabd':'0135','g_walklunge':'0121','g_hyper':'0103',
 'g_bulgarian':'0132','g_kickback':'0112','g_htsmith':'0109','g_htbb':'0109','g_rdlbb':'0118','g_donkey':'0112','g_lungesmith':'0114',
 'l_seatcurl':'0119','l_lyingcurl':'0117','l_squatbb':'0122','l_smithsq':'0124','l_bwsq':'0155','l_legpress':'0127',
 'l_hlegpress':'0143','l_legext':'0142','l_adduct':'0157','l_lunge':'0115','l_dblunge':'0115','l_rdldb':'0107','l_slrdl':'0107','l_revlunge':'0128',
}
seed_js = open(sys.argv[1]).read()
seed = json.loads(seed_js[seed_js.index('=')+1:].rstrip().rstrip(';'))
src, out = sys.argv[2], sys.argv[3]
S = 320
PAL = Image.new('P', (1, 1))
_p = []
for g in range(0, 256, 8): _p += [g, g, g]
_p += [0xe5, 0x39, 0x35, 0xf5, 0xa3, 0xa1, 0xd9, 0xd9, 0xd9, 0xe6, 0xe6, 0xe6, 0xc0, 0x40, 0x3c, 0xee, 0x80, 0x7c]
PAL.putpalette(_p + [255, 255, 255] * (256 - len(_p) // 3))
for k, ex in seed['exercises'].items():
    if ex['image'].endswith('.jpg'): continue
    eid = EK[k]
    from bodymap import FRONT_KEYS
    side = 'front' if any(m in FRONT_KEYS for m in ex['muscles']) else 'back'
    bm = draw(ex['muscles'], ex['secondary'], 150, (side,))
    frames = []
    for ph in ('relaxation', 'tension'):
        im = Image.open(f'{src}/{eid}-{ph}.png').convert('RGBA')
        bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); im = bg.convert('RGB')
        im = im.crop(im.convert('L').point(lambda v: 255 - v).getbbox())
        im.thumbnail((S - bm.width - 24, S - 16), Image.LANCZOS)
        c = Image.new('RGB', (S, S), 'white')
        c.paste(im, (8 + (S - bm.width - 24 - im.width) // 2, (S - im.height) // 2))
        c.paste(bm, (S - bm.width - 6, (S - bm.height) // 2))
        frames.append(c.quantize(palette=PAL, dither=Image.Dither.NONE))
    frames[0].save(f'{out}/{k}.gif', save_all=True, append_images=frames[1:], duration=1000, loop=0, optimize=True)
print('done', len(seed['exercises']))
