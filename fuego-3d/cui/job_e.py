from lib import edit
from q import do
import shutil,style as S
for x in ('D1_0.jpg','D2_0.jpg','D2_a.jpg','D2_b.jpg','D2_c.jpg','kW1.jpg'): shutil.copy('in/'+x,'/root/ComfyUI/input/'+x)
for n,img,t in (('D1','D1_0.jpg',S.C3%S.EYES),('D2','D2_0.jpg',S.C3%S.EYES+S.DROP),('D2a','D2_a.jpg',S.C3.replace('living flame','tall strong living flame')%S.SHUT),('D2b','D2_b.jpg',S.C3%S.EYES),('D2c','D2_c.jpg',S.C3%S.HAPPY)):
    for s in (3,8): do(edit(img,S.PAINT3+S.KEEP+t,s,f'{n}_{s}',ref='kW1.jpg'),f'{n}_{s}')
