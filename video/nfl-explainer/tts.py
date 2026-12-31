import json,sys,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
d=sys.argv[1]; k=Kokoro(d+'/kokoro-v1.0.onnx',d+'/voices-v1.0.bin')
say={"SoFi":"So-Fi","Kimi":"Kimmy","2026":"twenty twenty-six","2027":"twenty twenty-seven","1920":"nineteen twenty","1967":"nineteen sixty-seven"}
SR=24000; t=0.6; chunks=[np.zeros(int(.6*SR),np.float32)]; scenes=[]
for name,lines in json.load(open('script.json')):
    sc={"name":name,"start":0 if not scenes else t,"lines":[]}
    if scenes: chunks.append(np.zeros(int(.55*SR),np.float32)); t+=.55; sc["start"]=t-.35
    for text in lines:
        s=text
        for a,b in say.items(): s=s.replace(a,b)
        a,_=k.create(s,voice="af_heart",speed=1.0,lang="en-us"); a=a.astype(np.float32)
        sc["lines"].append({"text":text,"start":round(t,3),"end":round(t+len(a)/SR,3)})
        chunks+=[a,np.zeros(int(.25*SR),np.float32)]; t+=len(a)/SR+.25
    scenes.append(sc)
chunks.append(np.zeros(int(2.5*SR),np.float32)); t+=2.5
for i,s in enumerate(scenes): s["end"]=scenes[i+1]["start"] if i+1<len(scenes) else t
sf.write('build/voice.wav',np.concatenate(chunks),SR)
json.dump({"duration":t,"scenes":scenes},open('build/timeline.json','w'),indent=1)
print(t,[(s["name"],round(s["end"]-s["start"],1)) for s in scenes])
