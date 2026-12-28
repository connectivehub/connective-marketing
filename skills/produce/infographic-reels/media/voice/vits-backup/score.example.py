# Copy to your working folder as score.py. Times are seconds.
# Each word: (word, stretch, pitch in semitones, volume in dB, pause before in ms)
PITCH=1.5       # semitones added to the whole voice
RANGE=1.2       # above 1 = livelier ups and downs
LIFT=(1.5,3.0)  # semitones and dB ramped in over the end of each line, so it does not trail off
SPEED=.92       # below 1 = faster
def line(a,b,text,**tune):
    return (a,b,[(w,)+tune.get(w.strip(',.!').lower(),(1.0,0,0,0)) for w in text.split()])
LINES=[
 line(.1,3.0,"This is a test line, with ten emphasised.",ten=(1.3,2.0,3.0,90)),
 line(3.2,6.0,"And so, work smarter, not over time!",work=(1.2,2.0,3.0,150),smarter=(1.2,2.5,3.5,0),
      over=(1.2,1.5,2.5,0),time=(1.35,0,2.0,0),**{"not":(1.3,2.5,4.0,260)}),
]
