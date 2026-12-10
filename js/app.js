(function(){
var KEY='dap_planner_v1';
var DOW=['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
var DAYS=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
var TEAMN=['Arjuna','Bima','Yudistira'];
var PAGE=96;
var PRESETS={Ringkas:['nama','ch','tgt'],Standar:['nama','ch','hari','tgt','act','ca'],Lengkap:['nama','idc','ch','pk','tgt','tbl','act','gap','so']};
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
function fresh(){return{plan:null,stores:[],snaps:{},teams:{Arjuna:[],Bima:[],Yudistira:[]},off:{},cols:PRESETS.Standar.slice(),cfg:{},period:null,asof:null,file:null}}
function load(){try{var j=localStorage.getItem(KEY);if(j){var o=JSON.parse(j);var f=fresh();for(var k in f)if(o[k]===undefined)o[k]=f[k];return o}}catch(e){}return fresh()}
var save_t;function save(){clearTimeout(save_t);save_t=setTimeout(function(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Penyimpanan browser penuh, unduh backup dulu')}},200)}
var S=load();
var today=ymd(new Date());
var ui={view:'home',sales:0,date:today,q:'',chf:'Semua',sort:'tgt',vq:'',monDate:null,monS:0,monf:'Semua',tsales:0,drag:null,insAt:null,msg:null,upDate:ymd(new Date(Date.now()-864e5))};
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
  for(var i=th+1;i<tr.length;i++){var r=tr[i];if(!r||!r[0]||!r[2])continue;var id=String(r[2]).trim();if(seen[id+'|'+r[0]])continue;seen[id+'|'+r[0]]=1;
    stores.push({s:String(r[0]).trim(),id:id,nama:String(r[3]||'').trim(),ch:String(r[4]||'').trim(),jks:String(r[1]||''),hari:parseDay(r[1]),pk:parsePk(r[1]),tgt:num(r[5]),act:num(r[6])})}
  if(!stores.length)throw new Error('Tidak ada baris toko terbaca');
  var plan=null;
  if(shP){
    var pr=XLSX.utils.sheet_to_json(shP,{header:1,raw:true,defval:null});
    var ph=findRow(pr,function(r){return norm(r[3])==='nama salesman'});
    if(ph>=0){var H=pr[ph],dc={},wc={},tot=-1;
      H.forEach(function(h,c){if(typeof h==='number'&&h>=1&&h<=31)dc[h]=c;var hs=norm(h);var m=hs.match(/^be week(\d)$/);if(m)wc[+m[1]]=c;if(hs==='total be')tot=c});
      plan={rows:{},type:{},bti:{},period:per};
      for(var j=ph+1;j<pr.length;j++){var q=pr[j];if(!q||!q[3])continue;var nm=String(q[3]).trim();if(/^total/i.test(nm)||/^total/i.test(String(q[0]||'')))continue;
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
  out.stores=stores;out.plan=plan;return out;
}
function applyUpload(o,dateStr,fname){
  var per=dateStr.slice(0,7);
  if(S.period&&S.period!==per){S.snaps={};S.off={};S.cfg={};}
  S.period=per;S.stores=o.stores;if(o.plan)S.plan=o.plan;S.file=fname;
  var snap={};o.stores.forEach(function(x){if(x.act)snap[x.s+'|'+x.id]=x.act});S.snaps[dateStr]=snap;
  var ds=Object.keys(S.snaps).sort();S.asof=ds[ds.length-1];
  allSales().forEach(function(n){TEAMN.forEach(function(t){});var has=TEAMN.some(function(t){return S.teams[t].indexOf(n)>-1});if(!has){var t=(S.plan&&S.plan.type[n])||'Arjuna';S.teams[t].push(n)}});
  invalidate();save();
}
/* ---------- model ---------- */
var cacheSt=null;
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
function beDay(s,date){var r=S.plan&&S.plan.rows[s];if(!r||date.slice(0,7)!==S.plan.period)return 0;return r.daily[+date.slice(8,10)]||0}
function weekPlan(s){
  var per=S.period,n=nWeeks(per),c=cfgOf(s),cw=curWeek(),base=[],act=[],eff=[],note=[],auto=[];
  var prevSum=0;
  for(var w=1;w<=n;w++){base[w]=beWeek(s,w);
    var c1=cumAt(s,weekEnd(per,w)),c0=w>1?cumAt(s,weekEnd(per,w-1)):0;
    var a=null;if(c1!=null){a=c1-(c0!=null?c0:prevSum)}
    auto[w]=a;if(c.act[w]!=null&&c.act[w]!=='')a=c.act[w]*1e6;
    if(w>=cw&&c.act[w]==null)a=w===cw&&c1!=null?a:null;
    act[w]=a;prevSum+=(a||0)}
  var into=c.into||cw;if(into<1||into>n)into=cw;
  var pool=0;for(var w2=1;w2<cw;w2++)pool+=Math.max(0,base[w2]-(act[w2]||0));
  for(var w3=1;w3<=n;w3++){eff[w3]=base[w3];note[w3]='Sesuai BE'}
  if(c.mode==='carry'){var p2=0;for(var k=1;k<into;k++)p2+=Math.max(0,base[k]-(act[k]||0));if(into>1){eff[into]=base[into]+p2;note[into]='BE + GAP W1'+(into>2?'–W'+(into-1):'')+' ('+jt(p2)+')'}}
  else if(c.mode==='spread'){var rem=n-cw+1;for(var k2=cw;k2<=n;k2++){eff[k2]=base[k2]+pool/rem;note[k2]='BE + '+jt(pool/rem)+' dari GAP'}}
  else if(c.mode==='manual'){for(var k3=1;k3<=n;k3++){if(c.man[k3]){eff[k3]=c.man[k3]*1e6;note[k3]='Manual'}}}
  for(var q=1;q<=n;q++){if(q<cw&&c.mode!=='manual'){eff[q]=base[q];note[q]='Sudah lewat'}}
  return{n:n,base:base,act:act,auto:auto,eff:eff,note:note,pool:pool,cw:cw,into:into,mode:c.mode,totalEff:sum(eff.slice(1),function(x){return x}),totalBE:sum(base.slice(1),function(x){return x})}
}
function dapList(s,date){
  var per=date.slice(0,7);if(per!==S.period)return[];
  var w=weekNo(date),dn=dowOf(date),wp=weekPlan(s);
  var vis=storesOf(s).filter(function(x){return eligible(x,w)}),sT=sum(vis,function(x){return x.tgt});
  var eff=wp.eff[w]||0;
  return storesOf(s).filter(function(x){return x.hari===dn&&eligible(x,w)}).map(function(x){
    return{x:x,t:sT?x.tgt/sT*eff:0,on:!S.off[date+'|'+x.s+'|'+x.id]}})
}
function soOf(x,date){var ds=snapDates(),i=ds.indexOf(date);if(i<1)return null;var a=S.snaps[date][x.s+'|'+x.id]||0,b=S.snaps[ds[i-1]][x.s+'|'+x.id]||0;return a-b}
function dayTot(date){var dap=0,be=0,n=0;salesList().forEach(function(s){var l=dapList(s,date).filter(function(o){return o.on});dap+=sum(l,function(o){return o.t});n+=l.length;be+=beDay(s,date)});return{dap:dap,be:be,n:n}}

/* ---------- variabel kertas ---------- */
var VARS=[
{id:'nama',l:'Nama toko',g:'Toko',w:16,f:function(o){return o.x.nama}},
{id:'idc',l:'ID pelanggan',g:'Toko',w:16,f:function(o){return o.x.id}},
{id:'ch',l:'Channel',g:'Toko',w:12,f:function(o){return o.x.ch}},
{id:'hari',l:'Hari kunjungan',g:'Toko',w:9,f:function(o){return o.x.hari}},
{id:'pk',l:'Pekan',g:'Toko',w:8,f:function(o){return o.x.pk==='M'?'Mingguan':o.x.pk}},
{id:'tgt',l:'Target DAP',g:'Target',w:11,r:1,f:function(o){return rp(o.t)}},
{id:'tbl',l:'Target bulan',g:'Target',w:11,r:1,f:function(o){return rp(o.x.tgt)}},
{id:'gap',l:'GAP bulan',g:'Target',w:11,r:1,f:function(o){return rp(Math.max(0,o.x.tgt-o.x.act))}},
{id:'act',l:'Actual MTD',g:'Omset',w:11,r:1,f:function(o){return rp(o.x.act)}},
{id:'so',l:'SO upload terakhir',g:'Omset',w:11,r:1,f:function(o){var v=soOf(o.x,S.asof);return v==null?'-':rp(v)}},
{id:'ca',l:'Status omset',g:'Status',w:9,f:function(o){return o.x.act>0?(o.x.tgt&&o.x.act>=o.x.tgt?'Capai':'Ada omset'):'Belum'}}];
var VBY={};VARS.forEach(function(v){VBY[v.id]=v});

/* ---------- layout ---------- */
var VIEWS=[['home','Beranda'],['susun','Susun DAP'],['monitor','DAP vs SO'],['target','Target & BE'],['tim','Tim'],['upload','Upload']];
function renderTop(){$('#top').innerHTML='<div class="card brand"><div class="logo">D</div><b>DAP Planner</b></div><nav class="card nav" aria-label="Menu">'+VIEWS.map(function(v){return'<button class="pill'+(ui.view===v[0]?' on':'')+'" data-v="'+v[0]+'">'+v[1]+'</button>'}).join('')+'</nav><div class="card who"><div class="av">RM</div><div><b>Rincha</b><div class="sub" style="color:#0b3d35">SP Kebayoran'+(S.asof?' · data '+S.asof.slice(8)+'/'+S.asof.slice(5,7):'')+'</div></div></div>'}
function go(v){ui.view=v;renderTop();renderMain();window.scrollTo(0,0)}
function empty(t){return'<div class="card c-ye empty"><h1>'+t+'</h1><div class="sub" style="color:#4b3a00;margin:6px 0 14px">Upload Excel_Template_for_DAP.xlsx dulu supaya halaman ini terisi.</div><button class="btn" data-v="upload">Ke halaman Upload</button></div>'}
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
function susun(){
  var sl=salesList();if(ui.sales>=sl.length)ui.sales=0;
  var pool=['Toko','Target','Omset','Status'].map(function(g){return'<div style="margin-bottom:10px"><div class="sub" style="font-weight:800;text-transform:uppercase;letter-spacing:.05em">'+g+'</div><div class="g-t">'+VARS.filter(function(v){return v.g===g&&(!ui.vq||v.l.toLowerCase().indexOf(ui.vq.toLowerCase())>-1)}).map(function(v){var u=S.cols.indexOf(v.id)>-1;return'<span class="chip'+(u?' used':'')+'" draggable="true" data-pool="'+v.id+'" title="Tarik ke kertas atau klik">'+(u?'✓ ':'+ ')+v.l+'</span>'}).join('')+'</div></div>'}).join('');
  var used=sum(S.cols,function(c){return VBY[c].w}),fit=Math.round(used/PAGE*100),fk=fit<=100?(fit>85?'lo':'ok'):'no';
  var tabs=sl.map(function(x,i){return'<button class="pill sm'+(i===ui.sales?' on':'')+'" data-s="'+i+'">'+esc(short(x))+'</button>'}).join('');
  return'<div class="stag"><div class="row noprint" style="margin-bottom:14px"><div><h1>Susun DAP</h1><div class="sub">Tarik variabel ke kertas, atur urutan, lalu pilih toko yang masuk DAP.</div></div></div>'+
  '<div class="card noprint" style="margin-bottom:16px"><div class="row"><b>Salesman</b>'+tabs+'</div><div class="row" style="margin-top:10px">'+dateBar()+'<span class="sub">'+dowOf(ui.date)+' · Minggu ke-'+weekNo(ui.date)+'</span></div>'+warnPeriod(ui.date)+'</div><div id="cmp" style="margin-bottom:16px"></div>'+
  '<div class="cols" style="margin-bottom:16px"><div class="card c-ye"><h2>Variabel</h2><input class="inp" id="vq" placeholder="Cari variabel" value="'+esc(ui.vq)+'" style="width:100%;margin:10px 0" aria-label="Cari variabel"><div id="pool">'+pool+'</div></div>'+
  '<div class="card"><div class="row"><h2>Kertas DAP</h2><span class="sp"></span>'+Object.keys(PRESETS).map(function(p){return'<button class="pill sm" data-p="'+p+'">'+p+'</button>'}).join('')+'</div><div class="fit" style="margin:10px 0"><span class="sub" style="white-space:nowrap">Muat 1 halaman A4</span><div class="bar sp"><i class="'+fk+'" style="width:'+Math.min(100,fit)+'%"></i></div><span class="tag '+fk+'">'+fit+'%'+(fit>100?' · terlalu lebar':'')+'</span></div><div class="paper" id="paper">'+(S.cols.length?S.cols.map(function(c,i){return'<span class="chip" draggable="true" data-col="'+i+'">'+(i+1)+'. '+VBY[c].l+'<button class="x" data-rm="'+i+'" aria-label="Hapus '+VBY[c].l+'">×</button></span>'}).join(''):'<span class="sub" style="align-self:center">Tarik variabel ke sini</span>')+'</div><div class="sub" style="margin-top:8px">Tarik chip untuk ubah urutan. Tarik keluar ke panel Variabel atau klik × untuk menghapus.</div></div></div>'+
  '<div class="card"><div class="row noprint"><h2>Toko hari '+dowOf(ui.date)+'</h2><span class="sp"></span><input class="inp" id="q" placeholder="Cari toko" value="'+esc(ui.q)+'" aria-label="Cari toko"><select class="sel" id="chf"><option>Semua</option></select><select class="sel" id="sort"><option value="tgt">Urut: target</option><option value="nama">Urut: nama</option><option value="act">Urut: actual</option></select><button class="btn" id="prn">Cetak / PDF</button></div><div class="pt" id="pt"></div><div id="tbl" style="margin-top:12px"></div></div></div>';
}
function cmpBlock(){
  var sl=salesList(),s=sl[ui.sales],d=ui.date,l=dapList(s,d).filter(function(o){return o.on}),a=sum(l,function(o){return o.t}),b=beDay(s,d),z=status(a,b),tot=dayTot(d),tz=status(tot.dap,tot.be);
  function bx(t,a,b,z,c){return'<div class="card '+c+'"><div class="row"><b>'+t+'</b><span class="sp"></span><span class="tag '+z.k+'">'+z.t+'</span></div><div class="row" style="margin-top:6px"><div class="big">'+jt(a)+'</div><span class="sub">dari BE '+jt(b)+'</span></div><div class="bar" style="margin-top:8px"><i class="'+z.k+'" style="width:'+(b?Math.min(100,Math.round(a/b*100)):0)+'%"></i></div></div>'}
  return'<div class="g g2">'+bx(esc(short(s))+' · '+dowOf(d),a,b,z,'c-pk')+bx('Semua salesman · '+dowOf(d),tot.dap,tot.be,tz,'')+'</div>';
}
function renderTable(){
  var sl=salesList(),s=sl[ui.sales],d=ui.date,q=ui.q.toLowerCase();
  var chs={};dapList(s,d).forEach(function(o){chs[o.x.ch]=1});var cf=$('#chf');if(cf&&cf.options.length<2){cf.innerHTML='<option>Semua</option>'+Object.keys(chs).sort().map(function(c){return'<option>'+esc(c)+'</option>'}).join('');cf.value=ui.chf}
  var list=dapList(s,d).filter(function(o){return(ui.chf==='Semua'||o.x.ch===ui.chf)&&(!q||o.x.nama.toLowerCase().indexOf(q)>-1)});
  list.sort(function(a,b){return ui.sort==='nama'?a.x.nama.localeCompare(b.x.nama):ui.sort==='act'?b.x.act-a.x.act:b.t-a.t});
  var head='<tr><th class="noprint">Masuk</th>'+S.cols.map(function(c){return'<th'+(VBY[c].r?' class="r"':'')+'>'+VBY[c].l+'</th>'}).join('')+'</tr>';
  var body=list.map(function(o){return'<tr class="'+(o.on?'':'off noprint')+'"><td class="noprint"><button class="sw'+(o.on?' on':'')+'" data-t="'+esc(o.x.s+'|'+o.x.id)+'" aria-label="Masukkan '+esc(o.x.nama)+' ke DAP"></button></td>'+S.cols.map(function(c){return'<td'+(VBY[c].r?' class="r num"':'')+'>'+esc(VBY[c].f(o))+'</td>'}).join('')+'</tr>'}).join('');
  var on=list.filter(function(o){return o.on});
  $('#tbl').innerHTML=list.length?'<div class="tw"><table><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div><div class="sub" style="margin-top:8px">'+on.length+' dari '+list.length+' toko masuk DAP · total target '+rp(sum(on,function(o){return o.t}))+'</div>':'<div class="sub">Tidak ada toko terjadwal pada hari ini (cek tanggal, atau hari kunjungan di JKS).</div>';
  $('#cmp').innerHTML=cmpBlock();var pt=$('#pt');if(pt)pt.textContent='DAP '+s+' · '+dowOf(d)+' '+d;
}
/* ---- monitor ---- */
function monDates(){return snapDates().filter(function(d,i){return i>0})}
function monitor(){
  var md=monDates();
  if(!md.length)return'<div class="stag"><div class="card c-ye empty"><h1>Butuh minimal 2 upload</h1><div class="sub" style="color:#4b3a00;margin:6px 0 14px">SO per toko dihitung dari selisih Actual antar upload harian. Upload hari ini sudah tersimpan; setelah upload berikutnya halaman ini terisi.</div><button class="btn" data-v="upload">Ke Upload</button></div></div>';
  if(!ui.monDate||md.indexOf(ui.monDate)<0)ui.monDate=md[md.length-1];
  var d=ui.monDate,sl=salesList(),prev=snapDates()[snapDates().indexOf(d)-1];
  var tabs=sl.map(function(x,i){return'<button class="pill sm'+(i===ui.monS?' on':'')+'" data-ms="'+i+'">'+esc(short(x))+'</button>'}).join('');
  var rows=sl.map(function(n){var l=dapList(n,d).filter(function(o){return o.on}),t=sum(l,function(o){return o.t}),so=sum(l,function(o){return Math.max(0,soOf(o.x,d)||0)}),all=sum(storesOf(n),function(x){return Math.max(0,soOf(x,d)||0)}),p=t?Math.round(so/t*100):0,k=p>=95?'ok':(p>=70?'lo':'no');
    return'<tr><td><b>'+esc(short(n))+'</b></td><td class="r num">'+l.length+'</td><td class="r num">'+l.filter(function(o){return(soOf(o.x,d)||0)>0}).length+'</td><td class="r num">'+jt(t)+'</td><td class="r num">'+jt(so)+'</td><td class="r num">'+jt(all-so)+'</td><td style="min-width:110px"><div class="bar"><i class="'+k+'" style="width:'+Math.min(100,p)+'%"></i></div></td><td><span class="tag '+k+'">'+p+'%</span></td></tr>'}).join('');
  var T=dayTot(d),soT=0;sl.forEach(function(n){soT+=sum(dapList(n,d).filter(function(o){return o.on}),function(o){return Math.max(0,soOf(o.x,d)||0)})});
  return'<div class="stag"><div class="row" style="margin-bottom:14px"><div><h1>DAP vs SO</h1><div class="sub">DAP '+dowOf(d)+' '+d+' dibanding SO yang terjadi (selisih Actual vs upload '+prev+')</div></div><span class="sp"></span><label class="fld">Tanggal data<select class="sel" id="mdd">'+md.map(function(x){return'<option'+(x===d?' selected':'')+'>'+x+'</option>'}).join('')+'</select></label></div>'+
  '<div class="g g3" style="margin-bottom:16px"><div class="card c-te kpi"><small>Target DAP</small><div class="big">'+jt(T.dap)+'</div></div><div class="card c-ye kpi"><small>SO di toko DAP</small><div class="big">'+jt(soT)+'</div></div><div class="card c-or kpi"><small>Pencapaian SO vs DAP</small><div class="big">'+(T.dap?Math.round(soT/T.dap*100):0)+'%</div></div></div>'+
  '<div class="card" style="margin-bottom:16px"><h2 style="margin-bottom:10px">Per salesman</h2><div class="tw"><table><thead><tr><th>Salesman</th><th class="r">Toko DAP</th><th class="r">Ada SO</th><th class="r">Target</th><th class="r">SO (DAP)</th><th class="r">SO luar DAP</th><th>Progres</th><th>%</th></tr></thead><tbody>'+rows+'</tbody></table></div></div>'+
  '<div class="card"><div class="row"><h2>Per toko</h2>'+tabs+'<span class="sp"></span><select class="sel" id="monf">'+['Semua','Tidak ada SO','Kurang dari target','Terpenuhi','SO di luar DAP'].map(function(x){return'<option'+(x===ui.monf?' selected':'')+'>'+x+'</option>'}).join('')+'</select></div><div id="monl" style="margin-top:12px"></div></div></div>';
}
function renderMonList(){
  var d=ui.monDate;if(!d)return;var sl=salesList(),n=sl[ui.monS]||sl[0],plan=dapList(n,d).filter(function(o){return o.on}),inP={};
  var l=plan.map(function(o){inP[o.x.id]=1;var so=Math.max(0,soOf(o.x,d)||0),p=o.t?so/o.t:0;return{x:o.x,t:o.t,so:so,k:so===0?'no':(p>=1?'ok':'lo'),tx:so===0?'Tidak ada SO':(p>=1?'Terpenuhi':'Kurang')}});
  var out=storesOf(n).filter(function(x){return !inP[x.id]&&(soOf(x,d)||0)>0}).map(function(x){return{x:x,t:0,so:soOf(x,d),k:'hi',tx:'Di luar DAP'}});
  var f=ui.monf;if(f==='Tidak ada SO')l=l.filter(function(z){return z.k==='no'});else if(f==='Kurang dari target')l=l.filter(function(z){return z.k==='lo'});else if(f==='Terpenuhi')l=l.filter(function(z){return z.k==='ok'});else if(f==='SO di luar DAP')l=out;else l=l.concat(out);
  $('#monl').innerHTML=l.length?'<div class="tw"><table><thead><tr><th>Toko</th><th>Channel</th><th class="r">Target DAP</th><th class="r">SO</th><th class="r">Selisih</th><th>Status</th></tr></thead><tbody>'+l.map(function(z){return'<tr><td><b>'+esc(z.x.nama)+'</b></td><td>'+esc(z.x.ch)+'</td><td class="r num">'+rp(z.t)+'</td><td class="r num">'+rp(z.so)+'</td><td class="r num">'+rp(z.so-z.t)+'</td><td><span class="tag '+z.k+'">'+z.tx+'</span></td></tr>'}).join('')+'</tbody></table></div>':'<div class="sub">Tidak ada toko pada filter ini.</div>';
}
/* ---- target ---- */
function target(){
  var sl=salesList();if(ui.tsales>=sl.length)ui.tsales=0;var s=sl[ui.tsales],p=weekPlan(s),c=cfgOf(s);
  var tabs=sl.map(function(x,i){return'<button class="pill sm'+(i===ui.tsales?' on':'')+'" data-ts="'+i+'">'+esc(short(x))+'</button>'}).join('');
  var modes=[['normal','Normal (sesuai BE)'],['carry','Gabung GAP ke minggu'],['spread','Bagi rata sisa minggu'],['manual','Manual per minggu']].map(function(m){return'<button class="pill sm'+(p.mode===m[0]?' on':'')+'" data-tm="'+m[0]+'">'+m[1]+'</button>'}).join('');
  var wk='';for(var i=1;i<=p.n;i++){var past=i<p.cw,cur=i===p.cw;
    wk+='<div class="card '+(cur?'c-ye':past?'c-pk':'')+'"><div class="row"><b>W'+i+'</b><span class="sp"></span><span class="tag">'+(past?'Lewat':cur?'Berjalan':'Depan')+'</span></div><div class="sub">BE minggu</div><div class="num"><b>'+jt(p.base[i])+'</b></div>'+
    '<div class="sub" style="margin-top:6px">Actual (jt)</div><input class="inp" type="number" min="0" step="any" data-act="'+i+'" value="'+(c.act[i]!=null&&c.act[i]!==''?c.act[i]:(p.auto[i]!=null?Math.round(p.auto[i]/1e5)/10:''))+'" placeholder="isi" style="width:100%" aria-label="Actual W'+i+' dalam juta">'+
    (past?'<div class="sub" style="margin-top:6px">GAP '+jt(Math.max(0,p.base[i]-(p.act[i]||0)))+'</div>':'')+
    '<div class="sub" style="margin-top:6px">Target dipakai</div>'+(p.mode==='manual'?'<input class="inp" type="number" min="0" step="any" data-man="'+i+'" placeholder="jt" value="'+(c.man[i]||'')+'" style="width:100%" aria-label="Target manual W'+i+'">':'<div class="big" style="font-size:20px">'+jt(p.eff[i])+'</div>')+'<div class="sub" style="margin-top:4px">'+esc(p.note[i])+'</div></div>'}
  var ds=status(p.totalEff,p.totalBE),bti=S.plan&&S.plan.rows[s]?S.plan.rows[s].bti:0;
  var wd=weekDates(ui.date),mx=1;var bars=wd.map(function(d){var a=sum(dapList(s,d).filter(function(o){return o.on}),function(o){return o.t}),b=beDay(s,d);mx=Math.max(mx,a,b);return{d:d,a:a,b:b}});
  var bh=bars.map(function(x){return'<div style="flex:1;text-align:center"><div style="height:110px;display:flex;align-items:flex-end;gap:4px;justify-content:center"><div style="width:16px;height:'+Math.round(x.b/mx*100)+'%;background:var(--ye);border:2px solid var(--ink);border-radius:6px 6px 0 0;transition:height .6s" title="BE"></div><div style="width:16px;height:'+Math.round(x.a/mx*100)+'%;background:var(--or);border:2px solid var(--ink);border-radius:6px 6px 0 0;transition:height .6s" title="DAP"></div></div><div class="sub" style="font-weight:800">'+dowOf(x.d).slice(0,3)+' '+x.d.slice(8)+'</div><div class="sub">'+jt(x.a)+'</div></div>'}).join('');
  var intoSel=p.mode==='carry'?'<span class="sub">Gabung ke</span><select class="sel" id="into">'+Array.apply(null,Array(p.n)).map(function(_,k){return'<option value="'+(k+1)+'"'+((k+1)===p.into?' selected':'')+'>W'+(k+1)+'</option>'}).join('')+'</select><span class="sub">(GAP minggu sebelumnya masuk ke minggu ini)</span>':'';
  return'<div class="stag"><div style="margin-bottom:14px"><h1>Target & BE</h1><div class="sub">Atur cara membagi target sampai skala per minggu, lalu cek DAP terhadap PLAN BE. Periode '+S.period+'</div></div><div class="card" style="margin-bottom:16px"><div class="row"><b>Salesman</b>'+tabs+'</div><div class="row" style="margin-top:10px"><b>Cara hitung</b>'+modes+intoSel+'</div></div><div class="wk" style="grid-template-columns:repeat('+Math.min(p.n,5)+',minmax(0,1fr));margin-bottom:16px">'+wk+'</div>'+
  '<div class="g g2"><div class="card c-dk"><h2>Total bulan</h2><div class="big" style="margin:8px 0">'+jt(p.totalEff)+'</div><div class="sub">BE '+jt(p.totalBE)+' · BTI '+jt(bti)+' · selisih '+(p.totalEff-p.totalBE>=0?'+':'')+jt(p.totalEff-p.totalBE)+'</div><div style="margin-top:10px"><span class="tag '+ds.k+'">'+ds.t+'</span></div><div class="sub" style="margin-top:10px">Target toko = bobot target bulan toko ÷ total bobot toko yang dikunjungi minggu itu × target minggu.</div></div><div class="card"><div class="row"><h2>DAP vs BE minggu ini</h2><span class="sp"></span><span class="tag" style="background:var(--ye)">BE</span><span class="tag no">DAP</span></div><div style="display:flex;gap:6px;margin-top:12px">'+bh+'</div></div></div></div>';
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
/* ---------- events ---------- */
function bindMain(){
  var d=$('#drop');if(d){['dragover','dragenter'].forEach(function(e){d.addEventListener(e,function(ev){ev.preventDefault();d.classList.add('over')})});['dragleave','drop'].forEach(function(e){d.addEventListener(e,function(ev){ev.preventDefault();d.classList.remove('over');if(e==='drop'&&ev.dataTransfer.files[0])doFile(ev.dataTransfer.files[0])})})}
  var fl=$('#fl');if(fl)fl.addEventListener('change',function(){if(fl.files[0])doFile(fl.files[0])});
  var ud=$('#ud');if(ud)ud.addEventListener('change',function(){ui.upDate=ud.value});
  var dd=$('#dd');if(dd)dd.addEventListener('change',function(){if(dd.value){ui.date=dd.value;renderMain()}});
  var vq=$('#vq');if(vq)vq.addEventListener('input',function(){ui.vq=vq.value;var p=vq.selectionStart;renderMain();var n=$('#vq');n.focus();n.setSelectionRange(p,p)});
  var q=$('#q');if(q)q.addEventListener('input',function(){ui.q=q.value;renderTable()});
  var cf=$('#chf');if(cf)cf.addEventListener('change',function(){ui.chf=cf.value;renderTable()});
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
  var t=e.target.closest('[data-v],[data-s],[data-p],[data-t],[data-rm],[data-pool],[data-ms],[data-ts],[data-tm]');if(!t)return;
  if(t.dataset.v)return go(t.dataset.v);
  if(t.dataset.s!==undefined){ui.sales=+t.dataset.s;return renderMain()}
  if(t.dataset.p){S.cols=PRESETS[t.dataset.p].slice();save();return renderMain()}
  if(t.dataset.t){var k=ui.date+'|'+t.dataset.t;if(S.off[k])delete S.off[k];else S.off[k]=1;save();return renderTable()}
  if(t.dataset.rm!==undefined){S.cols.splice(+t.dataset.rm,1);save();return renderMain()}
  if(t.dataset.pool){var i=S.cols.indexOf(t.dataset.pool);if(i>-1)S.cols.splice(i,1);else S.cols.push(t.dataset.pool);save();return renderMain()}
  if(t.dataset.ms!==undefined){ui.monS=+t.dataset.ms;return renderMain()}
  if(t.dataset.ts!==undefined){ui.tsales=+t.dataset.ts;return renderMain()}
  if(t.dataset.tm){cfgOf(salesList()[ui.tsales]).mode=t.dataset.tm;save();return renderMain()}
});
document.addEventListener('change',function(e){var d=e.target.dataset||{};
  if(d.act!==undefined){var c=cfgOf(salesList()[ui.tsales]);if(e.target.value==='')delete c.act[d.act];else c.act[d.act]=parseFloat(e.target.value)||0;save();renderMain()}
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
