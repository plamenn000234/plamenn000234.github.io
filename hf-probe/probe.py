# Can Hugging Face ZeroGPU Spaces be driven from GitHub Actions with Plamen's token?
# One still (Z-Image-Turbo) and one short clip from it (Wan 2.2), both Apache 2.0 models.
import os, shutil, time
from gradio_client import Client, handle_file

PROMPT = ('Hand-drawn anime background, cosy professional restaurant kitchen at night, a steel six-burner range '
          'with one small blue gas ring lit, copper pots hanging, warm lamp light against deep blue shadows, '
          'clean painted style, empty, no people, no text')
MOTION = 'Slow push-in, the blue gas flame flickers, lamp light breathes softly, copper pots sway very slightly'

def run(space, **kwargs):
    client = Client(space, token=os.environ['HF_TOKEN'], verbose=False)
    api = client.view_api(return_format='dict', print_info=False)['named_endpoints']
    name = next(n for n, e in api.items() if any(p['parameter_name'] == 'prompt' for p in e['parameters']))
    start = time.time()
    result = client.predict(api_name=name, **kwargs)
    print(f'{space}: ok in {time.time() - start:.0f} s')
    return result

def first_file(x):
    if isinstance(x, str):
        return x if os.path.isfile(x) else None
    for v in (x.values() if isinstance(x, dict) else x if isinstance(x, (list, tuple)) else []):
        f = first_file(v)
        if f:
            return f

os.makedirs('out', exist_ok=True)
image = first_file(run('mcp-tools/Z-Image-Turbo', prompt=PROMPT, resolution='720x1280 ( 9:16 )'))
shutil.copy(image, 'out/kitchen' + os.path.splitext(image)[1])
video = first_file(run('zerogpu-aoti/wan2-2-fp8da-aoti-faster', input_image=handle_file(image), prompt=MOTION, duration_seconds=3.5))
shutil.copy(video, 'out/kitchen.mp4')
print('files:', ', '.join(f'{f} {os.path.getsize("out/" + f) // 1024} KB' for f in os.listdir('out')))
