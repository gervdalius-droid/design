// No fibreboard behind an oven, a microwave or a fridge (hdf_patches.py, c.cnc.hdfOpen): the back in pieces above and below the appliance, every other
// board and hole as without the option. usage: node test/engine/hdf_check.js scratch/engine/engine.js  (or whole pages: index.html, worxmax's builder/index.html)
const fs=require('fs');
function load(f){if(/\.js$/.test(f))return require(require('path').resolve(f));const h=fs.readFileSync(f,'utf8');const ib=h.indexOf('function buildCabinet'),ab=h.lastIndexOf('(function (root)',ib),eb=h.indexOf('DBEngine = ',ib),bb=h.indexOf('\n',h.indexOf('})(',eb));const m={exports:{}};global.window=global.window||{};(new Function('module','exports',h.slice(ab,bb+1)))(m,m.exports);return m.exports;}
const P=(p,a,b,c)=>{const q=p.place;return[0,1,2].map(i=>q.o[i]+a*q.u[i]+b*q.v[i]-c*q.n[i])};
const box=p=>{const m=[[1e9,-1e9],[1e9,-1e9],[1e9,-1e9]];for(const a of[0,p.L])for(const b of[0,p.W])for(const c of[0,p.T]){const v=P(p,a,b,c);for(let i=0;i<3;i++){m[i][0]=Math.min(m[i][0],v[i]);m[i][1]=Math.max(m[i][1],v[i])}}return m};
let bad=0;const ok=(c,m)=>{if(!c){bad++;console.log('  FAIL '+m)}};
for(const f of process.argv.slice(2)){const E=load(f);console.log('== '+f.split('/').slice(-3).join('/'));
 const S=(k,o)=>Object.assign(E.newSection?E.newSection(k):{kind:k},{fill:false},o);
 const cab=(o,cnc)=>Object.assign({id:'r',name:'R',type:'ŪKINĖ',W:600,H:2200,D:560,thick:18,cols:1,colW:[],legH:100,mat:{carc:'M',facade:'F'},edge:{carc:'E',facade:'E'},cnc:Object.assign({joinery:'confirmat',top:'full',topMount:'inside',bottom:'under',bottomZ:0,back:'top',backs:['hdf'],backMount:'top',legs:true,hinges:true,pins:'shelf',runnerMarks:true,rails:{front:'h',back:'h',bottom:false}},cnc)},o);
 const fr=S('doors',{height:1816,fridge:true,nDoors:2,doorSplit:'h'}),ov=S('oven',{height:595,shelves:1}),dr=S('drawers',{height:620,nDrawers:2}),up=S('doors',{fill:true,nDoors:1,shelves:3,shelfPos:[9,300,600],shelfFix:{0:'fix'}}),top=S('doors',{fill:true,nDoors:1,shelves:0});
 const cases={fridgeTop:cab({sections:[fr,top]}),fridgeFull:cab({sections:[Object.assign({},fr,{fill:true})]}),ovenTall:cab({sections:[dr,ov,up]}),ovenMicro:cab({sections:[dr,ov,S('oven',{height:380,shelves:1}),up]}),
  ovenBase:cab({type:'PASTATOMOS',H:780,D:555,sections:[S('drawers',{fill:true,nDrawers:1}),S('oven',{height:603,shelves:1})]},{top:'rails'}),
  twoCols:cab({W:1200,cols:2,colW:[600,600],sections:[Object.assign({},fr,{col:0}),Object.assign({},top,{col:0}),S('doors',{fill:true,nDoors:1,shelves:3,col:1})]},{backs:['hdf','hdf']}),rebate:cab({sections:[dr,ov,up]},{hdfMount:'in'}),
  plain:cab({sections:[S('doors',{fill:true,nDoors:1,shelves:3})]})};
 for(const n in cases){const off=E.buildCabinet(JSON.parse(JSON.stringify(cases[n])),0,'R');const c=JSON.parse(JSON.stringify(cases[n]));c.cnc.hdfOpen=true;const on=E.buildCabinet(c,0,'R');
  const H=on.panels.filter(p=>p.role==='PLAUSAS').map(p=>({n:p.key||p.name,b:box(p),L:p.L,W:p.W})),rest=r=>JSON.stringify(r.panels.filter(p=>p.role!=='PLAUSAS').map(p=>[p.name,p.L,p.W,p.holes,p.edges,p.grooves,p.place]));
  console.log('  '+n+': '+(H.map(h=>h.n+' '+h.L+'x'+h.W+' z '+h.b[2].join('–')+(n==='twoCols'?' x '+h.b[0].join('–'):'')).join(' | ')||'no HDF')+(on.hardware.some(h=>/plaušui/.test(h.item))?' +nails':'')+'  before: '+off.panels.filter(p=>p.role==='PLAUSAS').map(p=>p.L+'x'+p.W).join(' | '));
  if(n!=='rebate')ok(rest(on)===rest(off),n+': another board changed');ok(JSON.stringify(on.warnings)===JSON.stringify(off.warnings)||n==='rebate',n+' warnings '+on.warnings);if(n==='rebate')console.log('   ',on.warnings.filter(w=>/neįfrez/.test(w)).join());
  // nothing crosses a niche
  const cs=c.sections.filter(s=>s.kind==='oven'||s.fridge);H.forEach(h=>{let y={};c.sections.forEach(s=>{const k=s.col||0,nF=c.sections.filter(q=>(q.col||0)===k).reduce((a,q)=>a+(q.fill?0:q.height),0),hh=s.fill?c.H-nF:s.height,a=y[k]||0,b=a+hh;y[k]=b;if(!cs.includes(s))return;const inCol=c.cols===1||(k===0?h.b[0][0]<590:h.b[0][0]>590);if(inCol)ok(Math.min(b-20,h.b[2][1])-Math.max(a+20,h.b[2][0])<=5,n+': '+h.n+' behind the appliance')})});
 }}
console.log(bad?'hdf_check: '+bad+' FAILED':'hdf_check: ok');if(bad)process.exit(1);
