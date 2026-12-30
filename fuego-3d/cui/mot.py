# one clip: our animation in grey leads, the redrawn key frame gives the look
import cv2,numpy as np,os,shutil,sys
from lib2 import vace
from q import do
STY="Painterly 3D animated feature film, hand-painted look, bold visible brush strokes on every surface, crisp graphic edges, rich saturated colour, dramatic warm firelight against cool blue moonlight, dark cozy old kitchen at night, polished copper pot, moonlit window with a night town. "
FACE="On the big flame there are only two big glossy dark brown eyes and two eyebrows, everything below the eyes is smooth plain bright glowing fire down to the burner. Thin ring of small blue gas flames under it. "
CAN="A small cream wax candle with a red diagonal stripe has one tiny flame with two dark eyes. "
TXT=dict(
 D1="Close shot of a small candle. "+CAN+"Its little flame grows weak, shrinks to a tiny spark, almost goes out, then barely recovers and trembles. ",
 W1="A big flame burns on a gas burner next to the small candle. "+FACE+CAN+"The big flame notices the candle, sinks, bends down sideways towards it with its whole body, then rises and looks up at its own tip. ",
 G1="A big flame burns on a gas burner next to the small candle. "+FACE+CAN+"The big flame closes its eyes, gathers bright light in its chest, the light climbs up into its longest tongue. ",
 G2="A big flame burns on a gas burner next to the small candle. "+FACE+CAN+"Its longest tongue bends to the right, a teardrop of fire ripens on its tip, separates, floats in the clear air in front of the window and glides down to the candle. ",
 D2="Close shot of a small candle. "+CAN+"A glowing teardrop of fire floats down from the left, sinks into the little flame, the little flame flares up big and bright, the whole scene fills with warm orange light, then it looks around with big happy eyes. ",
 W2="A big flame burns on a gas burner next to the small candle whose flame now burns strong. "+FACE+CAN+"They look at each other, the big flame squints happily, stretches up and leans to the little one. ")
END="Expressive cartoon acting, smooth natural motion, clear air."
NEG="mouth, smile, lips, teeth, grin, open mouth, nose, arms, hands, legs, smoke, smoke trail, steam, string, text, blurry, low quality, plastic, glass, photo, jitter"
def prep(n,first,W=480,H=832,blur=1.2):
    d=f'/content/ctl/{n}'; m=d+'_m'
    for x in (d,m): shutil.rmtree(x,ignore_errors=True); os.makedirs(x)
    c=cv2.VideoCapture(f'in/{n}.mp4'); i=0
    while True:
        ok,f=c.read()
        if not ok: break
        if i<len(first): f=cv2.resize(first[i],(W,H),interpolation=cv2.INTER_AREA); k=0
        else: g=cv2.GaussianBlur(cv2.cvtColor(cv2.resize(f,(W,H)),cv2.COLOR_BGR2GRAY),(0,0),blur); f=cv2.merge([g,g,g]); k=255
        cv2.imwrite(f'{d}/{i:04d}.png',f); cv2.imwrite(f'{m}/{i:04d}.png',np.full((H,W,3),k,np.uint8)); i+=1
    return i
def clip(n,key,seed=5,first=None,strength=1.0,cfg=2.5,steps=8,split=4,out=None):
    shutil.copy(f'in/{key}','/root/ComfyUI/input/'+key); k=prep(n,first if first is not None else [cv2.imread(f'in/{key}')])
    g=vace(n,k,480,832,out or n,ref=key,strength=strength,seed=seed,prompt=STY+TXT[n]+END,steps=steps,split=split); g['15']['inputs']['cfg']=cfg; g['9']['inputs']['text']=NEG
    return do(g,out or n)
def tail(p,a):
    c=cv2.VideoCapture(p); L=[]
    while True:
        ok,f=c.read()
        if not ok: return L[a:]
        L.append(f)
def clip2(n,keys,ref,rng=None,seed=5,cfg=2.5,out=None,txt=None):
    """keys = {frame no.: picture}: several finished frames lead the look; rng = part of the control"""
    out=out or n; shutil.copy('in/'+ref,'/root/ComfyUI/input/'+ref); d=f'/content/ctl/{out}'; m=d+'_m'
    for x in (d,m): shutil.rmtree(x,ignore_errors=True); os.makedirs(x)
    c=cv2.VideoCapture(f'in/{n}.mp4'); i=j=0
    while True:
        ok,f=c.read()
        if not ok: break
        if rng is None or rng[0]<=i<rng[1]:
            if i in keys:
                f=keys[i]; f=cv2.imread('in/'+f) if isinstance(f,str) else f; f=cv2.resize(f,(480,832),interpolation=cv2.INTER_AREA); k=0
            else: g=cv2.GaussianBlur(cv2.cvtColor(cv2.resize(f,(480,832)),cv2.COLOR_BGR2GRAY),(0,0),1.2); f=cv2.merge([g,g,g]); k=255
            cv2.imwrite(f'{d}/{j:04d}.png',f); cv2.imwrite(f'{m}/{j:04d}.png',np.full((832,480,3),k,np.uint8)); j+=1
        i+=1
    g=vace(out,j,480,832,out,ref=ref,strength=1.0,seed=seed,prompt=STY+(txt or TXT[n])+END,steps=8,split=4); g['15']['inputs']['cfg']=cfg; g['9']['inputs']['text']=NEG+', white eyes, eyelashes, scratchy background, posterized'
    return do(g,out)
