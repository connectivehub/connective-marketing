# A downloaded instrumental under a Reel's voice. Takes the least used track in MUSIC_DIR, so videos rotate.
#   MUSIC_DIR=<folder of tracks> python video/reel-mix.py <piece folder>    voice-dry.wav -> voice.wav, track.txt
# Fetch tracks by hand from a source whose licence allows commercial video, and keep them off git. Needs numpy, scipy and ffmpeg.
import json,os,subprocess,sys
from pathlib import Path
import numpy as np
from scipy.io import wavfile

folder=Path(sys.argv[1]).resolve()
music=Path(os.environ.get('MUSIC_DIR') or sys.exit('Set MUSIC_DIR to the folder of tracks'))
tracks=sorted(p for p in music.iterdir() if p.suffix.lower() in ('.mp3','.wav','.m4a','.ogg','.flac'))
if not tracks: sys.exit(f'No tracks in {music}')
log=music/'used.json'
used=json.loads(log.read_text(encoding='utf-8')) if log.exists() else {}
# A piece keeps its track when it is mixed again.
track=next((t for t in tracks if folder.name in used.get(t.name,[])),None) or min(tracks,key=lambda t:len(used.get(t.name,[])))

rate,voice=wavfile.read(folder/'voice-dry.wav')
voice=voice.astype(float)/32768
if voice.ndim>1: voice=voice.mean(axis=1)
n=int(round(json.loads((folder/'storyboard.json').read_text(encoding='utf-8'))['seconds']*rate))
voice=np.pad(voice,(0,max(0,n-len(voice))))[:n]
raw=subprocess.run(['ffmpeg','-v','error','-i',str(track),'-ac','1','-ar',str(rate),'-f','f32le','-'],capture_output=True,check=True).stdout
bed=np.frombuffer(raw,np.float32).astype(float)
bed=bed[np.argmax(np.abs(bed)>.01):]  # no silent lead-in
bed=np.resize(bed,n)
speak=np.abs(voice)>.02
loud=np.sqrt(np.mean(voice[speak]**2))
bed*=loud/np.sqrt(np.mean(bed**2))*10**(-18/20)
# A touch louder between lines, smoothly, and faded at both ends so the loop doesn't click.
# A quarter-second moving average, by running total: convolve takes minutes at this length.
total=np.concatenate(([0.0],np.cumsum(np.pad(speak.astype(float),(rate//8,rate//4-rate//8)))))
smooth=((total[rate//4:]-total[:-(rate//4)])/(rate//4))[:n]
bed*=1.4-.55*np.clip(smooth*2.5,0,1)
edge=rate//5
bed[:edge]*=np.linspace(0,1,edge); bed[-edge:]*=np.linspace(1,0,edge)
mixed=voice+bed
# Limit the peaks rather than turning everything down, so the voice stays as loud as it was.
mixed=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-af','alimiter=limit=0.84:level=false','-f','f32le','-'],input=mixed.astype(np.float32).tobytes(),capture_output=True,check=True).stdout
wavfile.write(folder/'voice.wav',rate,(np.clip(np.frombuffer(mixed,np.float32),-1,1)*32767).astype(np.int16))
(folder/'track.txt').write_text(track.name+'\n',encoding='utf-8')
if folder.name not in used.setdefault(track.name,[]): used[track.name].append(folder.name)
log.write_text(json.dumps(used,indent=1),encoding='utf-8')
print('music:',track.name)
