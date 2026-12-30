
import json,urllib.request,urllib.error
def sub(wf):
    r=urllib.request.Request("http://127.0.0.1:8188/api/prompt",data=json.dumps({"prompt":wf}).encode(),headers={'Content-Type':'application/json'})
    try: return json.loads(urllib.request.urlopen(r).read())['prompt_id']
    except urllib.error.HTTPError as e: return e.read().decode()[:3000]
def edit(img,prompt,seed,out,steps=8,ref=None):
    n={"1":{"class_type":"UnetLoaderGGUF","inputs":{"unet_name":"qe.gguf"}},
    "2":{"class_type":"LoraLoaderModelOnly","inputs":{"model":["1",0],"lora_name":"qe8.safetensors","strength_model":1.0}},
    "3":{"class_type":"ModelSamplingAuraFlow","inputs":{"model":["2",0],"shift":3.1}},
    "4":{"class_type":"CLIPLoader","inputs":{"clip_name":"qwen25vl.safetensors","type":"qwen_image"}},
    "5":{"class_type":"VAELoader","inputs":{"vae_name":"qwen_vae.safetensors"}},
    "6":{"class_type":"LoadImage","inputs":{"image":img}},
    "7":{"class_type":"TextEncodeQwenImageEditPlus","inputs":{"clip":["4",0],"vae":["5",0],"image1":["6",0],"prompt":prompt}},
    "8":{"class_type":"ConditioningZeroOut","inputs":{"conditioning":["7",0]}},
    "9":{"class_type":"EmptySD3LatentImage","inputs":{"width":864,"height":1536,"batch_size":1}},
    "10":{"class_type":"KSampler","inputs":{"model":["3",0],"seed":seed,"steps":steps,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","positive":["7",0],"negative":["8",0],"latent_image":["9",0],"denoise":1.0}},
    "11":{"class_type":"VAEDecode","inputs":{"samples":["10",0],"vae":["5",0]}},
    "12":{"class_type":"SaveImage","inputs":{"images":["11",0],"filename_prefix":out}}}
    if ref:
        n["13"]={"class_type":"LoadImage","inputs":{"image":ref}}; n["7"]["inputs"]["image2"]=["13",0]
    return n
BASE="Re-render this exact picture as a finished frame of a top-tier 3D animated feature film, cinema quality CGI. Keep the composition, camera, every object, the positions, sizes and poses exactly the same. The big flame character becomes a real three-dimensional creature made of living fire: rounded volumetric body, translucent glowing layers of orange fire, bright yellow core inside, soft curling flame tongues with depth and wispy flickering tips, no glassy outline, no plastic shell. It keeps its two big glossy dark brown eyes and its eyebrows, no mouth, no arms. It stands on a ring of small BLUE gas flames, the gas flames stay blue. The small candle with one plain red diagonal stripe keeps its tiny flame face, real wax with subsurface scattering, no drawing on the wax. Real materials: polished copper pot with reflections, cast iron, brushed steel stove, glass window, night town and moon behind. Warm firelight on everything near the flame, cool blue moonlight in the rest, soft shadows, shallow depth of field, volumetric light, a few tiny sparks."
