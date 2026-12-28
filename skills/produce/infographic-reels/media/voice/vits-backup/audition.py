# Records several spellings of each doubtful word, for a person to pick by ear. Edit groups.
import json,sys,numpy as np,torch,soundfile as sf
import os
sys.path.insert(0,os.environ.get('VITS_CODE','.'))
from vitsm.model_infer import SynthesizerTrn
from vitsm.commons import intersperse
D=os.environ['VOICE_DIR']   # folder holding model.pth and config.json
cfg=json.load(open(D+'/config.json'))
SYM=['pad','start','eos','-']+list("!'(),.:;? ")+list('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')
net=SynthesizerTrn(len(SYM),cfg['data']['filter_length']//2+1,cfg['train']['segment_size']//cfg['data']['hop_length'],**cfg['model']).eval()
sd=torch.load(D+'/model.pth',map_location='cpu',weights_only=True)   # weights only: never run code from the file
sd=sd.get('model',sd) if isinstance(sd,dict) else sd
r=net.load_state_dict(sd,strict=False)
print('missing',len(r.missing_keys),r.missing_keys[:4],'unexpected',len(r.unexpected_keys),r.unexpected_keys[:4])
import parselmouth
from parselmouth.praat import call
sys.path.insert(0,os.getcwd())
from score import LINES,PITCH,RANGE,LIFT,SPEED
SR=22050; HOP=cfg['data']['hop_length']
def limit(x,top):   # look-ahead limiter: turns peaks down smoothly, never flattens them
    n=int(.004*SR); g=np.minimum(1,top/(np.abs(x)+1e-9))
    g=np.lib.stride_tricks.sliding_window_view(np.pad(g,n,mode='edge'),2*n+1).min(1)
    g=np.convolve(np.pad(g,n,mode='edge'),np.ones(2*n+1)/(2*n+1),'valid')
    return x*g
def take(words,ratio,seed=7):
    words=[(',',1.0,0,0,0)]+list(words)+[('.',1.0,0,0,0)]
    text=' '.join(w[0] for w in words)
    chars=[c for c in text if c in SYM]
    ids=torch.LongTensor(intersperse([SYM.index(c) for c in chars],0))[None]
    dur=torch.ones(1,1,ids.size(1)); wi=[]; k=0
    for c in chars:
        wi.append(k)
        if c==' ': k+=1
    for i,(c,k) in enumerate(zip(chars,wi)):
        if c!=' ': dur[0,0,2*i+1]=dur[0,0,2*i+2]=words[k][1]
    torch.manual_seed(seed)
    with torch.no_grad():
        o=net.infer(ids,torch.LongTensor([ids.size(1)]),noise_scale=.6666,noise_scale_w=.6666,length_scale=ratio,dur=dur)
    y=o[0][0,0].numpy(); frames=o[1][0,0].sum(0).numpy()          # frames per token
    edge=np.concatenate([[0],np.cumsum(frames)])*HOP
    spans=[[None,None] for _ in words]
    for i,(c,k) in enumerate(zip(chars,wi)):
        if c==' ': continue
        a,b=edge[2*i+1],edge[2*i+3]
        if spans[k][0] is None: spans[k][0]=a
        spans[k][1]=b
    # pitch: shift each word, with 40 ms glides between words
    t=np.arange(len(y))/SR; st=np.zeros(len(y)); db=np.zeros(len(y))
    for (w,_,p,g,_),(a,b) in zip(words,spans): st[int(a):int(b)]=p; db[int(a):int(b)]=g
    ker=np.hanning(int(.04*SR)); ker/=ker.sum()
    st=np.convolve(st,ker,'same'); db=np.convolve(db,ker,'same')
    snd=parselmouth.Sound(y.astype(float),SR)
    x=np.clip((t/t[-1]-.55)/.45,0,1); st=st+LIFT[0]*x; db=db+LIFT[1]*x
    man=call(snd,"To Manipulation",.01,75,500); tier=call(man,"Extract pitch tier")
    pts=[(call(tier,"Get time from index",i),call(tier,"Get value at index",i)) for i in range(1,call(tier,"Get number of points")+1)]
    call(tier,"Remove points between",0,snd.duration)
    med=np.median([f for _,f in pts])
    for tt,f in pts: call(tier,"Add point",tt,med*(f/med)**RANGE*2**((PITCH+np.interp(tt,t,st))/12))
    call([tier,man],"Replace pitch tier")
    z=call(man,"Get resynthesis (overlap-add)").values[0][:len(y)]
    win=np.ones(int(.12*SR))/int(.12*SR)
    env=np.sqrt(np.convolve(z**2,win,'same'))+1e-9
    ref=np.percentile(env,75)
    z=z*np.clip((ref/env)**.45,.7,2.2)
    z=z*10**(db[:len(z)]/20)
    z=limit(z*.45/np.percentile(np.abs(z),99),.8)
    # pauses
    out=[]; last=0
    for k,(w,_,_,_,ms) in enumerate(words):
        if ms and k:
            cut=int((spans[k-1][1]+spans[k][0])/2); f=int(.008*SR)
            seg=z[last:cut].copy(); seg[-f:]*=np.linspace(1,0,f)
            out+=[seg,np.zeros(int(ms*SR/1000))]; last=cut
    out.append(z[last:]); z=np.concatenate(out)
    nz=np.where(np.abs(z)>.006*np.abs(z).max())[0]; o=z[max(0,nz[0]-600):nz[-1]+2200].copy()
    f=int(.008*SR); o[:f]*=np.linspace(0,1,f); o[-f:]*=np.linspace(1,0,f); return o
# edit groups: several spellings of each doubtful word
P=lambda t:[(w,1.1,0,0,0) for w in t.split()]
groups=[["losing hours to admin.","losing hours to add-minn."],
 ["replies on whatsapp today.","replies on what's app today."]]
gap=np.zeros(int(.6*SR)); beep=.2*np.sin(2*np.pi*880*np.arange(int(.15*SR))/SR); out=[]
for g in groups:
    out+=[beep,np.zeros(2000),beep,gap]
    for t in g: out+=[take(P(t),1.0),gap]
sf.write('audition.wav',np.concatenate(out),SR)
