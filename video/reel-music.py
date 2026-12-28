# Our own music bed under a Reel's voice, synthesized here so no licence is needed. Whole bars, so it loops.
#   python video/reel-music.py <piece folder>      voice-dry.wav -> music.wav and voice.wav
# The drums drop out for the two seconds before the answer. Needs numpy and scipy.
import json,sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter,lfilter
SR=48000
def mix(d,total,quiet):
    n=int(round(total*SR)); bars=int(round(total/2.0)); bar=n/bars; beat=bar/4
    m=np.zeros(n); rng=np.random.default_rng(7)
    def add(at,sig):
        i=int(at)%n; idx=(np.arange(len(sig))+i)%n; np.add.at(m,idx,sig)
    def tone(f,sec,decay,attack=.005):
        t=np.arange(int(sec*SR))/SR
        e=np.minimum(1,t/attack)*np.exp(-t/decay)*np.minimum(1,(sec-t)/.03)
        return (np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t)+.1*np.sin(6*np.pi*f*t))*e
    hz=lambda k:440*2**((k-69)/12)
    chords=[(57,60,64),(53,57,60),(48,52,55),(55,59,62)]
    for b in range(bars):
        c=chords[b%4]; at=b*bar
        for k in c: add(at,.16*tone(hz(k),bar/SR+.25,2.5,.12))
        add(at,.5*tone(hz(c[0]-24),beat*1.8/SR,.45))
        add(at+2*beat,.4*tone(hz(c[0]-24),beat*1.4/SR,.4))
        for j,k in enumerate([0,1,2,1,0,2,1,2]): add(at+j*beat/2,.17*tone(hz(c[k]+12),.3,.09))
        for j in range(4):
            if quiet[0]<=(at+j*beat)/SR<quiet[1]: continue
            t=np.arange(int(.16*SR))/SR
            if j%2==0: add(at+j*beat,.8*np.sin(2*np.pi*(48*t+2.2*(1-np.exp(-t*30))))*np.exp(-t/.07))
            hat=lfilter(*butter(2,7000/(SR/2),'high'),rng.standard_normal(int(.05*SR)))*np.exp(-np.arange(int(.05*SR))/SR/.012)
            add(at+(j+.5)*beat,.12*hat)
    m=lfilter(*butter(2,9000/(SR/2)),m)
    r,v=wavfile.read(d/'voice-dry.wav'); assert r==SR
    v=v.astype(float)/32768; v=np.pad(v,(0,max(0,n-len(v))))[:n]
    speak=np.abs(v)>.02
    vr=np.sqrt(np.mean(v[speak]**2)); m*=vr/np.sqrt(np.mean(m**2))*10**(-17/20)
    # A touch louder between lines, smoothly.
    env=np.convolve(speak.astype(float),np.ones(SR//4)/(SR//4),'same'); m*=1.4-.55*np.clip(env*2.5,0,1)
    wavfile.write(d/'music.wav',SR,(np.clip(m,-1,1)*32767).astype(np.int16))
    wavfile.write(d/'voice.wav',SR,(np.clip(v+m,-1,1)*32767).astype(np.int16))

folder=Path(sys.argv[1]).resolve()
board=json.loads((folder/'storyboard.json').read_text(encoding='utf-8'))
answer=board.get('answer_from') or 0
mix(folder,board['seconds'],(max(0,answer-2),answer))
