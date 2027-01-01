# Original beds in clearly different styles. tracks.py names: news, lofi, marimba, tension, march, pop
import numpy as np
from scipy.signal import butter,lfilter
SR=48000
hz=lambda k:440*2**((k-69)/12)
STYLES={
 'news':   dict(bpm=124, prog=[(57,60,64),(53,57,60),(48,52,55),(55,59,62)], wave='saw', arp=[0,0,2,0,1,0,2,1], step=.5, kick=[0,1,2,3], snare=[], hat=.5, bass=[0,.5,1,1.5,2,2.5,3,3.5]),
 'lofi':   dict(bpm=82,  prog=[(50,53,57,60),(55,59,62,65),(48,52,55,59),(45,48,52,55)], wave='soft', arp=[3,None,2,None,None,1,None,None], step=.5, kick=[0,2.5], snare=[1,3], hat=.5, bass=[0,2.5]),
 'marimba':dict(bpm=108, prog=[(60,64,67),(65,69,72),(62,65,69),(67,71,74)], wave='wood', arp=[0,2,1,2,0,2,1,2], step=.5, kick=[0,2], snare=[3], hat=0, bass=[0,2]),
 'tension':dict(bpm=96,  prog=[(52,55,59),(52,55,60),(52,57,60),(51,54,59)], wave='saw', arp=[0,None,0,None,0,None,1,None], step=.5, kick=[0,.75], snare=[], hat=.25, bass=[0,1,2,3]),
 'march':  dict(bpm=112, prog=[(55,59,62),(60,64,67),(62,66,69),(55,59,62)], wave='square', arp=[0,1,2,1,None,2,1,None], step=.5, kick=[0,2], snare=[1,3,3.5], hat=0, bass=[0,1,2,3]),
 'pop':    dict(bpm=100, prog=[(53,57,60),(60,64,67),(55,59,62),(57,60,64)], wave='soft', arp=[0,1,2,3,2,1,0,1], step=.25, kick=[0,1.5,2], snare=[1,3], hat=.25, bass=[0,1.5,2,3.5]),
}
def bed(name,seconds):
    s=STYLES[name]; n=int(round(seconds*SR)); beat=60/s['bpm']; m=np.zeros(n); rng=np.random.default_rng(len(name))
    def add(t,x):
        i=int(t*SR)
        if i<n: m[i:i+len(x)]+=x[:n-i]
    def note(f,sec,decay,wave,attack=.005):
        t=np.arange(int(sec*SR))/SR; p=2*np.pi*f*t
        if wave=='saw': w=sum(np.sin(k*p)/k for k in range(1,8))*.7
        elif wave=='square': w=sum(np.sin(k*p)/k for k in (1,3,5,7))*.7
        elif wave=='wood': w=np.sin(p)+.5*np.sin(3.93*p)*np.exp(-t/.03)
        else: w=np.sin(p)+.2*np.sin(2*p)
        return w*np.minimum(1,t/attack)*np.exp(-t/decay)*np.minimum(1,(sec-t)/.02)
    def noise(sec,low,decay): 
        return lfilter(*butter(2,low/(SR/2),'high'),rng.standard_normal(int(sec*SR)))*np.exp(-np.arange(int(sec*SR))/SR/decay)
    bar=0
    while bar*4*beat<seconds:
        at=bar*4*beat; c=s['prog'][bar%len(s['prog'])]
        for k in c: add(at,.1*note(hz(k),4*beat+.2,3,'soft',.15))
        for b in s['bass']: add(at+b*beat,.4*note(hz(c[0]-24),beat*.8,.3,'soft'))
        count=int(4/s['step'])
        for j in range(count):
            k=s['arp'][j%len(s['arp'])]
            if k is not None: add(at+j*s['step']*beat,.16*note(hz(c[k%len(c)]+12),.35,.1,s['wave']))
        t=np.arange(int(.16*SR))/SR
        for b in s['kick']: add(at+b*beat,.8*np.sin(2*np.pi*(48*t+2.2*(1-np.exp(-t*30))))*np.exp(-t/.07))
        for b in s['snare']: add(at+b*beat,.28*noise(.14,1500,.04))
        if s['hat']:
            for j in range(int(4/s['hat'])): add(at+(j+.5)*s['hat']*beat,.1*noise(.05,7000,.012))
        bar+=1
    m=lfilter(*butter(2,8000/(SR/2)),m)
    fade=int(.4*SR); m[-fade:]*=np.linspace(1,0,fade)
    return m/max(1e-9,np.abs(m).max())*.8
