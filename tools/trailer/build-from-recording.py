# Builds the trailer from the owner's own screen recording. Times are seconds in the recording.
import subprocess, json
REC="/Users/ezgivo/.kiro/crew/uploads/9c5842027a634dfaa216e7e4c1ddfcf1_Screen_Recording_2026-12-05_at_00.40.22.mov"
SFX="/Users/ezgivo/Desktop/Projects/kiroween/kiroween-ghost-impresario/public/assets/sounds/"
SP=1.12; INTRO=14.0; R0=0.5; R1=157.0; HOLD=4.0; END=5.0
recdur=(R1-R0)/SP
def out(r): return INTRO+(r-R0)/SP
def d(f): return float(subprocess.run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f],capture_output=True,text=True).stdout)
# (file, output time wanted)
want=[("vo-01.mp3",1.0),("vo-02.mp3",6.8),("vo-03.mp3",out(0.6)),("vo-04.mp3",out(8.5)),("vo-05.mp3",out(18)),
 ("vo-11.mp3",out(23)),("vo-06.mp3",out(32)),("vo-12.mp3",out(37)),("vo-13.mp3",out(45)),("vo-07.mp3",out(57)),
 ("vo-18.mp3",out(62)),("vo-14.mp3",out(74)),("vo-17.mp3",out(92)),("vo-15.mp3",out(112)),("vo-08.mp3",out(127)),
 ("vo-16.mp3",out(140)),("vo-10.mp3",out(150))]
plan=[];t_end=0
for f,t in want:
    s=max(t,t_end+0.35); plan.append((f,s)); t_end=s+d(f)
total=INTRO+recdur+HOLD
if t_end>total: HOLD+=t_end-total+0.5; total=INTRO+recdur+HOLD
total+=END
sfx=[("sfx-door-creak.mp3",0.2),("sfx-curtain.mp3",out(0.5)),("sfx-thunder.mp3",out(9)),("sfx-wail.mp3",out(19)),
 ("sfx-cane-tap.mp3",out(31)),("sfx-cane-tap.mp3",out(44)),("sfx-cane-tap.mp3",out(126))]
print(json.dumps(dict(total=total,plan=plan,hold=HOLD),indent=0))
W,H=1916,988
v=(f"[0:v]trim={R0}:{R1},setpts=(PTS-STARTPTS)/{SP},fps=30,scale={W}:{H},tpad=stop_mode=clone:stop_duration={HOLD},fade=t=in:st=0:d=0.8[rec];"
   f"[1:v]scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p,fps=30,trim=0:{INTRO},setpts=PTS-STARTPTS,fade=t=in:st=2:d=2.5,fade=t=out:st={INTRO-1.2}:d=1.2[intro];"
   f"[1:v]scale={W}:{H}:force_original_aspect_ratio=decrease,pad={W}:{H}:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p,fps=30,trim=0:{END},setpts=PTS-STARTPTS,fade=t=in:st=0:d=1,fade=t=out:st={END-1}:d=1[endc];"
   f"[rec]format=yuv420p,setsar=1[rec2];[intro][rec2][endc]concat=n=3:v=1:a=0[v]")
ins=["-i",REC,"-loop","1","-t",str(max(INTRO,END)+1),"-i","endcard.png","-stream_loop","-1","-i","ambience.mp3"]
a=[f"[2:a]atrim=0:{total},volume=0.55,afade=t=in:d=3,afade=t=out:st={total-3}:d=3[amb]"]
labels=["[amb]"];k=3
for f,s in plan:
    ins+=["-i",f]; a.append(f"[{k}:a]adelay={int(s*1000)}|{int(s*1000)},volume=1.6[a{k}]"); labels.append(f"[a{k}]"); k+=1
for f,s in sfx:
    ins+=["-i",SFX+f]; a.append(f"[{k}:a]adelay={int(s*1000)}|{int(s*1000)},volume=0.5[a{k}]"); labels.append(f"[a{k}]"); k+=1
a.append("".join(labels)+f"amix=inputs={len(labels)}:normalize=0:duration=first,alimiter=limit=0.89,atrim=0:{total}[a]")
fc=v+";"+";".join(a)
cmd=["ffmpeg","-y","-loglevel","error"]+ins+["-filter_complex",fc,"-map","[v]","-map","[a]","-c:v","libx264","-preset","veryfast","-crf","21","-pix_fmt","yuv420p","-c:a","aac","-b:a","160k","-t",str(total),"-movflags","+faststart","trailer-final.mp4"]
subprocess.run(cmd,check=True)
