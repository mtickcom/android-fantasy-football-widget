# one still per narration line, tiled for review
import json,subprocess
tl=json.load(open('build/timeline.json'))
ts=[f"{l['end']-0.05:.2f}" for s in tl['scenes'] for l in s['lines']]
subprocess.run(['node','render.mjs','1900','still',','.join(ts)],check=True)
from PIL import Image
for n in range(0,len(ts),12):
    im=Image.new('RGB',(1900,1620),'black')
    for i,t in enumerate(ts[n:n+12]):
        im.paste(Image.open(f'build/still_{t}.jpg').resize((633,360)),((i%3)*633,(i//3)*405))
    im.save(f'build/sheet{n//12}.jpg')
print(len(ts))
