from lib import *
from q import do
from style import *
from mot import clip
for s in (3,4,5): do(edit('W1_0.jpg',PAINT+KEEP+FIRE.replace('two eyebrows','two soft red-brown eyebrows without lashes')+REST,s,f'W1_{s}'),f'W1_{s}')
clip('D1','kD1.jpg')
