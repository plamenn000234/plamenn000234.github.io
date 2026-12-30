
import cv2,numpy as np,os,shutil
from lib import *
WP="Cinema quality 3D animated feature film. In a dark cozy old kitchen at night a big flame with two big glossy dark brown eyes and eyebrows burns on a gas burner. The flame is living volumetric fire: translucent glowing orange layers, bright yellow core, curling flame tongues flickering and flowing upward, tiny sparks. Its longest tongue bends to the right, a teardrop of fire ripens on its tip, separates, floats in the air in front of the window and glides down to a small candle with a tiny flame face and a red stripe. The flame has no mouth and no arms. Blue gas flames under it. Polished copper pot, moonlit window, warm flickering firelight, smooth natural motion, static camera."
WN="mouth, smile, arms, hands, legs, text, blurry, low quality, flat, 2d drawing, brush strokes, jitter, deformed eyes"
def prep(name,mode,keys,W,H,blur=0):
    d=f'/content/ctl/{name}'; m=d+'_m'
    for x in (d,m): shutil.rmtree(x,ignore_errors=True); os.makedirs(x)
    c=cv2.VideoCapture('/content/ComfyUI/input/h.mp4'); i=0
    while True:
        ok,f=c.read()
        if not ok: break
        f=cv2.resize(f,(W,H),interpolation=cv2.INTER_AREA)
        if i in keys:
            f=cv2.resize(cv2.imread(keys[i]),(W,H),interpolation=cv2.INTER_AREA); mk=0
        else:
            mk=255; g=cv2.cvtColor(f,cv2.COLOR_BGR2GRAY)
            if blur: g=cv2.GaussianBlur(g,(0,0),blur)
            if mode=='gray': f=cv2.merge([g,g,g])
            elif mode=='canny':
                e=cv2.Canny(cv2.bilateralFilter(f,9,60,60),60,150); f=cv2.merge([e,e,e])
        cv2.imwrite(f'{d}/{i:04d}.png',f); cv2.imwrite(f'{m}/{i:04d}.png',np.full((H,W,3),mk,np.uint8)); i+=1
    return i
def vace(name,n,W,H,out,ref=None,strength=1.0,seed=5,steps=8,split=4,prompt=WP,shift=5.0,endv=1.0):
    g={"1":{"class_type":"UnetLoaderGGUF","inputs":{"unet_name":"vh.gguf"}},"2":{"class_type":"UnetLoaderGGUF","inputs":{"unet_name":"vl.gguf"}},
    "3":{"class_type":"LoraLoaderModelOnly","inputs":{"model":["1",0],"lora_name":"wh.safetensors","strength_model":1.0}},
    "4":{"class_type":"LoraLoaderModelOnly","inputs":{"model":["2",0],"lora_name":"wl.safetensors","strength_model":1.0}},
    "5":{"class_type":"ModelSamplingSD3","inputs":{"model":["3",0],"shift":shift}},"6":{"class_type":"ModelSamplingSD3","inputs":{"model":["4",0],"shift":shift}},
    "7":{"class_type":"CLIPLoader","inputs":{"clip_name":"umt5.safetensors","type":"wan"}},
    "8":{"class_type":"CLIPTextEncode","inputs":{"clip":["7",0],"text":prompt}},"9":{"class_type":"CLIPTextEncode","inputs":{"clip":["7",0],"text":WN}},
    "10":{"class_type":"VAELoader","inputs":{"vae_name":"wan_vae.safetensors"}},
    "11":{"class_type":"VHS_LoadImagesPath","inputs":{"directory":f"/content/ctl/{name}","image_load_cap":0,"skip_first_images":0,"select_every_nth":1}},
    "12":{"class_type":"VHS_LoadImagesPath","inputs":{"directory":f"/content/ctl/{name}_m","image_load_cap":0,"skip_first_images":0,"select_every_nth":1}},
    "13":{"class_type":"ImageToMask","inputs":{"image":["12",0],"channel":"red"}},
    "14":{"class_type":"WanVaceToVideo","inputs":{"positive":["8",0],"negative":["9",0],"vae":["10",0],"width":W,"height":H,"length":n,"batch_size":1,"strength":strength,"control_video":["11",0],"control_masks":["13",0]}},
    "15":{"class_type":"KSamplerAdvanced","inputs":{"model":["5",0],"add_noise":"enable","noise_seed":seed,"steps":steps,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","positive":["14",0],"negative":["14",1],"latent_image":["14",2],"start_at_step":0,"end_at_step":split,"return_with_leftover_noise":"enable"}},
    "16":{"class_type":"KSamplerAdvanced","inputs":{"model":["6",0],"add_noise":"disable","noise_seed":seed,"steps":steps,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","positive":["14",0],"negative":["14",1],"latent_image":["15",0],"start_at_step":split,"end_at_step":10000,"return_with_leftover_noise":"disable"}},
    "17":{"class_type":"TrimVideoLatent","inputs":{"samples":["16",0],"trim_amount":["14",3]}},
    "18":{"class_type":"VAEDecode","inputs":{"samples":["17",0],"vae":["10",0]}},
    "19":{"class_type":"VHS_VideoCombine","inputs":{"images":["18",0],"frame_rate":16,"loop_count":0,"filename_prefix":out,"format":"video/h264-mp4","pix_fmt":"yuv420p","crf":12,"save_metadata":False,"trim_to_audio":False,"pingpong":False,"save_output":True}}}
    if ref:
        g["20"]={"class_type":"LoadImage","inputs":{"image":ref}}; g["14"]["inputs"]["reference_image"]=["20",0]
    return g
