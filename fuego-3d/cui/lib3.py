
from lib import *
def fin(video,out,scale=2.25,mult=4,seed=1,interp='film.safetensors',fps=64):
    g={"1":{"class_type":"VHS_LoadVideoPath","inputs":{"video":video,"force_rate":0,"custom_width":0,"custom_height":0,"frame_load_cap":0,"skip_first_frames":0,"select_every_nth":1}},
    "2":{"class_type":"ImageScaleBy","inputs":{"image":["1",0],"upscale_method":"lanczos","scale_by":scale}},
    "3":{"class_type":"SeedVR2Preprocess","inputs":{"resized_images":["2",0]}},
    "4":{"class_type":"VAELoader","inputs":{"vae_name":"seedvr_vae.safetensors"}},
    "5":{"class_type":"VAEEncode","inputs":{"pixels":["3",0],"vae":["4",0]}},
    "6":{"class_type":"SeedVR2TemporalChunk","inputs":{"latent":["5",0],"temporal_overlap":2,"chunking_mode":"manual","chunking_mode.frames_per_chunk":25}},
    "7":{"class_type":"UNETLoader","inputs":{"unet_name":"seedvr.safetensors","weight_dtype":"default"}},
    "8":{"class_type":"SeedVR2Conditioning","inputs":{"model":["7",0],"vae_conditioning":["6",0]}},
    "9":{"class_type":"KSampler","inputs":{"model":["7",0],"positive":["8",0],"negative":["8",1],"latent_image":["6",0],"seed":seed,"steps":1,"cfg":1.0,"sampler_name":"euler","scheduler":"simple","denoise":1.0}},
    "10":{"class_type":"SeedVR2TemporalMerge","inputs":{"latents":["9",0],"temporal_overlap":["6",1]}},
    "11":{"class_type":"VAEDecode","inputs":{"samples":["10",0],"vae":["4",0]}},
    "12":{"class_type":"SeedVR2PostProcessing","inputs":{"images":["11",0],"original_resized_images":["2",0],"color_correction_method":"lab"}},
    "13":{"class_type":"FrameInterpolationModelLoader","inputs":{"model_name":interp}},
    "14":{"class_type":"FrameInterpolate","inputs":{"interp_model":["13",0],"images":["12",0],"multiplier":mult}},
    "15":{"class_type":"VHS_VideoCombine","inputs":{"images":["14",0],"frame_rate":fps,"loop_count":0,"filename_prefix":out,"format":"video/h264-mp4","pix_fmt":"yuv420p","crf":14,"save_metadata":False,"trim_to_audio":False,"pingpong":False,"save_output":True}}}
    return g
