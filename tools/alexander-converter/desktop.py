"""알렉산더 컨버터 추가 변환 도구. Python 3.10 이상. 실행 시 외부 서비스나 서버를 사용하지 않습니다."""
from __future__ import annotations
import argparse, io, json, os, re, shutil, subprocess, sys, tempfile, threading, queue
from pathlib import Path

MODES={
 'pdfsvg':'PDF·호환 AI → SVG (쪽별)',
 'pdfaudit':'PDF → 도련·이미지 PPI·폰트 검사 JSON',
 'pdfclean':'PDF → 문서 정보·XML 메타데이터 삭제',
 'pdfdocx':'PDF → DOCX (서식 근사)',
 'svgpdf':'SVG → 벡터 PDF',
 'epssvg':'EPS → SVG',
 'svgdxf':'SVG → DXF',
 'dxfsvg':'DXF → SVG',
 'office':'DOCX·PPTX·XLSX 등 → PDF',
 'slides':'PPTX → 쪽별 PNG',
 'hwp':'HWP → 텍스트 (HWP 5)',
 'raw':'카메라 RAW·DNG → 16비트 TIFF',
 'hdr':'EXR·HDR → PNG (기본 노출)',
 'rgb':'이미지 → sRGB PNG (내장 ICC 우선)',
 'cmyk':'이미지 → CMYK TIFF (ICC 필수)',
 'font':'폰트 → WOFF2 서브셋 (입력 문자만)',
 'sfnt':'웹폰트 → TTF 또는 OTF 복원',
 'woff':'폰트 → WOFF',
 'seq':'PNG·EXR 시퀀스 → MP4',
 'frames':'동영상 → 전체 PNG 시퀀스',
 'audio':'영상·음원 → WAV 48kHz',
 'movie':'영상 → H.264 MP4 (선택한 인코더)',
 'av1':'영상 → AV1 WebM (libaom)',
 'lr':'스테레오 음원 → 좌우 WAV 분리',
 'compare':'두 영상 좌우 비교 → MP4',
 'art':'음원 → 앨범아트 JPG',
 'artadd':'음원 + 표지 → MP3',
 'burn':'영상 + 자막 → 자막을 입힌 MP4',
 'bpm':'음원 → 추정 BPM',
}
def program(*names):
    for n in names:
        path=shutil.which(n)
        if path:return path
    guesses={'inkscape':['/Applications/Inkscape.app/Contents/MacOS/inkscape',r'C:\Program Files\Inkscape\bin\inkscape.exe'],
             'soffice':['/Applications/LibreOffice.app/Contents/MacOS/soffice',r'C:\Program Files\LibreOffice\program\soffice.exe'],
             'magick':['/opt/homebrew/bin/magick','/usr/local/bin/magick'],
             'ffmpeg':['/opt/homebrew/bin/ffmpeg','/usr/local/bin/ffmpeg']}
    for n in names:
        for f in guesses.get(n,[]):
            if Path(f).is_file():return f
    raise RuntimeError('실행 프로그램을 설치하고 PATH를 확인하세요. '+' / '.join(names))

def execute(args,cwd=None):
    r=subprocess.run([str(x) for x in args],capture_output=True,cwd=cwd,stdin=subprocess.DEVNULL)
    if r.returncode:
        raise RuntimeError((r.stderr or r.stdout).decode('utf-8','replace')[-700:] or '변환에 실패했어요.')
    return r.stdout

def create_dest(root):
    root=Path(root);root.mkdir(parents=True,exist_ok=True)
    for i in range(1,100000):
        d=root/('알렉산더컨버터_'+str(i).zfill(3))
        try:d.mkdir()
        except FileExistsError:continue
        return d
    raise RuntimeError('다른 저장 위치를 골라 주세요.')

def make(mode,files,root,*,text='',icc='',fps=24,encoder='libx264',log=print):
    files=[Path(f).resolve() for f in files]
    if not files or not all(p.is_file() for p in files):raise ValueError('입력 파일을 확인하세요.')
    if mode not in MODES or encoder not in ['libx264','h264_nvenc','h264_videotoolbox','h264_qsv','h264_amf']:raise ValueError('지원 형식 확인')
    if mode in ['compare','burn'] and len(files)!=2:raise ValueError('두 파일을 순서대로 선택하세요.')
    if not 0<fps<=500:raise ValueError('FPS 범위를 확인하세요.')
    dest=create_dest(root)
    log('저장 폴더 '+str(dest))
    failures=0
    for n,p in enumerate(files,1):
        d=dest/(str(n).zfill(3)+'_'+p.stem[:75]);d.mkdir()
        def out(e):return d/(p.stem[:95]+'.'+e)
        try:
            if mode in ['pdfsvg','pdfaudit','pdfclean']:
                import pymupdf as fitz
                with fitz.open(stream=p.read_bytes(),filetype='pdf') as doc:
                    if doc.needs_pass:raise ValueError('암호화된 문서입니다.')
                    if mode=='pdfclean':
                        doc.set_metadata({});doc.del_xml_metadata();doc.save(out('pdf'),garbage=4,deflate=True)
                    elif mode=='pdfsvg':
                        for i,page in enumerate(doc,1):
                            (d/f'{i:04}.svg').write_text(page.get_svg_image(text_as_path=True),encoding='utf-8')
                    else:
                        data=[]
                        for i,page in enumerate(doc,1):
                            rec={'page':i,'boxes_mm':{k:[round(x*25.4/72,3) for x in getattr(page,k)] for k in ['mediabox','cropbox','trimbox','bleedbox']},'images':[],'fonts':[a[3] for a in page.get_fonts()]}
                            for im in page.get_image_info():
                                a,b,c,e,*_=im['transform']
                                pr=[round(72*im['width']/max(1e-9,(a*a+b*b)**.5),1),round(72*im['height']/max(1e-9,(c*c+e*e)**.5),1)]
                                rec['images'].append({'pixels':[im['width'],im['height']],'ppi':pr,'below_300':min(pr)<300,'space':im['cs-name']})
                            data.append(rec)
                        out('json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
            elif mode=='pdfdocx':
                from pdf2docx import Converter
                c=Converter(str(p))
                try:c.convert(str(out('docx')))
                finally:c.close()
            elif mode in ['svgpdf','epssvg','svgdxf','dxfsvg']:
                e={'svgpdf':'pdf','epssvg':'svg','svgdxf':'dxf','dxfsvg':'svg'}[mode]
                if mode=='dxfsvg':
                    import ezdxf
                    from ezdxf.addons.drawing import Frontend,RenderContext,layout,svg
                    doc=ezdxf.readfile(p);backend=svg.SVGBackend()
                    Frontend(RenderContext(doc),backend).draw_layout(doc.modelspace())
                    out(e).write_text(backend.get_string(layout.Page(0,0)),encoding='utf-8')
                elif mode in ['svgdxf','epssvg']:
                    import pymupdf as fitz
                    with tempfile.TemporaryDirectory() as tmp:
                        inter=Path(tmp)/'vector.pdf'
                        if mode=='epssvg':
                            execute([program('gs','gswin64c','gswin32c'),'-dSAFER','-dBATCH','-dNOPAUSE','-dEPSCrop','-sDEVICE=pdfwrite','-sOutputFile='+str(inter),p])
                        else:
                            execute([program('inkscape'),p,'--export-text-to-path','--export-filename='+str(inter)])
                        with fitz.open(inter) as pdf:
                            page=pdf[0]
                            if mode=='epssvg':out('svg').write_text(page.get_svg_image(text_as_path=True),encoding='utf-8')
                            else:
                                import ezdxf
                                from ezdxf.math import Bezier4P,Vec2
                                drawing=ezdxf.new('R2010');drawing.units=4;space=drawing.modelspace()
                                cv=lambda q:Vec2(q[0]*25.4/72,(page.rect.height-q[1])*25.4/72)
                                def push(vertices,close=False):
                                    if len(vertices)>1:
                                        same=vertices[0].isclose(vertices[-1],abs_tol=.001)
                                        if same:vertices=vertices[:-1]
                                        if len(vertices)>1:space.add_lwpolyline(vertices,close=close or same)
                                for path in page.get_drawings():
                                    line=[]
                                    for kind,*args in path['items']:
                                        if kind=='re':q=args[0];push([cv(x) for x in [q.tl,q.tr,q.br,q.bl]],True);continue
                                        if kind=='qu':q=args[0];push([cv(x) for x in [q.ul,q.ur,q.lr,q.ll]],True);continue
                                        if kind not in ['l','c']:continue
                                        part=list(map(cv,args))
                                        if kind=='c':part=list(Bezier4P(part).flattening(.025))
                                        if line and not line[-1].isclose(part[0],abs_tol=.001):push(line);line=[]
                                        line.extend(part[1:] if line else part)
                                    push(line,path['closePath'])
                                if not len(space):raise ValueError('경로가 없습니다. 벡터 SVG인지 확인하세요.')
                                drawing.saveas(out('dxf'))

                else:
                    execute([program('inkscape'),p,'--export-filename='+str(out(e))])
            elif mode in ['office','slides']:
                with tempfile.TemporaryDirectory() as tmp:
                    work=Path(tmp)
                    execute([program('soffice','libreoffice'),'-env:UserInstallation='+(work/'profile').as_uri(),'--headless','--convert-to','pdf','--outdir',work,p])
                    pdf=next(work.glob('*.pdf'),None)
                    if not pdf:raise RuntimeError('LibreOffice에서 PDF를 생성하지 못했습니다.')
                    if mode=='office':shutil.copyfile(pdf,out('pdf'))
                    else:
                        import pymupdf as fitz
                        with fitz.open(pdf) as doc:
                            for i,pg in enumerate(doc,1):pg.get_pixmap(dpi=144).save(d/f'{i:04}.png')
            elif mode=='hwp':out('txt').write_bytes(execute([program('hwp5txt'),p]))
            elif mode=='raw':
                import rawpy,tifffile
                with rawpy.imread(str(p)) as raw:
                    tifffile.imwrite(out('tiff'),raw.postprocess(output_bps=16,use_camera_wb=True),photometric='rgb')
            elif mode=='hdr':execute([program('magick'),p,'-colorspace','sRGB',out('png')])
            elif mode in ['rgb','cmyk']:
                from PIL import Image,ImageCms,ImageOps
                im=ImageOps.exif_transpose(Image.open(p));prof=im.info.get('icc_profile')
                if not prof and im.mode=='CMYK':raise ValueError('입력 CMYK 문서에 원본 프로파일이 필요합니다.')
                src=ImageCms.ImageCmsProfile(io.BytesIO(prof)) if prof else ImageCms.createProfile('sRGB')
                if mode=='cmyk' and not icc:raise ValueError('목표 CMYK ICC 파일을 선택하세요.')
                dst=ImageCms.ImageCmsProfile(icc) if mode=='cmyk' else ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB'))
                alpha=im.convert('RGBA').getchannel('A')
                work=im if prof and im.mode in ['CMYK','L'] else im.convert('RGB')
                rgb=ImageCms.profileToProfile(work,src,ImageCms.createProfile('sRGB'),outputMode='RGB')
                if mode=='cmyk':
                    flat=Image.new('RGB',rgb.size,'white');flat.paste(rgb,mask=alpha)
                    result=ImageCms.profileToProfile(flat,ImageCms.createProfile('sRGB'),dst,outputMode='CMYK')
                    result.save(out('tiff'),icc_profile=dst.tobytes(),dpi=im.info.get('dpi',(300,300)))
                else:
                    rgb.putalpha(alpha);rgb.save(out('png'),icc_profile=dst.tobytes(),dpi=im.info.get('dpi',(300,300)))
            elif mode in ['font','woff','sfnt']:
                from fontTools.ttLib import TTFont
                from fontTools import subset
                ft=TTFont(p)
                if mode=='font':
                    if not text:raise ValueError('남길 글자를 입력하세요.')
                    sub=subset.Subsetter();sub.populate(text=text);sub.subset(ft)
                ft.flavor={'font':'woff2','woff':'woff','sfnt':None}[mode]
                ft.save(out(ft.flavor or ('otf' if ft.sfntVersion=='OTTO' else 'ttf')))
            elif mode=='bpm':
                import librosa
                signal,rate=librosa.load(str(p),mono=True);tempo,_=librosa.beat.beat_track(y=signal,sr=rate)
                out('txt').write_text(str(round(float(tempo.item()),2))+' BPM',encoding='utf-8')
            else:
                ff=program('ffmpeg');args=[ff,'-nostdin','-hide_banner','-loglevel','error','-n']
                if mode=='seq':
                    matches=[re.fullmatch(r'(.*?)(\d+)(\.[^.]+)',f.name) for f in files]
                    if not all(matches) or len({(m[1],m[3],len(m[2])) for m in matches})!=1 or len({f.parent for f in files})!=1:raise ValueError('같은 폴더와 접두사, 연속 번호, 동일한 자릿수의 이미지가 필요합니다.')
                    nums=sorted(int(m[2]) for m in matches)
                    if any(y-x!=1 for x,y in zip(nums,nums[1:])):raise ValueError('누락 또는 중복 프레임이 있습니다. 먼저 시퀀스 검사를 진행하세요.')
                    m=matches[0];pat=(str(p.parent)+os.sep+m[1]).replace('%','%%')+'%0'+str(len(m[2]))+'d'+m[3]
                    args+=['-framerate',fps,'-start_number',nums[0],'-i',pat,'-frames:v',len(files)]
                else:args+=['-i',p]
                if mode in ['movie','seq','av1']:
                    args+=['-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2','-c:v',encoder if mode!='av1' else 'libaom-av1','-pix_fmt','yuv420p','-c:a','aac' if mode!='av1' else 'libopus',out('mp4' if mode!='av1' else 'webm')]
                elif mode=='frames':args+=['-vsync','0',d/'frame_%06d.png']
                elif mode=='audio':args+=['-vn','-ar','48000','-c:a','pcm_s24le',out('wav')]
                elif mode=='lr':args+=['-filter_complex','[0:a]channelsplit=channel_layout=stereo[L][R]','-map','[L]',d/'L.wav','-map','[R]',d/'R.wav']
                elif mode=='compare':args+=['-i',files[1],'-filter_complex','[0:v]scale=-2:720[a];[1:v]scale=-2:720[b];[a][b]hstack=shortest=1[v]','-map','[v]','-c:v',encoder,'-pix_fmt','yuv420p',out('mp4')]
                elif mode=='art':args+=['-map','0:v:0','-frames:v','1',out('jpg')]
                elif mode=='artadd':
                    if len(files)!=2:raise ValueError('음원과 표지를 선택하세요.')
                    args+=['-i',files[1],'-map','0:a:0','-map','1:v:0','-c:a','libmp3lame','-c:v','mjpeg','-id3v2_version','3','-disposition:v','attached_pic',out('mp3')]
                elif mode=='burn':
                    with tempfile.TemporaryDirectory() as tmp:
                        suf=files[1].suffix.lower()
                        if suf not in ['.srt','.ass','.vtt']:raise ValueError('두 번째 파일에 자막을 지정하세요.')
                        shutil.copyfile(files[1],Path(tmp)/('subs'+suf))
                        execute(args+['-vf','subtitles=subs'+suf,'-c:v',encoder,'-c:a','aac',out('mp4')],cwd=tmp)
                if mode!='burn':execute(args)
            if not any(f.stat().st_size>0 for f in d.iterdir() if f.is_file()):raise RuntimeError('출력 결과가 없습니다.')
            log('완료  '+p.name)
        except Exception as exc:
            failures+=1;log('실패  '+p.name+'  '+str(exc))
        if mode in ['seq','compare','artadd','burn']:break
    return failures

def gui():
    import tkinter as tk
    from tkinter import ttk,filedialog as fd,messagebox as mb
    win=tk.Tk();win.title('알렉산더 컨버터  /  데스크톱 확장');win.geometry('670x650');win.minsize(480,560)
    box=ttk.Frame(win,padding=23);box.pack(fill='both',expand=True)
    ttk.Label(box,text='알렉산더 컨버터   데스크톱 확장',font=('',19,'bold')).pack(anchor='w')
    ttk.Label(box,text='이 작업에 필요한 도구는 설명서를 확인하세요. 결과는 새 폴더에 저장합니다.').pack(anchor='w',pady=(3,18))
    what=ttk.Combobox(box,values=list(MODES.values()),state='readonly');what.current(0);what.pack(fill='x')
    paths=[];dest=tk.StringVar(value=str(Path.home()));icc=tk.StringVar();msg=queue.Queue()
    def line():
        b=ttk.Frame(box);b.pack(fill='x',pady=5);return b
    a=line()
    def choose():
        r=fd.askopenfilenames()
        if r:paths[:]=r;label.configure(text=f'{len(paths)}개   '+Path(r[0]).name)
    ttk.Button(a,text='파일 선택',command=choose).pack(side='left');label=ttk.Label(a,text='  파일을 선택하세요');label.pack(side='left',padx=7)
    def select(v,folder):
        r=fd.askdirectory() if folder else fd.askopenfilename()
        if r:v.set(r)
    for title,var,folder in [('저장 위치',dest,True),('CMYK ICC',icc,False)]:
        b=line();ttk.Button(b,text=title,command=lambda v=var,k=folder:select(v,k)).pack(side='left');ttk.Entry(b,textvariable=var).pack(side='left',fill='x',expand=True,padx=(7,0))
    b=line();ttk.Label(b,text='시퀀스 FPS').pack(side='left');fps=ttk.Entry(b,width=7);fps.insert(0,'24');fps.pack(side='left',padx=6);ttk.Label(b,text='H.264 인코더').pack(side='left',padx=10);enc=ttk.Combobox(b,values=['libx264','h264_nvenc','h264_videotoolbox','h264_qsv','h264_amf'],state='readonly');enc.current(0);enc.pack(side='left')
    ttk.Label(box,text='폰트 서브셋에 남길 문자  ·  변환 및 사용 권한을 확인하세요.').pack(anchor='w',pady=(12,3));text=tk.Text(box,height=3);text.pack(fill='x')
    def start():
        if not paths:return mb.showinfo('입력','파일을 먼저 선택하세요.')
        opts=(list(MODES)[what.current()],list(paths),Path(dest.get()).resolve());kw=dict(text=text.get('1.0','end-1c'),icc=icc.get(),fps=fps.get(),encoder=enc.get(),log=msg.put)
        def task():
            try:
                kw['fps']=float(kw['fps']);n=make(*opts,**kw);msg.put('작업 종료 · 실패 '+str(n)+'건')
            except Exception as exc:msg.put(str(exc))
            finally:msg.put(None)
        go.configure(state='disabled');threading.Thread(target=task).start()
    go=ttk.Button(box,text='변환 시작',command=start);go.pack(fill='x',pady=12,ipady=6)
    logs=tk.Text(box,height=8,wrap='word');logs.pack(fill='both',expand=True)
    def refresh():
        while not msg.empty():
            x=msg.get()
            if x is None:go.configure(state='normal')
            else:logs.insert('end',x+'\n');logs.see('end')
        win.after(150,refresh)
    refresh();win.mainloop()
if __name__=='__main__':
    if len(sys.argv)==1:gui()
    else:
        ap=argparse.ArgumentParser();ap.add_argument('mode',choices=list(MODES));ap.add_argument('files',nargs='+');ap.add_argument('-o',dest='root',type=lambda v:Path(v).resolve(),required=True);ap.add_argument('--text',default='');ap.add_argument('--icc',default='');ap.add_argument('--fps',type=float,default=24);ap.add_argument('--encoder',default='libx264')
        sys.exit(int(make(**vars(ap.parse_args()))!=0))

