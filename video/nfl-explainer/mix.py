# original synthesized backing beat + scene-change swishes, ducked under the narration
import json,numpy as np,soundfile as sf
tl=json.load(open('build/timeline.json')); v,SR=sf.read('build/voice.wav'); n=len(v)
rng=np.random.default_rng(3); m=np.zeros(n)
def add(t,sig):
    i=int(t*SR)
    if i<n: m[i:i+len(sig)]+=sig[:n-i]
def tone(f,d,dec,amp):
    t=np.arange(int(d*SR))/SR
    return amp*(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t))*np.exp(-t*dec)*np.minimum(1,t*300)
hz=lambda midi:440*2**((midi-69)/12)
beat=60/100; chords=[(45,[69,72,76]),(41,[69,72,77]),(48,[67,72,76]),(43,[67,71,74])]
for b in range(int(n/SR/beat)):
    root,ch=chords[(b//8)%4]; t=b*beat
    t_=np.arange(int(.18*SR))/SR
    if b%2==0: add(t,.55*np.sin(2*np.pi*(55*t_+1.6*(1-np.exp(-t_*30))))*np.exp(-t_*18)); add(t,tone(hz(root),.55,5,.28))
    else: add(t,.12*rng.standard_normal(int(.1*SR))*np.exp(-np.arange(int(.1*SR))/SR*45))
    for h in (0,.5): add(t+h*beat,.035*np.diff(rng.standard_normal(int(.04*SR)+1))*np.exp(-np.arange(int(.04*SR))/SR*110))
    for h,k in ((0,0),(.5,1),(1.5,2)):
        if b%2==0: add(t+h*beat,tone(hz(ch[k]),.45,9,.13))
for s in tl['scenes'][1:]:
    d=int(.45*SR); w=np.convolve(rng.standard_normal(d),np.ones(6)/6,'same')*np.sin(np.linspace(0,np.pi,d))**3
    add(s['start']-.22,.45*w)
# duck: smooth envelope of the voice
env=np.convolve(np.abs(v),np.ones(int(.3*SR))/int(.3*SR),'same') if n<2**22 else None
if env is None:
    k=int(.3*SR); c=np.concatenate([[0],np.cumsum(np.abs(v))]); i=np.arange(n)
    env=(c[np.minimum(i+k//2,n)]-c[np.maximum(i-k//2,0)])/k
gain=.34-.22*np.clip(env/.03,0,1)
fade=np.minimum(1,np.minimum(np.arange(n)/SR,(n-np.arange(n))/SR/2))
out=v*.95+m*gain*fade
sf.write('build/mix_raw.wav',out/max(1,np.abs(out).max()),SR)
