from lib import edit
from q import do
import shutil
T="Change only the faces, keep everything else in the picture exactly the same: same flames, same colours, same painting style, same positions. The big flame has two happy closed eyes, each one a single thin dark upward arch, and its eyebrows; the small candle flame also has two happy closed eyes as two small thin dark upward arches. Remove the mouth and the teeth: below the eyes there is only smooth bright glowing yellow fire."
for i in (68,84):
    shutil.copy(f'in/W2r_{i}.png',f'/root/ComfyUI/input/W2r_{i}.png')
    for s in (3,8): do(edit(f'W2r_{i}.png',T,s,f'W2e_{i}_{s}'),f'W2e_{i}_{s}')
