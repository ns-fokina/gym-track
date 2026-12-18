# Builds data/seed.js (Kirill's exercises + historic workouts transcribed from Hevy screenshots)
import json, sys
out_seed = sys.argv[1]

# id: (English name, equipment, main muscles, secondary, free-exercise-db image id)
EX = {
 # upper
 'u_vrow': ('Seated Cable Row (V-Grip)', 'machine', ['upper_back'], ['lats', 'biceps'], 'Seated_Cable_Rows'),
 'u_srow': ('Seated Cable Row (Single Handles)', 'machine', ['upper_back'], ['lats', 'biceps'], 'Elevated_Cable_Rows'),
 'u_latpd_m': ('Lat Pulldown (Machine)', 'machine', ['lats'], ['biceps'], 'Full_Range-Of-Motion_Lat_Pulldown'),
 'u_latpd_c': ('Lat Pulldown (Cable)', 'machine', ['lats'], ['biceps'], 'Wide-Grip_Lat_Pulldown'),
 'u_cgpd': ('Close-Grip Lat Pulldown (Cable)', 'machine', ['lats'], ['biceps'], 'Close-Grip_Front_Lat_Pulldown'),
 'u_latraise': ('Lateral Raise (Dumbbell)', 'dumbbell', ['shoulders'], [], 'Side_Lateral_Raise'),
 'u_frontraise': ('Front Raise (Dumbbell)', 'dumbbell', ['shoulders'], [], 'Front_Dumbbell_Raise'),
 'u_platefront': ('Plate Front Raise', 'plate', ['shoulders'], [], 'Front_Plate_Raise'),
 'u_ropepd': ('Triceps Rope Pushdown (Cable)', 'machine', ['triceps'], [], 'Triceps_Pushdown_-_Rope_Attachment'),
 'u_tripd': ('Triceps Pushdown (Cable)', 'machine', ['triceps'], [], 'Triceps_Pushdown'),
 'u_trikick': ('Triceps Kickback (Cable)', 'machine', ['triceps'], [], 'Cable_One_Arm_Tricep_Extension'),
 'u_triext1': ('Single-Arm Cable Triceps Extension', 'machine', ['triceps'], [], 'Cable_One_Arm_Tricep_Extension'),
 'u_tribent': ('Bent-Over Triceps Extension (Cable)', 'machine', ['triceps'], [], 'Cable_Rope_Overhead_Triceps_Extension'),
 'u_declcrunch': ('Decline Bench Crunch', 'none', ['abdominals'], [], 'Decline_Crunch'),
 'u_benchlr': ('Lying Leg Raise (Bench)', 'none', ['abdominals'], [], 'Flat_Bench_Lying_Leg_Raise'),
 'u_captain': ("Captain's Chair Leg Raise", 'none', ['abdominals'], [], 'Knee_Hip_Raise_On_Parallel_Bars'),
 'u_bandpu': ('Band-Assisted Pull-Up', 'resistance band', ['lats'], ['biceps', 'upper_back'], 'Band_Assisted_Pull-Up'),
 'u_kneepu': ('Knee Push-Up', 'none', ['chest'], ['triceps', 'shoulders'], 'Pushups'),
 'u_mrow': ('Low Row (Machine)', 'machine', ['upper_back'], ['lats', 'biceps'], 'Leverage_Iso_Row'),
 'u_rowvt': ('Seated Row (Vertical Grip, Top Handles)', 'machine', ['upper_back'], ['lats', 'biceps'], 'Leverage_Iso_Row'),
 'u_rowub': ('Seated Row (Upper Back, Horizontal Grip)', 'machine', ['upper_back'], ['shoulders', 'lats'], 'Leverage_High_Row'),
 'u_shpress': ('Shoulder Press (Machine)', 'machine', ['shoulders'], ['triceps'], 'Leverage_Shoulder_Press'),
 'u_isorow': ('Iso-Lateral Row (Machine)', 'machine', ['upper_back'], ['lats', 'biceps'], 'Leverage_High_Row'),
 'u_plank': ('Plank', 'none', ['abdominals'], [], 'Plank'),
 'u_levpress': ('Shoulder Press (Plate-Loaded Machine)', 'machine', ['shoulders'], ['triceps'], 'Leverage_Shoulder_Press'),
 'u_crunch': ('Crunch', 'none', ['abdominals'], [], 'Crunches'),
 'u_flutter': ('Flutter Kicks', 'none', ['abdominals'], [], 'Scissor_Kick'),
 'u_russian': ('Russian Twist', 'none', ['abdominals'], [], 'Russian_Twist'),
 'u_upright': ('Upright Row (Dumbbell)', 'dumbbell', ['shoulders'], ['traps'], 'Standing_Dumbbell_Upright_Row'),
 'u_landmine': ('Landmine Row (Barbell)', 'barbell', ['upper_back'], ['lats', 'biceps'], 'T-Bar_Row_with_Handle'),
 'u_ohp': ('Overhead Press (Barbell)', 'barbell', ['shoulders'], ['triceps'], 'Standing_Military_Press'),
 'u_facepull': ('Face Pull (Cable)', 'machine', ['shoulders'], ['upper_back'], 'Face_Pull'),
 'u_bbrow': ('Bent-Over Row (Barbell)', 'barbell', ['upper_back'], ['lats', 'biceps'], 'Bent_Over_Barbell_Row'),
 # glutes
 'g_abd_fwd': ('Hip Abduction, Leaning Forward (Machine)', 'machine', ['abductors'], ['glutes'], 'Thigh_Abductor'),
 'g_abd_up': ('Hip Abduction, Upright (Machine)', 'machine', ['abductors'], ['glutes'], 'Thigh_Abductor'),
 'g_abd': ('Hip Abduction (Machine)', 'machine', ['abductors'], ['glutes'], 'Thigh_Abductor'),
 'g_hack': ('Hack Squat (Machine)', 'machine', ['quadriceps'], ['glutes'], 'Hack_Squat'),
 'g_cableabd': ('Standing Cable Hip Abduction', 'machine', ['abductors'], ['glutes'], 'Cable_Hip_Adduction'),
 'g_walklunge': ('Walking Lunge', 'none', ['quadriceps'], ['glutes'], 'Bodyweight_Walking_Lunge'),
 'g_hyper': ('Weighted Back Extension (Hyperextension)', 'plate', ['lower_back'], ['glutes', 'hamstrings'], 'Hyperextensions_Back_Extensions'),
 'g_bulgarian': ('Bulgarian Split Squat (Dumbbell)', 'dumbbell', ['quadriceps'], ['glutes'], 'Split_Squat_with_Dumbbells'),
 'g_kickback': ('Standing Cable Glute Kickback', 'machine', ['glutes'], [], 'One-Legged_Cable_Kickback'),
 'g_htsmith': ('Hip Thrust (Smith Machine)', 'machine', ['glutes'], ['hamstrings'], 'Barbell_Hip_Thrust'),
 'g_htbb': ('Hip Thrust (Barbell)', 'barbell', ['glutes'], ['hamstrings'], 'Barbell_Hip_Thrust'),
 'g_rdlbb': ('Romanian Deadlift (Barbell)', 'barbell', ['hamstrings'], ['glutes', 'lower_back'], 'Romanian_Deadlift'),
 'g_donkey': ('Donkey Kicks (Smith Machine)', 'machine', ['glutes'], [], 'Glute_Kickback'),
 'g_lungesmith': ('Lunges (Smith Machine)', 'machine', ['quadriceps'], ['glutes'], 'Smith_Single-Leg_Split_Squat'),
 # legs
 'l_seatcurl': ('Seated Leg Curl (Machine)', 'machine', ['hamstrings'], [], 'Seated_Leg_Curl'),
 'l_lyingcurl': ('Lying Leg Curl (Machine)', 'machine', ['hamstrings'], [], 'Lying_Leg_Curls'),
 'l_squatbb': ('Squat (Barbell)', 'barbell', ['quadriceps'], ['glutes'], 'Barbell_Squat'),
 'l_smithsq': ('Squat (Smith Machine)', 'machine', ['quadriceps'], ['glutes'], 'Smith_Machine_Squat'),
 'l_bwsq': ('Bodyweight Squat', 'none', ['quadriceps'], ['glutes'], 'Bodyweight_Squat'),
 'l_legpress': ('Leg Press (Machine)', 'machine', ['quadriceps'], ['glutes'], 'Leg_Press'),
 'l_hlegpress': ('Horizontal Leg Press (Machine)', 'machine', ['quadriceps'], ['glutes'], 'Narrow_Stance_Leg_Press'),
 'l_legext': ('Leg Extension (Machine)', 'machine', ['quadriceps'], [], 'Leg_Extensions'),
 'l_adduct': ('Hip Adduction (Machine)', 'machine', ['adductors'], [], 'Thigh_Adductor'),
 'l_lunge': ('Lunge (Bodyweight)', 'none', ['quadriceps'], ['glutes'], 'Bodyweight_Walking_Lunge'),
 'l_dblunge': ('Lunge (Dumbbell)', 'dumbbell', ['quadriceps'], ['glutes'], 'Dumbbell_Lunges'),
 'l_rdldb': ('Romanian Deadlift (Dumbbell)', 'dumbbell', ['hamstrings'], ['glutes', 'lower_back'], 'Stiff-Legged_Dumbbell_Deadlift'),
 'l_slrdl': ('Single-Leg Romanian Deadlift (Dumbbell)', 'dumbbell', ['hamstrings'], ['glutes'], 'Kettlebell_One-Legged_Deadlift'),
 'l_revlunge': ('Reverse Lunge (Barbell)', 'barbell', ['quadriceps'], ['glutes'], 'Barbell_Lunge'),
}

def S(n, r, w=None, ws=None, x=False, t=None):
    """n sets of r reps; ws = per-set weights list"""
    out = []
    for i in range(n):
        s = {'w': (ws[i] if ws and i < len(ws) else w), 'r': r}
        if x: s['x'] = 1
        if t: s['t'] = t
        out.append(s)
    return out

def E(ex, n, r, note='', w=None, ws=None, rng=None, x=False, t=None):
    if rng: note = (note + ' ' if note else '') + f'(план: {rng} повт.)'
    return {'ex': ex, 'note': note, 'sets': S(n, r, w, ws, x, t)}

W = []
def add(type_, date, title, exs):
    W.append({'id': f'h_{type_}_{date}', 'type': type_, 'date': date, 'title': title, 'done': True, 'created': 0, 'imported': True, 'exercises': exs})

# ---------------- Upper body ----------------
add('upper', '2026-11-10', 'Upper body', [
 E('u_vrow', 3, 10), E('u_latpd_m', 3, 10), E('u_latraise', 3, 10), E('u_frontraise', 3, 10), E('u_ropepd', 3, 10),
 E('u_declcrunch', 3, 15, rng='15-20'), E('u_benchlr', 3, 10, rng='10-15')])
add('upper', '2026-11-17', 'Upper body', [
 E('u_bandpu', 3, 7), E('u_kneepu', 3, 10, 'Руки широко расставлены, ладони смотрят друг на друга'),
 E('u_mrow', 3, 10, 'Low Row тренажер'), E('u_isorow', 3, 10, 'Row'), E('u_platefront', 3, 10),
 E('u_rowub', 3, 10, 'Тренажер Upper Back, где держать надо ручки горизонтально, а не вертикально, локти в стороны'),
 E('u_tripd', 3, 10, 'Стоять прямо. Блок не самый широкий.'),
 E('u_captain', 3, 4, 'Ноги чуть согнуты в коленях', rng='4-10'), E('u_plank', 3, None, 'Ладони прямые, смотрят вверх', t=50)])
add('upper', '2026-11-24', 'Upper body', [
 E('u_cgpd', 3, 12, 'Тяга к груди. Сидение 1'),
 E('u_srow', 3, 12, 'Ручки отдельные. Сначала хват горизонтальный, потом подтягивать к груди 90 градусов, постепенно руки ставя вертикально (ладони)'),
 E('u_levpress', 3, 8, 'Запястия не перегибаем. Локти вертикально'),
 E('u_latraise', 3, 10, 'Одна гантеля и одна рука. Потом поменять'), E('u_latpd_m', 3, 10),
 E('u_trikick', 3, 8, 'Высота тренажера: 15'),
 E('u_crunch', 3, 10, '1/4 упражнений на пресс. Ноги подняты, руки направлены к ногам.', rng='10-15'),
 E('u_flutter', 3, 10, '2/4. Руки под ягодицами, поясница внизу. Ноги согнуты, работают по отдельности. Ноги вниз-вверх', rng='10-15'),
 E('u_russian', 3, 10, '3/4. Вес шарик 3', rng='10-15'), E('u_plank', 3, None, '4/4', t=50)])
add('upper', '2026-12-01', 'Upper body', [
 E('u_vrow', 3, 12, 'Одна рука. Сначала хват горизонтальный, потом тянуть ее к себе вертикально. Локоть чуть в сторону, кисть прямая, внизу'),
 E('u_latpd_c', 3, 12),
 E('u_rowvt', 3, 12, 'Высота сидения 3-4. Машина, где хват вертикальный за самый верх. С каждой стороны по 10 кг. Работает сначала одна рука, потом вторая. Плечо не двигается, локоть чуть в сторону, грудь уперта вперед.', w=20),
 E('u_upright', 3, 10, 'Две гантели по 3кг. Плечи опущены, грудь расправлена. Руки поднимаются наверх и чуть вперед к груди', w=3),
 E('u_shpress', 3, 12, 'Машина без блинов. Кисти прямые. Руки вертикальны, локти друг к другу'),
 E('u_tribent', 3, 10, 'Высота 15. Ноги согнуты. Спина параллельна полу.'),
 E('u_declcrunch', 3, 15, '3 подхода: сначала скамья чуть внизу, потом сильно внизу.', rng='15-25')])
add('upper', '2026-12-08', 'Upper body', [
 E('u_cgpd', 3, 10),
 E('u_rowvt', 3, 10, 'Высота сидения 3-4. Машина, где хват вертикальный за самый верх. С каждой стороны по 10 кг. Работает сначала одна рука, потом вторая. Плечо не двигается, локоть чуть в сторону, грудь уперта вперед.', w=20),
 E('u_landmine', 3, 10, 'Железный бар, железная ручка. Спина опущена, плечи внизу, грудь расправлена.'),
 E('u_ohp', 3, 10, 'Бар с пластмассовыми краями (~10кг). Локти внутрь и чуть вперед', w=10),
 E('u_latraise', 3, 10, 'Гантели по 3 кг. Локти чуть согнуты и угол зафиксирован. Хват горизонтальный. Махи в стороны, чуть впереди руки. Шею и плечи стараться не напрягать', w=3),
 E('u_rowub', 3, 10, 'Сет 1/2. Тренажер Upper Back, где держать надо ручки горизонтально, а не вертикально, локти в стороны'),
 E('u_facepull', 3, 10, 'Сет 2/2. Высота 27 примерно. Вес не помню :)'),
 E('u_triext1', 3, 10, 'Крепление кабеля сверху. Ручка одна (на веревках, треугольная).'),
 E('u_declcrunch', 3, 15, 'Первый раз просто. Потом с блином 5кг', ws=[None, 5, 5]),
 E('u_benchlr', 3, 10)])
add('upper', '2026-12-15', 'Upper body', [
 E('u_vrow', 3, 12, 'Не помню, сколько кг('), E('u_cgpd', 3, 12),
 E('u_rowvt', 3, 12), E('u_latpd_c', 3, 12), E('u_bbrow', 3, 12), E('u_tripd', 3, 12)])

# ---------------- Glutes ----------------
add('glutes', '2026-11-12', 'Glutes', [
 E('g_abd_fwd', 3, 20), E('g_htsmith', 3, 15), E('g_hack', 3, 15), E('l_rdldb', 3, 15),
 E('g_cableabd', 3, 15), E('g_walklunge', 3, 20), E('g_abd_up', 3, 15)])
add('glutes', '2026-11-19', 'Glutes', [
 E('g_hyper', 3, 20, 'Носки смотрят в стороны, колени прямые'),
 E('g_htsmith', 4, 10, 'В конце каждого подхода +10 быстрых'),
 E('g_bulgarian', 4, 10, '10 на каждую ногу. На мостике (куда опирается задняя нога) 7 дырок сверху. Передняя нога не двигается до колена, присед к пятке. Тело развернуто к передней ноге, гантела почти касается передней ноги'),
 E('g_cableabd', 3, 10, 'Отводится задняя нога'), E('g_kickback', 3, 10),
 E('g_abd', 4, 10, 'Сильный прогиб в пояснице')])
add('glutes', '2026-11-26', 'Glutes', [
 E('g_abd', 3, 30, 'Ноги на верхней. Сет: 1. Руки на стенке. 2. Спина прямая, не облокачивается на спинку. 3. Поясница с прогибом, лопатки опираются на спинку'),
 E('g_htsmith', 4, 12, 'Под ногами зеленая подставка. Штанга на высоте 5. Сначала обычный мост (ягодицы напряжены даже внизу), потом сет: 1. Обычный x10. 2. Один вниз, два вверх x10. 3. Десять маленьких', rng='12-30'),
 E('g_cableabd', 3, 12, 'Сет: 1. Отведение ног. 2. Отведение ноги с резинкой с блином 5кг (не в кроссовере)'),
 E('g_kickback', 3, 12, 'Надо ногой свободной перешагнуть через кабель. Делать кик ноги не в сторону от другой ноги, а назад от другой ноги'),
 E('g_rdlbb', 4, 12, 'Штанга 13кг', w=13)])
add('glutes', '2026-12-10', 'Glutes', [
 E('g_abd', 13, 10, '1. Спина прямо 50кг. 2. Руки на стенке, три раза по 50-20кг сеты', ws=[50], rng='10-30'),
 E('g_htsmith', 5, 10, '1. Два раза: 10 обычные, 10 быстрые. 2. Три раза: опускаюсь-колени вместе, поднимаюсь-колени в стороны', rng='10-20'),
 E('g_donkey', 3, 10), E('g_cableabd', 3, 10),
 E('g_kickback', 3, 10, 'Нога на блине 5кг. Колено согнуто и угол зафиксирован')])
add('glutes', '2026-12-18', 'Glutes', [
 E('g_abd', 3, 30, 'По 10 раз: руки на стенке, корпус как можно ниже; прямая спина; лопатки упираются в сидение'),
 E('g_htbb', 3, 8, 'Свободный вес'),
 E('g_kickback', 3, 12, 'Одна нога на блинчике стоит. Ноги крест-накрест: сначала отводим ногу в кроссовере, потом переступаем ногой на блинчик. Кабель прямой'),
 E('g_kickback', 3, 12, w=10),
 E('g_lungesmith', 3, 12, 'Вариация, где задняя нога отводится в сторону (внутрь). Важно, чтобы задняя нога почти касалась коленкой пола. Отталкиваемся пяткой передней ноги и сжимаем ягодицы'),
 E('g_donkey', 3, 8, 'Встаем на четвереньки. Одной ногой толкаем бар вверх. Если коленка щелкает, нужно проползти чуть вперед')])

# ---------------- Legs ----------------
add('legs', '2026-11-14', 'Legs', [
 E('l_seatcurl', 3, None, x=True), E('l_squatbb', 3, 15), E('l_legpress', 3, 10), E('l_lyingcurl', 3, 10),
 E('l_legext', 3, 10), E('l_adduct', 3, 15)])
add('legs', '2026-11-21', 'Legs', [
 E('l_seatcurl', 3, 8, rng='8-10'), E('l_squatbb', 3, 10), E('l_legext', 3, 10, rng='10-15'),
 E('l_legpress', 3, 10), E('l_adduct', 3, 15), E('u_captain', 2, 7, rng='7-10')])
add('legs', '2026-11-28', 'Legs', [
 E('l_bwsq', 1, 20), E('l_smithsq', 3, 12), E('l_lunge', 1, 26), E('l_dblunge', 2, 24, 'По 5кг в руке', w=5),
 E('l_hlegpress', 3, 12, 'С зеленой подставкой под ноги. Сидение на 1'),
 E('l_lyingcurl', 3, 12, '1. Сет с румынской тягой'),
 E('l_rdldb', 3, 12, '2. Сет со сгибанием ног. Гантели по 5кг. Носки в стороны', w=5),
 E('l_slrdl', 3, 12, 'Вариация с одной ногой. Одна впереди, вторая согнута сзади'),
 E('l_adduct', 3, 12)])
add('legs', '2026-12-05', 'Legs', [
 E('l_smithsq', 3, 12),
 E('g_hack', 3, 10, 'Нижняя подставка на второй снизу (ноги посередине). В середине рост на 1.\n1/2. Сет вместе с прессом'),
 E('l_legpress', 3, 10, '2/2 Сет с гакк-приседом. Ноги внизу. Колени почти к груди, отталкиваться всех ступней'),
 E('l_revlunge', 3, 12, 'В смите. Высота 15-16. Передняя нога впереди, задняя прям сзади. Весь вес и опора практически на переднюю ногу. Коленка не двигается. Наверху не задерживаемся, приседаем быстро'),
 E('l_legext', 3, 12, 'Вариация, где носки друг к другу. 1. Быстро. 2. Быстро 3. Медленно десять, быстро 10.', rng='12-20'),
 E('l_lyingcurl', 7, 10, 'Сначала просто (икры не напрягать). А потом три раза в сете: тяжелый вес + легкий.')])
add('legs', '2026-12-12', 'Legs', [
 E('g_hyper', 3, 12), E('l_seatcurl', 3, 12, 'Сидение максимально близко. Ноги на 1'), E('g_abd', 3, 12),
 E('l_bwsq', 1, 20), E('l_smithsq', 3, 12, 'Высота 5-6'), E('l_lunge', 1, 26),
 E('l_dblunge', 2, 24, 'Блины по 5кг', w=5), E('l_legpress', 3, 12),
 E('l_rdldb', 3, 10, 'Гантели по 5кг, 6кг', ws=[5, 6, 6], rng='10-12'),
 E('l_slrdl', 3, 10, 'Вариация с одной ногой. Одна впереди, вторая согнута сзади', rng='10-12')])

# ---- Weights Kirill sent on 18 Dec (0 where he gave none). One list per exercise, in app order.
Z = None  # no weight given -> 0 kg
WEIGHTS = {
 'h_upper_2026-11-10': [[10,10,10],[10,10,15],[1,1,1],[2,2,2],[5,5,5],Z,Z],
 'h_upper_2026-11-17': [Z,Z,[20,20,20],[10,15,15],[5,5,5],[20,20,20],[5,5,5],Z,Z],
 'h_upper_2026-11-24': [[20,20,20],[10,15,15],Z,[3,3,3],[25,25,25],[1.25,1.25,1.25],Z,Z,Z,Z],
 'h_upper_2026-12-01': [[5,5,5],[20,20,20],[10,10,10],[6,6,6],[5,5,5],[1.25,1.25,1.25],Z],
 'h_upper_2026-12-08': [[25,25,25],[10,10,10],Z,Z,[6,6,6],[10,10,10],[10,10,10],[2.5,3.5,3.5],Z,Z],
 # "as in the previous workout": seated row machine = 10 (1 Dec), lat pulldown = 25 (8 Dec), triceps = 1.25 (1 Dec)
 'h_upper_2026-12-15': [[7.5,7.5,7.5],[20,25,25],[10,10,10],[25,25,25],[0,5,5],[1.25,1.25,1.25]],
 'h_glutes_2026-11-12': [[35,40,45],[10,15,15],Z,[2,2,2],[2.5,2.5,2.5],Z,[30,30,30]],
 'h_glutes_2026-11-19': [[0,5,5],[20,25,25,25],[0,2,2,2],[2.5,2.5,2.5],[5,5,5],[35,35,35,35]],
 # first line said "hyperextension 40,40,40" but the first exercise that day is hip abduction
 'h_glutes_2026-11-26': [[40,40,40],[30,20,30,40],[5,5,5],[5,5,5],[0,5,7.5,7.5]],
 # kickbacks "7.5,75,10" read as 7.5, 7.5, 10
 'h_glutes_2026-12-10': [[50,50,40,30,20,50,40,30,20,50,40,30,20],[30,40,30,30,30],Z,[5,5,5],[7.5,7.5,10]],
 'h_glutes_2026-12-18': [[45,45,45],[40,40,40],[7.5,7.5,10],[10,10,10],Z,Z],
 'h_legs_2026-11-14': [[10,10,10],[0,0,0],[10,10,10],[10,10,10],[10,10,10],[10,10,10]],
 'h_legs_2026-11-21': [[10,15,20],[0,3,3],[10,15,15],[0,10,10],[15,15,20],Z],
 'h_legs_2026-11-28': [Z,Z,Z,[10,10],[40,50,50],[10,15,15],[10,10,10],[5,5,5],[25,25,25]],
 'h_legs_2026-12-05': [[0,5,10],[10,10,10],[40,40,40],Z,[20,20,20],[15,15,5,15,5,15,5]],
 'h_legs_2026-12-12': [Z,[10,15,15],[25,30,30],Z,Z,Z,[10,10],[40,40,40],[10,12,12],[5,5,5]],
}
def apply_weights(W):
    for w in W:
        ws = WEIGHTS[w['id']]
        assert len(ws) == len(w['exercises']), (w['id'], len(ws), len(w['exercises']))
        for e, wl in zip(w['exercises'], ws):
            sets = e['sets']
            if wl is None:
                for s in sets: s['w'] = 0
                continue
            r, x = sets[0]['r'], sets[0].get('x')
            while len(sets) < len(wl): sets.append(dict(sets[0]))
            assert len(sets) == len(wl), (w['id'], e['ex'], len(sets), wl)
            for s, v in zip(sets, wl): s['w'] = v

PHOTO = {
 'u_flutter': 'Flutter Kicks.png', 'u_triext1': 'Single-arm cable tricep extension.png', 'u_bbrow': 'bentover row barbell.jpg',
 'u_crunch': 'crunch.jpg', 'u_declcrunch': 'decline crunch.jpg', 'u_facepull': 'face pull.jpg', 'u_frontraise': 'front raise dumbbell.jpg',
 'u_isorow': 'iso lateral row.jpg', 'u_kneepu': 'kneeling pushup.jpg', 'u_landmine': 'langmine row.jpg', 'u_cgpd': 'lat pulldown close grip.jpg',
 'u_latpd_m': 'lat pulldown machine.jpg', 'u_latraise': 'lateral raise dumbbell.jpg', 'u_captain': 'leg raise parallel bars.jpg',
 'u_mrow': 'low row machine.jpg', 'u_ohp': 'overhead press barbell.jpg', 'u_plank': 'plank.jpg', 'u_platefront': 'plate front raise.jpg',
 'u_bandpu': 'pullup band.jpg', 'u_russian': 'russian twist.jpg', 'u_srow': 'seated cable row (bar grip).jpg', 'u_vrow': 'seated cable row (v grip) (cable).jpg',
 'u_rowub': 'seated row (upper back ручки горизонтально).png', 'u_rowvt': 'seated row (вертикальный хват за самый верх).png',
 'u_shpress': 'shoulder press machine.png', 'u_levpress': 'shoulder press.jpg', 'u_tribent': 'single arm triceps pushdown cable.jpg',
 'u_trikick': 'triceps kickbacks cable.jpg', 'u_ropepd': 'triceps rope pushdown.jpg', 'u_tripd': 'tricpes pushdown.jpg',
 'u_upright': 'upright row dumbbell.jpg', 'u_latpd_c': 'lat pulldown cable.jpg', 'u_benchlr': 'подъем ног на скамье.png',
}
exercises = {}
for k, (name, eq, mus, sec, src) in EX.items():
    exercises[k] = {'id': k, 'name': name, 'equipment': eq, 'muscles': mus, 'secondary': sec, 'image': f'img/{k}.jpg' if k in PHOTO else f'img/{k}.gif', 'src': src, 'custom': False}
used = {e['ex'] for w in W for e in w['exercises']}
apply_weights(W)
assert used <= set(EX), used - set(EX)
assert not (set(EX) - used), set(EX) - used
for k in exercises:
    if k == 'u_plank': exercises[k]['track'] = 'time'
# Titles: "Upper Body #1" etc., numbered by date per type
_TN = {'upper': 'Upper Body', 'glutes': 'Glutes', 'legs': 'Legs'}
for _t in _TN:
    for _i, _w in enumerate(sorted([w for w in W if w['type'] == _t], key=lambda w: w['date'])): _w['title'] = f"{_TN[_t]} #{_i + 1}"
# Notes now live on the exercise: combine every distinct note (oldest first), clear workout notes
_notes = {}
for _w in sorted(W, key=lambda w: w['date']):
    for _e in _w['exercises']:
        n = (_e.get('note') or '').strip()
        if n and n not in _notes.setdefault(_e['ex'], []): _notes[_e['ex']].append(n)
        _e['note'] = ''
for _id, _l in _notes.items():
    if _id in exercises: exercises[_id]['note'] = '\n'.join(_l)
seed = {'v': 1, 'seedRev': 4, 'exercises': exercises, 'workouts': W}
open(out_seed, 'w').write('// Historic workouts transcribed from Hevy (Nov-Dec 2026) and Kirill\'s exercise library\nwindow.SEED = ' + json.dumps(seed, ensure_ascii=False, indent=0).replace('\n', '') + ';\n')
open('/home/user/tools/photo_list.json', 'w').write(json.dumps(PHOTO, ensure_ascii=False))
open('/home/user/tools/gif_list.json', 'w').write(json.dumps({k: v[4] for k, v in EX.items()}))
print(len(W), 'workouts', len(exercises), 'exercises')
