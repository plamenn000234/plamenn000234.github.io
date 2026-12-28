# Shortest possible Kaggle GPU check: which card do we get, and can PyTorch use it.
import subprocess, torch

r = subprocess.run(['nvidia-smi', '--query-gpu=name,memory.total', '--format=csv,noheader'], capture_output=True, text=True)
for line in (r.stdout.strip() or 'no GPU').splitlines():
    print('PROBE card:', line)
print('PROBE cuda:', torch.cuda.is_available(), 'torch', torch.__version__)
