# 2x2 sheet -> four cells. usage: split.py sheet out-prefix name1 name2 name3 name4
import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB'); W,H=im.size; print(W,H)
for i,n in enumerate(sys.argv[3:7]):
    x,y=i%2,i//2; im.crop((x*W//2,y*H//2,(x+1)*W//2,(y+1)*H//2)).save(f'{sys.argv[2]}{n}.png')
