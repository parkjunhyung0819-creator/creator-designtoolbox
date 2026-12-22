'use strict';
const APP={id:'render',name:'삼D수',sub:'3D 렌더링 시간 계산기',icon:'Box',accent:'#9bbdff'};
const engines=['Blender · Cycles','Blender · EEVEE','Maya · Arnold','Maya · V-Ray','Cinema 4D · Redshift','Houdini · Karma','3ds Max · Corona','직접 입력'];
const colors=['#91b4ff','#76d7be','#fcb473','#c9a1ff','#ff99a6','#f6d451'];
const nowLocal=(h=0)=>{let d=new Date(Date.now()+h*36e5);return new Date(+d-d.getTimezoneOffset()*60000).toISOString().slice(0,16)};
let example={example:true,project:{engine:engines[0],start:1,end:720,fps:24,width:1920,height:1080,samples:128,exp:1,minQ:4,extra:10,deadline:nowLocal(8),rate:150,policy:'same'},machines:[
{name:'작업실 PC',gpu:'RTX 3080',cpu:'i7',ram:32,watts:390,oc:0,startup:40,eff:0,on:true,records:[{engine:engines[0],frame:1,s:128,w:1920,h:1080,sec:38,base:3,q:4,oc:0,label:'OptiX · 디노이즈 켬'},{engine:engines[0],frame:240,s:128,w:1920,h:1080,sec:46,base:4,q:4,oc:0,label:'OptiX · 디노이즈 켬'},{engine:engines[0],frame:120,s:64,w:1920,h:1080,sec:26,base:3,q:3,oc:0,label:'OptiX · 노이즈 0.02'}]},
{name:'서브 PC',gpu:'GTX 1070',cpu:'i5',ram:16,watts:235,oc:0,startup:80,eff:0,on:true,records:[{engine:engines[0],frame:1,s:128,w:1920,h:1080,sec:116,base:7,q:4,oc:0,label:'CUDA · 디노이즈 켬'}]}]};
let model=readLocal('project',null)||structuredClone(example),activeMachine=0,plan=null;
const time=s=>{if(!isFinite(s))return '—';s=Math.ceil(s);let d=Math.floor(s/86400),h=Math.floor(s/3600)%24,m=Math.floor(s/60)%60;return (d?d+'일 ':'')+(h?h+'시간 ':'')+(m?m+'분 ':'')+(!d&&!h||!m&&!h?s%60+'초':'')},stamp=s=>new Date(Date.now()+s*1000).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}),csv=x=>'"'+String(x).replace(/^[=@+\-]/,"'$&").replaceAll('"','""')+'"';
function baseMachine(i){return {name:'컴퓨터 '+(i+1),gpu:'',cpu:'',ram:16,watts:250,oc:0,startup:0,eff:0,on:true,records:[]}}
init(`<style>.chart{height:18px;background:var(--soft);border-radius:6px;overflow:hidden}.chart i{height:100%;display:block;border-radius:6px}.dash{background:#202633;color:#fff;padding:24px;border-radius:18px;position:relative;overflow:hidden}.dash small{color:#bcc5d5}.dash .big{margin:10px 0 5px;color:#b7d0ff}.dash .kicker{color:#c6d2e9}.stripe{height:17px;display:flex;gap:3px;border-radius:5px;overflow:hidden}.stripe div{height:100%}.dot{display:inline-block;width:11px;height:11px;border-radius:50%;margin-right:7px}.dashGrid{display:grid;grid-template-columns:1.1fr 1fr;gap:25px}.profile{display:flex;gap:10px;align-items:center}.profile small{display:block}.stats{display:flex;gap:22px;flex-wrap:wrap}.stats b{display:block;font-size:18px}.statTop{display:flex;justify-content:space-between;align-items:center;gap:12px}.machineTabs{display:flex;gap:6px;overflow:auto}.machineTabs button{flex-shrink:0}.mgrid{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:10px}.dash .pill{background:#394355;color:#e1e7f3}.rec{padding:13px 0;border-top:1px solid var(--edge)}@media(max-width:1100px){.dashGrid{grid-template-columns:1fr;gap:13px}.mgrid{grid-template-columns:1fr 1fr}.stats b{font-size:15px}}@media(max-width:760px){.stats{gap:14px}.dash{padding:17px}.tools{width:100%}.tools button{flex:auto}}</style>
<div class="between wrap" style="margin-bottom:18px"><div class="row"><h2>렌더 계획</h2><span class="tag" id="ex"></span></div><div class="flex tools">${btn('new','새 작업','Plus')}${btn('open','불러오기','FolderOpen')}${btn('save','계획 저장','Save')}${btn('csv','분배표 CSV','Download','solid')}</div></div>
<div class="desk"><div class="stack"><div id="dash" class="dash"></div><div class="card stack"><div class="between"><h2>프레임 분배</h2><span class="pill" id="running"></span></div><div class="stack" id="alloc"></div><hr><div id="rec" class="stack tight"></div></div>
<div class="card stack"><div class="between"><h2>컴퓨터와 실측 기록</h2>${btn('machine','컴퓨터 추가','Plus','mini')}</div><div id="tabs" class="machineTabs"></div><div class="stack" id="spec"></div><div class="between"><h3>한 프레임 테스트</h3>${btn('test','실측 추가','Plus','solid')}</div><div id="records"></div></div></div>
<div class="card stack" id="project"></div></div>`,
`<p>새 작업을 누르고 프로그램과 해상도, 프레임 범위를 정하세요. 각 컴퓨터에서 같은 장면의 한 프레임을 시험 렌더한 뒤 시간과 설정을 추가하세요. 밝은 장면, 어두운 장면, 복잡한 장면을 골고루 기록하면 좋아요.</p><p>동일 설정은 같은 프로그램의 실측을 목표 픽셀 수와 샘플로 환산합니다. 품질 우선은 품질 하한을 통과한 설정 중 평균이 빠른 그룹을 기기별로 골라요. 모든 컴퓨터에 같은 옵션을 적용해야 하면 기록을 일치시키세요.</p><p>추정 초 = 준비 시간 + (실측 초 − 준비 시간) × 픽셀 비 × 샘플 비의 지수승 × 클럭 보정. 클럭 보정은 (1 + 실측 변화율 × 반영률) ÷ (1 + 목표 변화율 × 반영률)입니다. 반영률은 기본 0%예요.</p><p>작업 시작 지연은 기기당 한 번만 더합니다. 목표 품질은 직접 평가한 점수입니다. 조명, 메모리 초과, 적응형 샘플링에 따라 달라질 수 있어요. CPU와 GPU 이름은 기록 구분용이며 벤치마크로 사용하지 않습니다. 장비 설정은 변경하지 않아요.</p>`);
function projectUI(){
 let p=model.project;txt('ex',model.example?'예시 데이터':'내 작업');
 html('project',`<h2>작업 설정</h2>${sel('engine','프로그램 · 엔진',engines,p.engine)}<div class="duo">${field('start','시작 프레임',p.start,'',0,9999999,1)}${field('end','끝 프레임',p.end,'',0,9999999,1)}</div><div class="duo">${field('fps','프레임 레이트',p.fps,'fps',.1,1000)}${field('extra','시간 여유',p.extra,'%',0,500)}</div><div class="duo">${field('width','가로',p.width,'px',1,65536,1)}${field('height','세로',p.height,'px',1,65536,1)}</div>
 <div class="flex">${['HD','FHD','QHD','4K'].map(k=>btn(k,k,'','mini')).join('')}</div>
 ${sel('policy','계산 방식',{same:'목표 샘플로 환산',best:'최소 품질을 만족하는 실측 설정'},p.policy)}
 <div class="duo">${field('samples','목표 샘플',p.samples,'',1,1e6)}${field('minQ','최소 품질',p.minQ,'/ 5',1,5,1)}</div>${field('deadline','마감 시각',p.deadline,'','','','any','datetime-local')}
 <div id="due"></div><details><summary>보정과 전기료</summary><div class="stack">${field('exp','샘플 지수',p.exp,'',0,3)}<small>선형 근사는 1, 제곱 비례 가정은 2예요. 샘플 수를 무시할 때는 0을 입력하세요.</small>${field('rate','전력 단가 가정',p.rate,'원',0,5000)}<small>기기별 평균 소비전력과 작업 시간을 곱해 계산해요. 실제 과금과 차이가 날 수 있어요.</small></div></details>
 <hr><div class="note">입력값은 이 브라우저에 자동 저장해요. 다른 컴퓨터로 옮기려면 계획을 JSON으로 저장하세요.</div>${btn('example','예시 다시 보기','RotateCcw','flat')}`);
 Object.entries({HD:[1280,720],FHD:[1920,1080],QHD:[2560,1440],'4K':[3840,2160]}).forEach(([k,[x,y]])=>on(k,()=>{set('width',x);set('height',y);readProject()}));on('example',()=>reset(true))
}
function readProject(){let p=model.project;for(let key of Object.keys(example.project))p[key]=typeof example.project[key]==='number'?num(key):val(key);for(let k of ['start','end','width','height','minQ'])p[k]=Math.floor(p[k]);calculate()}
function machineUI(){
 let ms=model.machines,m=ms[activeMachine];html('tabs',ms.map((q,i)=>btn('tab'+i,esc(q.name),'Monitor',i===activeMachine?'active':'')).join(''));ms.forEach((_,i)=>on('tab'+i,()=>{activeMachine=i;machineUI()}));
 html('spec',`<div class="duo">${str('mname','컴퓨터 이름',m.name)}${str('mgpu','GPU',m.gpu)}${str('mcpu','CPU',m.cpu)}${field('mram','메모리',m.ram,'GB',1,10000)}</div><details><summary>클럭 · 소비전력 · 시작 지연</summary><div class="mgrid">${field('moc','목표 클럭 변화',m.oc,'%',-80,100)}${field('meff','클럭 반영률',m.eff,'%',0,100)}${field('mwatts','평균 전력',m.watts,'W',0,20000)}${field('mstartup','시작 지연',m.startup,'초',0,999999)}</div><p class="note">클럭 변화가 속도에 주는 영향은 직접 측정해서 반영하세요. 반영률 0%면 실측 시간만 사용해요.</p></details>
 <div class="between">${check('mon','분배에 포함',m.on)}${btn('remove','컴퓨터 삭제','Trash2','mini flat')}</div>`);
 $('remove').disabled=ms.length===1;on('remove',()=>{if(!confirm('이 컴퓨터와 실측 기록을 지울까요?'))return;ms.splice(activeMachine,1);activeMachine=0;machineUI();calculate()});
 html('records',m.records.map((r,i)=>`<div class="rec between"><div class="grow"><b>${fmt(r.sec)}초 · ${esc(r.label||r.engine)}</b><div class="mut">${esc(r.engine)} · #${r.frame} · ${r.w} × ${r.h} · ${r.s} samples · 품질 ${r.q}/5</div></div>${btn('edit'+i,'','Pencil','mini','수정')}${btn('delete'+i,'','X','mini flat','기록 삭제')}</div>`).join('')||'<div class="tip">같은 씬의 한 프레임을 렌더하고 걸린 시간을 추가하세요.</div>');
 m.records.forEach((_,i)=>{on('edit'+i,()=>edit(i));on('delete'+i,()=>{m.records.splice(i,1);machineUI();calculate()})})
}
function edit(i=-1){
 let p=model.project,m=model.machines[activeMachine],r=m.records[i]||{engine:p.engine,label:'',frame:p.start,s:p.samples,w:p.width,h:p.height,sec:0,base:0,q:4,oc:m.oc};
 modal(i<0?'실측 기록 추가':'실측 기록 수정',`${sel('te','프로그램 · 엔진',engines,r.engine)}${str('tl','설정 이름 · 같은 설정은 같은 이름으로',r.label)}<div class="duo">${field('tf','테스트 프레임',r.frame,'',0,9999999)}${field('ts','샘플 수 또는 AA',r.s,'',1,1e6)}${field('tw','가로',r.w,'px',1,65536)}${field('th','세로',r.h,'px',1,65536)}${field('tm','렌더 시간 · 분',Math.floor(r.sec/60),'분',0,1e6)}${field('tt','나머지 초',fmt(r.sec%60,3),'초',0,1e6)}${field('tb','그중 고정 준비 시간',r.base,'초',0,1e6)}${field('toc','실측 클럭 변화',r.oc,'%',-80,100)}</div>${sel('tq','직접 평가한 품질',{1:'1 · 사용 어려움',2:'2 · 미리보기',3:'3 · 무난함',4:'4 · 제출 가능',5:'5 · 최상'},r.q)}${btn('commit','기록 저장','Check','primary')}`);
 on('commit',()=>{let t={engine:val('te'),frame:num('tf'),s:num('ts'),w:num('tw'),h:num('th'),sec:num('tm')*60+num('tt'),q:+val('tq'),base:num('tb'),oc:num('toc'),label:val('tl')};if(t.sec<=t.base)return toast('렌더 시간은 준비 시간보다 길어야 해요.');if(i<0)m.records.push(t);else m.records[i]=t;$('modal').close();machineUI();calculate()})
}
function estimate(m,p){
 let records=m.records.filter(r=>r.engine===p.engine),best=p.policy==='best',groups=new Map();
 for(let r of records){let key=[r.label,r.s,r.w,r.h].join('|');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
 let candidates=[...groups.values()].filter(a=>a.every(r=>r.q>=p.minQ));
 function costs(rs,asIs){return rs.map(r=>r.base+(r.sec-r.base)*(p.width*p.height/r.w/r.h)*Math.pow(asIs?1:p.samples/r.s,p.exp)*(1+r.oc*m.eff/10000)/(1+m.oc*m.eff/10000))}
 const avg=a=>a.reduce((s,d)=>s+d,0)/a.length;
 candidates.sort((a,b)=>avg(costs(a,true))-avg(costs(b,true)));let win=candidates[0],rs=best?win:records;
 if(!rs?.length)return null;let c=costs(rs,best),sec=avg(c);return {m,sec,min:Math.min(...c),max:Math.max(...c),count:rs.length,win:win?{r:win[0],sec:avg(costs(win,true))}:null}
}
function splitPlan(ms,n,key='sec'){
 let lo=0,hi=Math.min(...ms.map(a=>a.m.startup+a[key]*n));let count=(t,a)=>Math.max(0,Math.floor((t-a.m.startup)/a[key]));
 for(let i=0;i<65;i++){let t=(lo+hi)/2;if(ms.reduce((s,a)=>s+count(t,a),0)>=n)hi=t;else lo=t}
 let counts=ms.map(a=>count(lo,a)),remain=n-counts.reduce((s,v)=>s+v,0);
 while(remain>0){let k=0;for(let j=1;j<ms.length;j++)if(ms[j].m.startup+(counts[j]+1)*ms[j][key]<ms[k].m.startup+(counts[k]+1)*ms[k][key])k=j;counts[k]++;remain--}
 return counts
}
function calculate(){
 let p=model.project,n=p.end-p.start+1,A=model.machines.filter(m=>m.on),ms=A.map(m=>estimate(m,p)).filter(Boolean);storeLocal('project',model);$('samples').disabled=p.policy==='best';$('csv').disabled=true;plan=null;
 if(n<1||!ms.length){html('dash','<h2>'+ (n<1?'끝 프레임을 확인하세요.':'사용할 실측 기록이 없어요.')+'</h2><p style="margin-top:12px">같은 프로그램의 실측 기록과 최소 품질, 기기 포함 여부를 확인하세요.</p>');for(let id of ['running','alloc','rec','due'])txt(id,'');return}
 let counts=splitPlan(ms,n),next=p.start,total=0,kwh=0;
 for(let [i,a] of ms.entries()){a.num=counts[i];a.start=next;a.end=next+a.num-1;next+=a.num;a.t=a.num?a.num*a.sec+a.m.startup:0;total=Math.max(total,a.t);kwh+=a.t*a.m.watts/36e5}
 let range=key=>Math.max(...ms.map(a=>a.num?a.num*a[key]+a.m.startup:0)),padded=total*(1+p.extra/100),due=(Date.parse(p.deadline)-Date.now())/1000-padded;
 html('dash',`<div class="dashGrid"><div><div class="kicker">Estimated time</div><div class="big">${time(padded)}</div><small>여유 ${p.extra}% 포함 · ${stamp(padded)} 완료 예상</small></div><div class="stats"><div><small>순수 작업 예상</small><b>${time(total)}</b></div><div><small>총 재생 길이</small><b>${fmt(n/p.fps)}초</b></div><div><small>소비전력량</small><b>${fmt(kwh)} kWh</b></div><div><small>예상 전기료</small><b>${Math.round(kwh*p.rate).toLocaleString()}원</b></div></div></div><div class="stripe" style="margin:23px 0 10px">${ms.map((a,i)=>a.num?`<div style="width:${a.num/n*100}%;background:${colors[i%6]}"></div>`:'').join('')}</div><div class="between wrap"><small>${n.toLocaleString()} 프레임 · ${p.fps} fps</small><small>실측 변동 범위 ${time(range('min'))} ~ ${time(range('max'))}</small></div>`);
 txt('running',ms.length+' / '+A.length+'대 계산');html('alloc',ms.map((a,i)=>`<div class="stack tight"><div class="between wrap"><div><b><i class="dot" style="background:${colors[i%6]}"></i>${esc(a.m.name)}</b> <span class="mut">${esc(a.m.gpu)}</span></div><b>${a.num?'#'+a.start+' – #'+a.end:'대기'} · ${a.num}장</b></div><div class="chart"><i style="background:${colors[i%6]};width:${a.t/total*100}%"></i></div><div class="between"><small>프레임당 ${fmt(a.sec)}초 · 실측 ${a.count}개</small><b>${time(a.t)}</b></div></div>`).join('')+(ms.length<A.length?'<div class="warn">조건을 만족한 기록이 없는 컴퓨터는 분배에서 제외했어요.</div>':''));
 html('rec','<h3>품질 '+p.minQ+'점 이상에서 가장 빠른 설정</h3>'+ms.map(a=>`<div><b>${esc(a.m.name)}</b>　${a.win?esc(a.win.r.label||p.engine)+' · '+a.win.r.s+' 샘플 · '+fmt(a.win.sec)+'초/장':'해당 기록 없음'}</div>`).join('')+'<div class="note">동일한 설정에서 가장 낮은 품질 점수를 기준으로 골랐어요. 해상도를 바꾸면 실제 품질을 다시 확인하세요. '+(p.policy==='same'?'위 분배는 모든 실측을 목표 샘플로 환산한 값이에요.':'기기별 설정이 다르면 프레임 간 노이즈가 달라질 수 있어요.')+'</div>');
 html('due',isFinite(due)?`<div class="${due<0?'warn':'good'}">마감까지 ${time(Math.abs(due))} ${due<0?'부족해요.':'남아요.'}</div>`:'');plan=ms;$('csv').disabled=false
}
function reset(ex){if(!confirm('현재 작업을 바꿀까요? 필요한 기록은 먼저 계획 저장으로 보관하세요.'))return;model=structuredClone(example);if(!ex){model.example=false;model.machines=[baseMachine(0)]}activeMachine=0;refresh()}
function refresh(){projectUI();machineUI();calculate()}
on('new',()=>reset(false));on('project',readProject,'input');on('spec',e=>{let m=model.machines[activeMachine],t=e.target;m[t.id.slice(1)]=t.type==='checkbox'?t.checked:t.type==='number'?num(t.id):t.value;txt('tab'+activeMachine,m.name);calculate()},'input');
on('machine',()=>{activeMachine=model.machines.push(baseMachine(model.machines.length))-1;machineUI();calculate()});on('test',()=>edit());on('save',()=>save(JSON.stringify(model,null,2),'삼D수_계획.json','application/json'));
on('open',async()=>{let f=(await pick('.json'))[0];if(!f)return;await busy('open',async()=>{let v=JSON.parse(await f.text());function checkType(a,b){if(!a||!Object.keys(b).every(k=>typeof b[k]===typeof a[k]&&(typeof a[k]!=='number'||isFinite(a[k]))))throw Error('삼D수 계획 파일을 확인하세요.')}
 checkType(v.project,example.project);if(!v.machines?.length||v.machines.length>100||!engines.includes(v.project.engine)||v.project.samples<=0||v.project.width<1||v.project.height<1||v.project.end>1e7||v.project.start<0||v.project.exp<0||v.project.exp>3)throw Error('계획 값 오류');
 for(let m of v.machines){checkType(m,baseMachine(0));if(m.eff<0||m.eff>100||m.oc< -80||m.startup<0)throw Error('기기 설정 오류');for(let r of m.records){checkType(r,example.machines[0].records[0]);if(r.sec<=r.base||r.base<0||r.oc< -80||Math.min(r.w,r.h,r.s)<1)throw Error('실측 값 오류')}}
 model=v;activeMachine=0;refresh()})});
on('csv',()=>{if(plan)save('\ufeff'+[['컴퓨터','GPU','엔진','시작','끝','장수','초/장','예상 초','샘플','설정'],...plan.filter(a=>a.num).map(a=>[a.m.name,a.m.gpu,model.project.engine,a.start,a.end,a.num,fmt(a.sec),fmt(a.t),model.project.policy==='best'?a.win.r.s:model.project.samples,model.project.policy==='best'?a.win.r.label:'목표 환산'])].map(a=>a.map(csv).join(',')).join('\r\n'),'삼D수_분배표.csv','text/csv')});refresh();setInterval(calculate,30000);

