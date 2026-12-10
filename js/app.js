(function(){
var KEY='dap_planner_v1';
var DOW=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
var DAYS=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
var TEAMN=['Arjuna','Bima','Yudistira'];
var PAGE=96;
var PRESETS={Ringkas:['nama','ch','tgt'],Standar:['nama','ch','hari','tgt','act','ca'],'Top L3M':['nama','ch','l3o','l3q','tgt','act'],Lengkap:['nama','idc','ch','pk','tgt','tbl','l3o','act','gap','so']};
function $(s,e){return(e||document).querySelector(s)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function rp(n){return 'Rp'+Math.round(n||0).toLocaleString('id-ID')}
function jt(n){n=n||0;var a=Math.abs(n);return(n<0?'-':'')+(a>=1e9?(a/1e9).toFixed(2).replace('.',',')+' M':(a/1e6).toFixed(a>=1e8?0:1).replace('.',',')+' jt')}
function sum(a,f){var t=0;for(var i=0;i<a.length;i++)t+=f(a[i]);return t}
function norm(s){return String(s||'').trim().replace(/\s+/g,' ').toLowerCase()}
function short(s){return s.split(' ').slice(0,2).join(' ')}
function ini(s){return s.split(' ').slice(0,2).map(function(x){return x[0]}).join('')}
function pad(n){return(n<10?'0':'')+n}
function ymd(d){return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
function pd(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2])}
function addD(s,n){var d=pd(s);d.setDate(d.getDate()+n);return ymd(d)}
function dowOf(s){return DOW[pd(s).getDay()]}
function dim(per){var p=per.split('-');return new Date(+p[0],+p[1],0).getDate()}
function weekNo(s){var d=pd(s),f=new Date(d.getFullYear(),d.getMonth(),1).getDay();return Math.ceil((d.getDate()+f)/7)}
function nWeeks(per){var p=per.split('-'),f=new Date(+p[0],+p[1]-1,1).getDay();return Math.ceil((dim(per)+f)/7)}
function weekEnd(per,w){var p=per.split('-'),f=new Date(+p[0],+p[1]-1,1).getDay();return per+'-'+pad(Math.min(w*7-f,dim(per)))}
function status(a,b){var d=a-b,p=b?Math.abs(d)/b:(a?1:0);return p<=.05?{k:'ok',t:'Sesuai BE'}:(d<0?{k:'lo',t:'Kurang '+jt(-d)}:{k:'hi',t:'Lebih '+jt(d)})}

/* ---------- state ---------- */
function fresh(){return{ov:{},minOn:true,minMap:{},tabs:[],l3:{},man:{},rules:null,surplus:false,tmode:'week',wBasis:'tgt',formula:'share*wk',rankBy:'l3o',topN:'auto',pages:1,scaleBE:false,plan:null,stores:[],snaps:{},teams:{Arjuna:[],Bima:[],Yudistira:[]},off:{},cols:PRESETS.Standar.slice(),cfg:{},period:null,asof:null,file:null}}
function load(){try{var j=localStorage.getItem(KEY);if(j){var o=JSON.parse(j);var f=fresh();for(var k in f)if(o[k]===undefined)o[k]=f[k];if(o.off){for(var kk in o.off)o.man[kk]=0;delete o.off}return o}}catch(e){}return fresh()}
var save_t;function save(){clearTimeout(save_t);save_t=setTimeout(function(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Penyimpanan browser penuh, unduh backup dulu')}},200)}
var S=load();
var today=ymd(new Date());
var ui={catM:'o',catT:'sub',view:'home',sName:'',team:'Semua',pkf:'Semua',stf:'Semua',onlyOn:false,fold:{},date:today,q:'',chf:'Semua',sort:'rank',vq:'',monDate:null,monS:-1,monf:'Semua',tsales:0,drag:null,insAt:null,msg:null,upDate:ymd(new Date(Date.now()-864e5))};
function toast(m){ui.msg=m;var t=$('#toast');if(t){t.textContent=m;t.style.opacity=1;setTimeout(function(){t.style.opacity=0},3200)}}

/* ---------- parsing ---------- */
function findRow(rows,pred,max){for(var i=0;i<Math.min(rows.length,max||15);i++){if(pred(rows[i]||[]))return i}return -1}
function num(v){var n=Number(v);return isFinite(n)?n:0}
function parseDay(t){var u=String(t||'').toUpperCase().replace(/MINGGU\s*\d\s*&\s*\d/g,'');for(var i=0;i<DAYS.length;i++)if(u.indexOf(DAYS[i].toUpperCase())>-1)return DAYS[i];return ''}
function parsePk(t){var m=String(t||'').match(/(\d)\s*&\s*(\d)/);return m?m[1]+'&'+m[2]:'M'}
function teamOf(t){t=String(t||'').toUpperCase();return t.indexOf('BIMA')>-1?'Bima':t.indexOf('YUDISTIRA')>-1?'Yudistira':'Arjuna'}
function parseWorkbook(wb,dateStr){
  var out={warn:[],info:[]};var per=dateStr.slice(0,7);
  var shP=wb.Sheets['PLAN BE'],shT=wb.Sheets['TGT N ACT PER TOKO'];
  if(!shT){throw new Error('Sheet "TGT N ACT PER TOKO" tidak ditemukan')}
  var tr=XLSX.utils.sheet_to_json(shT,{header:1,raw:true,defval:null});
  var th=findRow(tr,function(r){return norm(r[0])==='salesman'&&norm(r[2]).indexOf('id')===0});
  if(th<0)throw new Error('Header sheet TGT N ACT PER TOKO (Salesman, JKS, ID Pelanggan...) tidak ketemu');
  var stores=[],seen={};
  for(var i=th+1;i<tr.length;i++){var r=tr[i];if(!r||!r[0]||!r[2]||/^contoh/i.test(String(r[0])))continue;var id=String(r[2]).trim();if(seen[id+'|'+r[0]])continue;seen[id+'|'+r[0]]=1;
    stores.push({s:String(r[0]).trim(),id:id,nama:String(r[3]||'').trim(),ch:String(r[4]||'').trim(),jks:String(r[1]||''),hari:parseDay(r[1]),pk:parsePk(r[1]),tgt:num(r[5]),act:num(r[6])})}
  if(!stores.length)throw new Error('Tidak ada baris toko terbaca');
  var plan=null;
  if(shP){
    var pr=XLSX.utils.sheet_to_json(shP,{header:1,raw:true,defval:null});
    var ph=findRow(pr,function(r){return norm(r[3])==='nama salesman'});
    if(ph>=0){var H=pr[ph],dc={},wc={},tot=-1;
      H.forEach(function(h,c){if(typeof h==='number'&&h>=1&&h<=31)dc[h]=c;var hs=norm(h);var m=hs.match(/^be week(\d)$/);if(m)wc[+m[1]]=c;if(hs==='total be')tot=c});
      plan={rows:{},type:{},bti:{},period:per};
      for(var j=ph+1;j<pr.length;j++){var q=pr[j];if(!q||!q[3])continue;var nm=String(q[3]).trim();if(/^total/i.test(nm)||/^total/i.test(String(q[0]||''))||/^contoh/i.test(nm))continue;
        var daily={};Object.keys(dc).forEach(function(d){daily[d]=num(q[dc[d]])});
        var wk={};Object.keys(wc).forEach(function(w){wk[w]=num(q[wc[w]])});
        plan.rows[nm]={daily:daily,wk:wk,bti:num(q[5]),tgtDaily:num(q[6]),total:tot>=0?num(q[tot]):sum(Object.keys(daily),function(d){return daily[d]})};plan.type[nm]=teamOf(q[1])}
    }else out.warn.push('Header sheet PLAN BE tidak ketemu (baris dengan "Nama Salesman")');
  }else out.warn.push('Sheet PLAN BE tidak ada, target BE tidak terbaca');
  if(plan){var pk={};Object.keys(plan.rows).forEach(function(n){pk[norm(n)]=n});
    var miss={};stores.forEach(function(x){var m=pk[norm(x.s)];if(m)x.s=m;else miss[x.s]=1});
    var ms=Object.keys(miss);if(ms.length)out.warn.push('Salesman di TGT N ACT tanpa baris PLAN BE: '+ms.join(', ')+' (BE dianggap 0)')}
  var nt=stores.filter(function(x){return !x.tgt}).length;if(nt)out.warn.push(nt+' toko targetnya 0 (ikut dihitung sebagai bobot 0)');
  var nh=stores.filter(function(x){return !x.hari}).length;if(nh)out.warn.push(nh+' toko hari kunjungannya tidak terbaca, tidak muncul di DAP harian');
  var L={},okS=[];
  [['OMSET PER SKU','o'],['QTY PER SKU','q']].forEach(function(z){var ws=wb.Sheets[z[0]];if(!ws){out.warn.push(wb.SheetNames.indexOf(z[0])>-1?'Sheet '+z[0]+' ada tapi tidak bisa dibaca browser (biasanya file Excel membengkak: 1 juta baris kosong ber-format). Di Excel hapus baris kosong di bawah data lalu simpan, ukuran file turun drastis. Qty L3M sementara kosong':'Sheet '+z[0]+' tidak ada ('+(z[1]==='o'?'omset':'qty')+' L3M/kategori kosong)');return}try{if(aggSku(ws,z[1],L))okS.push(z[0]);else out.warn.push('Header "szName" di '+z[0]+' tidak ketemu')}catch(e){out.warn.push(z[0]+': '+e.message)}});
  Object.keys(L).forEach(function(id){var e=L[id];[e.o,e.q].forEach(function(a){for(var i=0;i<3;i++)a[i]=Math.round(a[i]*10)/10});[e.c,e.p].forEach(function(m){Object.keys(m).forEach(function(k){m[k]=[Math.round(m[k][0]),Math.round(m[k][1]*10)/10]})})});
  out.l3=L;out.l3n=Object.keys(L).length;out.stores=stores;out.plan=plan;return out;
}
function trimRef(ws){var mr=0,mc=0;for(var k in ws){if(k[0]==='!')continue;var m=k.match(/^([A-Z]+)(\d+)$/);if(!m)continue;var r=+m[2];if(r>mr)mr=r;var c=XLSX.utils.decode_col(m[1]);if(c>mc)mc=c}ws['!ref']=mr?'A1:'+XLSX.utils.encode_cell({r:mr-1,c:mc}):'A1'}
function aggSku(ws,kind,L){
  trimRef(ws);var rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null});
  var hr=findRow(rows,function(r){return r.indexOf('szName')>-1},30);if(hr<0)return false;
  var H=rows[hr],bl=[];H.forEach(function(h,c){if(h==='szName')bl.push({c:c,rt:H[c+6]==='RATA2 PER BULAN'?c+6:-1})});
  for(var i=hr+1;i<rows.length;i++){var r=rows[i];if(!r)continue;
    for(var bi=0;bi<Math.min(3,bl.length);bi++){var b=bl[bi],id=r[b.c+1];if(!id||/^contoh/i.test(String(r[b.c]||'')))continue;id=String(id).trim();
      var v=num(r[b.c+5]),rt=b.rt>-1?num(r[b.rt]):0;if(!v&&!rt)continue;
      var e=L[id]||(L[id]={o:[0,0,0],q:[0,0,0],c:{},p:{}});var x=bi===1?(b.rt>-1?rt:v/3):v;e[kind][bi]+=x;
      if(bi===1){var sb=String(r[b.c+3]||'-'),pr=String(r[b.c+4]||'-'),ci=kind==='o'?0:1;(e.c[sb]=e.c[sb]||[0,0])[ci]+=x;(e.p[pr]=e.p[pr]||[0,0])[ci]+=x}}}
  return true;
}
function applyUpload(o,dateStr,fname){
  var per=dateStr.slice(0,7);
  if(S.period&&S.period!==per){S.snaps={};S.man={};S.cfg={};}
  S.period=per;S.stores=o.stores;if(o.plan)S.plan=o.plan;S.file=fname;if(o.l3n){S.l3=o.l3;cacheCats=null}
  var snap={};o.stores.forEach(function(x){if(x.act)snap[x.s+'|'+x.id]=x.act});S.snaps[dateStr]=snap;
  var ds=Object.keys(S.snaps).sort();S.asof=ds[ds.length-1];
  allSales().forEach(function(n){TEAMN.forEach(function(t){});var has=TEAMN.some(function(t){return S.teams[t].indexOf(n)>-1});if(!has){var t=(S.plan&&S.plan.type[n])||'Arjuna';S.teams[t].push(n)}});
  invalidate();save();
}
/* ---------- model ---------- */
var cacheSt=null,cacheCats=null;
function invalidate(){cacheSt=null}
function allSales(){var seen={},a=[];if(S.plan)Object.keys(S.plan.rows).forEach(function(n){if(!seen[n]){seen[n]=1;a.push(n)}});S.stores.forEach(function(x){if(!seen[x.s]){seen[x.s]=1;a.push(x.s)}});return a}
function salesList(){var a=[];TEAMN.forEach(function(t){S.teams[t].forEach(function(n){if(allSales().indexOf(n)>-1)a.push(n)})});allSales().forEach(function(n){if(a.indexOf(n)<0)a.push(n)});return a}
function storesOf(s){if(!cacheSt){cacheSt={};S.stores.forEach(function(x){(cacheSt[x.s]=cacheSt[x.s]||[]).push(x)})}return cacheSt[s]||[]}
function eligible(x,w){return x.pk==='M'||(x.pk==='1&3'&&(w===1||w===3))||(x.pk==='2&4'&&(w===2||w===4))}
function cfgOf(s){return S.cfg[s]||(S.cfg[s]={mode:'carry',into:null,man:{},act:{}})}
function snapDates(){return Object.keys(S.snaps).sort()}
function cumAt(s,date){var ds=snapDates().filter(function(d){return d<=date});if(!ds.length)return null;var m=S.snaps[ds[ds.length-1]],t=0;storesOf(s).forEach(function(x){t+=m[x.s+'|'+x.id]||0});return t}
function curWeek(){var d=(S.asof&&S.asof.slice(0,7)===S.period)?S.asof:(today.slice(0,7)===S.period?today:S.period+'-01');return weekNo(d)}
function beWeek(s,w){var r=S.plan&&S.plan.rows[s];if(!r)return 0;if(r.wk[w]!=null&&r.wk[w]>0)return r.wk[w];var t=0;for(var d=1;d<=dim(S.period);d++){if(weekNo(S.period+'-'+pad(d))===w)t+=r.daily[d]||0}return t}
function beDay(s,date){var o=S.ov['be|'+date+'|'+s];if(o!==undefined)return o;var r=S.plan&&S.plan.rows[s];if(!r||date.slice(0,7)!==S.plan.period)return 0;return r.daily[+date.slice(8,10)]||0}
function presetRules(kind,n){var r=[];if(kind==='next'){for(var f=1;f<n;f++)r.push({from:f,w:f+1,pct:100})}else if(kind==='spread'){for(var f2=1;f2<n;f2++){var c=n-f2;for(var w=f2+1;w<=n;w++)r.push({from:f2,w:w,pct:Math.round(1000/c)/10})}}return r}
function rulesFor(s){var c=S.cfg[s];if(c&&c.rules)return c.rules;if(!S.rules)S.rules=presetRules('next',nWeeks(S.period));return S.rules}
function weekPlan(s){
  var per=S.period,n=nWeeks(per),c=cfgOf(s),cw=curWeek(),base=[],act=[],auto=[],eff=[],note=[],inc=[],incTx=[],prevSum=0,rules=rulesFor(s);
  for(var w=1;w<=n;w++){base[w]=beWeek(s,w);
    var c1=cumAt(s,weekEnd(per,w)),c0=w>1?cumAt(s,weekEnd(per,w-1)):0,a=null;
    if(c1!=null)a=c1-(c0!=null?c0:prevSum);auto[w]=a;
    if(c.act[w]!=null&&c.act[w]!=='')a=c.act[w]*1e6;
    if(w>=cw&&!(c.act[w]!=null&&c.act[w]!==''))a=(w===cw&&c1!=null)?a:null;
    act[w]=a;prevSum+=(a||0);inc[w]=0;incTx[w]=[]}
  for(var k=1;k<=n;k++){
    eff[k]=base[k]+inc[k];note[k]=inc[k]?'BE + limpahan '+jt(inc[k])+' ('+incTx[k].join(', ')+')':'Sesuai BE';
    if(c.man[k]){eff[k]=c.man[k]*1e6;note[k]='Manual'}
    if(k<cw){var g=eff[k]-(act[k]||0);if(g<0&&!S.surplus)g=0;
      if(g!==0)rules.forEach(function(r){if(+r.from===k&&r.w>k&&r.w<=n){var add=g*(+r.pct||0)/100;inc[r.w]+=add;incTx[r.w].push('W'+k+' '+jt(add))}})}}
  return{n:n,base:base,act:act,auto:auto,eff:eff,note:note,cw:cw,totalEff:sum(eff.slice(1),function(x){return x}),totalBE:sum(base.slice(1),function(x){return x})}
}
function countVisits(x,from,per){var n=0,m=dim(per);for(var d=1;d<=m;d++){var ds=per+'-'+pad(d);if(ds<from)continue;if(dowOf(ds)===x.hari&&eligible(x,weekNo(ds)))n++}return n}
var ROWS=30;
function topNum(){var v=S.topN;if(v==='auto')return S.pages*ROWS;if(v==='all'||!v)return Infinity;return +v}
var FALLOW=['tgt','act','gap','l3','q3','left','visits','wk','share','be','n','w','min','max','round','abs','floor','ceil','sqrt'],fcache={};
function compileF(src){if(fcache[src])return fcache[src];var f=null,err='';try{if(!/^[\w\s+\-*\/%().,<>=!?:&|]+$/.test(src))throw new Error('ada karakter yang tidak diizinkan');(src.match(/[A-Za-z_]\w*/g)||[]).forEach(function(i){if(FALLOW.indexOf(i)<0)throw new Error('variabel "'+i+'" tidak dikenal');});f=new Function('v','min','max','round','abs','floor','ceil','sqrt','with(v){return ('+src+')}')}catch(e){err=e.message}return fcache[src]={f:f,err:err}}
function ovv(k,d){var v=S.ov[k];return v!==undefined?v:d}
function l3of(x){var e=S.l3&&S.l3[x.id],i=x.id;return{o:ovv('l3o|'+i,e?e.o[1]:0),q:ovv('l3q|'+i,e?e.q[1]:0),o0:e?e.o[0]:0,o2:ovv('lmo|'+i,e?e.o[2]:0),q2:ovv('lmq|'+i,e?e.q[2]:0)}}
function ensureMin(){var ch={};S.stores.forEach(function(x){if(x.ch)ch[x.ch]=1});Object.keys(ch).forEach(function(c){if(S.minMap[c]===undefined)S.minMap[c]=/RETAIL/i.test(c)?200000:(/WHOLESALER|WS|GROSIR/i.test(c)?100000:0)});return Object.keys(ch).sort()}
function parseNum(t){t=String(t).toLowerCase().replace(/rp|\s/g,'');if(t==='')return null;var m=1;if(/jt$|juta$/.test(t)){m=1e6;t=t.replace(/jt$|juta$/,'')}else if(/k$/.test(t)){m=1e3;t=t.replace(/k$/,'')}
  if(t.indexOf(',')>-1&&t.indexOf('.')>-1)t=t.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');else t=t.replace(',','.');var v=parseFloat(t);return isFinite(v)?v*m:NaN}
function wt(x){var b=S.wBasis||'tgt';if(b==='equal')return 1;if(b==='l3o')return l3of(x).o;if(b==='act')return x.act;return x.tgt}
function dapList(s,date,allDays){
  var per=date.slice(0,7);if(per!==S.period)return[];
  var w=weekNo(date),dn=dowOf(date),wp=weekPlan(s),tm=S.tmode||'week',be=beDay(s,date);
  function X(x){return Object.assign({},x,{tgt:ovv('tgt|'+x.id,x.tgt),act:ovv('act|'+x.id,x.act)})}
  var vis=storesOf(s).filter(function(x){return eligible(x,w)}).map(X),sW=sum(vis,wt);var eq=false;if(!sW){sW=vis.length;eq=true}
  var eff=wp.eff[w]||0,fn=null;
  var today=(allDays?storesOf(s):storesOf(s).filter(function(x){return x.hari===dn&&eligible(x,w)})).map(X);
  if(tm==='custom')fn=compileF(S.formula||'');
  var list=today.map(function(x){
    var t=0,l=l3of(x);
    if(tm==='gap')t=Math.max(0,x.tgt-x.act)/Math.max(1,countVisits(x,date,per));
    else if(tm==='sheet')t=x.tgt/Math.max(1,countVisits(x,per+'-01',per));
    else if(tm==='custom'){if(fn&&fn.f){try{var v=fn.f({tgt:x.tgt,act:x.act,gap:Math.max(0,x.tgt-x.act),l3:l.o,q3:l.q,left:Math.max(1,countVisits(x,date,per)),visits:Math.max(1,countVisits(x,per+'-01',per)),wk:eff,share:(eq?1:wt(x))/sW,be:be,n:today.length,w:w},Math.min,Math.max,Math.round,Math.abs,Math.floor,Math.ceil,Math.sqrt);t=isFinite(v)?v:0}catch(e){t=0}}}
    else t=(eq?1:wt(x))/sW*eff;
    return{x:x,t:t,t0:t,rv:0,fl:S.minOn?(+S.minMap[x.ch]||0):0}});
  var rb=S.rankBy||'l3o';
  list.forEach(function(o){var x=o.x;o.rv=rb==='l3o'?l3of(x).o:rb==='l3q'?l3of(x).q:rb==='tgt'?o.t0:rb==='act'?x.act:rb==='gap'?x.tgt-x.act:x.tgt});
  var order=list.slice().sort(function(a,b){return b.rv-a.rv}),N=topNum();order.forEach(function(o,i){o.rank=i});
  list.forEach(function(o){var k=date+'|'+o.x.s+'|'+o.x.id;o.auto=o.rank<N;o.on=S.man[k]!==undefined?!!S.man[k]:o.auto;var ov=S.ov['dt|'+date+'|'+o.x.s+'|'+o.x.id];o.ed=ov!==undefined;o.ev=ov});
  var act=list.filter(function(o){return o.on&&!o.ed});
  if(S.scaleBE&&be>0){
    var rem=be-sum(list.filter(function(o){return o.on&&o.ed}),function(o){return o.ev}),pinned={};
    for(var it=0;it<8;it++){var free=act.filter(function(o){return !pinned[o.x.id]}),sf=sum(free,function(o){return o.t0}),pin=sum(act.filter(function(o){return pinned[o.x.id]}),function(o){return o.fl}),f=sf>0?Math.max(0,rem-pin)/sf:0,ch=false;
      free.forEach(function(o){if(o.t0*f<o.fl){pinned[o.x.id]=1;ch=true}});
      if(!ch){free.forEach(function(o){o.t=o.t0*f});break}}
    act.forEach(function(o){if(pinned[o.x.id])o.t=o.fl})
  }else act.forEach(function(o){o.t=Math.max(o.t0,o.fl)});
  list.forEach(function(o){if(o.ed)o.t=o.ev;else if(!o.on)o.t=Math.max(o.t0,o.fl)});
  return list;
}
function soOf(x,date){var ds=snapDates(),i=ds.indexOf(date);if(i<1)return null;var a=S.snaps[date][x.s+'|'+x.id]||0,b=S.snaps[ds[i-1]][x.s+'|'+x.id]||0;return a-b}
function dayTot(date){var dap=0,be=0,n=0;salesList().forEach(function(s){var l=dapList(s,date).filter(function(o){return o.on});dap+=sum(l,function(o){return o.t});n+=l.length;be+=beDay(s,date)});return{dap:dap,be:be,n:n}}

/* ---------- variabel kertas ---------- */
function nfmt(v){return String(Math.round(v*10)/10)}
function gv(o,k,d){var v=S.ov[k+'|'+o.x.id];return v!==undefined?v:d}
var VARS=[
{id:'nama',l:'Nama toko',g:'Toko',w:16,k:'t',v:function(o){return o.x.nama}},
{id:'idc',l:'ID pelanggan',g:'Toko',w:16,k:'t',v:function(o){return o.x.id}},
{id:'ch',l:'Channel',g:'Toko',w:12,k:'t',v:function(o){return o.x.ch}},
{id:'hari',l:'Hari kunjungan',g:'Toko',w:9,k:'t',v:function(o){return o.x.hari}},
{id:'pk',l:'Pekan',g:'Toko',w:8,k:'t',v:function(o){return o.x.pk==='M'?'Mingguan':o.x.pk}},
{id:'rank',l:'Peringkat hari ini',g:'Toko',w:6,k:'k',v:function(o){return o.rank+1}},
{id:'tgt',l:'Target DAP',g:'Target',w:11,k:'r',v:function(o){return o.t}},
{id:'tbl',l:'Target bulan',g:'Target',w:11,k:'r',v:function(o){return o.x.tgt}},
{id:'gap',l:'GAP bulan',g:'Target',w:11,k:'r',v:function(o){return gv(o,'gap',Math.max(0,o.x.tgt-o.x.act))}},
{id:'act',l:'Actual MTD',g:'Omset',w:11,k:'r',v:function(o){return o.x.act}},
{id:'l3o',l:'Omset L3M /bln',g:'Omset',w:11,k:'r',v:function(o){return l3of(o.x).o}},
{id:'l3q',l:'Qty L3M /bln (ctn)',g:'Omset',w:9,k:'q',v:function(o){return l3of(o.x).q}},
{id:'lmo',l:'Omset bulan lalu',g:'Omset',w:11,k:'r',v:function(o){return l3of(o.x).o2}},
{id:'lmq',l:'Qty bulan lalu (ctn)',g:'Omset',w:9,k:'q',v:function(o){return l3of(o.x).q2}},
{id:'so',l:'SO upload terakhir',g:'Omset',w:11,k:'r',v:function(o){var d=soOf(o.x,S.asof);return gv(o,'so',d==null?0:d)}},
{id:'ca',l:'Status omset',g:'Status',w:9,k:'t',v:function(o){return o.x.act>0?(o.x.tgt&&o.x.act>=o.x.tgt?'Capai':'Ada omset'):'Belum'}}];
var VBY={};VARS.forEach(function(v){VBY[v.id]=v});
function varOf(id){if(VBY[id])return VBY[id];var p=id.split('|');if(p[0]==='c'){var m=p[1],t=p[2],nm=p.slice(3).join('|'),idx=m==='o'?0:1;return{id:id,l:(m==='o'?'Omset L3M ':'Qty L3M ')+nm,g:'Kategori',w:11,k:m==='o'?'r':'q',v:function(o){var e=S.l3&&S.l3[o.x.id],c=e&&(t==='sub'?e.c:e.p)[nm];return gv(o,id,c?c[idx]:0)}}}return{id:id,l:id,g:'',w:8,k:'t',v:function(){return''}}}
function cellTxt(vr,o){var v=vr.v(o);return vr.k==='r'?rp(v):vr.k==='q'?nfmt(v):vr.k==='k'?'#'+v:String(v==null?'':v)}
function edKey(vr,o,date){if(vr.k==='r'||vr.k==='q'){if(vr.id==='tgt')return 'dt|'+date+'|'+o.x.s+'|'+o.x.id;if(vr.id==='tbl')return 'tgt|'+o.x.id;if(vr.id==='act')return 'act|'+o.x.id;return vr.id+'|'+o.x.id}return null}
function cellHtml(vr,o,date){var ek=edKey(vr,o,date),txt=esc(cellTxt(vr,o));if(!ek)return'<td'+(vr.k==='k'?' class="r num"':'')+'>'+txt+'</td>';var ed=S.ov[ek]!==undefined;return'<td class="r num edc'+(ed?' edited':'')+'" data-ek="'+esc(ek)+'" data-ev="'+(vr.v(o)||0)+'" title="Klik untuk edit manual'+(ed?' (sudah diedit, kosongkan untuk reset)':'')+'">'+txt+'</td>'}
function mv(o,by){return by==='l3o'?l3of(o.x).o:by==='l3q'?l3of(o.x).q:by==='lmo'?l3of(o.x).o2:by==='tgt'?o.t:by==='tbl'?o.x.tgt:by==='act'?o.x.act:by==='gap'?gv(o,'gap',Math.max(0,o.x.tgt-o.x.act)):0}
function catList(t,m){if(!cacheCats){cacheCats={sub:{},prin:{}};Object.keys(S.l3||{}).forEach(function(id){var e=S.l3[id];[['sub',e.c],['prin',e.p]].forEach(function(z){Object.keys(z[1]).forEach(function(k){var a=cacheCats[z[0]][k]||(cacheCats[z[0]][k]=[0,0]);a[0]+=z[1][k][0];a[1]+=z[1][k][1]})})})}
  var mi=m==='o'?0:1,o=cacheCats[t];return Object.keys(o).sort(function(a,b){return o[b][mi]-o[a][mi]})}

/* ---------- layout ---------- */
var VIEWS=[['home','Beranda'],['susun','Susun DAP'],['monitor','DAP vs SO'],['target','Target & BE'],['tim','Tim'],['upload','Upload']];
function renderTop(){$('#top').innerHTML='<div class="card brand"><div class="logo">D</div><b>DAP Planner</b></div><nav class="card nav" aria-label="Menu">'+VIEWS.map(function(v){return'<button class="pill'+(ui.view===v[0]?' on':'')+'" data-v="'+v[0]+'">'+v[1]+'</button>'}).join('')+'</nav><div class="card who"><div class="av">RM</div><div><b>Rincha</b><div class="sub" style="color:#0b3d35">SP Kebayoran'+(S.asof?' · data '+S.asof.slice(8)+'/'+S.asof.slice(5,7):'')+'</div></div></div>'}
function go(v){ui.view=v;renderTop();renderMain();window.scrollTo(0,0)}
function empty(t){return'<div class="card c-ye empty"><h1>'+t+'</h1><div class="sub" style="color:#4b3a00;margin:6px 0 14px">Upload Excel_Template_for_DAP.xlsx dulu supaya halaman ini terisi.</div><div class="row" style="justify-content:center"><button class="btn" data-v="upload">Ke halaman Upload</button><button class="btn w" data-tpl="all">Unduh template Excel</button></div></div>'}
function renderMain(){
  var v=ui.view,h;
  if(v==='upload')h=upload();else if(!S.stores.length)h=empty('Belum ada data');
  else h=v==='home'?home():v==='susun'?susun():v==='monitor'?monitor():v==='target'?target():tim();
  $('#main').innerHTML='<div class="view">'+h+'</div>';
  if(S.stores.length){if(v==='susun')renderTable();if(v==='monitor')renderMonList()}
  bindMain();
}
function dateBar(){return'<label class="fld">Tanggal DAP<input type="date" class="inp" id="dd" value="'+ui.date+'"></label>'}
function warnPeriod(date){return date.slice(0,7)!==S.period?'<div class="wn">Data yang di-upload periode '+S.period+'. Pilih tanggal di bulan itu.</div>':''}
/* ---- beranda ---- */
function home(){
  var d=ui.date,t=dayTot(d),be=t.be,s=status(t.dap,be),pc=be?Math.min(100,Math.round(t.dap/be*100)):0;
  var mtd=sum(S.stores,function(x){return x.act}),tb=S.plan?sum(Object.keys(S.plan.rows),function(n){return S.plan.rows[n].total}):0,bti=S.plan?sum(Object.keys(S.plan.rows),function(n){return S.plan.rows[n].bti}):0;
  var rows=salesList().map(function(n){var l=dapList(n,d).filter(function(o){return o.on}),a=sum(l,function(o){return o.t}),b=beDay(n,d),z=status(a,b);return'<tr><td><b>'+esc(short(n))+'</b></td><td class="r num">'+l.length+'</td><td class="r num">'+jt(a)+'</td><td class="r num">'+jt(b)+'</td><td><span class="tag '+z.k+'">'+(b||a?z.t:'Libur')+'</span></td></tr>'}).join('');
  return'<div class="stag"><div class="card c-pk" style="margin-bottom:16px;display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="flex:1;min-width:240px"><h1>DAP '+dowOf(d)+', '+d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4)+'</h1><div class="sub">'+salesList().length+' salesman · '+t.n+' toko dijadwalkan · file: '+esc(S.file||'-')+'</div></div>'+dateBar()+'<button class="btn or" data-v="susun">Susun DAP</button></div>'+warnPeriod(d)+
  '<div class="g g4" style="margin:16px 0"><div class="card c-or lift kpi"><small>Total target DAP</small><div class="big">'+jt(t.dap)+'</div><div class="sub">'+t.n+' toko</div></div><div class="card c-ye lift kpi"><small>PLAN BE hari ini</small><div class="big">'+jt(be)+'</div><div class="sub">semua salesman</div></div><div class="card c-te lift kpi"><small>DAP vs BE</small><div class="big">'+(t.dap-be>=0?'+':'')+jt(t.dap-be)+'</div><div class="sub">'+s.t+'</div></div><div class="card c-bl lift kpi"><small>Actual MTD</small><div class="big">'+jt(mtd)+'</div><div class="sub">BTI '+jt(bti)+' · BE '+jt(tb)+'</div></div></div>'+
  '<div class="card"><div class="row"><h2>DAP vs PLAN BE per salesman</h2><span class="sp"></span><span class="tag '+s.k+'">'+s.t+'</span></div><div class="bar" style="margin:12px 0"><i class="'+s.k+'" style="width:'+pc+'%"></i></div><div class="tw"><table><thead><tr><th>Salesman</th><th class="r">Toko</th><th class="r">DAP</th><th class="r">BE</th><th>Status</th></tr></thead><tbody>'+rows+'</tbody></table></div></div></div>';
}
/* ---- susun ---- */
function teamOfS(n){for(var i=0;i<TEAMN.length;i++)if(S.teams[TEAMN[i]].indexOf(n)>-1)return TEAMN[i];return ''}
function visSales(){var sl=salesList();if(ui.team!=='Semua')sl=sl.filter(function(n){return teamOfS(n)===ui.team});if(ui.sName&&sl.indexOf(ui.sName)>-1)return[ui.sName];return sl}
function sel(id,opts,v){return'<select class="sel" id="'+id+'">'+opts.map(function(o){return'<option value="'+o[0]+'"'+(String(o[0])===String(v)?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'}
function poolHtml(){
  var q=ui.vq.toLowerCase();
  var h=['Toko','Target','Omset','Status'].map(function(g){var vs=VARS.filter(function(v){return v.g===g&&(!q||v.l.toLowerCase().indexOf(q)>-1)});if(!vs.length)return'';return'<div style="margin-bottom:10px"><div class="sub" style="font-weight:800;text-transform:uppercase;letter-spacing:.05em">'+g+'</div><div class="g-t">'+vs.map(function(v){var u=S.cols.indexOf(v.id)>-1;return'<span class="chip'+(u?' used':'')+'" draggable="true" data-pool="'+v.id+'" title="Tarik ke kertas atau klik">'+(u?'✓ ':'+ ')+v.l+'</span>'}).join('')+'</div></div>'}).join('');
  var cats=catList(ui.catT,ui.catM).filter(function(n){return !q||n.toLowerCase().indexOf(q)>-1}).slice(0,q?40:14);
  h+='<div style="margin-bottom:10px"><div class="sub" style="font-weight:800;text-transform:uppercase;letter-spacing:.05em">Per kategori (L3M /bln)</div><div class="row" style="margin:6px 0">'+sel('catM',[['o','Omset'],['q','Qty (ctn)']],ui.catM)+sel('catT',[['sub','SubBrand'],['prin','Principal']],ui.catT)+'</div>'+
   (cats.length?'<div class="g-t">'+cats.map(function(n){var id='c|'+ui.catM+'|'+ui.catT+'|'+n,u=S.cols.indexOf(id)>-1;return'<span class="chip'+(u?' used':'')+'" draggable="true" data-pool="'+esc(id)+'" title="Tarik ke kertas atau klik">'+(u?'✓ ':'+ ')+esc(n)+'</span>'}).join('')+'</div>':'<div class="sub">Belum ada data kategori. Upload Excel dengan sheet OMSET PER SKU / QTY PER SKU.</div>')+'</div>';
  return h;
}
function minCard(){var chs=ensureMin();
  return'<div class="card noprint" style="margin-bottom:16px"><div class="row"><h2>Minimum produktivitas</h2><span class="sub">Target 1 kunjungan tidak lebih kecil dari angka ini (per channel)</span><span class="sp"></span><label class="row" style="gap:6px;font-weight:700"><button class="sw'+(S.minOn?' on':'')+'" id="minon" aria-label="Aktifkan minimum produktivitas"></button>Aktif</label></div><div class="row" style="margin-top:10px">'+chs.map(function(c){return'<label class="fld">'+esc(c)+'<input class="inp" data-min="'+esc(c)+'" value="'+Math.round(S.minMap[c]||0).toLocaleString('id-ID')+'" inputmode="numeric" style="width:130px;text-align:right" aria-label="Minimum '+esc(c)+'"></label>'}).join('')+'</div></div>'}
var TABPRE={top10:{title:'Top 10 toko (omset L3M)',scope:'day',by:'l3o',dir:'desc',n:10,stf:'Semua',cols:'Top L3M'},topq:{title:'Top 10 toko (qty L3M)',scope:'day',by:'l3q',dir:'desc',n:10,stf:'Semua',cols:'Top L3M'},belum:{title:'Toko belum omset bulan ini',scope:'all',by:'l3o',dir:'desc',n:15,stf:'Belum',cols:'Top L3M'},gap:{title:'GAP terbesar 10',scope:'day',by:'gap',dir:'desc',n:10,stf:'Semua',cols:'Lengkap'},blank:{title:'Tabel baru',scope:'day',by:'l3o',dir:'desc',n:10,stf:'Semua',cols:'paper'}};
function tabsCard(){
  var rows=S.tabs.map(function(t){function o(f,opts){return'<select class="sel" data-tf="'+t.id+'|'+f+'">'+opts.map(function(x){return'<option value="'+x[0]+'"'+(String(x[0])===String(t[f])?' selected':'')+'>'+x[1]+'</option>'}).join('')+'</select>'}
    return'<div class="row" style="margin-top:10px;padding-top:10px;border-top:2px dashed #cdbcc6"><input class="inp" data-tf="'+t.id+'|title" value="'+esc(t.title)+'" style="min-width:200px" aria-label="Judul tabel">'+o('scope',[['day','JKS hari itu'],['all','Semua toko salesman']])+o('by',[['l3o','Omset L3M'],['l3q','Qty L3M'],['lmo','Omset bulan lalu'],['tgt','Target DAP'],['tbl','Target bulan'],['act','Actual MTD'],['gap','GAP bulan']])+o('dir',[['desc','Terbesar'],['asc','Terkecil']])+o('n',[5,10,15,20,25,30,50].map(function(n){return[n,'Top '+n]}))+o('stf',[['Semua','Semua status'],['Belum','Belum omset'],['Ada','Ada omset'],['Capai','Capai target']])+o('cols',[['paper','Kolom kertas'],['Ringkas','Ringkas'],['Standar','Standar'],['Top L3M','Top L3M'],['Lengkap','Lengkap']])+'<button class="pill sm" data-tabdel="'+t.id+'">Hapus</button></div>'}).join('');
  return'<div class="card noprint" style="margin-bottom:16px"><div class="row"><h2>Tabel tambahan</h2><span class="sub">Tampil di bawah tabel DAP tiap salesman, ikut ter-export</span></div><div class="row" style="margin-top:10px"><span class="sub">Tambah:</span><button class="pill sm" data-tabadd="top10">Top 10 omset L3M</button><button class="pill sm" data-tabadd="topq">Top 10 qty L3M</button><button class="pill sm" data-tabadd="belum">Belum omset</button><button class="pill sm" data-tabadd="gap">GAP terbesar</button><button class="pill sm" data-tabadd="blank">+ Tabel kosong</button></div>'+(rows||'<div class="sub" style="margin-top:8px">Belum ada tabel tambahan.</div>')+'</div>'}
function susun(){
  var used=sum(S.cols,function(c){return varOf(c).w}),fit=Math.round(used/PAGE*100),fk=fit<=100?(fit>85?'lo':'ok'):'no';
  var sl=salesList().filter(function(n){return ui.team==='Semua'||teamOfS(n)===ui.team});
  var tabs='<button class="pill sm'+(!ui.sName?' on':'')+'" data-sn="">Semua</button>'+sl.map(function(x){return'<button class="pill sm'+(x===ui.sName?' on':'')+'" data-sn="'+esc(x)+'">'+esc(short(x))+'</button>'}).join('');
  var teams=['Semua'].concat(TEAMN).map(function(t){return'<button class="pill sm'+(t===ui.team?' on':'')+'" data-team="'+t+'">'+(t==='Semua'?'Semua tim':t)+'</button>'}).join('');
  var days=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'].map(function(dn){var dt=weekDates(ui.date)[DAYS.indexOf(dn)];return'<button class="pill sm'+(dowOf(ui.date)===dn?' on':'')+'" data-dt="'+dt+'">'+dn.slice(0,3)+' '+dt.slice(8)+'</button>'}).join('');
  var fx=compileF(S.formula||''),tm=S.tmode||'week';
  var rumus=sel('tmode',[['week','Target mingguan (limpahan GAP di menu Target & BE)'],['gap','GAP ÷ sisa kunjungan'],['sheet','Target bulan ÷ jumlah kunjungan'],['custom','Rumus sendiri']],tm);
  if(tm==='week')rumus+='<span class="sub">Bobot toko:</span>'+sel('wbasis',[['tgt','Target bulan'],['l3o','Omset L3M'],['act','Actual MTD'],['equal','Sama rata']],S.wBasis);
  var custom=tm==='custom'?'<div class="row" style="margin-top:10px"><b>Rumus</b><input class="inp" id="fml" value="'+esc(S.formula||'')+'" style="flex:1;min-width:260px" aria-label="Rumus target toko"><span class="sub">hasil = target 1 kunjungan (Rp)</span></div><div class="row" style="margin-top:8px">'+['share*wk','gap/left','tgt/visits','max(gap/left, tgt/visits)','0.5*share*wk+0.5*gap/left','l3*0.3'].map(function(x){return'<button class="pill sm" data-fx="'+esc(x)+'">'+esc(x)+'</button>'}).join('')+'</div><div class="sub" style="margin-top:8px">Variabel: <b>tgt</b> target bulan · <b>act</b> actual MTD · <b>gap</b> GAP bulan · <b>l3</b> omset L3M/bln · <b>q3</b> qty L3M/bln · <b>left</b> sisa kunjungan bulan ini · <b>visits</b> total kunjungan bulan · <b>wk</b> target minggu salesman · <b>share</b> bobot toko (0–1) · <b>be</b> BE harian · <b>n</b> jumlah toko hari ini · <b>w</b> minggu ke. Fungsi: min, max, round, abs, floor, ceil, sqrt.</div>'+(fx.err?'<div class="wn">Rumus belum valid: '+esc(fx.err)+'</div>':''):'';
  return'<div class="stag"><div class="row noprint" style="margin-bottom:14px"><div><h1>Susun DAP</h1><div class="sub">Semua salesman berderet. Tarik variabel ke kertas, atur top toko JKS hari itu, lalu pilih toko yang masuk DAP.</div></div></div>'+
  '<div class="card noprint" style="margin-bottom:16px"><div class="row"><b>Tim</b>'+teams+'</div><div class="row" style="margin-top:10px"><b>Salesman</b>'+tabs+'</div><div class="row" style="margin-top:10px">'+dateBar()+'<b>Hari</b>'+days+'<span class="sub">Minggu ke-'+weekNo(ui.date)+'</span></div>'+
  '<div class="row" style="margin-top:10px"><b>Rumus target toko</b>'+rumus+'</div>'+custom+warnPeriod(ui.date)+'</div><div id="cmp" style="margin-bottom:16px"></div>'+
  '<div class="cols" style="margin-bottom:16px"><div class="card c-ye"><h2>Variabel</h2><input class="inp" id="vq" placeholder="Cari variabel atau kategori" value="'+esc(ui.vq)+'" style="width:100%;margin:10px 0" aria-label="Cari variabel"><div id="pool">'+poolHtml()+'</div></div>'+
  '<div class="card"><div class="row"><h2>Kertas DAP</h2><span class="sp"></span>'+Object.keys(PRESETS).map(function(p){return'<button class="pill sm" data-p="'+p+'">'+p+'</button>'}).join('')+'</div><div class="fit" style="margin:10px 0"><span class="sub" style="white-space:nowrap">Lebar kolom vs A4</span><div class="bar sp"><i class="'+fk+'" style="width:'+Math.min(100,fit)+'%"></i></div><span class="tag '+fk+'">'+fit+'%'+(fit>100?' · terlalu lebar':'')+'</span></div><div class="paper" id="paper">'+(S.cols.length?S.cols.map(function(c,i){return'<span class="chip" draggable="true" data-col="'+i+'">'+(i+1)+'. '+esc(varOf(c).l)+'<button class="x" data-rm="'+i+'" aria-label="Hapus kolom">×</button></span>'}).join(''):'<span class="sub" style="align-self:center">Tarik variabel ke sini</span>')+'</div><div class="sub" style="margin-top:8px">Tarik chip untuk ubah urutan. Tarik keluar ke panel Variabel atau klik × untuk menghapus.</div></div></div>'+
  '<div class="card noprint" style="margin-bottom:16px"><div class="row"><h2>Top toko JKS hari itu</h2><span class="sub">Toko di luar top tidak masuk DAP otomatis (bisa dimasukkan manual)</span></div><div class="row" style="margin-top:10px"><span class="sub">Halaman</span>'+sel('pages',[[1,'1 halaman'],[2,'2 halaman']],S.pages)+'<span class="sub">Top</span>'+sel('topn',[['auto','Otomatis ('+(S.pages*ROWS)+' toko)'],['all','Semua toko'],[10,'10'],[15,'15'],[20,'20'],[25,'25'],[30,'30'],[40,'40'],[50,'50'],[60,'60']],S.topN)+'<span class="sub">berdasarkan</span>'+sel('rankby',[['l3o','Omset L3M'],['l3q','Qty L3M'],['tgt','Target DAP'],['act','Actual MTD'],['gap','GAP bulan'],['tbl','Target bulan']],S.rankBy)+
  '<label class="row" style="gap:6px;font-weight:700"><button class="sw'+(S.scaleBE?' on':'')+'" id="scale" aria-label="Skala ke BE harian"></button>Skala target ke BE harian</label></div></div>'+
  minCard()+tabsCard()+'<div class="card noprint" style="margin-bottom:16px"><div class="row"><h2>Filter toko</h2><span class="sp"></span><input class="inp" id="q" placeholder="Cari toko" value="'+esc(ui.q)+'" aria-label="Cari toko"><select class="sel" id="chf"><option>Semua</option></select>'+
  sel('pkf',[['Semua','Semua pekan'],['M','Mingguan'],['1&3','Pekan 1&3'],['2&4','Pekan 2&4']],ui.pkf)+sel('stf',[['Semua','Semua status omset'],['Belum','Belum omset'],['Ada','Ada omset'],['Capai','Capai target bulan']],ui.stf)+sel('sort',[['rank','Urut: peringkat top'],['tgt','Urut: target DAP'],['nama','Urut: nama'],['act','Urut: actual'],['gap','Urut: GAP']],ui.sort)+
  '<label class="row" style="gap:6px;font-weight:700"><button class="sw'+(ui.onlyOn?' on':'')+'" id="onlyon" aria-label="Sembunyikan toko yang tidak masuk DAP"></button>Hanya yang masuk</label><button class="btn" id="prn">Cetak / PDF</button><button class="btn or" id="xls">Export Excel</button><button class="btn w" data-resetov="1">Reset edit ('+Object.keys(S.ov).length+')</button></div></div>'+
  '<div id="tbl"></div></div>';
}
function cmpBlock(){
  var d=ui.date,vs=visSales(),a=0,b=0,n=0;vs.forEach(function(s){var l=dapList(s,d).filter(function(o){return o.on});a+=sum(l,function(o){return o.t});n+=l.length;b+=beDay(s,d)});
  var tot=dayTot(d),z=status(a,b),tz=status(tot.dap,tot.be);
  function bx(t,a,b,z,c,x){return'<div class="card '+c+'"><div class="row"><b>'+t+'</b><span class="sp"></span><span class="tag '+z.k+'">'+z.t+'</span></div><div class="row" style="margin-top:6px"><div class="big">'+jt(a)+'</div><span class="sub">dari BE '+jt(b)+x+'</span></div><div class="bar" style="margin-top:8px"><i class="'+z.k+'" style="width:'+(b?Math.min(100,Math.round(a/b*100)):0)+'%"></i></div></div>'}
  var lbl=ui.sName?esc(short(ui.sName)):(ui.team==='Semua'?'Tampil di layar':'Tim '+ui.team);
  return'<div class="g g2">'+bx(lbl+' · '+dowOf(d),a,b,z,'c-pk',' · '+n+' toko')+bx('Semua salesman · '+dowOf(d),tot.dap,tot.be,tz,'',' · '+tot.n+' toko')+'</div>';
}
function passF(o){var q=ui.q.toLowerCase(),x=o.x;
  if(ui.chf!=='Semua'&&x.ch!==ui.chf)return false;if(q&&x.nama.toLowerCase().indexOf(q)<0&&x.id.toLowerCase().indexOf(q)<0)return false;
  if(ui.pkf!=='Semua'&&x.pk!==ui.pkf)return false;
  if(ui.stf==='Belum'&&x.act>0)return false;if(ui.stf==='Ada'&&!(x.act>0))return false;if(ui.stf==='Capai'&&!(x.tgt&&x.act>=x.tgt))return false;
  if(ui.onlyOn&&!o.on)return false;return true}
function mainRows(s,d){var all=dapList(s,d),list=all.filter(passF);
  list.sort(function(a,b){return ui.sort==='rank'?a.rank-b.rank:ui.sort==='nama'?a.x.nama.localeCompare(b.x.nama):ui.sort==='act'?b.x.act-a.x.act:ui.sort==='gap'?(b.x.tgt-b.x.act)-(a.x.tgt-a.x.act):b.t-a.t});
  return{all:all,list:list}}
function tabCols(tab){return(!tab.cols||tab.cols==='paper')?S.cols:(PRESETS[tab.cols]||S.cols)}
function tabItems(s,tab,d){var l=dapList(s,d,tab.scope==='all').filter(function(o){var x=o.x;if(tab.stf==='Belum'&&x.act>0)return false;if(tab.stf==='Ada'&&!(x.act>0))return false;if(tab.stf==='Capai'&&!(x.tgt&&x.act>=x.tgt))return false;return true});
  l.sort(function(a,b){return tab.dir==='asc'?mv(a,tab.by)-mv(b,tab.by):mv(b,tab.by)-mv(a,tab.by)});return l.slice(0,+tab.n||10)}
function tblHtml(list,cols,d,sw){
  var head='<tr>'+(sw?'<th class="noprint">Masuk</th>':'')+cols.map(function(c){var v=varOf(c);return'<th'+(v.k!=='t'?' class="r"':'')+'>'+esc(v.l)+'</th>'}).join('')+'</tr>';
  var body=list.map(function(o){return'<tr class="'+(sw&&!o.on?'off noprint':'')+'">'+(sw?'<td class="noprint"><button class="sw'+(o.on?' on':'')+'" data-t="'+esc(o.x.s+'|'+o.x.id)+'" aria-label="Masukkan '+esc(o.x.nama)+' ke DAP"></button></td>':'')+cols.map(function(c){return cellHtml(varOf(c),o,d)}).join('')+'</tr>'}).join('');
  return'<div class="tw" style="margin-top:8px"><table><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>'}
function renderTable(){
  var d=ui.date,vs=visSales(),chs={};S.stores.forEach(function(x){chs[x.ch]=1});
  var cf=$('#chf');if(cf&&cf.options.length<2){cf.innerHTML='<option>Semua</option>'+Object.keys(chs).sort().map(function(c){return'<option>'+esc(c)+'</option>'}).join('');cf.value=ui.chf}
  var out='';
  vs.forEach(function(s){
    var r=mainRows(s,d),all=r.all,list=r.list;
    var on=all.filter(function(o){return o.on}),tot=sum(on,function(o){return o.t}),be=beDay(s,d),z=status(tot,be),closed=ui.fold[s],bed=S.ov['be|'+d+'|'+s]!==undefined;
    var ca=on.filter(function(o){return o.x.act>0}).length;
    var extra=S.tabs.map(function(tab){var it=tabItems(s,tab,d);return'<div class="row" style="margin-top:16px"><b>'+esc(tab.title||'Tabel')+'</b><span class="sub">'+it.length+' toko · '+(tab.scope==='all'?'semua toko salesman':'JKS hari itu')+'</span></div>'+(it.length?tblHtml(it,tabCols(tab),d,false):'<div class="sub">Tidak ada toko.</div>')}).join('');
    out+='<div class="card sblock" style="margin-bottom:16px"><div class="row"><h2>'+esc(s)+'</h2><span class="tag">'+(teamOfS(s)||'-')+'</span><span class="sub">'+on.length+' dari '+all.length+' toko · ada omset '+ca+'/'+on.length+' · DAP '+jt(tot)+' / <span class="edc'+(bed?' edited':'')+'" data-ek="be|'+d+'|'+esc(s)+'" data-ev="'+be+'" title="Klik untuk edit BE harian">BE '+jt(be)+'</span></span><span class="tag '+z.k+'">'+(be||tot?z.t:'Libur')+'</span><span class="tag '+(on.length>S.pages*ROWS?'no':'')+'">'+on.length+'/'+(S.pages*ROWS)+' baris</span><span class="sp"></span><span class="noprint row" style="gap:6px"><button class="pill sm" data-all="'+esc(s)+'|1">Masukkan semua</button><button class="pill sm" data-all="'+esc(s)+'|0">Kosongkan</button><button class="pill sm" data-fold="'+esc(s)+'">'+(closed?'Buka':'Ciutkan')+'</button></span></div>'+
    (closed?'':((list.length?tblHtml(list,S.cols,d,true):'<div class="sub" style="margin-top:8px">Tidak ada toko terjadwal / lolos filter pada hari ini.</div>')+extra))+'</div>'});
  $('#tbl').innerHTML=out||'<div class="sub">Tidak ada salesman.</div>';
  $('#cmp').innerHTML=cmpBlock();
}
function startEdit(el){var key=el.dataset.ek,cur=+el.dataset.ev||0,done=false;el.innerHTML='<input class="inp edi" value="'+(cur%1?Math.round(cur*10)/10:Math.round(cur))+'" style="width:110px;text-align:right" inputmode="decimal" aria-label="Edit angka">';var i=el.querySelector('input');i.focus();i.select();
  function commit(ok){if(done)return;done=true;if(ok){var v=parseNum(i.value);if(v===null)delete S.ov[key];else if(isNaN(v))toast('Angka tidak valid');else S.ov[key]=v;save()}
    if(ui.view==='susun')renderTable();else renderMain()}
  i.addEventListener('keydown',function(e){if(e.key==='Enter')commit(true);else if(e.key==='Escape')commit(false)});i.addEventListener('blur',function(){commit(true)})}
function exportXlsx(){
  if(typeof XLSX==='undefined'){toast('Library Excel belum termuat');return}
  var d=ui.date,vs=visSales(),wb=XLSX.utils.book_new(),sumR=[['Salesman','Tim','Toko DAP','Target DAP (Rp)','BE harian (Rp)','Selisih (Rp)','Status']],allR=[],used={};
  function val(c,o){var v=varOf(c);return v.k==='t'?v.v(o):(v.k==='k'?v.v(o):Math.round(v.v(o)*10)/10)}
  function fmtWs(ws){for(var k in ws){if(k[0]==='!')continue;if(ws[k].t==='n')ws[k].z='#,##0.##'}ws['!cols']=[{wch:28}].concat(new Array(24).fill({wch:16}))}
  var sheets=[];
  vs.forEach(function(s){
    var r=mainRows(s,d),on=r.list.filter(function(o){return o.on}),tot=sum(r.all.filter(function(o){return o.on}),function(o){return o.t}),be=beDay(s,d),z=status(tot,be),hdr=S.cols.map(function(c){return varOf(c).l});
    var aoa=[['DAP '+s+' · '+dowOf(d)+' '+d],hdr];on.forEach(function(o){var row=S.cols.map(function(c){return val(c,o)});aoa.push(row);allR.push([s].concat(row))});
    S.tabs.forEach(function(tab){var it=tabItems(s,tab,d),cols=tabCols(tab);aoa.push([]);aoa.push([tab.title||'Tabel']);aoa.push(cols.map(function(c){return varOf(c).l}));it.forEach(function(o){aoa.push(cols.map(function(c){return val(c,o)}))})});
    sumR.push([s,teamOfS(s),on.length,Math.round(tot),Math.round(be),Math.round(tot-be),be||tot?z.t:'Libur']);
    var nm=s.replace(/[\\\/\?\*\[\]:]/g,'').slice(0,28),k=nm,i=2;while(used[k])k=nm.slice(0,26)+' '+(i++);used[k]=1;sheets.push([k,aoa])});
  var s0=XLSX.utils.aoa_to_sheet(sumR);fmtWs(s0);XLSX.utils.book_append_sheet(wb,s0,'Ringkasan');
  var s1=XLSX.utils.aoa_to_sheet([['Salesman'].concat(S.cols.map(function(c){return varOf(c).l}))].concat(allR));fmtWs(s1);XLSX.utils.book_append_sheet(wb,s1,'Semua');
  sheets.forEach(function(z){var w=XLSX.utils.aoa_to_sheet(z[1]);fmtWs(w);XLSX.utils.book_append_sheet(wb,w,z[0])});
  XLSX.writeFile(wb,'DAP_'+d+'.xlsx');
}
/* ---- monitor ---- */
function monDates(){return snapDates().filter(function(d,i){return i>0})}
function monitor(){
  var md=monDates();
  if(!md.length)return'<div class="stag"><div class="card c-ye empty"><h1>Butuh minimal 2 upload</h1><div class="sub" style="color:#4b3a00;margin:6px 0 14px">SO per toko dihitung dari selisih Actual antar upload harian. Upload hari ini sudah tersimpan; setelah upload berikutnya halaman ini terisi.</div><div class="row" style="justify-content:center"><button class="btn" data-v="upload">Ke Upload</button><button class="btn w" data-tpl="all">Unduh template Excel</button></div></div></div>';
  if(!ui.monDate||md.indexOf(ui.monDate)<0)ui.monDate=md[md.length-1];
  var d=ui.monDate,sl=salesList(),prev=snapDates()[snapDates().indexOf(d)-1];
  var tabs='<button class="pill sm'+(ui.monS<0?' on':'')+'" data-ms="-1">Semua</button>'+sl.map(function(x,i){return'<button class="pill sm'+(i===ui.monS?' on':'')+'" data-ms="'+i+'">'+esc(short(x))+'</button>'}).join('');
  var rows=sl.map(function(n){var l=dapList(n,d).filter(function(o){return o.on}),t=sum(l,function(o){return o.t}),so=sum(l,function(o){return Math.max(0,soOf(o.x,d)||0)}),all=sum(storesOf(n),function(x){return Math.max(0,soOf(x,d)||0)}),p=t?Math.round(so/t*100):0,k=p>=95?'ok':(p>=70?'lo':'no');
    return'<tr><td><b>'+esc(short(n))+'</b></td><td class="r num">'+l.length+'</td><td class="r num">'+l.filter(function(o){return(soOf(o.x,d)||0)>0}).length+'</td><td class="r num">'+jt(t)+'</td><td class="r num">'+jt(so)+'</td><td class="r num">'+jt(all-so)+'</td><td style="min-width:110px"><div class="bar"><i class="'+k+'" style="width:'+Math.min(100,p)+'%"></i></div></td><td><span class="tag '+k+'">'+p+'%</span></td></tr>'}).join('');
  var T=dayTot(d),soT=0;sl.forEach(function(n){soT+=sum(dapList(n,d).filter(function(o){return o.on}),function(o){return Math.max(0,soOf(o.x,d)||0)})});
  return'<div class="stag"><div class="row" style="margin-bottom:14px"><div><h1>DAP vs SO</h1><div class="sub">DAP '+dowOf(d)+' '+d+' dibanding SO yang terjadi (selisih Actual vs upload '+prev+')</div></div><span class="sp"></span><label class="fld">Tanggal data<select class="sel" id="mdd">'+md.map(function(x){return'<option'+(x===d?' selected':'')+'>'+x+'</option>'}).join('')+'</select></label></div>'+
  '<div class="g g3" style="margin-bottom:16px"><div class="card c-te kpi"><small>Target DAP</small><div class="big">'+jt(T.dap)+'</div></div><div class="card c-ye kpi"><small>SO di toko DAP</small><div class="big">'+jt(soT)+'</div></div><div class="card c-or kpi"><small>Pencapaian SO vs DAP</small><div class="big">'+(T.dap?Math.round(soT/T.dap*100):0)+'%</div></div></div>'+
  '<div class="card" style="margin-bottom:16px"><h2 style="margin-bottom:10px">Per salesman</h2><div class="tw"><table><thead><tr><th>Salesman</th><th class="r">Toko DAP</th><th class="r">Ada SO</th><th class="r">Target</th><th class="r">SO (DAP)</th><th class="r">SO luar DAP</th><th>Progres</th><th>%</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'+
  '<div class="card"><div class="row"><h2>Per toko</h2>'+tabs+'<span class="sp"></span><select class="sel" id="monf">'+['Semua','Tidak ada SO','Kurang dari target','Terpenuhi','SO di luar DAP'].map(function(x){return'<option'+(x===ui.monf?' selected':'')+'>'+x+'</option>'}).join('')+'</select></div><div id="monl" style="margin-top:12px"></div></div></div>';
}
function renderMonList(){
  var d=ui.monDate;if(!d)return;var sl=salesList(),ns=ui.monS<0?sl:[sl[ui.monS]||sl[0]],l=[];
  ns.forEach(function(n){var plan=dapList(n,d).filter(function(o){return o.on}),inP={};
    plan.forEach(function(o){inP[o.x.id]=1;var so=Math.max(0,soOf(o.x,d)||0),p=o.t?so/o.t:0;l.push({n:n,x:o.x,t:o.t,so:so,k:so===0?'no':(p>=1?'ok':'lo'),tx:so===0?'Tidak ada SO':(p>=1?'Terpenuhi':'Kurang')})});
    storesOf(n).forEach(function(x){if(!inP[x.id]&&(soOf(x,d)||0)>0)l.push({n:n,x:x,t:0,so:soOf(x,d),k:'hi',tx:'Di luar DAP'})})});
  var f=ui.monf;l=l.filter(function(z){return f==='Semua'||(f==='Tidak ada SO'&&z.tx==='Tidak ada SO')||(f==='Kurang dari target'&&z.tx==='Kurang')||(f==='Terpenuhi'&&z.tx==='Terpenuhi')||(f==='SO di luar DAP'&&z.tx==='Di luar DAP')});
  $('#monl').innerHTML=l.length?'<div class="tw"><table><thead><tr><th>Salesman</th><th>Toko</th><th>Channel</th><th class="r">Target DAP</th><th class="r">SO</th><th class="r">Selisih</th><th>Status</th></tr></thead><tbody>'+l.map(function(z){return'<tr><td>'+esc(short(z.n))+'</td><td><b>'+esc(z.x.nama)+'</b></td><td>'+esc(z.x.ch)+'</td><td class="r num">'+rp(z.t)+'</td><td class="r num">'+rp(z.so)+'</td><td class="r num">'+rp(z.so-z.t)+'</td><td><span class="tag '+z.k+'">'+z.tx+'</span></td></tr>'}).join('')+'</tbody></table></div>':'<div class="sub">Tidak ada toko pada filter ini.</div>';
}
/* ---- target ---- */
function target(){
  var sl=salesList();if(ui.tsales>=sl.length)ui.tsales=0;var s=sl[ui.tsales],p=weekPlan(s),c=cfgOf(s),n=p.n;
  var tabs=sl.map(function(x,i){return'<button class="pill sm'+(i===ui.tsales?' on':'')+'" data-ts="'+i+'">'+esc(short(x))+'</button>'}).join('');
  var wopt=function(v,from,to){var o='';for(var k=from;k<=to;k++)o+='<option value="'+k+'"'+(k===+v?' selected':'')+'>W'+k+'</option>';return o};
  var rs=rulesFor(s),own=!!c.rules;
  var rows=rs.map(function(r,i){return'<div class="row" style="margin-top:8px"><span class="sub">GAP</span><select class="sel" data-rf="'+i+'">'+wopt(r.from,1,n-1)+'</select><span class="sub">dilimpahkan ke</span><select class="sel" data-rt="'+i+'">'+wopt(r.w,2,n)+'</select><span class="sub">sebesar</span><input class="inp" type="number" min="0" max="100" step="any" data-rpc="'+i+'" value="'+r.pct+'" style="width:84px" aria-label="Persen limpahan"><span class="sub">%</span><button class="pill sm" data-rdel="'+i+'">Hapus</button></div>'}).join('');
  var rule='<div class="card" style="margin-bottom:16px"><div class="row"><h2>Aturan limpahan GAP</h2><span class="sub">GAP minggu yang sudah lewat (BE − Actual) dilimpahkan sesuai aturan. Minggu tanpa aturan tetap normal.</span></div><div class="row" style="margin-top:10px"><span class="sub">Cepat:</span><button class="pill sm" data-rpre="none">Tanpa limpahan</button><button class="pill sm" data-rpre="next">Ke minggu berikutnya</button><button class="pill sm" data-rpre="spread">Bagi rata ke sisa minggu</button><span class="sp"></span><label class="row" style="gap:6px;font-weight:700"><button class="sw'+(S.surplus?' on':'')+'" data-surp="1" aria-label="Kelebihan mengurangi target"></button>Kelebihan ikut mengurangi</label><label class="row" style="gap:6px;font-weight:700"><button class="sw'+(own?' on':'')+'" data-rsp="1" aria-label="Aturan khusus salesman ini"></button>Khusus '+esc(short(s))+'</label></div>'+(rows||'<div class="sub" style="margin-top:8px">Belum ada aturan: semua minggu mengikuti BE.</div>')+'<div class="row" style="margin-top:10px"><button class="btn w" data-radd="1">+ Tambah aturan</button><span class="sub">Contoh: GAP W1 → W2 100% (W3 dan W4 normal). Atau GAP W2 → W3 50% dan W4 50%. '+(own?'Berlaku hanya untuk salesman ini.':'Berlaku untuk semua salesman.')+'</span></div></div>';
  var wk='';for(var i=1;i<=n;i++){var past=i<p.cw,cur=i===p.cw;
    wk+='<div class="card '+(cur?'c-ye':past?'c-pk':'')+'"><div class="row"><b>W'+i+'</b><span class="sp"></span><span class="tag">'+(past?'Lewat':cur?'Berjalan':'Depan')+'</span></div><div class="sub">BE minggu</div><div class="num"><b>'+jt(p.base[i])+'</b></div>'+
    '<div class="sub" style="margin-top:6px">Actual (jt)</div><input class="inp" type="number" min="0" step="any" data-act="'+i+'" value="'+(c.act[i]!=null&&c.act[i]!==''?c.act[i]:(p.auto[i]!=null?Math.round(p.auto[i]/1e5)/10:''))+'" placeholder="isi" style="width:100%" aria-label="Actual W'+i+' dalam juta">'+
    (past?'<div class="sub" style="margin-top:6px">GAP '+jt(Math.max(0,p.eff[i]-(p.act[i]||0)))+'</div>':'')+
    '<div class="sub" style="margin-top:6px">Target dipakai</div><div class="big" style="font-size:20px">'+jt(p.eff[i])+'</div><div class="sub" style="margin:4px 0">'+esc(p.note[i])+'</div><input class="inp" type="number" min="0" step="any" data-man="'+i+'" placeholder="paksa target (jt)" value="'+(c.man[i]||'')+'" style="width:100%" aria-label="Target manual W'+i+'"></div>'}
  var ds=status(p.totalEff,p.totalBE),bti=S.plan&&S.plan.rows[s]?S.plan.rows[s].bti:0;
  var wd=weekDates(ui.date),mx=1;var bars=wd.map(function(d){var a=sum(dapList(s,d).filter(function(o){return o.on}),function(o){return o.t}),b=beDay(s,d);mx=Math.max(mx,a,b);return{d:d,a:a,b:b}});
  var bh=bars.map(function(x){return'<div style="flex:1;text-align:center"><div style="height:110px;display:flex;align-items:flex-end;gap:4px;justify-content:center"><div style="width:16px;height:'+Math.round(x.b/mx*100)+'%;background:var(--ye);border:2px solid var(--ink);border-radius:6px 6px 0 0;transition:height .6s" title="BE"></div><div style="width:16px;height:'+Math.round(x.a/mx*100)+'%;background:var(--or);border:2px solid var(--ink);border-radius:6px 6px 0 0;transition:height .6s" title="DAP"></div></div><div class="sub" style="font-weight:800">'+dowOf(x.d).slice(0,3)+' '+x.d.slice(8)+'</div><div class="sub">'+jt(x.a)+'</div></div>'}).join('');
  var sumRows=sl.map(function(nm){var q=weekPlan(nm),z=status(q.totalEff,q.totalBE);var cells='';for(var k=1;k<=q.n;k++)cells+='<td class="r num">'+jt(q.eff[k])+'</td>';return'<tr><td><b>'+esc(short(nm))+'</b></td>'+cells+'<td class="r num">'+jt(q.totalEff)+'</td><td class="r num">'+jt(q.totalBE)+'</td><td><span class="tag '+z.k+'">'+z.t+'</span></td></tr>'}).join('');
  var sh='';for(var k2=1;k2<=n;k2++)sh+='<th class="r">W'+k2+'</th>';
  return'<div class="stag"><div style="margin-bottom:14px"><h1>Target & BE</h1><div class="sub">Atur pelimpahan GAP antar minggu dan target tiap minggu, lalu cek DAP terhadap PLAN BE. Periode '+S.period+'</div></div><div class="card" style="margin-bottom:16px"><div class="row"><b>Salesman</b>'+tabs+'</div></div>'+rule+'<div class="wk" style="grid-template-columns:repeat('+Math.min(n,5)+',minmax(0,1fr));margin-bottom:16px">'+wk+'</div>'+
  '<div class="g g2" style="margin-bottom:16px"><div class="card c-dk"><h2>Total bulan</h2><div class="big" style="margin:8px 0">'+jt(p.totalEff)+'</div><div class="sub">BE '+jt(p.totalBE)+' · BTI '+jt(bti)+' · selisih '+(p.totalEff-p.totalBE>=0?'+':'')+jt(p.totalEff-p.totalBE)+'</div><div style="margin-top:10px"><span class="tag '+ds.k+'">'+ds.t+'</span></div><div class="sub" style="margin-top:10px">Rumus target per toko diatur di menu Susun DAP (target mingguan, GAP ÷ sisa kunjungan, target bulan ÷ kunjungan, atau rumus sendiri).</div></div><div class="card"><div class="row"><h2>DAP vs BE minggu ini</h2><span class="sp"></span><span class="tag" style="background:var(--ye)">BE</span><span class="tag no">DAP</span></div><div style="display:flex;gap:6px;margin-top:12px">'+bh+'</div></div></div>'+
  '<div class="card"><h2 style="margin-bottom:10px">Target per minggu semua salesman</h2><div class="tw"><table><thead><tr><th>Salesman</th>'+sh+'<th class="r">Total</th><th class="r">BE</th><th>Status</th></tr></thead><tbody>'+sumRows+'</tbody></table></div></div></div>';
}
function weekDates(d){var w=pd(d),s=addD(d,-w.getDay()),a=[];for(var i=1;i<=6;i++)a.push(addD(s,i));return a}
/* ---- tim ---- */
function tim(){var colr={Arjuna:'c-or',Bima:'c-te',Yudistira:'c-ye'};
  return'<div class="stag"><div style="margin-bottom:14px"><h1>Atur tim</h1><div class="sub">Tarik nama salesman ke tim lain, atau tambah dan hapus salesman.</div></div><div class="g g3" style="margin-bottom:16px">'+TEAMN.map(function(t){return'<div class="card '+colr[t]+'"><div class="row"><h2>'+t+'</h2><span class="sp"></span><span class="tag">'+S.teams[t].length+' salesman</span></div><div class="colbox" data-team="'+t+'" style="margin-top:12px;color:var(--ink)">'+(S.teams[t].length?S.teams[t].map(function(n){return'<div class="chip sm-chip" draggable="true" data-sm="'+esc(n)+'" data-from="'+t+'"><span class="av">'+ini(n)+'</span><span>'+esc(n)+'</span></div>'}).join(''):'<span class="sub" style="color:var(--mu)">Tarik salesman ke sini</span>')+'</div></div>'}).join('')+'</div><div class="card"><h2>Tambah salesman</h2><div class="row" style="margin-top:10px"><input class="inp" id="nn" placeholder="Nama persis seperti di Excel" style="min-width:240px" aria-label="Nama salesman"><select class="sel" id="nt">'+TEAMN.map(function(t){return'<option>'+t+'</option>'}).join('')+'</select><button class="btn or" id="addsm">Tambah</button></div><div class="sub" style="margin-top:8px">Salesman pengganti: tambahkan namanya sama seperti di kolom Salesman Excel. Salesman yang tidak ada di Excel tidak akan tampil di DAP.</div></div></div>';}
/* ---- upload ---- */
function upload(){
  var ds=snapDates();
  return'<div class="stag"><div style="margin-bottom:14px"><h1>Upload Excel daily</h1><div class="sub">Satu file Excel_Template_for_DAP.xlsx. Dibaca di browser lu, tidak dikirim ke mana-mana.</div></div>'+
  '<div class="drop" id="drop" style="margin-bottom:16px"><h2>Tarik file Excel ke sini</h2><div class="row" style="justify-content:center;margin:12px 0"><label class="fld" style="color:#4b3a00">Tanggal data (Actual sampai tanggal)<input type="date" class="inp" id="ud" value="'+ui.upDate+'"></label></div><label class="btn" style="display:inline-block;cursor:pointer">Pilih file<input type="file" accept=".xlsx,.xlsm" id="fl" style="display:none"></label><div class="sub" id="upst" style="color:#4b3a00;margin-top:10px">'+(ui.msg||'')+'</div></div>'+
  '<div class="card c-te" style="margin-bottom:16px"><div class="row"><div><h2>Template Excel</h2><div class="sub" style="color:var(--ink)">Format yang dibaca web ini. Unduh, isi, lalu upload di atas.</div></div><span class="sp"></span><button class="btn" data-tpl="all">Unduh template lengkap</button></div><div class="g g3" style="margin-top:12px">'+TPL_ORDER.map(function(n){return'<div class="up"><div style="flex:1;min-width:0"><b>'+n+'</b><div class="sub">'+TPL_INFO[n]+'</div></div><button class="pill sm" data-tpl="'+n+'">Unduh</button></div>'}).join('')+'</div></div>'+
  '<div class="g g2"><div class="card"><h2>Data tersimpan</h2><div class="sub" style="margin:8px 0">'+(S.stores.length?S.stores.length+' toko · '+salesList().length+' salesman · periode '+S.period+' · file '+esc(S.file||'-'):'Belum ada')+'</div><div class="sub">Riwayat upload: '+(ds.length?ds.join(', '):'-')+'</div><div class="row" style="margin-top:12px"><button class="btn w" id="exp">Unduh backup</button><label class="btn w" style="cursor:pointer">Pulihkan backup<input type="file" accept=".json" id="imp" style="display:none"></label><button class="btn or" id="rst">Hapus semua</button></div></div>'+
  '<div class="card c-pk"><h2>Cara kerja SO</h2><div class="sub" style="margin-top:8px;color:var(--ink)">Tiap upload harian disimpan sebagai snapshot. SO per toko = Actual hari itu dikurangi Actual upload sebelumnya, lalu dibandingkan dengan target DAP toko tersebut. Upload sehari sekali, tanggal data diisi sesuai Actual di file.</div></div></div></div>';
}
function doFile(f){
  var st=$('#upst');if(st)st.textContent='Membaca '+f.name+'...';
  var fr=new FileReader();fr.onload=function(){setTimeout(function(){try{
    var wb=XLSX.read(fr.result,{type:'array',cellDates:false,dense:false});var d=($('#ud')||{}).value||ui.upDate;ui.upDate=d;
    var o=parseWorkbook(wb,d);applyUpload(o,d,f.name);
    ui.date=(d.slice(0,7)===today.slice(0,7)?today:d);
    ui.msg=o.stores.length+' toko terbaca.'+(o.plan?' PLAN BE '+Object.keys(o.plan.rows).length+' salesman.':'')+(o.warn.length?' Catatan: '+o.warn.join(' · '):'');
    renderTop();renderMain();
  }catch(e){ui.msg='Gagal: '+e.message;renderMain()}},30)};
  fr.readAsArrayBuffer(f);
}

/* ---------- template Excel ---------- */
var TPL_INFO={'TGT N ACT PER TOKO':'Dipakai: daftar toko, target bulan, Actual MTD, hari kunjungan (kolom JKS)','PLAN BE':'Dipakai: BE per hari + BE WEEK1-5 per salesman','JKS':'Opsional (belum dibaca v1, tersedia untuk rujukan)','GREENSTORE':'Opsional (belum dibaca v1)','OMSET PER SKU':'Dipakai: omset L3M, bulan ini/lalu per toko, dan per kategori (SubBrand/Principal)','QTY PER SKU':'Dipakai: qty (ctn) L3M dan bulan lalu per toko dan per kategori'};
var TPL_ORDER=['TGT N ACT PER TOKO','PLAN BE','OMSET PER SKU','QTY PER SKU','JKS','GREENSTORE'];
function tplSheet(name){
  var per=(S.period||ymd(new Date()).slice(0,7)),p=per.split('-'),y=+p[0],m=+p[1],n=dim(per),f=new Date(y,m-1,1).getDay(),a=[];
  if(name==='TGT N ACT PER TOKO'){
    a.push(['Salesman','JKS (hari)','ID Pelanggan','Nama Pelanggan','Category Channel','Target (Rp)','Actual (Rp)']);
    a.push(['CONTOH Nama Salesman','Rute Hari Senin Minggu 2&4','0005-00-000000001','CONTOH TOKO','WHOLESALER',2500000,0]);
    a.push(['','Format hari: "[2]SELASA" atau "Rute Hari Senin Minggu 2&4" (tanpa Minggu = mingguan)','','','','','']);
  }else if(name==='PLAN BE'){
    var wd=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'],r3=['','','','','',MONTHN[m-1],'',''],h=['Depo','Type Salesman','Nik','Nama Salesman','Nama SAC','Total Target BTI','Tgt Daily','LY'],ex=['SP Kebayoran','SALES REPRESENTATIVE WHOLESALER ARJUNA','10000000','CONTOH Nama Salesman','Nama SAC',1000000000,40000000,''];
    for(var d=1;d<=31;d++){r3.push(d<=n?wd[(f+d-1)%7]:'');h.push(d);ex.push(d<=n&&((f+d-1)%7)!==0?40000000:'')}
    r3.push('','Total');h.push('','Total BE');ex.push('',1000000000);
    for(var w=1;w<=5;w++){h.push('BE WEEK'+w);ex.push(w<=nWeeks(per)?200000000:'')}
    a.push(['PLAN BE: paste ke A4 (header "Nama Salesman" harus di kolom D). Isi per hari = target BE harian. Hapus baris CONTOH.']);a.push([]);a.push(r3);a.push(h);a.push(ex);
  }else if(name==='JKS'){
    a.push(['JKS tarikan Route Feedback (opsional)']);a.push([]);a.push(['Kode Depo','Id Salesman','Nama Salesman','Hari Kunj','No Urut','Id Pelanggan','Nama Pelanggan','Alamat','Status','CC1','CC2','CC3','CC5','CC6','CC9','Latitude','Longitude','Tipe Sales','Depo','Kelurahan','Kecamatan','TOP','Tipe Pembayaran','Limit']);
  }else if(name==='GREENSTORE'){
    a.push(['GREENSTORE (opsional)']);a.push([]);a.push(['No','Area','Region','Depo','Nama Salesman','NIK','Salesman Department','Nama Toko','ID Customer','CC5','Actual PICOS','Total Target SKU MSS','Actual SKU MSS','vs MSS Target','Total Target SKU POM','Actual SKU POM']);
  }else{
    var om=name==='OMSET PER SKU',vh=om?'NetSalesPKD':'Total SalesUnit',E=function(){return new Array(25).fill('')};
    var r1=E();r1[0]=name+' (pivot OLAP: refresh saja, 3 blok berdampingan)';a.push(r1);a.push(E());a.push(E());a.push(E());
    var r5=E();r5[2]=om?'OMSET PER SKU BULAN INI':'QTY CTN BULAN INI';r5[11]=om?'OMSET PER SKU L3M':'QTY CTN L3M';r5[19]=om?'OMSET PER SKU BULAN LALU':'QTY CTN BULAN LALU';a.push(r5);
    for(var z=0;z<7;z++)a.push(E());
    var h=E();[3,11,19].forEach(function(c){h[c]='szName';h[c+1]='SzCustId';h[c+2]='szNickName';h[c+3]='SubBrand';h[c+4]='Principal';h[c+5]=vh});h[17]='RATA2 PER BULAN';a.push(h);
    var ex=E();[3,11,19].forEach(function(c,i){ex[c]='CONTOH Nama Salesman';ex[c+1]='0005-00-000000001';ex[c+2]='KODE SKU';ex[c+3]='Nama SubBrand';ex[c+4]='GPPJ';ex[c+5]=om?[150000,450000,140000][i]:[3,9,3][i]});ex[17]=om?150000:3;a.push(ex);
  }
  return a;
}
var MONTHN=['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
function downloadTemplate(which){
  if(typeof XLSX==='undefined'){toast('Library Excel belum termuat');return}
  var wb=XLSX.utils.book_new(),names=which==='all'?TPL_ORDER:[which];
  if(which==='all'){var pet=[['PETUNJUK DAP PLANNER'],[],['1. Isi sheet TGT N ACT PER TOKO dan PLAN BE (wajib). Sheet lain opsional.'],['2. Hapus baris yang diawali CONTOH (jika tertinggal, tetap diabaikan).'],['   OMSET PER SKU dan QTY PER SKU dipakai untuk L3M, qty, dan kategori (disarankan).'],['3. Upload di menu Upload, isi tanggal data sesuai Actual di file.'],['4. Upload ulang tiap hari; SO per toko dihitung dari selisih Actual antar upload.'],[],['Sheet','Fungsi']];TPL_ORDER.forEach(function(n){pet.push([n,TPL_INFO[n]])});XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(pet),'PETUNJUK')}
  names.forEach(function(n){var ws=XLSX.utils.aoa_to_sheet(tplSheet(n));ws['!cols']=[{wch:24},{wch:34},{wch:20},{wch:26},{wch:18},{wch:16},{wch:14}];XLSX.utils.book_append_sheet(wb,ws,n)});
  XLSX.writeFile(wb,which==='all'?'Template_DAP_Planner.xlsx':'Template_'+which.replace(/\s+/g,'_')+'.xlsx');
}
/* ---------- events ---------- */
function bindMain(){
  var d=$('#drop');if(d){['dragover','dragenter'].forEach(function(e){d.addEventListener(e,function(ev){ev.preventDefault();d.classList.add('over')})});['dragleave','drop'].forEach(function(e){d.addEventListener(e,function(ev){ev.preventDefault();d.classList.remove('over');if(e==='drop'&&ev.dataTransfer.files[0])doFile(ev.dataTransfer.files[0])})})}
  var fl=$('#fl');if(fl)fl.addEventListener('change',function(){if(fl.files[0])doFile(fl.files[0])});
  var ud=$('#ud');if(ud)ud.addEventListener('change',function(){ui.upDate=ud.value});
  var dd=$('#dd');if(dd)dd.addEventListener('change',function(){if(dd.value){ui.date=dd.value;renderMain()}});
  var vq=$('#vq');if(vq)vq.addEventListener('input',function(){ui.vq=vq.value;var p=vq.selectionStart;renderMain();var n=$('#vq');n.focus();n.setSelectionRange(p,p)});
  var q=$('#q');if(q)q.addEventListener('input',function(){ui.q=q.value;renderTable()});
  var cf=$('#chf');if(cf)cf.addEventListener('change',function(){ui.chf=cf.value;renderTable()});
  [['pkf','pkf'],['stf','stf']].forEach(function(z){var e=$('#'+z[0]);if(e)e.addEventListener('change',function(){ui[z[1]]=e.value;renderTable()})});
  var tmd=$('#tmode');if(tmd)tmd.addEventListener('change',function(){S.tmode=tmd.value;save();renderMain()});
  [['wbasis','wBasis'],['pages','pages'],['topn','topN'],['rankby','rankBy']].forEach(function(z){var e=$('#'+z[0]);if(e)e.addEventListener('change',function(){var v=e.value;S[z[1]]=(z[1]==='pages')?+v:(z[1]==='topN'&&v!=='auto'&&v!=='all'?+v:v);save();renderMain()})});
  [['catM','catM'],['catT','catT']].forEach(function(z){var e=$('#'+z[0]);if(e)e.addEventListener('change',function(){ui[z[1]]=e.value;var p=$('#pool');if(p)p.innerHTML=poolHtml();bindMain()})});
  var xl=$('#xls');if(xl)xl.addEventListener('click',exportXlsx);var mo=$('#minon');if(mo)mo.addEventListener('click',function(){S.minOn=!S.minOn;save();renderMain()});
  var sc=$('#scale');if(sc)sc.addEventListener('click',function(){S.scaleBE=!S.scaleBE;save();renderMain()});
  var fm=$('#fml');if(fm)fm.addEventListener('change',function(){S.formula=fm.value.trim();save();renderMain()});
  var oo=$('#onlyon');if(oo)oo.addEventListener('click',function(){ui.onlyOn=!ui.onlyOn;oo.classList.toggle('on',ui.onlyOn);renderTable()});
  var so=$('#sort');if(so){so.value=ui.sort;so.addEventListener('change',function(){ui.sort=so.value;renderTable()})}
  var pr=$('#prn');if(pr)pr.addEventListener('click',function(){window.print()});
  var md=$('#mdd');if(md)md.addEventListener('change',function(){ui.monDate=md.value;renderMain()});
  var mf=$('#monf');if(mf)mf.addEventListener('change',function(){ui.monf=mf.value;renderMonList()});
  var it=$('#into');if(it)it.addEventListener('change',function(){cfgOf(salesList()[ui.tsales]).into=+it.value;save();renderMain()});
  var add=$('#addsm');if(add)add.addEventListener('click',function(){var n=$('#nn').value.trim();if(!n)return;var t=$('#nt').value;TEAMN.forEach(function(x){var i=S.teams[x].indexOf(n);if(i>-1)S.teams[x].splice(i,1)});S.teams[t].push(n);save();renderMain()});
  var ex=$('#exp');if(ex)ex.addEventListener('click',function(){var b=new Blob([JSON.stringify(S)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='dap-planner-backup-'+today+'.json';a.click()});
  var im=$('#imp');if(im)im.addEventListener('change',function(){var f=im.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{S=JSON.parse(r.result);invalidate();save();ui.msg='Backup dipulihkan';renderTop();renderMain()}catch(e){ui.msg='File backup tidak valid';renderMain()}};r.readAsText(f)});
  var rs=$('#rst');if(rs)rs.addEventListener('click',function(){if(rs.dataset.c){S=fresh();invalidate();save();ui.msg='Semua data dihapus';renderTop();renderMain()}else{rs.dataset.c=1;rs.textContent='Klik lagi untuk yakin'}});
}
document.addEventListener('click',function(e){
  var ed=e.target.closest('[data-ek]');if(ed&&!ed.querySelector('input')){startEdit(ed);return}
  var t=e.target.closest('[data-tabadd],[data-tabdel],[data-resetov],[data-fx],[data-rpre],[data-radd],[data-rdel],[data-rsp],[data-surp],[data-tpl],[data-sn],[data-team],[data-dt],[data-all],[data-fold],[data-v],[data-s],[data-p],[data-t],[data-rm],[data-pool],[data-ms],[data-ts],[data-tm]');if(!t)return;
  if(t.dataset.tpl)return downloadTemplate(t.dataset.tpl);
  if(t.dataset.tabadd){var pr=JSON.parse(JSON.stringify(TABPRE[t.dataset.tabadd]));pr.id='t'+Date.now()%1e8+S.tabs.length;S.tabs.push(pr);save();return renderMain()}
  if(t.dataset.tabdel){S.tabs=S.tabs.filter(function(z){return z.id!==t.dataset.tabdel});save();return renderMain()}
  if(t.dataset.resetov!==undefined){if(!Object.keys(S.ov).length)return;if(t.dataset.c){S.ov={};save();return renderMain()}t.dataset.c=1;t.textContent='Klik lagi untuk reset semua edit';return}
  if(t.dataset.fx){S.formula=t.dataset.fx;save();return renderMain()}
  var cs=salesList()[ui.tsales];
  if(t.dataset.rpre){var rr=presetRules(t.dataset.rpre,nWeeks(S.period));if(cfgOf(cs).rules)cfgOf(cs).rules=rr;else S.rules=rr;save();return renderMain()}
  if(t.dataset.radd!==undefined){rulesFor(cs).push({from:1,w:2,pct:100});save();return renderMain()}
  if(t.dataset.rdel!==undefined){rulesFor(cs).splice(+t.dataset.rdel,1);save();return renderMain()}
  if(t.dataset.rsp!==undefined){var cc=cfgOf(cs);if(cc.rules)delete cc.rules;else cc.rules=JSON.parse(JSON.stringify(rulesFor(cs)));save();return renderMain()}
  if(t.dataset.surp!==undefined){S.surplus=!S.surplus;save();return renderMain()}
  if(t.dataset.v)return go(t.dataset.v);
  if(t.dataset.sn!==undefined){ui.sName=t.dataset.sn;return renderMain()}
  if(t.dataset.team!==undefined&&t.classList.contains('pill')){ui.team=t.dataset.team;ui.sName='';return renderMain()}
  if(t.dataset.dt){ui.date=t.dataset.dt;return renderMain()}
  if(t.dataset.fold){ui.fold[t.dataset.fold]=!ui.fold[t.dataset.fold];return renderTable()}
  if(t.dataset.all){var pa=t.dataset.all.split('|'),on=pa[1]==='1';dapList(pa[0],ui.date).forEach(function(o){S.man[ui.date+'|'+o.x.s+'|'+o.x.id]=on?1:0});save();return renderTable()}
  if(t.dataset.t){var kk=t.dataset.t,sp=kk.split('|'),oo=dapList(sp[0],ui.date).filter(function(z){return z.x.id===sp[1]})[0];if(oo){var kd=ui.date+'|'+kk,nv=oo.on?0:1;if(!!nv===oo.auto)delete S.man[kd];else S.man[kd]=nv}save();return renderTable()}
  if(t.dataset.rm!==undefined){S.cols.splice(+t.dataset.rm,1);save();return renderMain()}
  if(t.dataset.pool){var i=S.cols.indexOf(t.dataset.pool);if(i>-1)S.cols.splice(i,1);else S.cols.push(t.dataset.pool);save();return renderMain()}
  if(t.dataset.ms!==undefined){ui.monS=+t.dataset.ms;return renderMain()}
  if(t.dataset.ts!==undefined){ui.tsales=+t.dataset.ts;return renderMain()}
  if(t.dataset.tm){cfgOf(salesList()[ui.tsales]).mode=t.dataset.tm;save();return renderMain()}
});
document.addEventListener('change',function(e){var d=e.target.dataset||{};
  if(d.tf){var pp=d.tf.split('|'),tb=S.tabs.filter(function(z){return z.id===pp[0]})[0];if(tb){tb[pp[1]]=(pp[1]==='n')?+e.target.value:e.target.value;save();renderTable()}return}
  if(d.min!==undefined){var mvv=parseNum(e.target.value);S.minMap[d.min]=isNaN(mvv)||mvv===null?0:mvv;save();renderMain();return}
  if(d.act!==undefined){var c=cfgOf(salesList()[ui.tsales]);if(e.target.value==='')delete c.act[d.act];else c.act[d.act]=parseFloat(e.target.value)||0;save();renderMain()}
  if(d.rf!==undefined||d.rt!==undefined||d.rpc!==undefined){var rs=rulesFor(salesList()[ui.tsales]),i=+(d.rf!==undefined?d.rf:d.rt!==undefined?d.rt:d.rpc),r=rs[i],n=nWeeks(S.period);
    if(r){if(d.rf!==undefined)r.from=+e.target.value;if(d.rt!==undefined)r.w=+e.target.value;if(d.rpc!==undefined)r.pct=Math.max(0,Math.min(100,parseFloat(e.target.value)||0));if(r.w<=r.from)r.w=Math.min(n,r.from+1);if(r.from>=n)r.from=n-1;save();renderMain()}}
  if(d.man!==undefined){var c2=cfgOf(salesList()[ui.tsales]);c2.man[d.man]=parseFloat(e.target.value)||0;save();renderMain()}});
document.addEventListener('dragstart',function(e){var c=e.target.closest&&e.target.closest('.chip');if(!c)return;ui.drag={pool:c.dataset.pool||null,col:c.dataset.col!==undefined?+c.dataset.col:null,sm:c.dataset.sm||null,from:c.dataset.from||null};try{e.dataTransfer.setData('text/plain','x');e.dataTransfer.effectAllowed='move'}catch(_){}setTimeout(function(){c.classList.add('drag')},0)});
document.addEventListener('dragend',function(){ui.drag=null;ui.insAt=null;document.querySelectorAll('.drag,.over,.ins').forEach(function(n){n.classList.remove('drag','over','ins')})});
document.addEventListener('dragover',function(e){if(!ui.drag)return;var p=e.target.closest('#paper,#pool,.colbox');if(!p)return;e.preventDefault();document.querySelectorAll('.over,.ins').forEach(function(n){n.classList.remove('over','ins')});
  if(p.id==='paper'&&(ui.drag.pool||ui.drag.col!==null)){p.classList.add('over');var ch=e.target.closest('[data-col]');ui.insAt=ch?+ch.dataset.col:null;if(ch)ch.classList.add('ins')}
  else if(p.id==='pool'&&ui.drag.col!==null)p.classList.add('over');else if(p.classList.contains('colbox')&&ui.drag.sm)p.classList.add('over')});
document.addEventListener('drop',function(e){if(!ui.drag)return;var p=e.target.closest('#paper,#pool,.colbox');if(!p)return;e.preventDefault();var d=ui.drag,at=ui.insAt;
  if(p.id==='paper'){if(d.pool){if(S.cols.indexOf(d.pool)===-1){if(at===null)S.cols.push(d.pool);else S.cols.splice(at,0,d.pool)}}else if(d.col!==null){var id=S.cols.splice(d.col,1)[0];var to=at===null?S.cols.length:(at>d.col?at-1:at);S.cols.splice(to,0,id)}}
  else if(p.id==='pool'&&d.col!==null){S.cols.splice(d.col,1)}
  else if(p.classList.contains('colbox')&&d.sm){var tt=p.dataset.team;if(tt!==d.from){var a=S.teams[d.from];a.splice(a.indexOf(d.sm),1);S.teams[tt].push(d.sm)}}
  ui.drag=null;ui.insAt=null;save();renderMain()});
window.__dap={parseWorkbook:parseWorkbook,applyUpload:applyUpload,S:function(){return S},weekPlan:weekPlan,dapList:dapList,dayTot:dayTot,soOf:soOf,ui:ui,renderMain:renderMain,renderTop:renderTop};
var tz=document.createElement('div');tz.id='toast';tz.setAttribute('style','position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#141414;color:#fff;padding:8px 16px;border-radius:12px;font-weight:700;opacity:0;transition:opacity .3s;z-index:9');document.body.appendChild(tz);
renderTop();renderMain();
})();
