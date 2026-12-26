"""Musik fuers Spiel: angleichen (Lautheit), schneiden, als Ogg Vorbis ablegen. Quellen CC0, siehe assets/ton/QUELLEN.md"""
import subprocess, os, sys, json, numpy as np
Z=sys.argv[1]; os.makedirs(Z,exist_ok=True); H='mus/'; HC='HoliznaCC0 - '
L=[ # Name, Quelle, Lautheit, Guete, Anfang, Ende
 ('stadt1',H+'chill_beats/Chill Beats/01 '+HC+'City In The Rearview.mp3',-16,2.2,0,None),
 ('stadt2',H+'funk_collection_/Funk ( Collection )/04 '+HC+'Make Money.mp3',-16,2.2,0,None),
 ('stadt3',H+'midnight_cruiser_0.mp3',-16,2.2,0,None),
 ('stadt4',H+'retro_wave_1/Retro Wave 1/05 '+HC+'Fires Uptown.mp3',-16,2.2,0,None),
 ('stadt5',H+'barriers_0.mp3',-16,2.2,0,None),
 ('stadt6',H+'chill_beats/Chill Beats/08 '+HC+'Dream Pop.mp3',-16,2.2,0,None),
 ('stadt7',H+'funk_collection_/Funk ( Collection )/03 '+HC+'Breath.mp3',-16,2.2,0,None),
 ('stadt8',H+'retro_wave_1/Retro Wave 1/04 '+HC+'Night Life.mp3',-16,2.2,0,None),
 ('kampf1',H+'determined_pursuit_loop.wav',-14,3,0,None),('kampf2',H+'battleThemeA.mp3',-14,3,0,None),
 ('boss1',H+'Juhani Junkala - Epic Boss Battle [Seamlessly Looping].wav',-13,3,0,None),('boss2',H+'corrupted_minds_2.mp3',-13,3,0,None),
 ('film1',H+'Heavy Concept A Bass Master.wav',-15,3,0,None),('film2',H+'A Legend Will Rise.mp3',-15,3,0,None)]
for n,q,l,g,a,b in L:
    m=subprocess.run(['ffmpeg','-hide_banner','-i',q,'-af',f'loudnorm=I={l}:TP=-1.2:LRA=11:print_format=json','-f','null','-'],capture_output=True,text=True).stderr; j=json.loads(m[m.rindex('{'):])
    f=f"silenceremove=start_periods=1:start_threshold=-55dB,loudnorm=I={l}:TP=-1.2:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
    subprocess.run(['ffmpeg','-v','error','-y','-i',q,'-af',f,'-ar','44100','-ac','2','-map','0:a','-map_metadata','-1','-c:a','libvorbis','-q:a',str(g),f'{Z}/{n}.ogg'],check=True); d=float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f'{Z}/{n}.ogg'],capture_output=True,text=True).stdout); print(n,round(d,1),'s',round(os.path.getsize(f'{Z}/{n}.ogg')/1e6,2),'MB')
