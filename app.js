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
/* Hitung minggu ke- (bisa diatur di Susun DAP > Pekan ganjil / genap): awal pekan (Minggu/Senin) dan mode kalender / tiap 7 hari */
function WK(){var c=(typeof S!=='undefined'&&S&&S.wk)||{};return{start:c.start===1?1:0,mode:c.mode==='7d'?'7d':'cal',w5:c.w5||'none'}}
/* Pekan ganjil/genap per minggu (W1..W5), diatur langsung di kartu Pekan ganjil / genap: klik chip W untuk ganti Ganjil -> Genap -> Tanpa */
function parOf(w){var c=(typeof S!=='undefined'&&S&&S.wk&&S.wk.par)||{},v=c[w];if(v==='ganjil'||v==='genap'||v==='none')return v;if(w<=4)return w%2?'ganjil':'genap';var o=(S&&S.wk&&S.wk.w5)||'none';return o}
function wkF(y,m){var c=WK();if(c.mode==='7d')return 0;return(new Date(y,m,1).getDay()-c.start+7)%7}
function weekNo(s){var d=pd(s);return Math.ceil((d.getDate()+wkF(d.getFullYear(),d.getMonth()))/7)}
function nWeeks(per){var p=per.split('-');return Math.ceil((dim(per)+wkF(+p[0],+p[1]-1))/7)}
function weekEnd(per,w){var p=per.split('-'),f=wkF(+p[0],+p[1]-1);return per+'-'+pad(Math.min(w*7-f,dim(per)))}
function status(a,b){var d=a-b,p=b?Math.abs(d)/b:(a?1:0);return p<=.05?{k:'ok',t:'Sesuai BE'}:(d<0?{k:'lo',t:'Kurang '+jt(-d)}:{k:'hi',t:'Lebih '+jt(d)})}

/* ---------- state ---------- */
function fresh(){return{pkOv:{},wk:{start:0,mode:'cal',w5:'none'},presets:[],skuMap:null,font:{web:'Montserrat',dap:'Montserrat',ds:1},pom:null,pages:null,doc:{order:'salesman',merge:'sep'},gs:{},demo:false,ov:{},minOn:true,minMap:{},tabs:[],l3:{},man:{},rules:null,surplus:false,tmode:'week',wBasis:'tgt',formula:'share*wk',rankBy:'l3o',topN:'auto',pages_:1,scaleBE:false,plan:null,stores:[],snaps:{},teams:{Arjuna:[],Bima:[],Yudistira:[]},off:{},cols:PRESETS.Standar.slice(),cfg:{},period:null,asof:null,file:null}}
function mkPage(kind,extra){var p={id:'p'+Math.random().toString(36).slice(2,8),title:'Halaman',type:'toko',src:'dap',by:'l3o',dir:'desc',n:10,stf:'Semua',cols:PRESETS.Standar.slice(),orient:'landscape',perRow:0,newPage:true,join:false,katBy:'sub',katN:12,katScope:'dap'};
  var K={dap:{title:'DAP hari ini',src:'dap'},top:{title:'Top 10 toko JKS hari itu',src:'top',cols:PRESETS['Top L3M'].slice()},green:{title:'GreenStore',src:'same',cols:['nama','ch','gsPicos','gsMssT','gsMssA','gsMssGap','gsMssPct','gsPomT','gsPomA','gsPomGap'],perRow:6},kat:{title:'Per kategori',type:'kategori',cols:['kA','kL','kB','kG','kQ']},pom:{title:'Progres POM',type:'pomsum',join:true,src:'same',cols:[]},poms:{title:'Toko belum POM',src:'all',by:'pomgap',stf:'PomBelum',n:15,cols:['nama','ch','pomList','pomMiss','l3o','act']},belum:{title:'Toko belum omset',src:'all',stf:'Belum',n:15,cols:PRESETS['Top L3M'].slice()},blank:{title:'Halaman baru',src:'same'}}[kind]||{};
  for(var k in K)p[k]=K[k];for(var k2 in (extra||{}))p[k2]=extra[k2];return p}
function migrate(o){if(typeof o.pages==='number'){if(o.pages_===undefined)o.pages_=o.pages;o.pages=null}if(o.pages&&!Array.isArray(o.pages))o.pages=null;if(!o.pages_)o.pages_=1;if(!o.pages){var cols=o.cols&&o.cols.length?o.cols:PRESETS.Standar.slice();o.pages=[mkPage('dap',{cols:cols})];(o.tabs||[]).forEach(function(t){o.pages.push(mkPage('top',{title:t.title,src:t.scope==='all'?'all':'top',by:t.by,dir:t.dir,n:+t.n||10,stf:t.stf,cols:(!t.cols||t.cols==='paper')?cols.slice():(PRESETS[t.cols]||cols).slice()}))})}
  delete o.cols;if(!o.doc)o.doc={order:'salesman',merge:'sep'};return o}
function bindCols(o){Object.defineProperty(o,'cols',{configurable:true,enumerable:false,get:function(){return curP(o).cols},set:function(v){curP(o).cols=v}});return o}
function curP(o){o=o||S;return o.pages[Math.min(ui.pg||0,o.pages.length-1)]}
function load(){try{var j=localStorage.getItem(KEY);if(j){var o=JSON.parse(j);var f=fresh();for(var k in f)if(o[k]===undefined)o[k]=f[k];if(o.off){for(var kk in o.off)o.man[kk]=0;delete o.off}return bindCols(migrate(o))}}catch(e){}return bindCols(migrate(fresh()))}
var save_t;function save(){clearTimeout(save_t);save_t=setTimeout(function(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('Penyimpanan browser penuh, unduh backup dulu')}},200)}
var S=load();
var today=ymd(new Date());
var ui={pg:0,catM:'o',catT:'sub',view:'home',sName:'',team:'Semua',pkf:'Semua',stf:'Semua',onlyOn:false,fold:{},date:today,q:'',chf:'Semua',sort:'rank',vq:'',monDate:null,monS:-1,monf:'Semua',tsales:0,drag:null,insAt:null,msg:null,upDate:ymd(new Date(Date.now()-864e5))};
function toast(m){ui.msg=m;var t=$('#toast');if(t){t.textContent=m;t.style.opacity=1;setTimeout(function(){t.style.opacity=0},3200)}}

/* ---------- parsing ---------- */
function findRow(rows,pred,max){for(var i=0;i<Math.min(rows.length,max||15);i++){if(pred(rows[i]||[]))return i}return -1}
function num(v){var n=Number(v);return isFinite(n)?n:0}
function parseDay(t){var u=String(t||'').toUpperCase().replace(/MINGGU\s*\d\s*[&,\/]\s*\d/g,'').replace(/GANJIL|GENAP/g,'');for(var i=0;i<DAYS.length;i++)if(u.indexOf(DAYS[i].toUpperCase())>-1)return DAYS[i];return ''}
function parsePk(t){var s=String(t||''),m=s.match(/(\d)\s*[&,\/]\s*(\d)/);if(m)return m[1]+'&'+m[2];if(/ganjil/i.test(s))return'1&3';if(/genap/i.test(s))return'2&4';return'M'}
function teamOf(t){t=String(t||'').toUpperCase();return t.indexOf('BIMA')>-1?'Bima':t.indexOf('YUDISTIRA')>-1?'Yudistira':'Arjuna'}
function gsSheet(wb){var n=wb.SheetNames.filter(function(x){return /^greenstore$/i.test(x.trim())})[0]||wb.SheetNames.filter(function(x){return /store\s*performance|green\s*store/i.test(x)})[0];return n?wb.Sheets[n]:null}
var GC=null;
function parseGreen(wb,warn){var G={},gsh=gsSheet(wb);GC=null;
  if(gsh){try{trimRef(gsh);var gr=XLSX.utils.sheet_to_json(gsh,{header:1,raw:true,defval:null}),gh=findRow(gr,function(r){return r.some(function(c){return norm(c)==='id customer'})},15);
    if(gh>=0){var H2=gr[gh].map(norm),ix=function(n){return H2.indexOf(n)},ci=ix('id customer'),ip=ix('actual picos'),it=ix('total target sku mss'),ia=ix('actual sku mss'),ipt=ix('total target sku pom'),ipa=ix('actual sku pom'),icc=ix('cc5');
      var fz=function(f){for(var i=0;i<H2.length;i++)if(H2[i]&&f(H2[i]))return i;return -1},isR=function(h){return h.indexOf('remark')>-1||h.indexOf('keterangan')>-1};
      var ist=ix('status green store');if(ist<0)ist=fz(function(h){return h.indexOf('status')>-1&&h.indexOf('green')>-1});if(ist<0)ist=fz(function(h){return h.indexOf('status')>-1});
      var ipr=fz(function(h){return isR(h)&&h.indexOf('picos')>-1}),imr=fz(function(h){return isR(h)&&h.indexOf('mss')>-1}),ipo=fz(function(h){return isR(h)&&h.indexOf('pom')>-1}),igr=fz(function(h){return isR(h)&&h.indexOf('picos')<0&&h.indexOf('mss')<0&&h.indexOf('pom')<0});
      GC={status:ist>-1,gs:igr>-1,picos:ipr>-1,mss:imr>-1,pom:ipo>-1};
      var tx=function(g,i){return i>-1&&g[i]!=null?String(g[i]).trim():''};
      for(var q2=gh+1;q2<gr.length;q2++){var g=gr[q2];if(!g||!g[ci])continue;G[String(g[ci]).trim()]=[num(g[ip]),num(g[it]),num(g[ia]),num(g[ipt]),num(g[ipa]),String(g[icc]||''),tx(g,ist),tx(g,igr),tx(g,ipr),tx(g,imr),tx(g,ipo)]}}
    else warn.push('Header GREENSTORE (ID Customer) tidak ketemu')}catch(e){warn.push('GREENSTORE: '+e.message)}}
  return G}
function gsDiag(G){var n=Object.keys(G).length,c=GC||{},m=[];if(!c.status)m.push('Status Green Store');if(!c.gs)m.push('GS REMARKS');if(!c.picos)m.push('PICOS REMARKS');if(!c.mss)m.push('MSS REMARKS');if(!c.pom)m.push('POM REMARKS');var f=Object.keys(G).filter(function(k){return G[k][7]||G[k][8]||G[k][9]||G[k][10]}).length;return n+' toko, '+f+' toko punya remarks'+(m.length?'. KOLOM TIDAK KETEMU di Excel: '+m.join(', '):'')}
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
    if(ph>=0){var H=pr[ph],dc={},wc={},tot=-1,lab=ph>0?pr[ph-1]:[],bad=[],py=+per.slice(0,4),pm=+per.slice(5,7);
      H.forEach(function(h,c){if(typeof h==='number'&&h>=1&&h<=31){var L=norm(lab[c]),ok=h<=dim(per);
          if(ok&&L&&DOW.some(function(z){return norm(z)===L}))ok=norm(DOW[new Date(py,pm-1,h).getDay()])===L;
          if(ok)dc[h]=c;else bad.push(h)}
        var hs=norm(h);var m=hs.match(/^be week(\d)$/);if(m)wc[+m[1]]=c;if(hs==='total be')tot=c});
      var ml=lab.map(function(x){return norm(x)}).filter(function(x){return MONTHN.some(function(z){return norm(z)===x})})[0];
      if(ml&&ml!==norm(MONTHN[pm-1]))out.warn.push('PLAN BE berlabel bulan '+ml+' tapi tanggal data '+per+' (cek tanggal data di menu Upload)');
      if(bad.length){out.warn.push('PLAN BE: kolom tanggal '+bad.join(', ')+' tidak cocok dengan nama hari di baris atasnya untuk '+MONTHN[pm-1]+' '+py+' (biasanya sisa template bulan lalu yang belum ditimpa). Kolom itu diabaikan, dan BE WEEK1-5 ikut diabaikan karena mungkin masih angka lama; BE minggu dihitung dari BE harian yang valid.');wc={}}
      var dk=Object.keys(dc).map(Number).sort(function(a,b){return a-b});
      if(!dk.length)out.warn.push('PLAN BE: tidak ada kolom tanggal valid (header angka 1-31 dengan nama hari yang cocok)');
      else if(dk.length<dim(per)-5){var rg=[],s0=dk[0],p0=dk[0];dk.slice(1).concat([999]).forEach(function(x){if(x!==p0+1){rg.push(s0===p0?s0:s0+'-'+p0);s0=x}p0=x});out.warn.push('PLAN BE baru berisi BE harian untuk tanggal '+rg.join(', ')+' ('+dk.length+' dari '+dim(per)+' hari); tanggal lain dianggap BE 0. Tempel plan satu bulan penuh ke A3 dan kosongkan kolom sisa di kanannya.')}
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
  SKUMAP=S.skuMap||null;var L={},okS=[];
  [['OMSET PER SKU','o'],['QTY PER SKU','q']].forEach(function(z){var ws=wb.Sheets[z[0]];if(!ws){out.warn.push(wb.SheetNames.indexOf(z[0])>-1?'Sheet '+z[0]+(wb._skip&&wb._skip.indexOf(z[0])>-1?' dilewati otomatis karena terlalu besar (file Excel membengkak: ratusan ribu baris kosong ber-format). Di Excel hapus baris kosong di bawah data lalu simpan, ukuran file turun drastis.':' ada tapi tidak bisa dibaca browser (biasanya file Excel membengkak: 1 juta baris kosong ber-format). Di Excel hapus baris kosong di bawah data lalu simpan, ukuran file turun drastis.')+' Qty L3M sementara kosong':'Sheet '+z[0]+' tidak ada ('+(z[1]==='o'?'omset':'qty')+' L3M/kategori kosong)');return}try{if(aggSku(ws,z[1],L))okS.push(z[0]);else out.warn.push('Header "szName" di '+z[0]+' tidak ketemu')}catch(e){out.warn.push(z[0]+': '+e.message)}});
  Object.keys(L).forEach(function(id){var e=L[id];[e.o,e.q].forEach(function(a){for(var i=0;i<3;i++)a[i]=Math.round(a[i]*10)/10});[e.c,e.p,e.k,e.b].forEach(function(m){Object.keys(m).forEach(function(k){var a=m[k];m[k]=[Math.round(a[0]),Math.round(a[1]*10)/10,Math.round(a[2]),Math.round(a[3]),Math.round(a[4]*10)/10,Math.round(a[5]*10)/10]})})});
  var G=parseGreen(wb,out.warn);
  out.gs=G;out.gsn=Object.keys(G).length;
  try{out.pom=parsePom(wb)}catch(e){out.warn.push('POM: '+e.message)}
  out.l3=L;out.l3n=Object.keys(L).length;out.stores=stores;out.plan=plan;return out;
}
function trimRef(ws){var mr=0,mc=0;for(var k in ws){if(k[0]==='!')continue;var m=k.match(/^([A-Z]+)(\d+)$/);if(!m)continue;var r=+m[2];if(r>mr)mr=r;var c=XLSX.utils.decode_col(m[1]);if(c>mc)mc=c}ws['!ref']=mr?'A1:'+XLSX.utils.encode_cell({r:mr-1,c:mc}):'A1'}
function parsePom(wb){
  var names=Object.keys(wb.Sheets),shO=null,shS=null;
  names.forEach(function(n){if(/pom/i.test(n)&&/outlet/i.test(n))shO=wb.Sheets[n];else if(/^pom/i.test(n)&&!shS)shS=wb.Sheets[n]});
  if(!shO&&!shS)return null;
  var P={groups:[],focus:[],out:{},sum:{},month:'',n:0},seen={};
  if(shS){trimRef(shS);var r=XLSX.utils.sheet_to_json(shS,{header:1,raw:true,defval:null}),h=findRow(r,function(q){return q.some(function(c){return norm(c)==='nama salesman'})},20);
    if(h>0){var hd=r[h],gr=r[h-1]||[],ni=hd.findIndex(function(c){return norm(c)==='nama salesman'}),cols=[];
      for(var c=0;c<gr.length;c++){if(gr[c]&&/\S/.test(gr[c])&&c>ni&&!/^szdep/i.test(String(gr[c]))){var nm=String(gr[c]).trim();if(/total/i.test(nm)){cols.push({key:'TOTAL',label:'Total POM',c:c})}else{cols.push({key:gkey(nm),label:nm,c:c})}}}
      cols.forEach(function(g){if(g.key!=='TOTAL'&&!seen[g.key]){seen[g.key]=1;P.groups.push({key:g.key,label:g.label});P.focus.push(g.key)}});
      for(var i=h+1;i<r.length;i++){var q=r[i];if(!q||!q[ni]||/^contoh/i.test(String(q[ni])))break;var o={};cols.forEach(function(g){o[g.key]={t:num(q[g.c]),a:num(q[g.c+1]),ach:num(q[g.c+2]),sisa:num(q[g.c+3]),hr:g.key==='TOTAL'?0:num(q[g.c+4])}});P.sum[norm(q[ni])]=o}}}
  if(shO){trimRef(shO);var r2=XLSX.utils.sheet_to_json(shO,{header:1,raw:true,defval:null}),h2=findRow(r2,function(q){return q.some(function(c){return norm(c)==='szcustid'})},40);
    if(h2>=0){var hd2=r2[h2],ci=hd2.findIndex(function(c){return norm(c)==='szcustid'}),gc=[];
      for(var c2=ci+1;c2<hd2.length;c2++){if(hd2[c2]){var lb=String(hd2[c2]).trim(),k=gkey(lb);gc.push({c:c2,key:k,label:lb});if(!seen[k]){seen[k]=1;P.groups.push({key:k,label:lb})}else P.groups.forEach(function(g){if(g.key===k&&g.label.length<lb.length&&lb.indexOf('/')>-1)g.label=lb})}}
      for(var j=h2+1;j<r2.length;j++){var q2=r2[j];if(!q2||!q2[ci])continue;var id=String(q2[ci]).trim(),b={};gc.forEach(function(g){if(q2[g.c])b[g.key]=1});P.out[id]=b;P.n++}}}
  if(!P.focus.length)P.focus=P.groups.map(function(g){return g.key});
  return(P.n||Object.keys(P.sum).length)?P:null}
var SKUMAP=null;
function parseSkuMap(wb){var nm=wb.SheetNames.filter(function(n){return /mapping.*sku|database.*sku|master.*sku/i.test(n)})[0];if(!nm)return null;
  var ws=wb.Sheets[nm];trimRef(ws);var r=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null}),h=findRow(r,function(q){return q.some(function(c){return /^kode sku|^sku code|^sznickname/i.test(String(c||'').trim())})},20);if(h<0)return null;
  var H=r[h].map(function(c){return norm(c)}),ix=function(re){return H.findIndex(function(c){return re.test(c)})},ic=ix(/^(kode sku|sku code|sznickname)/),inm=ix(/^nama/),ib=ix(/^brand/),isb=ix(/^sub ?brand/),ik=ix(/^kategori|^category/),ip=ix(/^principal/),m={},n=0;
  for(var i=h+1;i<r.length;i++){var q=r[i];if(!q||!q[ic])continue;var code=String(q[ic]).trim();if(/^contoh/i.test(code))continue;var g=function(k){return k>-1&&q[k]!=null?String(q[k]).trim():''};m[code]={nama:g(inm),brand:g(ib),sub:g(isb),kat:g(ik),prin:g(ip)};n++}
  return n?m:null}
function dimOf(e,t){return(t==='prin'?e.p:t==='kat'?e.k:t==='brand'?e.b:e.c)||{}}
var DIMN={sub:'SubBrand',prin:'Principal',kat:'Kategori',brand:'Brand'};
function aggSku(ws,kind,L){
  trimRef(ws);var rows=XLSX.utils.sheet_to_json(ws,{header:1,raw:true,defval:null});
  var hr=findRow(rows,function(r){return r.indexOf('szName')>-1},30);if(hr<0)return false;
  var H=rows[hr],bl=[];H.forEach(function(h,c){if(h==='szName')bl.push({c:c,rt:H[c+6]==='RATA2 PER BULAN'?c+6:-1})});
  for(var i=hr+1;i<rows.length;i++){var r=rows[i];if(!r)continue;
    for(var bi=0;bi<Math.min(3,bl.length);bi++){var b=bl[bi],id=r[b.c+1];if(!id||/^contoh/i.test(String(r[b.c]||'')))continue;id=String(id).trim();
      var v=num(r[b.c+5]),rt=b.rt>-1?num(r[b.rt]):0;if(!v&&!rt)continue;
      var e=L[id]||(L[id]={o:[0,0,0],q:[0,0,0],c:{},p:{},k:{},b:{}});var x=bi===1?(b.rt>-1?rt:v/3):v;e[kind][bi]+=x;
      var sb=String(r[b.c+3]||'-'),pr=String(r[b.c+4]||'-'),code=String(r[b.c+2]||'').trim(),mp=SKUMAP&&SKUMAP[code],ci=kind==='o'?[2,0,3][bi]:[4,1,5][bi];
      if(mp){if(mp.sub)sb=mp.sub;if(mp.prin)pr=mp.prin}
      var kt=(mp&&mp.kat)||'-',br=(mp&&mp.brand)||sb;
      [[e.c,sb],[e.p,pr],[e.k,kt],[e.b,br]].forEach(function(z){(z[0][z[1]]=z[0][z[1]]||[0,0,0,0,0,0])[ci]+=x})}}
  return true;
}
function applyUpload(o,dateStr,fname){
  var per=dateStr.slice(0,7);
  if(S.period&&S.period!==per){S.snaps={};S.man={};S.cfg={};}
  S.period=per;S.stores=o.stores;if(o.plan)S.plan=o.plan;S.file=fname;if(o.l3n){S.l3=o.l3;cacheCats=null}if(o.gsn)S.gs=o.gs;if(o.pom)S.pom=o.pom;S.demo=false;
  var snap={};o.stores.forEach(function(x){if(x.act)snap[x.s+'|'+x.id]=x.act});S.snaps[dateStr]=snap;
  var ds=Object.keys(S.snaps).sort();S.asof=ds[ds.length-1];
  allSales().forEach(function(n){TEAMN.forEach(function(t){});var has=TEAMN.some(function(t){return S.teams[t].indexOf(n)>-1});if(!has){var t=(S.plan&&S.plan.type[n])||'Arjuna';S.teams[t].push(n)}});
  invalidate();save();
}
/* ---------- POM ---------- */
function gkey(c){return String(c||'').replace(/[^A-Za-z0-9\/]/g,'').split('/')[0].toUpperCase().slice(0,6)}
function pomFocus(){var P=S.pom;return P?(P.focus&&P.focus.length?P.focus:P.groups.map(function(g){return g.key})):[]}
function pomOf(id){var P=S.pom;return P&&P.out?(P.out[id]||{}):{}}
function pomMiss(id){var P=S.pom;if(!P)return 0;var b=pomOf(id);return pomFocus().filter(function(k){return !b[k]}).length}
function pomLbl(k){var g=(S.pom&&S.pom.groups||[]).filter(function(z){return z.key===k})[0];return g?g.label:k}
function pomSum(s){var P=S.pom;if(!P||!P.sum)return null;var n=norm(s);if(P.sum[n])return P.sum[n];var f=n.split(' ')[0];var ks=Object.keys(P.sum).filter(function(k){return k===n||k.indexOf(n)===0||n.indexOf(k)===0});if(!ks.length)ks=Object.keys(P.sum).filter(function(k){return k.split(' ')[0]===f&&k.split(' ').length>0&&n.split(' ')[1]&&k.split(' ')[1]===n.split(' ')[1]});return ks.length?P.sum[ks[0]]:null}
/* ---------- model ---------- */
var cacheSt=null,cacheCats=null;
function invalidate(){cacheSt=null}
function allSales(){var seen={},a=[];if(S.plan)Object.keys(S.plan.rows).forEach(function(n){if(!seen[n]){seen[n]=1;a.push(n)}});S.stores.forEach(function(x){if(!seen[x.s]){seen[x.s]=1;a.push(x.s)}});return a}
function salesList(){var a=[];TEAMN.forEach(function(t){S.teams[t].forEach(function(n){if(allSales().indexOf(n)>-1)a.push(n)})});allSales().forEach(function(n){if(a.indexOf(n)<0)a.push(n)});return a}
function storesOf(s){if(!cacheSt){cacheSt={};S.stores.forEach(function(x){(cacheSt[x.s]=cacheSt[x.s]||[]).push(x)})}return cacheSt[s]||[]}
function pkOf(x){var o=S.pkOv&&S.pkOv[x.s+'|'+x.id];return o||x.pk}
function pkLbl(p){return p==='1&3'?'Ganjil (1&3)':p==='2&4'?'Genap (2&4)':'Mingguan'}
function eligible(x,w){var p=pkOf(x);if(p==='M')return true;var k=parOf(w);return p==='1&3'?k==='ganjil':p==='2&4'?k==='genap':false}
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
function topNum(){var v=S.topN;if(v==='auto')return S.pages_*ROWS;if(v==='all'||!v)return Infinity;return +v}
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
  list.forEach(function(o){var x=o.x;o.rv=rb==='l3o'?l3of(x).o:rb==='l3q'?l3of(x).q:rb==='tgt'?o.t0:rb==='act'?x.act:rb==='gap'?x.tgt-x.act:rb==='pomgap'?pomMiss(x.id)*1e11+l3of(x).o:x.tgt});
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
{id:'pk',l:'Pekan',g:'Toko',w:8,k:'t',v:function(o){var p=pkOf(o.x);return p==='M'?'Mingguan':p}},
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
function remTx(v){v=String(v||'').toUpperCase();return v==='CAPAI'?'Capai':(v?'Belum':'')}
function gsBad(id,i,good){var e=S.gs&&S.gs[id];return !!e&&String(e[i]||'').toUpperCase()!==good}
function gsv(o,i,d){var e=S.gs&&S.gs[o.x.id];return e?e[i]:d}
function gsg(o,k,calc){var v=S.ov[k+'|'+o.x.id];return v!==undefined?v:calc}
VARS.push(
{id:'ket',l:'Keterangan (kosong)',g:'Toko',w:20,k:'t',v:function(){return''}},
{id:'kosong',l:'Kolom kosong',g:'Toko',w:12,k:'t',v:function(){return''}},
{id:'sales',l:'Salesman',g:'Toko',w:14,k:'t',v:function(o){return short(o.x.s)}},
{id:'gsPicos',l:'GS Actual PICOS',g:'GreenStore',w:8,k:'q',v:function(o){return gv(o,'gsPicos',gsv(o,0,0))}},
{id:'gsMssT',l:'GS Target SKU MSS',g:'GreenStore',w:8,k:'q',v:function(o){return gv(o,'gsMssT',gsv(o,1,0))}},
{id:'gsMssA',l:'GS Actual SKU MSS',g:'GreenStore',w:8,k:'q',v:function(o){return gv(o,'gsMssA',gsv(o,2,0))}},
{id:'gsMssGap',l:'GS GAP MSS',g:'GreenStore',w:8,k:'q',v:function(o){return gv(o,'gsMssGap',Math.max(0,gsv(o,1,0)-gsv(o,2,0)))}},
{id:'gsMssPct',l:'GS % MSS',g:'GreenStore',w:7,k:'p',v:function(o){var t=gsv(o,1,0);return t?gsv(o,2,0)/t:0}},
{id:'gsPomT',l:'GS Target SKU POM',g:'GreenStore',w:8,k:'q',v:function(o){return gv(o,'gsPomT',gsv(o,3,0))}},
{id:'gsPomA',l:'GS Actual SKU POM',g:'GreenStore',w:8,k:'q',v:function(o){return gv(o,'gsPomA',gsv(o,4,0))}},
{id:'gsPomGap',l:'GS GAP POM',g:'GreenStore',w:8,k:'q',v:function(o){return gv(o,'gsPomGap',Math.max(0,gsv(o,3,0)-gsv(o,4,0)))}},
{id:'gsStatus',l:'GS Status Green Store',g:'GreenStore',w:10,k:'t',v:function(o){var v=gsv(o,6,'');return v==='Yes'?'GREEN':(v?'Belum':'')}},
{id:'gsRem',l:'GS Remarks (Green Store)',g:'GreenStore',w:11,k:'t',v:function(o){return remTx(gsv(o,7,''))}},
{id:'gsPicosR',l:'GS Remarks PICOS',g:'GreenStore',w:11,k:'t',v:function(o){return remTx(gsv(o,8,''))}},
{id:'gsMssR',l:'GS Remarks MSS',g:'GreenStore',w:11,k:'t',v:function(o){return remTx(gsv(o,9,''))}},
{id:'gsPomR',l:'GS Remarks POM',g:'GreenStore',w:11,k:'t',v:function(o){return remTx(gsv(o,10,''))}},
{id:'gsCC5',l:'GS CC5',g:'GreenStore',w:16,k:'t',v:function(o){return gsv(o,5,'')}});
VARS.push(
{id:'pomN',l:'POM sudah (grup)',g:'POM',w:8,k:'q',v:function(o){return pomFocus().length-pomMiss(o.x.id)}},
{id:'pomMiss',l:'POM belum (grup)',g:'POM',w:8,k:'q',v:function(o){return pomMiss(o.x.id)}},
{id:'pomList',l:'Grup belum POM',g:'POM',w:18,k:'t',v:function(o){var b=pomOf(o.x.id);var l=pomFocus().filter(function(k){return !b[k]}).map(function(k){return pomLbl(k).split('/')[0]});return l.length?l.join(', '):'Lengkap'}},
{id:'pomPct',l:'% POM toko',g:'POM',w:8,k:'p',v:function(o){var n=pomFocus().length;return n?(n-pomMiss(o.x.id))/n:0}});
var VBY={};VARS.forEach(function(v){VBY[v.id]=v});
var KVARS=[
{id:'kA',l:'Actual bulan ini',k:'r',w:13},{id:'kL',l:'L3M /bln',k:'r',w:13},{id:'kB',l:'Bulan lalu',k:'r',w:13},{id:'kG',l:'% thd L3M',k:'p',w:8},{id:'kS',l:'% kontribusi',k:'p',w:9},
{id:'kQ',l:'Qty L3M /bln',k:'q',w:10},{id:'kQA',l:'Qty bulan ini',k:'q',w:10},{id:'kQB',l:'Qty bulan lalu',k:'q',w:10}];
var KBY={};KVARS.forEach(function(v){KBY[v.id]=v});
function varOf(id){if(VBY[id])return VBY[id];if(KBY[id])return KBY[id];var p=id.split('|');if(p[0]==='pom'){var key=p[1];return{id:id,l:'POM '+pomLbl(key).split('/')[0],g:'POM',w:9,k:'t',v:function(o){return pomOf(o.x.id)[key]?'✓ Sudah':'✗ Belum'}}}if(p[0]==='c'){var m=p[1],t=p[2],nm=p.slice(3).join('|'),idx=m==='o'?0:1;return{id:id,l:(m==='o'?'Omset L3M ':'Qty L3M ')+nm,g:'Kategori',w:11,k:m==='o'?'r':'q',v:function(o){var e=S.l3&&S.l3[o.x.id],c=e&&dimOf(e,t)[nm];return gv(o,id,c?c[idx]:0)}}}return{id:id,l:id,g:'',w:8,k:'t',v:function(){return''}}}
function cellTxt(vr,o){var v=vr.v(o);return vr.k==='p'?Math.round(v*100)+'%':vr.k==='r'?rp(v):vr.k==='q'?nfmt(v):vr.k==='k'?'#'+v:String(v==null?'':v)}
function edKey(vr,o,date){if(vr.k==='r'||vr.k==='q'){if(vr.id==='tgt')return 'dt|'+date+'|'+o.x.s+'|'+o.x.id;if(vr.id==='tbl')return 'tgt|'+o.x.id;if(vr.id==='act')return 'act|'+o.x.id;return vr.id+'|'+o.x.id}return null}
function cellHtml(vr,o,date){var ek=edKey(vr,o,date),txt=esc(cellTxt(vr,o));if(vr.id==='pk'){var pk0=o.x.s+'|'+o.x.id,ov=S.pkOv&&S.pkOv[pk0];return'<td class="pkc'+(ov?' ov':'')+'" data-pkc="'+esc(pk0)+'" title="Klik untuk ganti: Mingguan, Ganjil (1&3), Genap (2&4)'+(ov?' (sudah diubah manual)':'')+'">'+txt+'</td>'}if(!ek)return'<td'+(vr.k==='k'?' class="r num"':'')+'>'+txt+'</td>';var ed=S.ov[ek]!==undefined;return'<td class="r num edc'+(ed?' edited':'')+'" data-ek="'+esc(ek)+'" data-ev="'+(vr.v(o)||0)+'" title="Klik untuk edit manual'+(ed?' (sudah diedit, kosongkan untuk reset)':'')+'">'+txt+'</td>'}
function mv(o,by){return by==='pomgap'?pomMiss(o.x.id)*1e11+l3of(o.x).o:by==='l3o'?l3of(o.x).o:by==='l3q'?l3of(o.x).q:by==='lmo'?l3of(o.x).o2:by==='tgt'?o.t:by==='tbl'?o.x.tgt:by==='act'?o.x.act:by==='gap'?gv(o,'gap',Math.max(0,o.x.tgt-o.x.act)):0}
function catList(t,m){if(!cacheCats){cacheCats={sub:{},prin:{},kat:{},brand:{}};Object.keys(S.l3||{}).forEach(function(id){var e=S.l3[id];[['sub',e.c],['prin',e.p],['kat',e.k||{}],['brand',e.b||{}]].forEach(function(z){Object.keys(z[1]).forEach(function(k){var a=cacheCats[z[0]][k]||(cacheCats[z[0]][k]=[0,0]);a[0]+=z[1][k][0];a[1]+=z[1][k][1]})})})}
  var mi=m==='o'?0:1,o=cacheCats[t];return Object.keys(o).sort(function(a,b){return o[b][mi]-o[a][mi]})}

/* ---------- layout ---------- */
var VIEWS=[['home','Beranda'],['susun','Susun DAP'],['monitor','DAP vs SO'],['target','Target & BE'],['tim','Tim'],['upload','Upload']];
function renderTop(){$('#top').innerHTML='<div class="card brand"><div class="logo">D</div><b>DAP Planner</b></div><nav class="card nav" aria-label="Menu">'+VIEWS.map(function(v){return'<button class="pill'+(ui.view===v[0]?' on':'')+'" data-v="'+v[0]+'">'+v[1]+'</button>'}).join('')+'</nav><div class="card who"><div class="av">RM</div><div><b>Rincha</b><div class="sub" style="color:#0b3d35">SP Kebayoran'+(S.asof?' · data '+S.asof.slice(8)+'/'+S.asof.slice(5,7):'')+'</div></div></div>'}
function go(v){ui.view=v;renderTop();renderMain();window.scrollTo(0,0)}
function empty(t){return'<div class="card c-ye empty"><h1>'+t+'</h1><div class="sub" style="color:#4b3a00;margin:6px 0 14px">Upload Excel_Template_for_DAP.xlsx dulu supaya halaman ini terisi.</div><div class="row" style="justify-content:center"><button class="btn" data-v="upload">Ke halaman Upload</button><button class="btn w" data-tpl="all">Unduh 1 Excel (semua sheet)</button><button class="btn or" data-demo="1">Muat data contoh</button></div></div>'}
function renderMain(){
  var v=ui.view,h;applyFont();
  if(v==='upload')h=upload();else if(!S.stores.length)h=empty('Belum ada data');
  else h=v==='home'?home():v==='susun'?susun():v==='monitor'?monitor():v==='target'?target():tim();
  var bn=S.demo?'<div class="card c-or noprint" style="margin-bottom:14px"><div class="row"><b>DATA CONTOH</b><span class="sub" style="color:#fff">Ini dummy untuk lihat tampilan. Upload Excel asli untuk menggantinya otomatis.</span><span class="sp"></span><button class="btn w" data-cleardemo="1">Hapus data contoh</button></div></div>':'';
  $('#main').innerHTML='<div class="view">'+bn+h+'</div>';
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
function minCard(){var chs=ensureMin();
  return'<div class="card noprint" style="margin-bottom:16px"><div class="row"><h2>Minimum produktivitas</h2><span class="sub">Target 1 kunjungan tidak lebih kecil dari angka ini (per channel)</span><span class="sp"></span><label class="row" style="gap:6px;font-weight:700"><button class="sw'+(S.minOn?' on':'')+'" id="minon" aria-label="Aktifkan minimum produktivitas"></button>Aktif</label></div><div class="row" style="margin-top:10px">'+chs.map(function(c){return'<label class="fld">'+esc(c)+'<input class="inp" data-min="'+esc(c)+'" value="'+Math.round(S.minMap[c]||0).toLocaleString('id-ID')+'" inputmode="numeric" style="width:130px;text-align:right" aria-label="Minimum '+esc(c)+'"></label>'}).join('')+'</div></div>'}
function cmpBlock(){
  var d=ui.date,vs=visSales(),a=0,b=0,n=0;vs.forEach(function(s){var l=dapList(s,d).filter(function(o){return o.on});a+=sum(l,function(o){return o.t});n+=l.length;b+=beDay(s,d)});
  var tot=dayTot(d),z=status(a,b),tz=status(tot.dap,tot.be);
  function bx(t,a,b,z,c,x){return'<div class="card '+c+'"><div class="row"><b>'+t+'</b><span class="sp"></span><span class="tag '+z.k+'">'+z.t+'</span></div><div class="row" style="margin-top:6px"><div class="big">'+jt(a)+'</div><span class="sub">dari BE '+jt(b)+x+'</span></div><div class="bar" style="margin-top:8px"><i class="'+z.k+'" style="width:'+(b?Math.min(100,Math.round(a/b*100)):0)+'%"></i></div></div>'}
  var lbl=ui.sName?esc(short(ui.sName)):(ui.team==='Semua'?'Tampil di layar':'Tim '+ui.team);
  return'<div class="g g2">'+bx(lbl+' · '+dowOf(d),a,b,z,'c-pk',' · '+n+' toko')+bx('Semua salesman · '+dowOf(d),tot.dap,tot.be,tz,'',' · '+tot.n+' toko')+'</div>';
}
function passF(o){var q=ui.q.toLowerCase(),x=o.x;
  if(ui.chf!=='Semua'&&x.ch!==ui.chf)return false;if(q&&x.nama.toLowerCase().indexOf(q)<0&&x.id.toLowerCase().indexOf(q)<0)return false;
  if(ui.pkf!=='Semua'&&pkOf(x)!==ui.pkf)return false;
  if(!statusPass(ui.stf,x))return false;if(ui.stf==='PomBelum'&&pomMiss(x.id)===0)return false;if(ui.stf==='Belum'&&x.act>0)return false;if(ui.stf==='Ada'&&!(x.act>0))return false;if(ui.stf==='Capai'&&!(x.tgt&&x.act>=x.tgt))return false;
  if(ui.onlyOn&&!o.on)return false;return true}
function mainRows(s,d){var all=dapList(s,d),list=all.filter(passF);
  list.sort(function(a,b){return ui.sort==='rank'?a.rank-b.rank:ui.sort==='nama'?a.x.nama.localeCompare(b.x.nama):ui.sort==='act'?b.x.act-a.x.act:ui.sort==='gap'?(b.x.tgt-b.x.act)-(a.x.tgt-a.x.act):b.t-a.t});
  return{all:all,list:list}}
function totVal(c,items){var v=varOf(c);
  if(c==='gsMssPct'){var t=sum(items,function(o){return varOf('gsMssT').v(o)}),a=sum(items,function(o){return varOf('gsMssA').v(o)});return t?a/t:0}
  if(v.k==='r'||v.k==='q')return sum(items,function(o){return +v.v(o)||0});return null}
function totCell(c,items,first){var v=varOf(c),t=totVal(c,items);
  if(first)return'<td>GRAND TOTAL</td>';if(t===null)return'<td></td>';
  return'<td class="r num">'+(v.k==='p'?Math.round(t*100)+'%':v.k==='r'?rp(t):nfmt(t))+'</td>'}
function tblHtml(list,cols,d,sw,tot){
  var head='<tr>'+(sw?'<th class="noprint">Masuk</th>':'')+cols.map(function(c){var v=varOf(c);return'<th'+(v.k!=='t'?' class="r"':'')+'>'+esc(v.l)+'</th>'}).join('')+'</tr>';
  var body=list.map(function(o){return'<tr class="'+(sw&&!o.on?'off noprint':'')+'">'+(sw?'<td class="noprint"><button class="sw'+(o.on?' on':'')+'" data-t="'+esc(o.x.s+'|'+o.x.id)+'" aria-label="Masukkan '+esc(o.x.nama)+' ke DAP"></button></td>':'')+cols.map(function(c){return cellHtml(varOf(c),o,d)}).join('')+'</tr>'}).join('');
  var foot=tot?'<tfoot><tr class="gt">'+(sw?'<td class="noprint"></td>':'')+cols.map(function(c,i){return totCell(c,tot,i===0)}).join('')+'</tr></tfoot>':'';
  return'<div class="tw" style="margin-top:8px"><table><thead>'+head+'</thead><tbody>'+body+'</tbody>'+foot+'</table></div>'}
/* ---- halaman & dokumen ---- */
function statusPass(stf,x){if(stf==='GsBelum'&&!gsBad(x.id,6,'YES'))return false;if(stf==='PicosBelum'&&!gsBad(x.id,8,'CAPAI'))return false;if(stf==='MssBelum'&&!gsBad(x.id,9,'CAPAI'))return false;if(stf==='PomGsBelum'&&!gsBad(x.id,10,'CAPAI'))return false;if(stf==='PomBelum'&&pomMiss(x.id)===0)return false;if(stf==='Belum'&&x.act>0)return false;if(stf==='Ada'&&!(x.act>0))return false;if(stf==='Capai'&&!(x.tgt&&x.act>=x.tgt))return false;return true}
function sortBy(l,by,dir){return l.sort(function(a,b){return dir==='asc'?mv(a,by)-mv(b,by):mv(b,by)-mv(a,by)})}
function pageRows(pg,s,d){
  if(pg.src==='dap')return mainRows(s,d).list;
  if(pg.src==='same')return mainRows(s,d).list.filter(function(o){return o.on});
  var l=dapList(s,d,pg.src==='all').filter(function(o){return statusPass(pg.stf,o.x)});
  sortBy(l,pg.by,pg.dir);return pg.n>0?l.slice(0,pg.n):l}
function pageRowsJoin(pg,vs,d){var all=[];vs.forEach(function(s){all=all.concat(pageRows(pg,s,d))});if(pg.src==='top'||pg.src==='all'){sortBy(all,pg.by,pg.dir);if(pg.n>0)all=all.slice(0,pg.n)}return all}
function katRows(pg,vs,d){
  var acc={};
  vs.forEach(function(s){var stores=pg.katScope==='all'?storesOf(s):mainRows(s,d).all.filter(function(o){return o.on}).map(function(o){return o.x});
    stores.forEach(function(x){var e=S.l3&&S.l3[x.id];if(!e)return;var m=dimOf(e,pg.katBy);Object.keys(m).forEach(function(k){var a=m[k],t=acc[k]||(acc[k]=[0,0,0,0,0,0]);for(var i=0;i<6;i++)t[i]+=(a[i]||0)})})});
  var names=Object.keys(acc).sort(function(a,b){return acc[b][0]-acc[a][0]});if(pg.katN>0)names=names.slice(0,pg.katN);
  var sumL=sum(names,function(k){return acc[k][0]}),who=vs.length===1?vs[0]:'ALL';
  function build(name,a,tot){var v={kA:a[2],kL:a[0],kB:a[3],kQ:a[1],kQA:a[4],kQB:a[5]},keys={};
    Object.keys(v).forEach(function(c){var key='kt|'+who+'|'+pg.katBy+'|'+name+'|'+c;keys[c]=key;if(S.ov[key]!==undefined)v[c]=S.ov[key]});
    v.kG=v.kL?v.kA/v.kL:0;v.kS=sumL?(tot?1:(a[0]/sumL)):0;return{name:name,v:v,keys:keys,tot:!!tot}}
  var rows=names.map(function(k){return build(k,acc[k],false)}),T=[0,0,0,0,0,0];
  names.forEach(function(k){for(var i=0;i<6;i++)T[i]+=acc[k][i]});
  return{rows:rows,total:build('TOTAL',T,true)}}
var CAP={landscape:22,portrait:36};
function secCols(sec){var pg=sec.pg,c=pg.cols.slice();if(pg.type==='pomsum')return[];if(pg.type==='kategori'){c=c.filter(function(x){return KBY[x]});return c.length?c:['kA','kL','kB','kG']}
  c=c.filter(function(x){return !KBY[x]});if(!c.length)c=PRESETS.Standar.slice();if(pg.join&&c.indexOf('sales')<0)c.unshift('sales');return c}
var WCAP={portrait:58,landscape:90};
function bandsOf(cols,per,orient,extra){var b=[];
  if(!per){var cap=(WCAP[orient]||110)-(extra||0),tot=sum(cols,function(c){return varOf(c).w});if(!orient||tot<=cap)return[cols];
    var cur=[],cw=0;cols.forEach(function(c){var w=varOf(c).w;if(cur.length&&cw+w>cap){b.push(cur);cur=[];cw=0;if(c!=='nama'&&cols.indexOf('nama')>-1){cur.push('nama');cw=varOf('nama').w}}cur.push(c);cw+=w});if(cur.length)b.push(cur);return b}
  if(per>=cols.length)return[cols];for(var i=0;i<cols.length;i+=per)b.push(cols.slice(i,i+per));return b.map(function(g,i){return(i>0&&g.indexOf('nama')<0)?['nama'].concat(g):g})}
function buildDoc(){
  var d=ui.date,vs=visSales(),secs=[],ord=S.doc.order,one=S.doc.merge==='one';
  function mk(pg,sn,list){var sec={pg:pg,s:sn,vs:list};
    if(pg.type==='pomsum'){sec.items=list}else if(pg.type==='kategori'){sec.kat=katRows(pg,list,d);sec.items=sec.kat.rows}else{sec.items=pg.join?pageRowsJoin(pg,vs,d):pageRows(pg,list[0],d)}return sec}
  function add(pg,s){if(pg.join)secs.push(mk(pg,null,vs));else secs.push(mk(pg,s,[s]))}
  if(ord==='halaman'){S.pages.forEach(function(pg){if(pg.join)add(pg);else vs.forEach(function(s){add(pg,s)})})}
  else{vs.forEach(function(s){S.pages.forEach(function(pg){if(!pg.join)add(pg,s)})});S.pages.forEach(function(pg){if(pg.join)add(pg)})}
  var sheets=[],cur=null;
  secs.forEach(function(sec){var pg=sec.pg,cols=secCols(sec),bands=bandsOf(cols,pg.perRow,pg.orient,pg.type==='kategori'?16:0),nb=bands.length,cap=CAP[pg.orient]||22,per=Math.max(3,Math.floor((cap-6)/nb)-1),items=sec.items,chunks=[];
    for(var i=0;i<Math.max(items.length,1);i+=per)chunks.push(items.slice(i,i+per));
    chunks.forEach(function(ch,ci){var last=ci===chunks.length-1,need=2+nb*(ch.length+1+(sec.kat&&last?1:0));
      var effNew=!one&&pg.newPage!==false;
      var startNew=!cur||cur.orient!==pg.orient||ci>0||(effNew&&cur.parts.length>0)||(ord==='salesman'&&sec.s!==cur.lastS)||(cur.used+need>cap);
      if(startNew){cur={orient:pg.orient,parts:[],used:0,lastS:sec.s,gkey:ord==='salesman'?(sec.s||'Semua salesman'):pg.id,glabel:ord==='salesman'?(sec.s||'Semua salesman'):pg.title};sheets.push(cur)}
      cur.parts.push({sec:sec,ch:ch,ci:ci,last:last,bands:bands,cols:cols});cur.used+=need;cur.lastS=sec.s})});
  var cnt={},tot={};sheets.forEach(function(sh){tot[sh.gkey]=(tot[sh.gkey]||0)+1});sheets.forEach(function(sh,i){cnt[sh.gkey]=(cnt[sh.gkey]||0)+1;sh.i=i;sh.gi=cnt[sh.gkey];sh.gn=tot[sh.gkey]});
  return{sheets:sheets,secs:secs}}
function katTbl(part,bc){
  var head='<tr><th>'+DIMN[part.sec.pg.katBy||'sub']+'</th>'+bc.map(function(c){var v=KBY[c];return'<th class="r">'+esc(v.l)+'</th>'}).join('')+'</tr>';
  function row(r){return'<tr'+(r.tot?' style="font-weight:800;background:#fff3c4"':'')+'><td>'+esc(r.name)+'</td>'+bc.map(function(c){var v=KBY[c],val=r.v[c],txt=v.k==='p'?Math.round(val*100)+'%':v.k==='r'?rp(val):nfmt(val);
    if(r.keys[c]&&!r.tot)return'<td class="r num edc'+(S.ov[r.keys[c]]!==undefined?' edited':'')+'" data-ek="'+esc(r.keys[c])+'" data-ev="'+val+'" title="Klik untuk edit manual">'+txt+'</td>';return'<td class="r num">'+txt+'</td>'}).join('')+'</tr>'}
  var body=part.ch.map(row).join('')+(part.last&&part.sec.kat?row(part.sec.kat.total):'');
  return'<div class="tw" style="margin-top:6px"><table><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>'}
function partHtml(part,d){
  var sec=part.sec,pg=sec.pg,s=sec.s,h='';
  var ttl='<b>'+esc(pg.title)+'</b>'+(s?' <span class="sub">· '+esc(s)+'</span>':' <span class="sub">· semua salesman</span>')+(part.ci>0?' <span class="tag">lanjutan</span>':'');
  var tags='';
  if(pg.src==='dap'&&pg.type==='toko'&&s){var all=dapList(s,d),on=all.filter(function(o){return o.on}),tot=sum(on,function(o){return o.t}),be=beDay(s,d),z=status(tot,be),bed=S.ov['be|'+d+'|'+s]!==undefined;
    tags='<span class="sub">'+on.length+'/'+all.length+' toko · DAP '+jt(tot)+' / <span class="edc'+(bed?' edited':'')+'" data-ek="be|'+d+'|'+esc(s)+'" data-ev="'+be+'" title="Klik untuk edit BE harian">BE '+jt(be)+'</span></span><span class="tag '+z.k+'">'+(be||tot?z.t:'Libur')+'</span><span class="noprint row" style="gap:6px"><button class="pill sm" data-all="'+esc(s)+'|1">Masukkan semua</button><button class="pill sm" data-all="'+esc(s)+'|0">Kosongkan</button></span>'}
  else tags='<span class="sub">'+sec.items.length+(pg.type==='pomsum'?' salesman':pg.type==='kategori'?' kategori':' toko')+'</span>';
  h+='<div class="row" style="margin-top:'+(part.sec.firstInSheet?0:14)+'px">'+ttl+'<span class="sp"></span>'+tags+'</div>';
  if(pg.type==='pomsum')return h+pomTbl(part.ch);if(!sec.items.length)return h+'<div class="sub" style="margin:8px 0">Tidak ada data untuk halaman ini pada hari/filter ini.</div>';
  part.bands.forEach(function(bc,bi){h+=pg.type==='kategori'?katTbl(part,bc):tblHtml(part.ch,bc,d,pg.src==='dap'&&bi===0,part.last?(pg.src==='dap'?sec.items.filter(function(o){return o.on}):sec.items):null)});
  return h}
var LOGO='<svg class="lg" viewBox="0 0 200 200" width="38" height="38" aria-hidden="true"><defs><linearGradient id="lgx" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A9C6FA"/><stop offset="1" stop-color="#7AA2F2"/></linearGradient></defs><g transform="translate(100 100) rotate(-24)"><path d="M-92 0 A92 30 0 0 1 92 0" fill="none" stroke="#C6D8FC" stroke-width="8" stroke-linecap="round"/><g transform="rotate(24)"><circle r="50" fill="url(#lgx)"/></g><path d="M-92 0 A92 30 0 0 0 92 0" fill="none" stroke="#C6D8FC" stroke-width="8" stroke-linecap="round"/><circle cx="85.3" cy="11.2" r="12" fill="#FFC9B3"/></g></svg>';
function brandHtml(){return'<span class="rbrand">'+LOGO+'<span class="bt"><b>Rincha</b><small>MONITORING ENVIRONMENT</small></span></span>'}
function achTag(p){var k=p>=1?'ok':p>=.6?'lo':'no';return'<span class="tag '+k+'">'+Math.round(p*100)+'%</span>'}
function pomTbl(list,bare){
  var P=S.pom;if(!P)return'<div class="sub" style="margin:8px 0">Belum ada data POM. Upload Excel yang memuat sheet POM DESEMBER dan POM PER OUTLET.</div>';
  var fk=pomFocus(),keys=fk.concat(P.sum&&Object.keys(P.sum).some(function(n){return P.sum[n].TOTAL})?['TOTAL']:[]);
  var h1='<tr><th rowspan="2">Salesman</th>'+keys.map(function(k){return'<th colspan="'+(k==='TOTAL'?3:4)+'" class="c" style="border-left:2px solid #fff">'+esc(k==='TOTAL'?'TOTAL POM':pomLbl(k))+'</th>'}).join('')+'</tr>';
  var h2='<tr>'+keys.map(function(k){return'<th class="r" style="border-left:2px solid #fff">Act/Tgt</th><th class="r">Ach</th><th class="r">Sisa</th>'+(k==='TOTAL'?'':'<th class="r">Harian</th>')}).join('')+'</tr>';
  var T={};
  var body=list.map(function(s){var m=pomSum(s)||{};return'<tr><td>'+esc(short(s))+'</td>'+keys.map(function(k){var z=m[k];if(!z)return'<td class="r" style="border-left:2px solid #eee">-</td><td></td><td></td>'+(k==='TOTAL'?'':'<td></td>');var t=T[k]||(T[k]={t:0,a:0,sisa:0,hr:0});t.t+=z.t;t.a+=z.a;t.sisa+=z.sisa;t.hr+=z.hr;
    return'<td class="r num" style="border-left:2px solid #eee">'+nfmt(z.a)+' / '+nfmt(z.t)+'</td><td class="r">'+(z.t?achTag(z.a/z.t):'-')+'</td><td class="r num">'+nfmt(z.sisa)+'</td>'+(k==='TOTAL'?'':'<td class="r num">'+nfmt(z.hr)+'</td>')}).join('')+'</tr>'}).join('');
  var foot='<tfoot><tr class="gt"><td>GRAND TOTAL</td>'+keys.map(function(k){var t=T[k]||{t:0,a:0,sisa:0,hr:0};return'<td class="r num">'+nfmt(t.a)+' / '+nfmt(t.t)+'</td><td class="r">'+(t.t?achTag(t.a/t.t):'-')+'</td><td class="r num">'+nfmt(t.sisa)+'</td>'+(k==='TOTAL'?'':'<td class="r num">'+nfmt(t.hr)+'</td>')}).join('')+'</tr></tfoot>';
  return'<div class="tw" style="margin-top:8px"><table class="pomt"><thead>'+h1+h2+'</thead><tbody>'+body+'</tbody>'+foot+'</table></div>'}
function pomCard(){
  if(!S.pom)return'';var vs=visSales(),P=S.pom;
  var tot=0,got=0;S.stores.forEach(function(x){if(x.s&&vs.indexOf(x.s)>-1){tot++;if(pomMiss(x.id)===0)got++}});
  var miss=S.stores.filter(function(x){return vs.indexOf(x.s)>-1&&pomMiss(x.id)>0}).length;
  return'<div class="card c-bl2 noprint" style="margin-bottom:16px"><div class="row"><h2>Indikator POM</h2><span class="sub">Toko yang belum POM jadi kandidat prioritas masuk DAP</span><span class="sp"></span><span class="tag">'+miss+' toko belum POM lengkap</span><span class="tag ok">'+got+' lengkap</span></div><div class="row" style="margin-top:8px"><span class="sub">Pakai di: urutan top DAP → "Belum POM terbanyak" · filter status → "Belum POM" · kolom di kertas → grup POM</span><span class="sp"></span><button class="pill sm" id="pomrank">Urutkan DAP: belum POM terbanyak</button></div>'+pomTbl(vs)+'</div>'}
function sheetHtml(sh,d){
  var title=sh.parts[0].sec.pg.type?'':'';var body=sh.parts.map(function(p,i){p.sec.firstInSheet=(i===0);return partHtml(p,d)}).join('');
  return'<div class="sheet '+(sh.orient==='portrait'?'port':'land')+'" id="sheet-'+sh.i+'"><div class="sheet-h">'+brandHtml()+'<span class="vsep"></span><b>DAP · '+esc(sh.glabel)+'</b><span class="sub">'+dowOf(d)+' '+d.slice(8)+'/'+d.slice(5,7)+'/'+d.slice(0,4)+'</span><span class="sp"></span><span class="tag">Halaman '+sh.gi+' dari '+sh.gn+'</span><span class="tag">'+(sh.orient==='portrait'?'Portrait':'Landscape')+'</span></div>'+body+'</div>'}
function pageMap(doc){
  if(!doc.sheets.length)return'';var g0=doc.sheets[0].gkey,mine=doc.sheets.filter(function(s){return s.gkey===g0});
  return'<div class="pmap"><div class="row"><b>Peta halaman</b><span class="sub">'+esc(mine[0].glabel)+' · '+mine.length+' halaman · total '+doc.sheets.length+' halaman cetak</span></div><div class="thumbs">'+mine.map(function(sh){var rows=sum(sh.parts,function(p){return p.ch.length});
    return'<button class="thumb '+(sh.orient==='portrait'?'port':'land')+'" data-goto="sheet-'+sh.i+'" title="Ke halaman '+sh.gi+'"><span class="tn">Hal '+sh.gi+'</span><span class="tl">'+sh.parts.map(function(p){return'<i style="width:'+(60+Math.min(40,p.ch.length*3))+'%"></i><i></i><i></i>'}).join('')+'</span><span class="tt">'+esc(sh.parts.map(function(p){return p.sec.pg.title}).filter(function(v,i,a){return a.indexOf(v)===i}).join(' + '))+'</span><span class="tr">'+rows+' baris</span></button>'}).join('')+'</div></div>'}
function renderTable(){
  var chs={};S.stores.forEach(function(x){chs[x.ch]=1});
  var cf=$('#chf');if(cf&&cf.options.length<2){cf.innerHTML='<option>Semua</option>'+Object.keys(chs).sort().map(function(c){return'<option>'+esc(c)+'</option>'}).join('');cf.value=ui.chf}
  var doc=buildDoc(),d=ui.date;
  $('#tbl').innerHTML=doc.sheets.length?doc.sheets.map(function(sh){return sheetHtml(sh,d)}).join(''):'<div class="sub">Tidak ada salesman atau halaman.</div>';
  var pm=$('#pmap');if(pm)pm.innerHTML=pageMap(doc);
  $('#cmp').innerHTML=cmpBlock();
}
function fitInfo(pg){if(pg.type==='pomsum')return{pct:92,nb:1};var cols=pg.type==='kategori'?pg.cols.filter(function(c){return KBY[c]}):pg.cols.filter(function(c){return !KBY[c]}),bs=bandsOf(cols,pg.perRow,pg.orient,pg.type==='kategori'?16:0),mx=Math.max.apply(null,bs.map(function(b){return sum(b,function(c){return varOf(c).w})}).concat([0]))+(pg.type==='kategori'?16:0),cap=WCAP[pg.orient]||90;return{pct:Math.round(mx/cap*100),nb:bs.length}}
function sel2(f,opts,v){return'<select class="sel" data-pf="'+f+'">'+opts.map(function(o){return'<option value="'+o[0]+'"'+(String(o[0])===String(v)?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'}
function swb(f,on,lbl){return'<label class="row" style="gap:6px;font-weight:700"><button class="sw'+(on?' on':'')+'" data-pfsw="'+f+'" aria-label="'+lbl+'"></button>'+lbl+'</label>'}
function pageCfg(p){
  if(p.type==='pomsum')return'<div class="row" style="gap:8px"><span class="sub">Tabel progres POM per salesman (Target, Actual, Ach, Sisa, Target Harian per grup) diambil otomatis dari sheet POM.</span>'+sel2('orient',[['landscape','Kertas landscape'],['portrait','Kertas portrait']],p.orient)+swb('newPage',p.newPage!==false,'Mulai halaman baru')+'</div>';var kat=p.type==='kategori',h='<div class="row" style="gap:8px">'+sel2('type',[['toko','Tabel toko'],['kategori','Tabel per kategori']],p.type);
  if(!kat){h+=sel2('src',[['dap','Isi: list toko DAP'],['same','Isi: sama dgn halaman 1'],['top','Isi: Top N toko JKS hari itu'],['all','Isi: semua toko salesman']],p.src);
    if(p.src==='top'||p.src==='all')h+=sel2('by',[['l3o','urut Omset L3M'],['l3q','urut Qty L3M'],['lmo','urut Omset bulan lalu'],['tgt','urut Target DAP'],['tbl','urut Target bulan'],['act','urut Actual MTD'],['gap','urut GAP bulan'],['pomgap','urut Belum POM terbanyak']],p.by)+sel2('dir',[['desc','Terbesar'],['asc','Terkecil']],p.dir)+sel2('n',[[5,'Top 5'],[10,'Top 10'],[15,'Top 15'],[20,'Top 20'],[30,'Top 30'],[50,'Top 50'],[0,'Semua']],p.n)+sel2('stf',[['Semua','Semua status'],['Belum','Belum omset'],['PomBelum','Belum POM'],['GsBelum','Belum Green Store'],['PicosBelum','PICOS belum capai'],['MssBelum','MSS belum capai'],['PomGsBelum','POM (GS) belum capai'],['Ada','Ada omset'],['Capai','Capai target']],p.stf)}
  else h+=sel2('katBy',[['sub','Baris: SubBrand'],['brand','Baris: Brand'],['kat','Baris: Kategori'],['prin','Baris: Principal']],p.katBy)+sel2('katScope',[['dap','Dari toko DAP hari itu'],['all','Dari semua toko salesman']],p.katScope)+sel2('katN',[[5,'Top 5'],[8,'Top 8'],[12,'Top 12'],[20,'Top 20'],[0,'Semua']],p.katN);
  h+=sel2('orient',[['landscape','Kertas landscape'],['portrait','Kertas portrait']],p.orient)+swb('newPage',p.newPage!==false,'Mulai halaman baru')+(kat?'':swb('join',!!p.join,'Gabung semua salesman'))+'</div>';
  return h}
function ncols(p){return p.cols.filter(function(c){return p.type==='kategori'?KBY[c]:!KBY[c]}).length}
function perSheet(p,nb){var cap=CAP[p.orient]||22;return Math.max(3,Math.floor((cap-2)/nb)-1)}
function pgBox(p,i){
  var fi=fitInfo(p),fk=fi.pct<=100?(fi.pct>85?'lo':'ok'):'no',act=i===Math.min(ui.pg,S.pages.length-1),kat=p.type==='kategori';
  var presets=(kat||p.type==='pomsum')?'':Object.keys(PRESETS).map(function(k){return'<button class="pill sm" data-p="'+k+'">'+k+'</button>'}).join('');
  var src=p.type==='pomsum'?'progres POM':kat?'per '+DIMN[p.katBy||'sub']:({dap:'list DAP',same:'= halaman 1',top:'Top '+(p.n||'semua')+' JKS',all:'semua toko'})[p.src];
  var chips=p.type==='pomsum'?'<span class="sub" style="align-self:center">Kolom otomatis dari sheet POM, tidak perlu pick and drag</span>':p.cols.length?p.cols.map(function(c,k){return'<span class="chip" draggable="true" data-col="'+k+'" data-pgi="'+i+'">'+(k+1)+'. '+esc(varOf(c).l)+'<button class="x" data-rm="'+k+'" data-pgi="'+i+'" aria-label="Hapus kolom">×</button></span>'}).join(''):'<span class="sub" style="align-self:center">Tarik variabel ke sini</span>';
  return'<div class="pgbox'+(act?' act':'')+'" data-pgi="'+i+'"><div class="row"><span class="pgno">Hal '+(i+1)+'</span><input class="inp" data-pf="title" value="'+esc(p.title)+'" style="flex:1;min-width:120px" aria-label="Judul halaman"><button class="pill sm" data-pgmv="-1" title="Geser ke kiri">←</button><button class="pill sm" data-pgmv="1" title="Geser ke kanan">→</button><button class="pill sm" data-pgdup="1">Duplikat</button>'+(S.pages.length>1?'<button class="pill sm" data-pgdel="1">Hapus</button>':'')+'</div>'+
  '<div class="row" style="margin-top:8px;gap:6px"><span class="tag">'+src+'</span><span class="tag">'+(p.orient==='portrait'?'Portrait':'Landscape')+'</span>'+(p.join?'<span class="tag">Semua salesman</span>':'')+'<span class="sp"></span><span class="tag '+fk+'">'+fi.pct+'% lebar'+(fi.nb>1?' · '+fi.nb+' tabel':'')+'</span></div>'+(p.type==='pomsum'?'':'<div class="row perrow" style="margin-top:8px;gap:8px"><b>'+ncols(p)+' kolom</b>'+sel2('perRow',[[0,'Otomatis (pas lebar kertas)'],[2,'2 kolom per baris'],[3,'3 kolom per baris'],[4,'4 kolom per baris'],[5,'5 kolom per baris'],[6,'6 kolom per baris'],[7,'7 kolom per baris'],[8,'8 kolom per baris'],[9,'9 kolom per baris'],[10,'10 kolom per baris']],p.perRow)+'<span class="sub">→ '+fi.nb+' tabel bertumpuk · ±'+perSheet(p,fi.nb)+' baris data per lembar</span></div>')+
  '<div class="bar" style="margin:8px 0"><i class="'+fk+'" style="width:'+Math.min(100,fi.pct)+'%"></i></div>'+
  '<div class="paper" data-pgi="'+i+'">'+chips+'</div>'+
  '<div class="row" style="margin-top:8px;gap:6px">'+presets+'</div>'+
  '<details class="cfg"'+(act?' open':'')+'><summary>Atur halaman</summary>'+pageCfg(p)+'</details></div>'}
function pagesBar(){
  var boxes=S.pages.map(pgBox).join('');
  var gsOld=S.gs&&Object.keys(S.gs).length&&!Object.keys(S.gs).some(function(k){return S.gs[k].length>=11})&&S.pages.some(function(p){return p.cols.some(function(c){return /^gs(Status|Rem|PicosR|MssR|PomR)$/.test(c)})});
  var warn=gsOld?'<div class="card c-ye noprint" style="margin-bottom:12px"><b>Data GreenStore di browser ini versi lama (belum ada Status & Remarks).</b> Upload ulang file GreenStore (Store Performance) di menu Upload supaya kolom remarks terisi.</div>':'';
  var add='<div class="pgadd" ><b>+ Tambah halaman</b><div class="row" style="justify-content:center;gap:6px;margin-top:8px"><button class="pill sm" data-addpg="dap">DAP</button><button class="pill sm" data-addpg="top">Top 10 JKS</button><button class="pill sm" data-addpg="green">GreenStore</button><button class="pill sm" data-addpg="kat">Per kategori</button><button class="pill sm" data-addpg="poms">Toko belum POM</button><button class="pill sm" data-addpg="pom">Progres POM</button><button class="pill sm" data-addpg="belum">Belum omset</button><button class="pill sm" data-addpg="blank">Sama dgn hal 1</button></div></div>';
  return warn+'<div class="noprint" style="margin-bottom:16px"><div class="row" style="margin-bottom:10px"><h2>Halaman dokumen</h2><span class="sub">Satu kotak = satu halaman. Tarik variabel dari kiri ke kotak yang butuh.</span></div><div class="pgrid">'+boxes+add+'</div></div>'}
var FONTS=[['Montserrat','Montserrat'],['Inter','Inter'],['Poppins','Poppins'],['Roboto','Roboto'],['Open Sans','Open Sans'],['Nunito','Nunito'],['Lato','Lato'],['DM Sans','DM Sans'],['Plus Jakarta Sans','Plus Jakarta Sans'],['Arial','Arial (bawaan)'],['Calibri','Calibri (bawaan Windows)'],['Times New Roman','Times New Roman'],['Courier New','Courier New (mono)']];
var SYSF={Arial:1,Calibri:1,'Times New Roman':1,'Courier New':1};
function applyFont(){var f=S.font||{web:'Montserrat',dap:'Montserrat',ds:1},fam={Poppins:1};[f.web,f.dap].forEach(function(n){if(n&&!SYSF[n])fam[n]=1});
  var href='https://fonts.googleapis.com/css2?'+Object.keys(fam).map(function(n){return'family='+n.replace(/ /g,'+')+':wght@400;500;600;700;800'}).join('&')+'&display=swap';
  var l=document.getElementById('gfont');if(!l){l=document.createElement('link');l.id='gfont';l.rel='stylesheet';document.head.appendChild(l)}if(l.getAttribute('href')!==href)l.setAttribute('href',href);
  var r=document.documentElement.style;r.setProperty('--fw',"'"+(f.web||'Montserrat')+"'");r.setProperty('--fd',"'"+(f.dap||'Montserrat')+"'");r.setProperty('--ds',String(f.ds||1))}
function fontRow(){var f=S.font||{};function fs(k,v){return'<select class="sel" data-font="'+k+'">'+FONTS.map(function(o){return'<option value="'+o[0]+'"'+(o[0]===v?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select>'}
  return'<div class="row" style="margin-top:10px;padding-top:10px;border-top:2px dashed #cdbcc6"><b>Font</b><span class="sub">Tampilan web</span>'+fs('web',f.web)+'<span class="sub">Hasil DAP (layar, PDF, cetak)</span>'+fs('dap',f.dap)+'<span class="sub">Ukuran DAP</span><select class="sel" data-font="ds">'+[[.8,'Kecil (80%)'],[.9,'Agak kecil (90%)'],[1,'Normal (100%)'],[1.1,'Agak besar (110%)'],[1.25,'Besar (125%)']].map(function(o){return'<option value="'+o[0]+'"'+(+f.ds===o[0]?' selected':'')+'>'+o[1]+'</option>'}).join('')+'</select><span class="sp"></span><span class="sub dapfont" style="font-family:var(--fd)">Contoh: Rp12.345.678 Toko Abadi Jaya</span></div>'}
function presetRow(){var L=S.presets||[];
  var chips=L.map(function(z,i){return'<span class="chip" style="cursor:default"><b>'+esc(z.name)+'</b> <small>'+z.pages.length+' hal</small> <button class="pill sm" data-prsload="'+i+'">Pakai</button> <button class="pill sm" data-prsover="'+i+'" title="Timpa preset ini dengan susunan sekarang">Timpa</button> <button class="pill sm" data-prsdel="'+i+'">✕</button></span>'}).join('');
  return'<div class="row" style="margin-top:10px;padding-top:10px;border-top:2px dashed #cdbcc6"><b>Preset</b><span class="sub">Simpan susunan halaman + kolom + font sekarang</span><input class="inp" id="prsname" placeholder="Nama preset, mis. DAP harian" style="min-width:200px"><button class="btn" data-prssave="1">Simpan preset</button></div>'+(L.length?'<div class="g-t" style="margin-top:8px">'+chips+'</div>':'<div class="sub" style="margin-top:6px">Belum ada preset tersimpan.</div>')}
function prsSnap(){return JSON.parse(JSON.stringify({pages:S.pages,doc:S.doc,font:S.font}))}
function docCard(){
  function seg(k,v,lbl){var on=S.doc[k]===v;return'<button class="pill sm'+(on?' on':'')+'" data-doc="'+k+'|'+v+'">'+lbl+'</button>'}
  return'<div class="card noprint" style="margin-bottom:16px"><div class="row"><h2>Dokumen</h2><b style="margin-left:8px">Urut</b>'+seg('order','salesman','Per salesman dulu')+seg('order','halaman','Per jenis halaman dulu')+'<b style="margin-left:8px">Halaman</b>'+seg('merge','sep','Terpisah (sesuai pengaturan tiap halaman)')+seg('merge','one','Satu halaman (semua digabung)')+'<span class="tag" title="Perkiraan jumlah lembar kertas yang tercetak">'+buildDoc().sheets.length+' lembar cetak</span><span class="sp"></span><button class="btn" id="prn">Cetak / PDF</button><button class="btn or" id="xls">Export Excel</button><button class="btn w" data-resetov="1">Reset edit ('+Object.keys(S.ov).length+')</button></div>'+fontRow()+presetRow()+'</div>'}
function poolGroups(types){
  var q=ui.vq.toLowerCase(),h='';
  function used(id){var u=[];S.pages.forEach(function(p,i){if(p.cols.indexOf(id)>-1)u.push(i+1)});return u}
  function chip(id,l){var u=used(id);return'<span class="chip'+(u.length?' used':'')+'" draggable="true" data-pool="'+esc(id)+'" title="Tarik ke kotak halaman, atau klik untuk tambah ke halaman aktif">'+(u.length?'✓ ':'+ ')+esc(l)+(u.length?' <small>H'+u.join(',')+'</small>':'')+'</span>'}
  if(types.toko){
    h+=['Toko','Target','Omset','Status','POM','GreenStore'].map(function(g){var vs=VARS.filter(function(v){return v.g===g&&(!q||v.l.toLowerCase().indexOf(q)>-1)});if(!vs.length)return'';var extra=g==='POM'&&S.pom?S.pom.groups.map(function(z){return chip('pom|'+z.key,'POM '+z.label.split('/')[0])}).join(''):'';return'<div style="margin-bottom:10px"><div class="sub" style="font-weight:800;text-transform:uppercase;letter-spacing:.05em">'+g+'</div><div class="g-t">'+vs.map(function(v){return chip(v.id,v.l)}).join('')+extra+'</div></div>'}).join('');
    var cats=catList(ui.catT,ui.catM).filter(function(n){return !q||n.toLowerCase().indexOf(q)>-1}).slice(0,q?40:14);
    h+='<div style="margin-bottom:10px"><div class="sub" style="font-weight:800;text-transform:uppercase;letter-spacing:.05em">Kategori sebagai kolom toko</div><div class="row" style="margin:6px 0">'+sel('catM',[['o','Omset'],['q','Qty (ctn)']],ui.catM)+sel('catT',[['sub','SubBrand'],['brand','Brand'],['kat','Kategori'],['prin','Principal']],ui.catT)+'</div>'+(cats.length?'<div class="g-t">'+cats.map(function(n){return chip('c|'+ui.catM+'|'+ui.catT+'|'+n,n)}).join('')+'</div>':'<div class="sub">Belum ada data kategori.</div>')+'</div>'}
  if(types.kategori)h+='<div style="margin-bottom:10px"><div class="sub" style="font-weight:800;text-transform:uppercase;letter-spacing:.05em">Metrik per kategori (halaman bertipe kategori)</div><div class="g-t">'+KVARS.filter(function(v){return !q||v.l.toLowerCase().indexOf(q)>-1}).map(function(v){return chip(v.id,v.l)}).join('')+'</div></div>';
  return h}
function poolHtml(){var t={};S.pages.forEach(function(p){t[p.type==='kategori'?'kategori':'toko']=1});var cp=curP();return'<div class="sub" style="margin-bottom:8px">Klik chip = masuk ke <b id="actlbl">Hal '+(Math.min(ui.pg,S.pages.length-1)+1)+'</b></div>'+poolGroups(cp.type==='kategori'?{kategori:1,toko:t.toko}:{toko:1,kategori:t.kategori})}
function pekanCard(){
  var cf=WK(),per=S.period,n=nWeeks(per),cw=curWeek(),strip=[];
  for(var w=1;w<=n;w++){var e=weekEnd(per,w),b=w===1?per+'-01':addD(weekEnd(per,w-1),1);
    var pk=parOf(w),kind=pk==='ganjil'?'Ganjil (1&3)':pk==='genap'?'Genap (2&4)':'Tanpa 1&3 / 2&4';
    strip.push('<button class="pill'+(w===cw?' on':'')+'" data-wpar="'+w+'" title="Klik untuk ganti Ganjil / Genap / Tanpa">W'+w+' · '+(+b.slice(8))+'–'+(+e.slice(8))+' '+MONTHN[+per.slice(5)-1].slice(0,3)+' · <b>'+kind+'</b></button>')}
  var L=pkScope();
  var sp=[['','Semua salesman']].concat(salesList().map(function(x){return[x,short(x)]})),dp=[['','Semua hari']].concat(DAYS.map(function(x){return[x,x]})),cp=[['','Semua pekan'],['M','Mingguan'],['1&3','Ganjil (1&3)'],['2&4','Genap (2&4)']];
  return'<div class="card noprint" style="margin-bottom:16px"><div class="row"><h2>Pekan ganjil / genap</h2><span class="sub">Ganjil = dikunjungi minggu ke-1 dan 3, genap = minggu ke-2 dan 4, mingguan = tiap minggu. Pekan toko dibaca dari file, bisa diubah di sini atau dengan klik kolom Pekan di tabel.</span></div>'+
  '<div class="row" style="margin-top:10px"><b>Hitung minggu ke-</b>'+sel('wkmode',[['cal','Kalender: pekan yang memuat tanggal 1 = W1'],['7d','Tiap 7 hari dari tanggal 1 (1–7, 8–14, …)']],cf.mode)+(cf.mode==='cal'?'<span class="sub">Pekan mulai</span>'+sel('wkstart',[['0','Minggu'],['1','Senin']],cf.start):'')+'</div>'+
  '<div class="row" style="margin-top:10px"><b>Atur pekan</b><span class="sub">Klik W untuk ganti: Ganjil → Genap → Tanpa</span><button class="btn" data-wparswap="1">Tukar semua ganjil ↔ genap</button><button class="btn" data-wparreset="1">Kembalikan W1 ganjil, W2 genap, …</button></div><div class="row" style="margin-top:10px;gap:6px">'+strip.join('')+'</div><div class="sub" style="margin-top:6px">Periode '+per+'. Toko "Ganjil (1&3)" dikunjungi di W ber-label Ganjil, toko "Genap (2&4)" di W ber-label Genap, toko Mingguan tiap W. W1–W5 mengikuti Pekan mulai di atas dan ikut dipakai di Target & BE.</div>'+
  '<div class="row" style="margin-top:12px"><b>Atur pekan toko</b>'+sel('pkS',sp,ui.pkS||'')+sel('pkD',dp,ui.pkD||'')+sel('pkC',cp,ui.pkC||'')+'<span class="tag">'+L.length+' toko terpilih</span></div>'+
  '<div class="row" style="margin-top:8px"><button class="btn" data-pkact="M">Jadikan Mingguan</button><button class="btn" data-pkact="1&3">Jadikan Ganjil (1&3)</button><button class="btn" data-pkact="2&4">Jadikan Genap (2&4)</button><button class="btn" data-pkact="swap">Tukar ganjil ↔ genap</button><button class="btn" data-pkact="reset">Kembalikan ke data file</button></div>'+
  '<div class="sub" id="pkstat" style="margin-top:8px">'+pkStat()+'</div></div>'}
function pkStat(){var cnt={M:0,'1&3':0,'2&4':0};S.stores.forEach(function(x){var k=pkOf(x);cnt[k]=(cnt[k]||0)+1});var ed=Object.keys(S.pkOv||{}).length;return'Semua toko: Mingguan '+(cnt.M||0)+' · Ganjil '+(cnt['1&3']||0)+' · Genap '+(cnt['2&4']||0)+' · diubah manual '+ed+(ed?' <button class="pill sm" data-pkact="resetall">Hapus semua perubahan manual</button>':'')}
function pkScope(){var o=[];S.stores.forEach(function(x){if(ui.pkS&&x.s!==ui.pkS)return;if(ui.pkD&&x.hari!==ui.pkD)return;if(ui.pkC&&pkOf(x)!==ui.pkC)return;o.push(x)});return o}
function susun(){
  var sl=salesList().filter(function(n){return ui.team==='Semua'||teamOfS(n)===ui.team});
  var tabs='<button class="pill sm'+(!ui.sName?' on':'')+'" data-sn="">Semua</button>'+sl.map(function(x){return'<button class="pill sm'+(x===ui.sName?' on':'')+'" data-sn="'+esc(x)+'">'+esc(short(x))+'</button>'}).join('');
  var teams=['Semua'].concat(TEAMN).map(function(t){return'<button class="pill sm'+(t===ui.team?' on':'')+'" data-team="'+t+'">'+(t==='Semua'?'Semua tim':t)+'</button>'}).join('');
  var days=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'].map(function(dn){var dt=weekDates(ui.date)[DAYS.indexOf(dn)];return'<button class="pill sm'+(dowOf(ui.date)===dn?' on':'')+'" data-dt="'+dt+'">'+dn.slice(0,3)+' '+dt.slice(8)+'</button>'}).join('');
  var fx=compileF(S.formula||''),tm=S.tmode||'week';
  var rumus=sel('tmode',[['week','Target mingguan (limpahan GAP di menu Target & BE)'],['gap','GAP ÷ sisa kunjungan'],['sheet','Target bulan ÷ jumlah kunjungan'],['custom','Rumus sendiri']],tm);
  if(tm==='week')rumus+='<span class="sub">Bobot toko:</span>'+sel('wbasis',[['tgt','Target bulan'],['l3o','Omset L3M'],['act','Actual MTD'],['equal','Sama rata']],S.wBasis);
  var custom=tm==='custom'?'<div class="row" style="margin-top:10px"><b>Rumus</b><input class="inp" id="fml" value="'+esc(S.formula||'')+'" style="flex:1;min-width:260px" aria-label="Rumus target toko"><span class="sub">hasil = target 1 kunjungan (Rp)</span></div><div class="row" style="margin-top:8px">'+['share*wk','gap/left','tgt/visits','max(gap/left, tgt/visits)','0.5*share*wk+0.5*gap/left','l3*0.3'].map(function(x){return'<button class="pill sm" data-fx="'+esc(x)+'">'+esc(x)+'</button>'}).join('')+'</div><div class="sub" style="margin-top:8px">Variabel: <b>tgt</b> · <b>act</b> · <b>gap</b> · <b>l3</b> omset L3M/bln · <b>q3</b> qty L3M/bln · <b>left</b> sisa kunjungan · <b>visits</b> total kunjungan · <b>wk</b> target minggu salesman · <b>share</b> bobot toko · <b>be</b> BE harian · <b>n</b> jumlah toko · <b>w</b> minggu ke. Fungsi: min, max, round, abs, floor, ceil, sqrt.</div>'+(fx.err?'<div class="wn">Rumus belum valid: '+esc(fx.err)+'</div>':''):'';
  return'<div class="stag"><div class="row noprint" style="margin-bottom:14px"><div><h1>Susun DAP</h1><div class="sub">Atur halaman dokumen, isi tiap halaman, lalu cetak atau export. Semua salesman tampil berderet.</div></div></div>'+
  '<div class="card noprint" style="margin-bottom:16px"><div class="row"><b>Tim</b>'+teams+'</div><div class="row" style="margin-top:10px"><b>Salesman</b>'+tabs+'</div><div class="row" style="margin-top:10px">'+dateBar()+'<b>Hari</b>'+days+'<span class="sub">Minggu ke-'+weekNo(ui.date)+'</span></div>'+
  '<div class="row" style="margin-top:10px"><b>Rumus target toko</b>'+rumus+'</div>'+custom+warnPeriod(ui.date)+'</div><div id="cmp" style="margin-bottom:16px" class="noprint"></div>'+
  docCard()+pomCard()+pekanCard()+
  '<div class="pwrap"><div class="card c-ye pool-card noprint"><h2>Variabel</h2><input class="inp" id="vq" placeholder="Cari variabel atau kategori" value="'+esc(ui.vq)+'" style="width:100%;margin:10px 0" aria-label="Cari variabel"><div id="pool">'+poolHtml()+'</div></div><div>'+pagesBar()+'<div class="card noprint"><div id="pmap"></div></div></div></div>'+
  minCard()+
  '<div class="card noprint" style="margin-bottom:16px"><div class="row"><h2>Pemilihan otomatis toko DAP</h2><span class="sub">Toko di luar top tidak masuk DAP otomatis (bisa dimasukkan manual)</span></div><div class="row" style="margin-top:10px"><span class="sub">Muat</span>'+sel('pages',[[1,'1 halaman'],[2,'2 halaman']],S.pages_)+'<span class="sub">Top</span>'+sel('topn',[['auto','Otomatis ('+(S.pages_*ROWS)+' toko)'],['all','Semua toko'],[10,'10'],[15,'15'],[20,'20'],[25,'25'],[30,'30'],[40,'40'],[50,'50'],[60,'60']],S.topN)+'<span class="sub">berdasarkan</span>'+sel('rankby',[['l3o','Omset L3M'],['l3q','Qty L3M'],['tgt','Target DAP'],['act','Actual MTD'],['gap','GAP bulan'],['pomgap','Belum POM terbanyak'],['tbl','Target bulan']],S.rankBy)+
  '<label class="row" style="gap:6px;font-weight:700"><button class="sw'+(S.scaleBE?' on':'')+'" id="scale" aria-label="Skala ke BE harian"></button>Skala target ke BE harian</label></div></div>'+
  '<div class="card noprint" style="margin-bottom:16px"><div class="row"><h2>Filter halaman DAP</h2><span class="sp"></span><input class="inp" id="q" placeholder="Cari toko" value="'+esc(ui.q)+'" aria-label="Cari toko"><select class="sel" id="chf"><option>Semua</option></select>'+
  sel('pkf',[['Semua','Semua pekan'],['M','Mingguan'],['1&3','Ganjil (1&3)'],['2&4','Genap (2&4)']],ui.pkf)+sel('stf',[['Semua','Semua status omset'],['Belum','Belum omset'],['PomBelum','Belum POM'],['GsBelum','Belum Green Store'],['PicosBelum','PICOS belum capai'],['MssBelum','MSS belum capai'],['PomGsBelum','POM (GS) belum capai'],['Ada','Ada omset'],['Capai','Capai target bulan']],ui.stf)+sel('sort',[['rank','Urut: peringkat top'],['tgt','Urut: target DAP'],['nama','Urut: nama'],['act','Urut: actual'],['gap','Urut: GAP']],ui.sort)+
  '<label class="row" style="gap:6px;font-weight:700"><button class="sw'+(ui.onlyOn?' on':'')+'" id="onlyon" aria-label="Hanya yang masuk"></button>Hanya yang masuk</label></div></div>'+
  '<div id="tbl"></div></div>';
}
/* ---- data contoh ---- */
function loadDemo(){
  var seed=7;function R(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}
  function pick(a){return a[Math.floor(R()*a.length)]}
  var team={Arjuna:['Hendra Mulya','Lie Steven Budi Mulyono','Mikael Pangomoan Naibaho','Rahmat Hidayat'],Bima:['Iktiar Julian','Prayogo Pangestu','Maesyaroh','Asep Rusdiono'],Yudistira:['Vini Angeliawati']};
  var chs=['WHOLESALER','RETAIL','RETAIL','RETAIL','SEMI WHOLESALER','MINIMARKET'],days=['Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'],pks=['M','M','M','M','1&3','2&4'];
  var subs=['Mari Kita','Gery Saluut','Chocolatos','Richeese','Nextar','Kacang Garuda','Gery Chocolatos','Pilus','Okky Jelly','Mountea','Floridina','Clevo'],prins=['GARUDAFOOD SNACK','GARUDAFOOD BEVERAGE','GARUDAFOOD BISCUIT'];
  var nm1=['Toko','TK','UD','CV','Warung','Mini Market','Grosir'],nm2=['Berkah','Sumber Rejeki','Maju Jaya','Abadi','Sentosa','Barokah','Harapan','Makmur','Cahaya','Indah','Mulia','Sejahtera','Jaya Utama','Anugrah','Karya','Sinar','Lancar','Rizki'];
  var per='2026-12',st=[],l3={},gs={},plan={rows:{},type:{},bti:{},period:per},snapA={},snapB={},n=0;
  Object.keys(team).forEach(function(t){team[t].forEach(function(s){
    var cnt=70+Math.floor(R()*30),be=0,daily={},wk={};
    for(var i=0;i<cnt;i++){n++;var id='DM'+(100000+n),ch=pick(chs),big=ch==='WHOLESALER'?3:ch==='SEMI WHOLESALER'?2:1,hari=days[i%6],pk=pick(pks);
      var base=(60+R()*240)*1e3*big,tgt=Math.round(base*(18+R()*8)/1e4)*1e4,act=R()<.35?0:Math.round(tgt*R()*.9/1e4)*1e4,tot=Math.round(base*22/1e4)*1e4;
      st.push({s:s,id:id,nama:pick(nm1)+' '+pick(nm2)+' '+(1+Math.floor(R()*30)),ch:ch,jks:hari+' '+pk,hari:hari,pk:pk,tgt:tgt,act:act});
      var cat={},pri={},o3=0,q3=0,o0=0,o2=0,q0=0,q2=0;
      subs.forEach(function(sb,k){if(R()<.55){var o=Math.round(base*(.2+R())*(k<4?2:1)*(3)/1e3)*1e3,q=Math.round(o/28000*10)/10,c=Math.round(o*(.6+R()*.8)/1e3)*1e3,b=Math.round(o*(.7+R()*.7)/1e3)*1e3;
        cat[sb]=[o,q,c,b,Math.round(c/28000*10)/10,Math.round(b/28000*10)/10];var pr=prins[k%3];var p=pri[pr]||(pri[pr]=[0,0,0,0,0,0]);for(var z=0;z<6;z++)p[z]+=cat[sb][z]}});
      Object.keys(cat).forEach(function(k){o3+=cat[k][0];q3+=cat[k][1];o0+=cat[k][2];o2+=cat[k][3];q0+=cat[k][4];q2+=cat[k][5]});
      l3[id]={o:[o0,o3,o2],q:[q0,q3,q2],c:cat,p:pri};
      if(R()<.8){var mT=6+Math.floor(R()*6),mA=Math.min(mT,Math.floor(mT*R()*1.1)),pT=4+Math.floor(R()*5),pA=Math.min(pT,Math.floor(pT*R()*1.1));gs[id]=[Math.round(R()*40),mT,mA,pT,pA,'CC5-'+(1+Math.floor(R()*9)),R()<.2?'Yes':'No',R()<.2?'CAPAI':'TIDAK',R()<.6?'CAPAI':'TIDAK CAPAI',mA>=mT?'CAPAI':'TIDAK CAPAI',pA>=pT?'CAPAI':'TIDAK CAPAI']}
    }
    var sumT=sum(st.filter(function(x){return x.s===s}),function(x){return x.tgt});
    for(var d=1;d<=31;d++){var dt=new Date(2026,11,d),w=dt.getDay();daily[d]=w===0?0:Math.round(sumT/26/1e5)*1e5*(.9+R()*.2)}
    for(var k=1;k<=5;k++){var sw=0;for(var dd=1;dd<=31;dd++){if(weekNo(per+'-'+pad(dd))===k)sw+=daily[dd]||0}wk[k]=Math.round(sw)}
    plan.rows[s]={daily:daily,wk:wk,bti:0,tgtDaily:0,total:sumT};plan.type[s]=t})});
  st.forEach(function(x){snapB[x.s+'|'+x.id]=x.act;if(x.act)snapA[x.s+'|'+x.id]=Math.round(x.act*.8/1e4)*1e4});
  var keep={};['gs','l3','plan','stores'].forEach(function(k){keep[k]=1});
  var PG=[['GRKBW5','GRKBW5/ORBS'],['GPLMG8','GPLMG8/PGMFZ1'],['CWSCM8','CWSCM8P'],['CRDMA2','CRDMA2'],['LYSBL5','LYSBL5']],pom={groups:PG.map(function(g){return{key:g[0],label:g[1]}}),focus:['GRKBW5','GPLMG8','CWSCM8'],out:{},sum:{},n:0};
  st.forEach(function(x){var b={};PG.forEach(function(g,i){if(R()<(i<3?.42:.25))b[g[0]]=1});pom.out[x.id]=b;pom.n++});
  Object.keys(team).forEach(function(t){team[t].forEach(function(sn){var mine=st.filter(function(x){return x.s===sn}),o={},tt={t:0,a:0,sisa:0};
    pom.focus.forEach(function(k){var a=mine.filter(function(x){return pom.out[x.id][k]}).length,tg=Math.round(mine.length*(.55+R()*.2)),sisa=Math.max(0,tg-a);o[k]={t:tg,a:a,ach:tg?a/tg:0,sisa:sisa,hr:Math.ceil(sisa/14)};tt.t+=tg;tt.a+=a;tt.sisa+=sisa});
    o.TOTAL={t:tt.t,a:tt.a,ach:tt.t?tt.a/tt.t:0,sisa:tt.sisa,hr:0};pom.sum[norm(sn)]=o})});
  var f=fresh();f.pom=pom;f.period=per;f.stores=st;f.l3=l3;f.gs=gs;f.plan=plan;f.snaps={'2026-12-09':snapA,'2026-12-10':snapB};f.asof='2026-12-10';f.teams=team;f.file='DATA CONTOH';f.demo=true;f.presets=(typeof S!=='undefined'&&S&&S.presets)||[];
  f.pages=[mkPage('dap',{cols:['nama','ch','hari','tgt','act','pomList','l3o']}),mkPage('poms'),mkPage('pom'),mkPage('green'),mkPage('kat')];f.pages[3].orient='portrait';f.pages[3].perRow=4;f.pages[3].src='same';f.pages[4].katScope='dap';
  S=bindCols(migrate(f));invalidate();cacheCats=null;ui.pg=0;ui.date='2026-12-11';ui.view='susun';ui.sName='';ui.team='Semua';save();renderTop();renderMain()}
function startEdit(el){var key=el.dataset.ek,cur=+el.dataset.ev||0,done=false;el.innerHTML='<input class="inp edi" value="'+(cur%1?Math.round(cur*10)/10:Math.round(cur))+'" style="width:110px;text-align:right" inputmode="decimal" aria-label="Edit angka">';var i=el.querySelector('input');i.focus();i.select();
  function commit(ok){if(done)return;done=true;if(ok){var v=parseNum(i.value);if(v===null)delete S.ov[key];else if(isNaN(v))toast('Angka tidak valid');else S.ov[key]=v;save()}
    if(ui.view==='susun')renderTable();else renderMain()}
  i.addEventListener('keydown',function(e){if(e.key==='Enter')commit(true);else if(e.key==='Escape')commit(false)});i.addEventListener('blur',function(){commit(true)})}
function exportXlsx(){
  if(typeof XLSX==='undefined'){toast('Library Excel belum termuat');return}
  var d=ui.date,vs=visSales(),doc=buildDoc(),wb=XLSX.utils.book_new(),sumR=[['Salesman','Tim','Toko DAP','Target DAP (Rp)','BE harian (Rp)','Selisih (Rp)','Status']],used={};
  function val(c,o){var v=varOf(c);return v.k==='t'?v.v(o):(v.k==='k'?v.v(o):Math.round(v.v(o)*(v.k==='p'?1000:10))/(v.k==='p'?1000:10))}
  function fmtWs(ws){for(var k in ws){if(k[0]==='!')continue;if(ws[k].t==='n')ws[k].z='#,##0.##'}ws['!cols']=[{wch:28}].concat(new Array(24).fill({wch:16}))}
  function uniq(nm){nm=nm.replace(/[\\\/\?\*\[\]:]/g,'').slice(0,28);var k=nm,i=2;while(used[k])k=nm.slice(0,26)+' '+(i++);used[k]=1;return k}
  var groups={},order=[];
  doc.secs.forEach(function(sec){var g=S.doc.order==='salesman'?(sec.s||'Semua salesman'):sec.pg.title;if(!groups[g]){groups[g]=[['DAP '+g+' · '+dowOf(d)+' '+d]];order.push(g)}
    var aoa=groups[g],pg=sec.pg,cols=secCols(sec);aoa.push([]);aoa.push([pg.title+(sec.s&&S.doc.order!=='salesman'?' · '+sec.s:'')]);
    if(pg.type==='pomsum'){var Pm=S.pom,ks=pomFocus();aoa.push(['Salesman'].concat(ks.map(function(k){return pomLbl(k)+' Target'}),ks.map(function(k){return pomLbl(k)+' Actual'}),ks.map(function(k){return pomLbl(k)+' Ach'}),ks.map(function(k){return pomLbl(k)+' Sisa'})));sec.items.forEach(function(sn){var m=pomSum(sn)||{};aoa.push([sn].concat(ks.map(function(k){return m[k]?m[k].t:''}),ks.map(function(k){return m[k]?m[k].a:''}),ks.map(function(k){return m[k]?Math.round(m[k].ach*1000)/10+'%':''}),ks.map(function(k){return m[k]?m[k].sisa:''})))})}else if(pg.type==='kategori'){aoa.push([DIMN[pg.katBy||'sub']].concat(cols.map(function(c){return KBY[c].l})));sec.kat.rows.concat([sec.kat.total]).forEach(function(r){aoa.push([r.name].concat(cols.map(function(c){var v=r.v[c];return KBY[c].k==='p'?Math.round(v*1000)/10+'%':Math.round(v*10)/10})))})}
    else{aoa.push(cols.map(function(c){return varOf(c).l}));var its=sec.items.filter(function(o){return pg.src!=='dap'||o.on});its.forEach(function(o){aoa.push(cols.map(function(c){return val(c,o)}))});if(its.length)aoa.push(cols.map(function(c,i){if(i===0)return'GRAND TOTAL';var t=totVal(c,its);return t===null?'':(varOf(c).k==='p'?Math.round(t*1000)/10+'%':Math.round(t*10)/10)}))}});
  vs.forEach(function(s){var all=dapList(s,d),on=all.filter(function(o){return o.on}),tot=sum(on,function(o){return o.t}),be=beDay(s,d),z=status(tot,be);sumR.push([s,teamOfS(s),on.length,Math.round(tot),Math.round(be),Math.round(tot-be),be||tot?z.t:'Libur'])});
  var s0=XLSX.utils.aoa_to_sheet(sumR);fmtWs(s0);XLSX.utils.book_append_sheet(wb,s0,'Ringkasan');
  order.forEach(function(g){var w=XLSX.utils.aoa_to_sheet(groups[g]);fmtWs(w);XLSX.utils.book_append_sheet(wb,w,uniq(g))});
  XLSX.writeFile(wb,'DAP_'+d+'.xlsx');
}
/* ---- monitor ---- */
function monDates(){return snapDates().filter(function(d,i){return i>0})}
function monitor(){
  var md=monDates();
  if(!md.length)return'<div class="stag"><div class="card c-ye empty"><h1>Butuh minimal 2 upload</h1><div class="sub" style="color:#4b3a00;margin:6px 0 14px">SO per toko dihitung dari selisih Actual antar upload harian. Upload hari ini sudah tersimpan; setelah upload berikutnya halaman ini terisi.</div><div class="row" style="justify-content:center"><button class="btn" data-v="upload">Ke Upload</button><button class="btn w" data-tpl="all">Unduh 1 Excel (semua sheet)</button></div></div></div>';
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
  '<div class="row noprint" style="margin-bottom:12px"><button class="btn or" data-demo="1">Muat data contoh</button><span class="sub">Lihat seluruh web dengan data dummy tanpa upload</span></div><div class="drop" id="drop" style="margin-bottom:16px"><h2>Tarik file Excel ke sini</h2><div class="row" style="justify-content:center;margin:12px 0"><label class="fld" style="color:#4b3a00">Tanggal data (Actual sampai tanggal)<input type="date" class="inp" id="ud" value="'+ui.upDate+'"></label></div><label class="btn" style="display:inline-block;cursor:pointer">Pilih file<input type="file" accept=".xlsx,.xlsm" id="fl" style="display:none"></label><div class="sub" id="upst" style="color:#4b3a00;margin-top:10px">'+(ui.msg||'')+'</div></div>'+
  '<div class="card c-te" style="margin-bottom:16px"><div class="row"><div><h2>Template Excel</h2><div class="sub" style="color:var(--ink)">Pilih: 1 Excel berisi semua sheet (tombol kanan), atau unduh per sheet di bawah.</div></div><span class="sp"></span><button class="btn" data-tpl="all">Unduh 1 Excel (semua sheet)</button></div><div class="g g3" style="margin-top:12px">'+TPL_ORDER.map(function(n){return'<div class="up"><div style="flex:1;min-width:0"><b>'+n+'</b><div class="sub">'+TPL_INFO[n]+'</div></div><button class="pill sm" data-tpl="'+n+'">Unduh</button></div>'}).join('')+'</div></div>'+
  '<div class="g g2"><div class="card"><h2>Data tersimpan</h2><div class="sub" style="margin:8px 0">'+(S.stores.length?S.stores.length+' toko · '+salesList().length+' salesman · periode '+S.period+' · file '+esc(S.file||'-'):'Belum ada')+'</div><div class="sub">Riwayat upload: '+(ds.length?ds.join(', '):'-')+'</div><div class="row" style="margin-top:12px"><button class="btn w" id="exp">Unduh backup</button><label class="btn w" style="cursor:pointer">Pulihkan backup<input type="file" accept=".json" id="imp" style="display:none"></label><button class="btn or" id="rst">Hapus semua</button></div></div>'+
  '<div class="card c-pk"><h2>Cara kerja SO</h2><div class="sub" style="margin-top:8px;color:var(--ink)">Tiap upload harian disimpan sebagai snapshot. SO per toko = Actual hari itu dikurangi Actual upload sebelumnya, lalu dibandingkan dengan target DAP toko tersebut. Upload sehari sekali, tanggal data diisi sesuai Actual di file.</div></div></div></div>';
}
/* File Excel membengkak (mis. sheet QTY PER SKU 600+ MB XML): sheet sebesar itu dilewati otomatis supaya file tetap terbaca */
function zipIndex(buf){var dv=new DataView(buf),n=buf.byteLength,i=n-22,ent={};
  for(;i>=Math.max(0,n-70000);i--){if(dv.getUint32(i,true)===0x06054b50)break}
  if(i<0||dv.getUint32(i,true)!==0x06054b50)return null;
  var cnt=dv.getUint16(i+10,true),off=dv.getUint32(i+16,true);
  for(var k=0;k<cnt;k++){if(dv.getUint32(off,true)!==0x02014b50)break;
    var m=dv.getUint16(off+10,true),cs=dv.getUint32(off+20,true),us=dv.getUint32(off+24,true),nl=dv.getUint16(off+28,true),el=dv.getUint16(off+30,true),cl=dv.getUint16(off+32,true),lo=dv.getUint32(off+42,true);
    ent[new TextDecoder().decode(new Uint8Array(buf,off+46,nl))]={us:us,cs:cs,lo:lo,m:m};off+=46+nl+el+cl}
  return ent}
function zipText(buf,e){var dv=new DataView(buf),nl=dv.getUint16(e.lo+26,true),el=dv.getUint16(e.lo+28,true),data=new Uint8Array(buf,e.lo+30+nl+el,e.cs);
  if(e.m===0)return Promise.resolve(new TextDecoder().decode(data));
  var ds=new DecompressionStream('deflate-raw'),w=ds.writable.getWriter();w.write(data);w.close();return new Response(ds.readable).text()}
function unXml(s){return s.replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&')}
function bigSheets(buf){return Promise.resolve().then(function(){var z=zipIndex(buf);if(!z)return[];
  var big=Object.keys(z).filter(function(k){return/^xl\/worksheets\/[^\/]+\.xml$/.test(k)&&z[k].us>150e6});if(!big.length)return[];
  return Promise.all([zipText(buf,z['xl/workbook.xml']),zipText(buf,z['xl/_rels/workbook.xml.rels'])]).then(function(r){var rid={},names=[];
    r[1].replace(/<Relationship\b[^>]*>/g,function(tg){var id=(tg.match(/\bId="([^"]+)"/)||[])[1],to=(tg.match(/\bTarget="([^"]+)"/)||[])[1];if(id&&to)rid[id]=to.replace(/^\/?(xl\/)?/,'')});
    r[0].replace(/<sheet\b[^>]*>/g,function(tg){var nm=(tg.match(/\bname="([^"]*)"/)||[])[1],id=(tg.match(/\br:id="([^"]+)"/)||[])[1];if(nm&&rid[id]&&big.indexOf('xl/'+rid[id])>-1)names.push(unXml(nm))});return names})}).catch(function(){return[]})}
function doFile(f){
  var st=$('#upst');if(st)st.textContent='Membaca '+f.name+'...';
  var fr=new FileReader();fr.onload=function(){bigSheets(fr.result).then(function(skip){if(skip.length&&st)st.textContent='Sheet '+skip.join(', ')+' terlalu besar, dilewati. Membaca sheet lain...';setTimeout(function(){try{
    var opt={type:'array',cellDates:false,dense:false};if(skip.length){var allN=XLSX.read(fr.result,{type:'array',bookSheets:true}).SheetNames;opt.sheets=allN.filter(function(n){return skip.indexOf(n)<0})}
    var wb=XLSX.read(fr.result,opt);wb._skip=skip;var d=($('#ud')||{}).value||ui.upDate;ui.upDate=d;
    var mp=parseSkuMap(wb);if(mp){S.skuMap=mp;SKUMAP=mp;cacheCats=null;save()}
    if(mp&&!wb.Sheets['TGT N ACT PER TOKO']){ui.msg='Database SKU tersimpan: '+Object.keys(mp).length+' SKU. Mapping dipakai saat upload data harian berikutnya (upload ulang file harian terakhir agar kategori/brand ikut terbarui).';renderMain();return}
    if(!wb.Sheets['TGT N ACT PER TOKO']&&gsSheet(wb)){var w0=[],G0=parseGreen(wb,w0),n0=Object.keys(G0).length;if(n0){S.gs=Object.assign({},S.gs||{},G0);save();ui.msg='GreenStore tersimpan: '+gsDiag(G0)+'.'+(w0.length?' '+w0.join(' · '):'');renderMain();return}}
    var o=parseWorkbook(wb,d);applyUpload(o,d,f.name);
    ui.date=(d.slice(0,7)===today.slice(0,7)?today:d);
    ui.msg=o.stores.length+' toko terbaca.'+(o.gsn?' GreenStore '+gsDiag(o.gs)+'.':'')+(o.pom?' POM '+o.pom.n+' toko.':'')+(S.skuMap?' Mapping SKU '+Object.keys(S.skuMap).length+'.':'')+(o.plan?' PLAN BE '+Object.keys(o.plan.rows).length+' salesman.':'')+(o.warn.length?' Catatan: '+o.warn.join(' · '):'');
    renderTop();renderMain();
  }catch(e){ui.msg='Gagal: '+e.message;renderMain()}},30)})};
  fr.readAsArrayBuffer(f);
}

/* ---------- template Excel ---------- */
var TPL_INFO={'MAPPING SKU':'Database SKU: kode SKU → Brand, SubBrand, Kategori, Principal. Dipakai untuk pilihan baris/kolom kategori di halaman DAP','POM DESEMBER':'Dipakai: target/actual/ach/sisa/target harian POM per salesman per grup SKU (tabel progres POM)','POM PER OUTLET':'Dipakai: toko yang sudah POM per grup (angka 1). Toko yang belum POM jadi indikator prioritas masuk DAP','TGT N ACT PER TOKO':'Dipakai: daftar toko, target bulan, Actual MTD, hari kunjungan (kolom JKS)','PLAN BE':'Dipakai: BE per hari + BE WEEK1-5 per salesman','JKS':'Opsional (belum dibaca v1, tersedia untuk rujukan)','GREENSTORE':'Dipakai: PICOS, target/actual MSS & POM, Status Green Store + 4 kolom REMARKS (GS, PICOS, MSS, POM) sebagai indikator DAP. Bisa juga diupload sendiri (file export Store Performance apa adanya)','OMSET PER SKU':'Dipakai: omset L3M, bulan ini/lalu per toko, dan per kategori (SubBrand/Principal)','QTY PER SKU':'Dipakai: qty (ctn) L3M dan bulan lalu per toko dan per kategori'};
var TPL_ORDER=['TGT N ACT PER TOKO','PLAN BE','OMSET PER SKU','QTY PER SKU','POM DESEMBER','POM PER OUTLET','MAPPING SKU','JKS','GREENSTORE'];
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
  }else if(name==='MAPPING SKU'){
    a.push(['Kode SKU (szNickName)','Nama SKU','Brand','SubBrand','Kategori','Principal']);
    a.push(['CONTOH CWSCM8P','Chocolatos Wafer Stick 8g x 10','Chocolatos','Chocolatos Wafer Stick','Wafer','GPPJ']);
  }else if(name==='POM DESEMBER'){
    var E2=function(){return new Array(23).fill('')},g3=E2();g3[4]='GRKBW5P';g3[9]='GPLMG8H';g3[14]='CWSCM8P';g3[19]='TOTAL POM';
    var h4=E2();h4[1]='NAMA SALESMAN';h4[2]='TEAM';h4[3]='TYPE';[4,9,14].forEach(function(c){['Target','Actual','Ach','Sisa Target','Target Harian'].forEach(function(t,i){h4[c+i]=t})});['Target','Actual','Ach','Sisa Target'].forEach(function(t,i){h4[19+i]=t});
    var ex2=E2();ex2[1]='CONTOH Nama Salesman';ex2[2]='Arjuna';ex2[3]='Retail';[4,9,14].forEach(function(c){ex2[c]=150;ex2[c+1]=40;ex2[c+2]=0.27;ex2[c+3]=110;ex2[c+4]=2});ex2[19]=450;ex2[20]=120;ex2[21]=0.27;ex2[22]=330;
    a.push([]);a.push([]);a.push(g3);a.push(h4);a.push(ex2);a.push(['','Header "NAMA SALESMAN" di kolom B, nama grup SKU di baris atas header. Baris kosong = akhir tabel.']);
  }else if(name==='POM PER OUTLET'){
    a.push([]);a.push([]);a.push(['','','CA POM (pivot): isi angka 1 pada grup SKU yang sudah POM di toko tsb. Header SzCustId wajib.']);a.push([]);
    a.push(['','','szName','SzCustId','CRDMA2','CWSCM8P','GPLMG8/PGMFZ1','GRKBW5/ORBS','LYSBL5']);
    a.push(['','','CONTOH Nama Salesman','0005-00-000000001','',1,1,'','']);
  }else if(name==='GREENSTORE'){
    a.push(['Dashboard Green Store - Store Performance (export apa adanya dari dashboard; nama sheet boleh GREENSTORE atau Store Performance)']);a.push(['Dipakai: Actual PICOS, target/actual SKU MSS & POM, Status Green Store, dan 4 kolom REMARKS (GS, PICOS, MSS, POM)']);a.push([]);a.push(['No','Area','Region','Depo','Nama Salesman','NIK','Salesman Department','Nama Toko','ID Customer','CC5','Actual PICOS','Total Target SKU MSS','Actual SKU MSS','vs MSS Target','Total Target SKU POM','Actual SKU POM','vs POM Target','Status Green Store','GS REMARKS','PICOS REMARKS','MSS REMARKS','POM REMARKS']);a.push(['CONTOH',1,'Area 2','Region Jatakalbar','SP KEBAYORAN','CONTOH Nama Salesman','','','CONTOH TOKO','0005-00-000000001','WS-SNK-MEDIUM-ITG',50,4,2,'',3,1,'','No','TIDAK','CAPAI','TIDAK CAPAI','TIDAK CAPAI']);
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
  [['wkmode','mode'],['wkstart','start'],['wkw5','w5']].forEach(function(z){var e=$('#'+z[0]);if(e)e.addEventListener('change',function(){S.wk=S.wk||{start:0,mode:'cal',w5:'none'};S.wk[z[1]]=z[1]==='start'?+e.value:e.value;save();renderMain()})});
  [['pkS','pkS'],['pkD','pkD'],['pkC','pkC']].forEach(function(z){var e=$('#'+z[0]);if(e)e.addEventListener('change',function(){ui[z[1]]=e.value;renderMain()})});
  var tmd=$('#tmode');if(tmd)tmd.addEventListener('change',function(){S.tmode=tmd.value;save();renderMain()});
  [['wbasis','wBasis'],['pages','pages_'],['topn','topN'],['rankby','rankBy']].forEach(function(z){var e=$('#'+z[0]);if(e)e.addEventListener('change',function(){var v=e.value;S[z[1]]=(z[1]==='pages_')?+v:(z[1]==='topN'&&v!=='auto'&&v!=='all'?+v:v);save();renderMain()})});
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
  var im=$('#imp');if(im)im.addEventListener('change',function(){var f=im.files[0];if(!f)return;var r=new FileReader();r.onload=function(){try{S=bindCols(migrate(Object.assign(fresh(),JSON.parse(r.result))));invalidate();save();ui.msg='Backup dipulihkan';renderTop();renderMain()}catch(e){ui.msg='File backup tidak valid';renderMain()}};r.readAsText(f)});
  var rs=$('#rst');if(rs)rs.addEventListener('click',function(){if(rs.dataset.c){S=bindCols(migrate(fresh()));invalidate();save();ui.msg='Semua data dihapus';renderTop();renderMain()}else{rs.dataset.c=1;rs.textContent='Klik lagi untuk yakin'}});
}
document.addEventListener('click',function(e){
  if(e.target.id==='pomrank'){S.rankBy='pomgap';save();return renderMain()}
  var wp=e.target.closest('[data-wpar],[data-wparswap],[data-wparreset]');if(wp){S.wk=S.wk||{start:0,mode:'cal',w5:'none'};S.wk.par=S.wk.par||{};
    if(wp.dataset.wpar){var w=+wp.dataset.wpar,o={ganjil:'genap',genap:'none',none:'ganjil'};S.wk.par[w]=o[parOf(w)]}
    else if(wp.dataset.wparswap){for(var q=1;q<=5;q++){var k=parOf(q);S.wk.par[q]=k==='ganjil'?'genap':k==='genap'?'ganjil':'none'}}
    else S.wk.par={};
    invalidate();save();return renderMain()}
  var pa=e.target.closest('[data-pkact]');if(pa){var act=pa.dataset.pkact;S.pkOv=S.pkOv||{};if(act==='resetall'){S.pkOv={};save();toast('Semua perubahan pekan dihapus');return renderMain()}
    var L0=pkScope();L0.forEach(function(x){var k=x.s+'|'+x.id,cur=pkOf(x),nv=act==='swap'?(cur==='1&3'?'2&4':cur==='2&4'?'1&3':cur):act==='reset'?x.pk:act;if(nv===x.pk)delete S.pkOv[k];else S.pkOv[k]=nv});
    save();toast(L0.length+' toko diatur');return renderMain()}
  var pc=e.target.closest('[data-pkc]');if(pc){var ks=pc.dataset.pkc,x0=S.stores.filter(function(z){return z.s+'|'+z.id===ks})[0];if(x0){var cu=pkOf(x0),nx=cu==='M'?'1&3':cu==='1&3'?'2&4':'M';S.pkOv=S.pkOv||{};if(nx===x0.pk)delete S.pkOv[ks];else S.pkOv[ks]=nx;save();renderTable();var ps=$('#pkstat');if(ps)ps.innerHTML=pkStat()}return}
  var ed=e.target.closest('[data-ek]');if(ed&&!ed.querySelector('input')){startEdit(ed);return}
  var t=e.target.closest('[data-prssave],[data-prsload],[data-prsover],[data-prsdel],[data-p],[data-addpg],[data-pgmv],[data-pgdup],[data-pgdel],[data-doc],[data-goto],[data-pfsw],[data-demo],[data-cleardemo],[data-resetov],[data-fx],[data-rpre],[data-radd],[data-rdel],[data-rsp],[data-surp],[data-tpl],[data-sn],[data-team],[data-dt],[data-all],[data-fold],[data-v],[data-s],[data-p],[data-t],[data-rm],[data-pool],[data-ms],[data-ts],[data-tm]');if(!t)return;
  if(t.dataset.prssave){var nm=(($('#prsname')||{}).value||'').trim();if(!nm){toast('Isi nama preset dulu');return}S.presets=S.presets||[];var ex=S.presets.findIndex(function(z){return z.name.toLowerCase()===nm.toLowerCase()});var sn=prsSnap();sn.name=nm;if(ex>-1)S.presets[ex]=sn;else S.presets.push(sn);save();toast('Preset "'+nm+'" tersimpan');return renderMain()}
  if(t.dataset.prsload!==undefined){var z=(S.presets||[])[+t.dataset.prsload];if(!z)return;var c=JSON.parse(JSON.stringify(z));S.pages=c.pages;c.pages.forEach(function(p){p.id='p'+Math.random().toString(36).slice(2,8)});S.doc=c.doc||S.doc;if(c.font)S.font=c.font;ui.pg=0;invalidate();save();applyFont();toast('Preset "'+z.name+'" dipakai');return renderMain()}
  if(t.dataset.prsover!==undefined){var z2=(S.presets||[])[+t.dataset.prsover];if(!z2)return;var sn2=prsSnap();sn2.name=z2.name;S.presets[+t.dataset.prsover]=sn2;save();toast('Preset "'+z2.name+'" ditimpa');return renderMain()}
  if(t.dataset.prsdel!==undefined){S.presets.splice(+t.dataset.prsdel,1);save();return renderMain()}
  if(t.dataset.tpl)return downloadTemplate(t.dataset.tpl);
  var bxc=t.closest('[data-pgi]');if(bxc)ui.pg=+bxc.dataset.pgi;
  if(t.dataset.p&&PRESETS[t.dataset.p]){curP().cols=PRESETS[t.dataset.p].slice();save();return renderMain()}
  if(t.dataset.addpg){S.pages.push(mkPage(t.dataset.addpg));ui.pg=S.pages.length-1;save();return renderMain()}
  if(t.dataset.pgmv){var k=Math.min(ui.pg,S.pages.length-1),dl=+t.dataset.pgmv,k2=k+dl;if(k2<0||k2>=S.pages.length)return;var tmp=S.pages[k];S.pages[k]=S.pages[k2];S.pages[k2]=tmp;ui.pg=k2;save();return renderMain()}
  if(t.dataset.pgdup){var pc=JSON.parse(JSON.stringify(curP()));pc.id='p'+Math.random().toString(36).slice(2,8);pc.title+=' (salinan)';S.pages.splice(ui.pg+1,0,pc);ui.pg++;save();return renderMain()}
  if(t.dataset.pgdel){if(S.pages.length<2)return;S.pages.splice(Math.min(ui.pg,S.pages.length-1),1);ui.pg=Math.max(0,ui.pg-1);save();return renderMain()}
  if(t.dataset.doc){var dp=t.dataset.doc.split('|');S.doc[dp[0]]=dp[1];save();return renderMain()}
  if(t.dataset.goto){var el=document.getElementById(t.dataset.goto);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});return}
  if(t.dataset.pfsw){var pp2=curP(),f2=t.dataset.pfsw;pp2[f2]=f2==='newPage'?!(pp2[f2]!==false):!pp2[f2];save();return renderMain()}
  if(t.dataset.demo!==undefined){loadDemo();return}
  if(t.dataset.cleardemo!==undefined){var keepP=S.presets||[];S=bindCols(migrate(fresh()));S.presets=keepP;invalidate();save();ui.view='home';return renderMain()}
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
  if(t.dataset.rm!==undefined){curP().cols.splice(+t.dataset.rm,1);save();return renderMain()}
  if(t.dataset.pool){var cpg=curP(),isKk=!!KBY[t.dataset.pool];if(isKk!==(cpg.type==='kategori')){toast('Halaman aktif bertipe '+(cpg.type==='kategori'?'kategori':'toko')+', variabel ini tidak cocok');return}var i=cpg.cols.indexOf(t.dataset.pool);if(i>-1)cpg.cols.splice(i,1);else cpg.cols.push(t.dataset.pool);save();return renderMain()}
  if(t.dataset.ms!==undefined){ui.monS=+t.dataset.ms;return renderMain()}
  if(t.dataset.ts!==undefined){ui.tsales=+t.dataset.ts;return renderMain()}
  if(t.dataset.tm){cfgOf(salesList()[ui.tsales]).mode=t.dataset.tm;save();return renderMain()}
});
document.addEventListener('change',function(e){var d=e.target.dataset||{};
  if(d.font!==undefined){if(!S.font)S.font={web:'Montserrat',dap:'Montserrat',ds:1};S.font[d.font]=d.font==='ds'?+e.target.value:e.target.value;save();applyFont();return}
  if(d.pf!==undefined){var bxp=e.target.closest('[data-pgi]');if(bxp)ui.pg=+bxp.dataset.pgi;var pg=curP(),f=d.pf,v=e.target.value;if(['n','perRow','katN'].indexOf(f)>-1)v=+v;pg[f]=v;if(f==='src'&&v==='dap')pg.type='toko';if(f==='type'&&v==='kategori'){pg.cols=['kA','kL','kB','kG','kQ']}if(f==='type'&&v==='toko'){pg.cols=PRESETS.Standar.slice()}save();return renderMain()}
  if(d.min!==undefined){var mvv=parseNum(e.target.value);S.minMap[d.min]=isNaN(mvv)||mvv===null?0:mvv;save();renderMain();return}
  if(d.act!==undefined){var c=cfgOf(salesList()[ui.tsales]);if(e.target.value==='')delete c.act[d.act];else c.act[d.act]=parseFloat(e.target.value)||0;save();renderMain()}
  if(d.rf!==undefined||d.rt!==undefined||d.rpc!==undefined){var rs=rulesFor(salesList()[ui.tsales]),i=+(d.rf!==undefined?d.rf:d.rt!==undefined?d.rt:d.rpc),r=rs[i],n=nWeeks(S.period);
    if(r){if(d.rf!==undefined)r.from=+e.target.value;if(d.rt!==undefined)r.w=+e.target.value;if(d.rpc!==undefined)r.pct=Math.max(0,Math.min(100,parseFloat(e.target.value)||0));if(r.w<=r.from)r.w=Math.min(n,r.from+1);if(r.from>=n)r.from=n-1;save();renderMain()}}
  if(d.man!==undefined){var c2=cfgOf(salesList()[ui.tsales]);c2.man[d.man]=parseFloat(e.target.value)||0;save();renderMain()}});
document.addEventListener('dragstart',function(e){var c=e.target.closest&&e.target.closest('.chip');if(!c)return;ui.drag={pool:c.dataset.pool||null,col:c.dataset.col!==undefined?+c.dataset.col:null,pgi:c.dataset.pgi!==undefined?+c.dataset.pgi:null,sm:c.dataset.sm||null,from:c.dataset.from||null};try{e.dataTransfer.setData('text/plain','x');e.dataTransfer.effectAllowed='move'}catch(x){}c.classList.add('drag')});
document.addEventListener('dragend',function(){ui.drag=null;ui.insAt=null;document.querySelectorAll('.drag,.over,.ins').forEach(function(n){n.classList.remove('drag','over','ins')})});
document.addEventListener('dragover',function(e){if(!ui.drag)return;var p=e.target.closest('.paper,#pool,.colbox');if(!p)return;e.preventDefault();document.querySelectorAll('.over,.ins').forEach(function(n){n.classList.remove('over','ins')});
  if(p.classList.contains('paper')&&(ui.drag.pool||ui.drag.col!==null)){p.classList.add('over');var ch=e.target.closest('[data-col]');ui.insAt=ch?+ch.dataset.col:null;if(ch)ch.classList.add('ins')}
  else if(p.id==='pool'&&ui.drag.col!==null)p.classList.add('over');else if(p.classList.contains('colbox')&&ui.drag.sm)p.classList.add('over')});
document.addEventListener('drop',function(e){if(!ui.drag)return;var p=e.target.closest('.paper,#pool,.colbox');if(!p)return;e.preventDefault();var d=ui.drag,at=ui.insAt;
  if(p.classList.contains('paper')){var ti=+p.dataset.pgi,tp=S.pages[ti];ui.pg=ti;var kat=tp.type==='kategori';
    if(d.pool){var isK=!!KBY[d.pool];if(isK!==kat){toast(kat?'Halaman ini bertipe kategori: pakai metrik per kategori':'Halaman ini tabel toko: pakai variabel toko')}else if(tp.cols.indexOf(d.pool)===-1){if(at===null)tp.cols.push(d.pool);else tp.cols.splice(at,0,d.pool)}}
    else if(d.col!==null){var sp=S.pages[d.pgi],id=sp.cols[d.col];if(d.pgi===ti){sp.cols.splice(d.col,1);var to=at===null?sp.cols.length:(at>d.col?at-1:at);sp.cols.splice(to,0,id)}else if(!!KBY[id]!==kat){toast('Tipe halaman tidak cocok untuk kolom ini')}else{sp.cols.splice(d.col,1);if(tp.cols.indexOf(id)===-1){if(at===null)tp.cols.push(id);else tp.cols.splice(at,0,id)}}}}
  else if(p.id==='pool'&&d.col!==null){S.pages[d.pgi].cols.splice(d.col,1)}
  else if(p.classList.contains('colbox')&&d.sm){var tt=p.dataset.team;if(tt!==d.from){var a=S.teams[d.from];a.splice(a.indexOf(d.sm),1);S.teams[tt].push(d.sm)}}
  ui.drag=null;ui.insAt=null;save();renderMain()});
// aktifkan kotak halaman tanpa render ulang
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.pgbox');if(!b)return;var i=+b.dataset.pgi;if(i===ui.pg)return;ui.pg=i;document.querySelectorAll('.pgbox').forEach(function(x){x.classList.toggle('act',+x.dataset.pgi===i)});var l=document.getElementById('actlbl');if(l)l.textContent='Hal '+(i+1)},true);
window.__dap={parsePom:parsePom,parseWorkbook:parseWorkbook,applyUpload:applyUpload,S:function(){return S},weekPlan:weekPlan,dapList:dapList,dayTot:dayTot,soOf:soOf,ui:ui,renderMain:renderMain,renderTop:renderTop};
var tz=document.createElement('div');tz.id='toast';tz.setAttribute('style','position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#141414;color:#fff;padding:8px 16px;border-radius:12px;font-weight:700;opacity:0;transition:opacity .3s;z-index:9');document.body.appendChild(tz);
applyFont();
if(window.__AUTODEMO&&!S.stores.length)loadDemo();else{renderTop();renderMain()}
})();
