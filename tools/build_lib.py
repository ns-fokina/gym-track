import json,sys
d=json.load(open(sys.argv[1]))
EQ={'body only':'none','barbell':'barbell','e-z curl bar':'barbell','dumbbell':'dumbbell','kettlebells':'kettlebell','machine':'machine','cable':'machine','bands':'resistance band','medicine ball':'none','exercise ball':'none','foam roll':'none','other':'none',None:'none'}
MU={'middle back':'upper_back','lower back':'lower_back'}
def m(x): return MU.get(x,x)
out=[]
for e in d:
  if e['category'] in ('stretching',): continue
  pm=[m(x) for x in e['primaryMuscles']]
  if e['category']=='cardio': pm=['cardio']
  out.append([ 'f_'+e['id'], e['name'], EQ.get(e['equipment'],'none'), pm, [m(x) for x in e['secondaryMuscles']], e['images'][:2] ])
open(sys.argv[2],'w').write('// Generated from free-exercise-db (public domain, github.com/yuhonas/free-exercise-db)\n// [id, name, equipment, primaryMuscles, secondaryMuscles, images]\nwindow.LIB_BASE="https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/";\nwindow.LIB='+json.dumps(out,separators=(',',':'),ensure_ascii=False).replace('],[','],\n[')+';\n')
print(len(out))
