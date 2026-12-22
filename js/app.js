(function(){
"use strict";
/* ---------- util ---------- */
var clean=function(v){return String(v==null?'':v).replace(/[\u200b\u200c\u200d\ufeff]/g,'').replace(/\r/g,'');};
var tr=function(v){return clean(v).trim();};
var splitLines=function(s){return clean(s).split(/\n|\s{4,}/).map(function(x){return x.replace(/\s+/g,' ').trim();}).filter(Boolean);};
var esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
var nf=new Intl.NumberFormat('id-ID');
var $=function(id){return document.getElementById(id);};

async function readDataset(read){
  if(typeof window.getDataBindingValue!=='function') return null;
  try{ var raw=await read(); if(typeof raw!=='string') return null; var rows=JSON.parse(raw); return Array.isArray(rows)&&rows.every(Array.isArray)?rows:null; }catch(e){ return null; }
}

/* ---------- kategori / menu ---------- */
var CATS=[
 {id:'net',grp:'IndiHome / Fixed',name:'Tiket Network',ic:'NET',sheet:'TIKET NET',kind:'A',desc:'Gangguan internet, telepon, IPTV, ONT & percepatan order ke Network Service Desk.'},
 {id:'itsd',grp:'IndiHome / Fixed',name:'IT FMC & ITSD',ic:'IT',sheet:'ITSD TIKET FIXED',kind:'A',desc:'Order stuck, cancel order, milestone & add-on ke IT FMC / IT Service Desk.'},
 {id:'best',grp:'IndiHome / Fixed',name:'BESTFIX',ic:'BF',sheet:'BESTFIX',kind:'A',desc:'Pembayaran PIA berhasil namun belum terflagging (tiket BESFIXED).'},
 {id:'reak',grp:'Telkomsel / Mobile',name:'Reaktivasi Pre/Post',ic:'RE',sheet:'REAKTIVASI PRE POST',kind:'B',jc:0,tc:1,desc:'Reaktivasi prepaid, postpaid, aging, golden number & cancel prepaid.'},
 {id:'mob',grp:'Telkomsel / Mobile',name:'Tiket Mobile',ic:'MO',sheet:'TIKET MOBILE',kind:'S',desc:'Cara membuat tiket mobile, mis. gagal migrasi seamless Pre to Post.'},
 {id:'orbit',grp:'Telkomsel / Mobile',name:'Orbit / HWA / EZnet',ic:'OR',sheet:'TIKET ORBIT',kind:'B',jc:1,tc:2,desc:'Ganti login/MSISDN, fitur aplikasi, no internet & bonus kuota Orbit.'},
 {id:'byu',grp:'Telkomsel / Mobile',name:'by.U',ic:'BY',sheet:'BYU',kind:'B',jc:0,tc:1,desc:'Aktivasi, kendala internet, unreg NIK, perubahan data & registrasi by.U.'},
 {id:'kip',grp:'Referensi',name:'Master KIP',ic:'KIP',sheet:'MASTER KIP',kind:'K',desc:'Daftar KIP sub area beserta tujuan eskalasi, unit solver & status WSA.'}
];
var CATMAP={}; CATS.forEach(function(c){CATMAP[c.id]=c;});
var COLORS=['#22D3EE','#A78BFA','#4ADE80','#FBBF24','#F472B6','#60A5FA','#FB923C','#2DD4BF'];

/* ---------- parser ---------- */
function kipCodes(lines){var s=[];lines.forEach(function(l){var m=/^\s*([A-Za-z]\d{2,3})\s*[-\u2013:]?/.exec(l);if(m){var c=m[1].toUpperCase();if(s.indexOf(c)<0)s.push(c);}});return s;}
function shorten(s,n){s=String(s);if(s.length<=n)return s;var c=s.slice(0,n);var i=c.lastIndexOf(' ');return (i>n*0.6?c.slice(0,i):c)+'\u2026';}
function mkItem(cat,n,title,jenis,reason,tpl,start){
  var kips=kipCodes(reason.concat(jenis)).slice(0,3);
  var it={cat:cat.id,no:n,title:title,jenis:jenis,reason:reason,tpl:tpl,kips:kips,src:cat.sheet+' - baris '+start};
  it.hay=(title+' '+jenis.join(' ')+' '+reason.join(' ')+' '+tpl.join(' ')+' '+kips.join(' ')).toLowerCase();
  return it;
}
function parseA(rows,cat){
  var items=[],cur=null;
  rows.forEach(function(r,i){
    if(tr(r[0]).toLowerCase()==='jenis permintaan'&&tr(r[1]).toLowerCase().indexOf('reason')===0){cur={start:i+1,j:[],r:[],c:[],e:[]};items.push(cur);return;}
    if(!cur)return;
    if(tr(r[0]))splitLines(r[0]).forEach(function(x){cur.j.push(x);});
    if(tr(r[1]))splitLines(r[1]).forEach(function(x){cur.r.push(x);});
    if(tr(r[2]))cur.c.push(clean(r[2]).replace(/\s+$/,''));
    if(tr(r[4]))cur.e.push(clean(r[4]).replace(/\s+$/,''));
  });
  var out=[];
  items.forEach(function(b){
    if(!(b.j.length||b.r.length||b.c.length||b.e.length))return;
    var tpl=b.c.length?b.c:b.e;
    var t=b.j.filter(function(x){return x.toLowerCase()!=='atau';})[0]||b.r[0]||'Panduan';
    out.push(mkItem(cat,out.length+1,shorten(t,120),b.j,b.r,tpl,b.start));
  });
  return out;
}
function parseB(rows,cat){
  var jc=cat.jc,tc=cat.tc;
  var empty=function(r){return !tr(r[jc])&&!tr(r[tc]);};
  var heads=[],i;
  for(i=0;i<rows.length;i++){var r=rows[i];
    if(!tr(r[jc])&&tr(r[tc])&&(i===0||empty(rows[i-1]))&&i+1<rows.length&&empty(rows[i+1]))heads.push(i);}
  var out=[];
  heads.forEach(function(h,k){
    var end=k+1<heads.length?heads[k+1]:rows.length,j=[],t=[];
    for(var x=h+1;x<end;x++){var q=rows[x];
      if(tr(q[jc]))splitLines(q[jc]).forEach(function(s){j.push(s);});
      if(tr(q[tc]))t.push(clean(q[tc]).replace(/\s+$/,''));}
    if(j.length||t.length)out.push(mkItem(cat,out.length+1,shorten(tr(rows[h][tc]),120),j,[],t,h+1));
  });
  return out;
}
function parseS(rows,cat){
  var title='',t=[],start=0;
  rows.forEach(function(r,i){
    if(!title&&tr(r[4])){title=tr(r[4]);start=i+1;}
    if(tr(r[1]))t.push(clean(r[1]).replace(/\s+$/,''));
  });
  if(!title&&!t.length)return [];
  return [mkItem(cat,1,shorten(title||'Panduan tiket mobile',120),[],[],t,start||1)];
}
function normKey(s){return s.toUpperCase().replace(/\s*\/\s*/g,' / ').replace(/\s+/g,' ').trim();}
function parseKip(rows){
  var s=0;for(var i=0;i<Math.min(rows.length,5);i++){if(tr(rows[i][0]).toUpperCase()==='KIP_SUB_AREA'){s=i;break;}}
  var out=[];
  for(var k=s+1;k<rows.length;k++){var r=rows[k],a=tr(r[0]);if(!a)continue;
    var w=tr(r[3]),wn=!w||w==='0'?'-':(/^non/i.test(w)?'Non WSA':(/^wsa$/i.test(w)?'WSA':w));
    var tj=tr(r[1]),un=tr(r[2]);
    out.push({sub:a,tujuan:tj,unit:un,wsa:wn,tk:tj&&tj!=='0'?normKey(tj):'(BELUM DITENTUKAN)',hay:(a+' '+tj+' '+un+' '+wn).toLowerCase()});}
  return out;
}

/* ---------- state ---------- */
var D={items:[],kip:[],ok:{},rows:{}};
var S={view:'home',gq:'',catq:{},kq:'',kt:'',kw:'',page:0};
var PAGE=50;

function groupCounts(kip){
  var m={};
  kip.forEach(function(r){var g=m[r.tk]||(m[r.tk]={key:r.tk,n:0,labels:{}});g.n++;g.labels[r.tujuan||'(Belum ditentukan)']=(g.labels[r.tujuan||'(Belum ditentukan)']||0)+1;});
  return Object.keys(m).map(function(k){var g=m[k],best='',bn=-1;Object.keys(g.labels).forEach(function(l){if(g.labels[l]>bn){bn=g.labels[l];best=l;}});return {key:g.key,label:best,n:g.n};}).sort(function(a,b){return b.n-a.n;});
}
function countOf(id){return id==='kip'?D.kip.length:D.items.filter(function(i){return i.cat===id;}).length;}

/* ---------- render: nav ---------- */
function renderNav(){
  var h='<div class="nav"><button type="button" class="nb" data-go="home"'+(S.view==='home'?' aria-current="page"':'')+'><span class="ic mono" aria-hidden="true">HOME</span><span class="t">Beranda</span><span class="cnt">'+nf.format(D.items.length)+'</span></button></div>';
  var last='';
  CATS.forEach(function(c){
    if(c.grp!==last){h+='<div class="grp">'+esc(c.grp)+'</div>';last=c.grp;}
    h+='<div class="nav"><button type="button" class="nb" data-go="'+c.id+'"'+(S.view===c.id?' aria-current="page"':'')+'><span class="ic mono" aria-hidden="true">'+esc(c.ic)+'</span><span class="t">'+esc(c.name)+'</span><span class="cnt">'+nf.format(countOf(c.id))+'</span></button></div>';
  });
  h+='<div class="grp">Kelola</div><div class="nav"><button type="button" class="nb" data-addcat="1"><span class="ic mono" aria-hidden="true">+</span><span class="t">Tambah kategori</span></button><button type="button" class="nb" data-backup="1"><span class="ic mono" aria-hidden="true">JSON</span><span class="t">Cadangan data lokal</span></button><button type="button" class="nb" data-gh="1"><span class="ic mono" aria-hidden="true">GIT</span><span class="t">Sinkron GitHub</span></button></div>';
  $('nav').innerHTML=h;
}

/* ---------- render: charts ---------- */
function barsHtml(rows,attr){
  var mx=Math.max.apply(null,rows.map(function(r){return r.n;}).concat([1]));
  return '<div class="bars">'+rows.map(function(r){
    return '<button type="button" class="bar" '+attr+'="'+esc(r.id)+'" aria-label="'+esc(r.label)+': '+r.n+'"><span class="nm" title="'+esc(r.label)+'">'+esc(r.label)+'</span><span class="tr"><span class="fl" style="width:'+Math.max(3,Math.round(r.n/mx*100))+'%"></span></span><span class="vl">'+nf.format(r.n)+'</span></button>';
  }).join('')+'</div>';
}
function donutHtml(parts){
  var tot=parts.reduce(function(a,p){return a+p.n;},0);
  if(!tot)return '<div class="empty">Tidak ada data.</div>';
  var R=54,C=2*Math.PI*R,off=0,seg='';
  parts.forEach(function(p){var len=p.n/tot*C;seg+='<circle cx="70" cy="70" r="'+R+'" fill="none" stroke="'+p.c+'" stroke-width="22" stroke-dasharray="'+len.toFixed(2)+' '+(C-len).toFixed(2)+'" stroke-dashoffset="'+(-off).toFixed(2)+'" transform="rotate(-90 70 70)"/>';off+=len;});
  var lab=parts.map(function(p){return p.label+' '+p.n;}).join(', ');
  return '<div class="donutwrap"><svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Komposisi WSA dan Non WSA pada Master KIP: '+esc(lab)+'"><title>Komposisi WSA</title>'+seg+'<text x="70" y="68" text-anchor="middle" fill="currentColor" font-size="20" font-weight="800">'+nf.format(tot)+'</text><text x="70" y="86" text-anchor="middle" fill="currentColor" font-size="10">KIP</text></svg><div class="legend">'+parts.map(function(p){return '<div><i style="background:'+p.c+'"></i>'+esc(p.label)+': <b>'+nf.format(p.n)+'</b> ('+Math.round(p.n/tot*100)+'%)</div>';}).join('')+'</div></div>';
}

/* ---------- render: home ---------- */
function viewHome(){
  var cats=CATS.filter(function(c){return c.id!=='kip';});
  var groups=groupCounts(D.kip);
  var wsa=D.kip.filter(function(r){return r.wsa==='WSA';}).length,non=D.kip.filter(function(r){return r.wsa==='Non WSA';}).length,oth=D.kip.length-wsa-non;
  var fields=D.items.reduce(function(a,i){return a+i.tpl.length;},0);
  var h='<section class="kpis" data-artifact-component="kpi" tabindex="0" aria-label="Ringkasan indikator panduan tiket">'
   +'<div class="kpi"><div class="l">Total panduan tiket</div><div class="v">'+nf.format(D.items.length)+'</div><div class="s">template siap salin</div></div>'
   +'<div class="kpi"><div class="l">Kategori</div><div class="v">'+cats.length+'</div><div class="s">+ 1 referensi Master KIP</div></div>'
   +'<div class="kpi"><div class="l">Entri Master KIP</div><div class="v">'+nf.format(D.kip.length)+'</div><div class="s">KIP sub area</div></div>'
   +'<div class="kpi"><div class="l">Tujuan eskalasi</div><div class="v">'+nf.format(groups.length)+'</div><div class="s">grup unik (nama dinormalisasi)</div></div>'
   +'<div class="kpi"><div class="l">Baris template</div><div class="v">'+nf.format(fields)+'</div><div class="s">isian pada semua panduan</div></div></section>';
  h+='<section class="panel" style="margin-bottom:14px" data-artifact-component="menu" tabindex="0" aria-label="Menu kategori panduan"><h2>Menu kategori<small>klik untuk membuka panduan</small></h2><div class="tiles">'
   +CATS.map(function(c){return '<button type="button" class="tile" data-go="'+c.id+'"><span class="ic mono" aria-hidden="true">'+esc(c.ic)+'</span><b>'+esc(c.name)+'</b><p>'+esc(c.desc)+'</p><span class="n">'+nf.format(countOf(c.id))+(c.id==='kip'?' entri':' panduan')+' &rarr;</span></button>';}).join('')+'<button type="button" class="tile" data-addcat="1"><span class="ic mono" aria-hidden="true">+</span><b>Tambah kategori</b><p>Buat kategori panduan baru, lalu isi dengan panduan Anda.</p><span class="n">Baru &rarr;</span></button></div></section>';
  var catRows=cats.map(function(c){return {id:c.id,label:c.name,n:countOf(c.id)};});
  var top=groups.slice(0,8).map(function(g){return {id:g.key,label:g.label,n:g.n};});
  h+='<div class="grid2">'
   +'<section class="panel" data-artifact-component="chart" tabindex="0" aria-label="Grafik jumlah panduan per kategori"><h2>Panduan per kategori<small>klik batang untuk membuka</small></h2>'+barsHtml(catRows,'data-go')+'</section>'
   +'<section class="panel" data-artifact-component="chart" tabindex="0" aria-label="Grafik tujuan eskalasi terbanyak di Master KIP"><h2>Tujuan eskalasi terbanyak<small>Master KIP, klik untuk memfilter</small></h2>'+(top.length?barsHtml(top,'data-kt'):'<div class="empty">Data Master KIP tidak tersedia.</div>')+'</section>'
   +'<section class="panel" data-artifact-component="chart" tabindex="0" aria-label="Komposisi WSA dan Non WSA"><h2>Komposisi WSA vs Non WSA<small>Master KIP</small></h2>'+donutHtml([{label:'WSA',n:wsa,c:COLORS[1]},{label:'Non WSA',n:non,c:COLORS[0]}].concat(oth>0?[{label:'Lainnya / kosong',n:oth,c:COLORS[3]}]:[]))+'</section>'
   +'</div>';
  return h;
}

/* ---------- render: kategori ---------- */
function cardHtml(it,open){
  var c=CATMAP[it.cat];
  var h='<details class="card"'+(open?' open':'')+'><summary><span class="no mono" aria-hidden="true">'+String(it.no).padStart(2,'0')+'</span><span class="ttl"><b>'+esc(it.title)+'</b><span class="tags">'
   +'<span class="tag v">'+esc(c.name)+'</span>'+(it.custom?'<span class="tag k">Kustom</span>':'')+it.kips.map(function(k){return '<span class="tag mono">'+esc(k)+'</span>';}).join('')+'</span></span></summary>'
   +'<div class="body"><div>';
  if(it.jenis.length)h+='<div class="box" style="margin-bottom:10px"><h3>Jenis permintaan</h3><ul>'+it.jenis.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
  if(it.reason.length)h+='<div class="box"><h3>Reason KIP</h3><ul>'+it.reason.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
  if(!it.jenis.length&&!it.reason.length)h+='<div class="box"><h3>Kategori</h3><p style="margin:0">'+esc(c.name)+'</p></div>';
  h+='<div class="src mono">Sumber: '+esc(it.src)+'</div></div>'
   +'<div class="box"><h3>Template tiket (Mandatory KIP)</h3><pre class="tpl">'+esc(it.tpl.join('\n')||'(Template kosong di sheet)')+'</pre>'
   +'<div class="acts"><button type="button" class="btn pri" data-copy="'+it.cat+':'+it.no+'">Salin template</button>'
   +(it.reason.length||it.kips.length?'<button type="button" class="btn" data-kipq="'+it.cat+':'+it.no+'">Cari di Master KIP</button>':'')+(it.canEdit?'<button type="button" class="btn" data-editg="'+it.cid+'">Edit</button><button type="button" class="btn dng" data-delg="'+it.cid+'">Hapus</button>':'')+'</div></div></div></details>';
  return h;
}
function filterItems(list,q){
  var toks=q.toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter(function(i){return toks.every(function(t){return i.hay.indexOf(t)>=0;});});
}
function viewCat(id){
  var c=CATMAP[id],all=D.items.filter(function(i){return i.cat===id;}),q=S.catq[id]||'';
  var list=filterItems(all,q);
  var h='<div class="head"><div><h2 style="margin:0;font-size:18px">'+esc(c.name)+'</h2><p>'+esc(c.desc)+' Menampilkan '+nf.format(list.length)+' dari '+nf.format(all.length)+' panduan.</p></div>'
   +'<div class="tools"><label class="search"><span class="sr">Cari di kategori ini</span><input id="cq" type="search" value="'+esc(q)+'" placeholder="Filter panduan di kategori ini..." autocomplete="off"></label>'
   +'<button type="button" class="btn pri" data-addguide="'+id+'">+ Tambah panduan</button>'+(c.canEdit?'<button type="button" class="btn" data-editcat="'+id+'">Edit kategori</button><button type="button" class="btn dng" data-delcat="'+id+'">Hapus kategori</button>':'')+'<button type="button" class="btn" data-all="1">Buka semua</button><button type="button" class="btn" data-all="0">Tutup semua</button></div></div>';
  if(!D.ok[c.sheet])h+='<div class="warn">Data sheet "'+esc(c.sheet)+'" tidak dapat dibaca. Periksa apakah sheet diubah namanya atau dihapus.</div>';
  else if(!all.length)h+=(c.custom?'<div class="empty">Belum ada panduan. Klik "+ Tambah panduan" untuk membuat yang pertama.</div>':'<div class="empty">Belum ada panduan yang terdeteksi pada sheet "'+esc(c.sheet)+'".</div>');
  else if(!list.length)h+='<div class="empty">Tidak ada panduan yang cocok dengan "'+esc(q)+'".</div>';
  else h+='<div class="list" data-artifact-component="table" tabindex="0" aria-label="Daftar panduan kategori '+esc(c.name)+'">'+list.map(function(i){return cardHtml(i,list.length===1);}).join('')+'</div>';
  return h;
}

/* ---------- render: pencarian global ---------- */
function viewSearch(){
  var list=filterItems(D.items,S.gq),kips=filterItems(D.kip,S.gq);
  var h='<div class="head"><div><h2 style="margin:0;font-size:18px">Hasil pencarian: "'+esc(S.gq)+'"</h2><p>'+nf.format(list.length)+' panduan dan '+nf.format(kips.length)+' entri Master KIP cocok.</p></div>'
   +'<div class="tools"><button type="button" class="btn" data-clear="1">Hapus pencarian</button>'+(kips.length?'<button type="button" class="btn pri" data-kipsearch="1">Lihat '+nf.format(kips.length)+' entri Master KIP</button>':'')+'</div></div>';
  if(!list.length)h+='<div class="empty">Tidak ada panduan yang cocok. Coba kata kunci lain atau cek Master KIP.</div>';
  else h+='<div class="list" data-artifact-component="table" tabindex="0" aria-label="Hasil pencarian panduan">'+list.slice(0,60).map(function(i){return cardHtml(i,false);}).join('')+'</div>'+(list.length>60?'<p class="src">Menampilkan 60 hasil pertama. Persempit kata kunci.</p>':'');
  return h;
}

/* ---------- render: Master KIP ---------- */
function kipFiltered(){
  var l=filterItems(D.kip,S.kq);
  if(S.kt)l=l.filter(function(r){return r.tk===S.kt;});
  if(S.kw)l=l.filter(function(r){return r.wsa===S.kw;});
  return l;
}
function viewKip(){
  var groups=groupCounts(D.kip),l=kipFiltered(),pages=Math.max(1,Math.ceil(l.length/PAGE));
  if(S.page>=pages)S.page=pages-1;
  var rows=l.slice(S.page*PAGE,S.page*PAGE+PAGE);
  var h='<div class="head"><div><h2 style="margin:0;font-size:18px">Master KIP</h2><p>'+esc(CATMAP.kip.desc)+' Menampilkan '+nf.format(l.length)+' dari '+nf.format(D.kip.length)+' entri.</p></div><div class="tools"><button type="button" class="btn pri" data-addkip="1">+ Tambah entri KIP</button></div></div>'
   +'<div class="filters" role="group" aria-label="Filter Master KIP" data-artifact-component="filter" tabindex="0">'
   +'<label class="search"><span class="sr">Cari KIP sub area</span><input id="kq" type="search" value="'+esc(S.kq)+'" placeholder="Cari KIP sub area, tujuan, unit..." autocomplete="off"></label>'
   +'<label><span class="sr">Filter tujuan eskalasi</span><select id="kt"><option value="">Semua tujuan eskalasi</option>'+groups.map(function(g){return '<option value="'+esc(g.key)+'"'+(S.kt===g.key?' selected':'')+'>'+esc(g.label)+' ('+g.n+')</option>';}).join('')+'</select></label>'
   +'<label><span class="sr">Filter WSA</span><select id="kw"><option value="">WSA &amp; Non WSA</option><option value="WSA"'+(S.kw==='WSA'?' selected':'')+'>WSA</option><option value="Non WSA"'+(S.kw==='Non WSA'?' selected':'')+'>Non WSA</option></select></label>'
   +'<button type="button" class="btn" data-kreset="1">Reset filter</button></div>';
  if(!D.ok['MASTER KIP'])return h+'<div class="warn">Data sheet "MASTER KIP" tidak dapat dibaca.</div>';
  if(!l.length)return h+'<div class="empty">Tidak ada entri KIP yang cocok dengan filter. Ubah kata kunci atau reset filter.</div>';
  h+='<div class="tablewrap" data-artifact-component="table" tabindex="0" aria-label="Tabel Master KIP"><table><thead><tr><th scope="col">KIP sub area</th><th scope="col">Tujuan eskalasi</th><th scope="col">Unit solver</th><th scope="col">WSA</th><th scope="col">Aksi</th></tr></thead><tbody>'
   +rows.map(function(r){return '<tr><td>'+esc(r.sub)+'</td><td>'+esc(r.tujuan||'-')+'</td><td>'+esc(r.unit||'-')+'</td><td><span class="pill '+(r.wsa==='WSA'?'w':(r.wsa==='Non WSA'?'n':''))+'">'+esc(r.wsa)+'</span></td><td>'+(r.canEdit?'<button type="button" class="btn" data-editk="'+r.cid+'">Edit</button> <button type="button" class="btn dng" data-delk="'+r.cid+'">Hapus</button>':'')+'</td></tr>';}).join('')+'</tbody></table></div>'
   +'<div class="pager"><button type="button" class="btn" data-pg="-1"'+(S.page===0?' disabled':'')+'>Sebelumnya</button><span>Halaman '+(S.page+1)+' dari '+pages+'</span><button type="button" class="btn" data-pg="1"'+(S.page>=pages-1?' disabled':'')+'>Berikutnya</button></div>';
  return h;
}

/* ---------- render: root ---------- */
var focusId=null;
function render(){
  var title,sub,html;
  if(S.gq.trim()){title='Pencarian panduan';sub='Mencari di semua kategori';html=viewSearch();}
  else if(S.view==='home'){title='Dashboard Panduan Tiket';sub='Pusat panduan tiket berdasarkan kategori sheet workbook';html=viewHome();}
  else if(S.view==='kip'){title='Master KIP';sub='Referensi tujuan eskalasi';html=viewKip();}
  else {var c=CATMAP[S.view];title=c.name;sub=c.grp;html=viewCat(S.view);}
  $('pgtitle').firstChild.nodeValue=title;$('pgsub').textContent=sub;
  $('view').innerHTML=html;
  renderNav();
  if(focusId){var el=$(focusId);if(el){el.focus();try{var v=el.value;el.setSelectionRange(v.length,v.length);}catch(e){}}focusId=null;}
}
function go(v){S.view=v;S.gq='';$('gq').value='';S.page=0;render();window.scrollTo(0,0);}
function say(m){var l=$('live');l.textContent=m;l.classList.add('on');setTimeout(function(){l.classList.remove('on');},1800);}
function findItem(key){var p=key.split(':');return D.items.filter(function(i){return i.cat===p[0]&&String(i.no)===p[1];})[0];}
async function copyText(txt){
  try{if(navigator.clipboard&&window.isSecureContext){await navigator.clipboard.writeText(txt);return true;}}catch(e){}
  var ta=document.createElement('textarea');ta.value=txt;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;opacity:0;top:0;left:0';document.body.appendChild(ta);ta.select();var ok=false;try{ok=document.execCommand('copy');}catch(e){}
  document.body.removeChild(ta);return ok;
}
function kipQuery(it){
  var src=(it.reason[0]||it.jenis[0]||it.title).split(/Recomended|notes|Jika/i)[0];
  var toks=src.split(/\s+/).filter(function(t){return /[A-Za-z0-9]/.test(t);}).slice(0,4);
  return toks.join(' ');
}

/* ---------- events ---------- */
document.addEventListener('click',function(e){
  var t=e.target.closest?e.target.closest('button'):null;if(!t)return;
  if(t.hasAttribute('data-go')){go(t.getAttribute('data-go'));return;}
  if(t.hasAttribute('data-kt')){S.view='kip';S.kt=t.getAttribute('data-kt');S.kq='';S.kw='';S.page=0;render();window.scrollTo(0,0);return;}
  if(t.hasAttribute('data-all')){var o=t.getAttribute('data-all')==='1';document.querySelectorAll('#view details.card').forEach(function(d){d.open=o;});return;}
  if(t.hasAttribute('data-copy')){var it=findItem(t.getAttribute('data-copy'));if(it)copyText(it.tpl.join('\n')).then(function(ok){say(ok?'Template disalin ke clipboard':'Gagal menyalin, blok teks secara manual');});return;}
  if(t.hasAttribute('data-kipq')){var it2=findItem(t.getAttribute('data-kipq'));if(it2){var q=kipQuery(it2);S.view='kip';S.kq=q;S.kt='';S.kw='';S.page=0;S.gq='';$('gq').value='';render();window.scrollTo(0,0);}return;}
  if(t.hasAttribute('data-clear')){S.gq='';$('gq').value='';render();return;}
  if(t.hasAttribute('data-kipsearch')){S.kq=S.gq;S.kt='';S.kw='';S.page=0;S.view='kip';S.gq='';$('gq').value='';render();return;}
  if(t.hasAttribute('data-kreset')){S.kq='';S.kt='';S.kw='';S.page=0;render();return;}
  if(t.hasAttribute('data-pg')){S.page=Math.max(0,S.page+parseInt(t.getAttribute('data-pg'),10));render();window.scrollTo(0,0);return;}
  if(t.id==='theme'){var l=document.body.classList.toggle('light');t.setAttribute('aria-pressed',l?'true':'false');t.textContent=l?'Mode gelap':'Mode terang';}
});
document.addEventListener('input',function(e){
  var t=e.target;
  if(t.id==='gq'){S.gq=t.value;focusId='gq';render();}
  else if(t.id==='cq'){S.catq[S.view]=t.value;focusId='cq';render();}
  else if(t.id==='kq'){S.kq=t.value;S.page=0;focusId='kq';render();}
});
document.addEventListener('change',function(e){
  var t=e.target;
  if(t.id==='kt'){S.kt=t.value;S.page=0;focusId='kt';render();}
  else if(t.id==='kw'){S.kw=t.value;S.page=0;focusId='kw';render();}
});


/* ---------- kustom: kategori / panduan / KIP (lokal + bersama via GitHub) ---------- */
var BASE_CATS=CATS.slice(),LKEY='tiketDashCustom.v1',GKEY='tiketDashGh.v1',RKEY='tiketDashRemote.v1',storeOk=true;
var EMPTY=function(){return {cats:[],items:[],kip:[]};};
var L=EMPTY(),R=EMPTY(),GH=null,rSha=null,ghState='',ghBusy=Promise.resolve();
function uid(p){return p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function isAdmin(){return !!(GH&&GH.token);}
function canEdit(s){return s===L||isAdmin();}
function target(){return isAdmin()?R:L;}
function hhmm(){var d=new Date();return ('0'+d.getHours()).slice(-2)+'.'+('0'+d.getMinutes()).slice(-2);}
function sanitize(o){
  if(!o||typeof o!=='object')return null;
  var s=function(x){return String(x==null?'':x);},a=function(x){return Array.isArray(x)?x.map(s):[];},ar=function(x){return Array.isArray(x)?x:[];};
  var r=EMPTY();
  ar(o.cats).forEach(function(c){var id=s(c.id);if(!/^c[a-z0-9]+$/.test(id)||!s(c.name).trim())return;r.cats.push({id:id,grp:s(c.grp)||'Kategori Kustom',name:s(c.name),ic:s(c.ic).slice(0,4),desc:s(c.desc)});});
  ar(o.items).forEach(function(g){var id=s(g.cid);if(!/^g[a-z0-9]+$/.test(id)||!s(g.cat)||!s(g.title).trim())return;r.items.push({cid:id,cat:s(g.cat),title:s(g.title),jenis:a(g.jenis),reason:a(g.reason),tpl:a(g.tpl)});});
  ar(o.kip).forEach(function(k){var id=s(k.cid);if(!/^k[a-z0-9]+$/.test(id)||!s(k.sub).trim())return;r.kip.push({cid:id,sub:s(k.sub),tujuan:s(k.tujuan),unit:s(k.unit),wsa:s(k.wsa)||'-'});});
  return r;
}
function lsGet(k){try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){storeOk=false;return null;}}
function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){storeOk=false;}}
function saveL(){lsSet(LKEY,L);if(!storeOk)say('Penyimpanan browser tidak tersedia: data lokal hilang saat halaman ditutup');}
function loadLocal(){var o=sanitize(lsGet(LKEY));if(o)L=o;var g=lsGet(GKEY);if(g&&g.token&&g.owner&&g.repo)GH=g;}
function both(kind){return R[kind].map(function(x){return [x,R];}).concat(L[kind].map(function(x){return [x,L];}));}
function findRec(kind,id,key){var st=[R,L];for(var i=0;i<2;i++){var arr=st[i][kind];for(var j=0;j<arr.length;j++)if(arr[j][key||'cid']===id)return {rec:arr[j],store:st[i]};}return null;}
function persist(st){if(st===R)pushR();else saveL();}
function rebuildCats(){
  var all=BASE_CATS.concat(both('cats').map(function(p){var c=p[0];return {id:c.id,grp:c.grp,name:c.name,ic:c.ic,sheet:'Kategori kustom',kind:'C',custom:true,shared:p[1]===R,canEdit:canEdit(p[1]),desc:c.desc||'Kategori buatan pengguna.'};}));
  var gi=[];all.forEach(function(c){if(gi.indexOf(c.grp)<0)gi.push(c.grp);});
  all=all.map(function(c,i){return {c:c,i:i};}).sort(function(a,b){return gi.indexOf(a.c.grp)-gi.indexOf(b.c.grp)||a.i-b.i;}).map(function(x){return x.c;});
  CATS.length=0;all.forEach(function(c){CATS.push(c);});
  Object.keys(CATMAP).forEach(function(k){delete CATMAP[k];});
  CATS.forEach(function(c){CATMAP[c.id]=c;});
}
function mergeCustom(){
  var b=D.base||{items:[],kip:[]},items=b.items.slice(),cnt={};
  items.forEach(function(i){cnt[i.cat]=Math.max(cnt[i.cat]||0,i.no);});
  both('items').forEach(function(p){
    var g=p[0],cat=CATMAP[g.cat];if(!cat)return;
    cnt[g.cat]=(cnt[g.cat]||0)+1;
    var it=mkItem(cat,cnt[g.cat],g.title,g.jenis,g.reason,g.tpl,0);
    it.src=p[1]===R?'Kustom - data bersama (GitHub)':'Kustom - data lokal browser ini';it.custom=true;it.shared=p[1]===R;it.canEdit=canEdit(p[1]);it.cid=g.cid;items.push(it);
  });
  var kip=b.kip.slice();
  both('kip').forEach(function(p){var k=p[0],tj=k.tujuan||'';kip.push({sub:k.sub,tujuan:tj,unit:k.unit||'',wsa:k.wsa||'-',tk:tj?normKey(tj):'(BELUM DITENTUKAN)',hay:(k.sub+' '+tj+' '+(k.unit||'')+' '+(k.wsa||'-')).toLowerCase(),custom:true,shared:p[1]===R,canEdit:canEdit(p[1]),cid:k.cid});});
  D.items=items;D.kip=kip;D.ok['Kategori kustom']=true;
}
function cnt3(x){return nf.format(x.cats.length)+' kategori, '+nf.format(x.items.length)+' panduan, '+nf.format(x.kip.length)+' entri KIP';}
function updFoot(){
  var b=D.base||{items:[],kip:[]},nr=R.cats.length+R.items.length+R.kip.length,nl=L.cats.length+L.items.length+L.kip.length;
  $('sidefoot').textContent=nf.format(b.items.length)+' panduan dan '+nf.format(b.kip.length)+' entri KIP dibaca dari workbook.'
   +(nr?' Data bersama (GitHub): '+cnt3(R)+'.':'')
   +(nl?' Data lokal browser ini: '+cnt3(L)+(storeOk?'. Gunakan "Cadangan data lokal" agar tidak hilang.':' (penyimpanan browser tidak tersedia).'):'')
   +(isAdmin()?' Mode admin: perubahan otomatis disimpan ke GitHub ('+GH.owner+'/'+GH.repo+').':' Mode pengunjung: tambahan hanya tersimpan di browser ini; hubungkan GitHub lewat menu "Sinkron GitHub" agar tampil untuk semua.')
   +(ghState?' '+ghState:'');
}
function applyCustom(){
  rebuildCats();mergeCustom();
  if(S.view!=='home'&&!CATMAP[S.view])S.view='home';
  updFoot();render();
}
/* GitHub */
function ghDefaults(){var h=location.hostname,p=location.pathname.split('/').filter(Boolean),o='',r='';if(/\.github\.io$/.test(h)){o=h.replace(/\.github\.io$/,'');r=(p[0]&&p[0].indexOf('.')<0)?p[0]:o+'.github.io';}return {owner:o,repo:r,branch:'main',path:'data/custom.json',token:''};}
function ghFetch(url,opt){opt=opt||{};opt.headers=Object.assign({'Accept':'application/vnd.github+json','Authorization':'Bearer '+GH.token,'X-GitHub-Api-Version':'2022-11-28'},opt.headers||{});opt.cache='no-store';return fetch(url,opt);}
function ghRepoUrl(){return 'https://api.github.com/repos/'+encodeURIComponent(GH.owner)+'/'+encodeURIComponent(GH.repo);}
function ghFileUrl(){return ghRepoUrl()+'/contents/'+GH.path.split('/').map(encodeURIComponent).join('/');}
function ghMsg(s){return s===401?'Token tidak valid atau sudah kedaluwarsa.':s===403?'Token tidak punya izin (butuh Contents: Read and write) atau terkena batas akses.':s===404?'Repository/cabang tidak ditemukan, atau token tidak punya akses ke repository ini.':(s===409||s===422)?'Konflik versi file di GitHub.':'Kesalahan GitHub ('+s+').';}
function b64enc(s){return btoa(unescape(encodeURIComponent(s)));}
function b64dec(s){return decodeURIComponent(escape(atob(s.replace(/\s/g,''))));}
async function ghRead(){
  var r=await ghFetch(ghFileUrl()+'?ref='+encodeURIComponent(GH.branch));
  if(r.status===404){rSha=null;return EMPTY();}
  if(!r.ok)throw new Error(ghMsg(r.status));
  var j=await r.json();rSha=j.sha;return sanitize(JSON.parse(b64dec(j.content)))||EMPTY();
}
async function ghWrite(){
  var body=JSON.stringify({cats:R.cats,items:R.items,kip:R.kip},null,1)+'\n';
  for(var n=0;n<2;n++){
    var req={message:'Data dashboard diperbarui dari dashboard ('+new Date().toISOString().slice(0,16).replace('T',' ')+' UTC)',content:b64enc(body),branch:GH.branch};
    if(rSha)req.sha=rSha;
    var r=await ghFetch(ghFileUrl(),{method:'PUT',body:JSON.stringify(req)});
    if(r.ok){rSha=(await r.json()).content.sha;return;}
    if((r.status===409||r.status===422)&&n===0){var g=await ghFetch(ghFileUrl()+'?ref='+encodeURIComponent(GH.branch));rSha=g.ok?(await g.json()).sha:null;continue;}
    throw new Error(ghMsg(r.status));
  }
  throw new Error(ghMsg(409));
}
function cacheR(dirty){lsSet(RKEY,{R:R,dirty:!!dirty});}
function pushR(){
  cacheR(true);ghState='Menyimpan ke GitHub...';updFoot();
  ghBusy=ghBusy.then(async function(){
    try{await ghWrite();cacheR(false);ghState='Tersimpan di GitHub ('+hhmm()+'). Situs GitHub Pages diperbarui otomatis dalam sekitar 1 menit.';say('Tersimpan ke GitHub');}
    catch(e){ghState='GAGAL menyimpan ke GitHub: '+(e&&e.message||e)+' Buka "Sinkron GitHub" lalu klik Sinkronkan sekarang.';say('Gagal menyimpan ke GitHub');}
    updFoot();
  });
  return ghBusy;
}
async function initRemote(){
  try{
    if(isAdmin()){
      var rem=await ghRead(),c=lsGet(RKEY),cd=c&&c.dirty?sanitize(c.R):null;
      if(cd){R=cd;ghState='Ada perubahan yang belum tersinkron ke GitHub. Buka "Sinkron GitHub" lalu klik Sinkronkan sekarang.';}else{R=rem;ghState='Terhubung ke GitHub.';}
    }else{
      var res=await fetch('data/custom.json?t='+Date.now(),{cache:'no-store'});
      if(res.ok){var o=sanitize(await res.json());if(o)R=o;}
    }
  }catch(e){if(isAdmin())ghState='Tidak bisa membaca GitHub: '+(e&&e.message||e);}
  applyCustom();
}
/* dialog */
var lines=function(s){return String(s).replace(/\r/g,'').split('\n').map(function(x){return x.trim();}).filter(Boolean);};
var tplLines=function(s){return String(s).replace(/\r/g,'').replace(/\s+$/,'').replace(/^\s*\n/,'').split('\n').map(function(x){return x.replace(/\s+$/,'');});};
function dlgEl(){var d=$('dlg');if(!d){d=document.createElement('dialog');d.id='dlg';d.setAttribute('aria-labelledby','dlgt');document.body.appendChild(d);}return d;}
function fieldHtml(f){
  var id='f_'+f.id,v=f.value==null?'':f.value,h='<label class="fld" for="'+id+'"><span>'+esc(f.label)+(f.req?' *':'')+'</span>';
  if(f.type==='textarea')h+='<textarea id="'+id+'" rows="'+(f.rows||4)+'" placeholder="'+esc(f.ph||'')+'">'+esc(v)+'</textarea>';
  else if(f.type==='select')h+='<select id="'+id+'">'+f.options.map(function(o){return '<option'+(o===v?' selected':'')+'>'+esc(o)+'</option>';}).join('')+'</select>';
  else h+='<input id="'+id+'" type="'+(f.type==='password'?'password':'text')+'" value="'+esc(v)+'" placeholder="'+esc(f.ph||'')+'"'+(f.list?' list="'+f.list+'"':'')+(f.max?' maxlength="'+f.max+'"':'')+' autocomplete="off">';
  if(f.hint)h+='<small>'+esc(f.hint)+'</small>';
  return h+'</label>';
}
function openDlg(o){
  var d=dlgEl(),h='<h2 id="dlgt">'+esc(o.title)+'</h2>'+(o.intro?'<p class="dh">'+esc(o.intro)+'</p>':'');
  (o.fields||[]).forEach(function(f){h+=fieldHtml(f);});
  if(o.groups)h+='<datalist id="grplist">'+o.groups.map(function(g){return '<option value="'+esc(g)+'">';}).join('')+'</datalist>';
  h+='<div class="derr" id="derr" role="alert"></div><div class="dact"><button type="button" class="btn" data-dc="1">'+esc(o.cancel||'Batal')+'</button>';
  (o.extra||[]).forEach(function(x,i){h+='<button type="button" class="btn'+(x.danger?' dng':'')+'" data-dx="'+i+'">'+esc(x.label)+'</button>';});
  if(o.ok!==false)h+='<button type="button" class="btn '+(o.danger?'dng':'pri')+'" data-dok="1">'+esc(o.ok||'Simpan')+'</button>';
  d.innerHTML=h+'</div>';d._o=o;
  if(!d.open){if(d.showModal)d.showModal();else d.setAttribute('open','');}
  var f0=d.querySelector('input,textarea,select');if(f0)f0.focus();
}
function dlgVals(){var d=$('dlg'),v={};(d._o.fields||[]).forEach(function(f){var el=$('f_'+f.id);v[f.id]=el?el.value:'';});return v;}
function dlgErr(m){var e=$('derr');if(e)e.textContent=m||'';}
function dlgClose(){var d=$('dlg');if(d&&d.open){if(d.close)d.close();else d.removeAttribute('open');}}
function dlgClick(t){
  var d=$('dlg'),o=d._o||{};
  if(t.hasAttribute('data-dc')){dlgClose();return;}
  if(t.hasAttribute('data-dx')){var x=(o.extra||[])[parseInt(t.getAttribute('data-dx'),10)];if(x)x.fn(dlgVals());return;}
  if(t.hasAttribute('data-dok')){
    var v=dlgVals(),fs=o.fields||[];
    for(var i=0;i<fs.length;i++){if(fs[i].req&&!String(v[fs[i].id]).trim()){dlgErr('Kolom "'+fs[i].label+'" wajib diisi.');var el=$('f_'+fs[i].id);if(el)el.focus();return;}}
    var res=o.onOk(v);
    if(res&&typeof res.then==='function'){t.disabled=true;dlgErr('Memproses...');res.then(function(err){t.disabled=false;if(err)dlgErr(err);else dlgClose();},function(e){t.disabled=false;dlgErr(String(e&&e.message||e));});return;}
    if(res){dlgErr(res);return;}
    dlgClose();
  }
}
function confirmDlg(title,intro,okLabel,fn){openDlg({title:title,intro:intro,ok:okLabel,danger:true,onOk:function(){fn();}});}
/* form */
function groupsList(){var g=[];CATS.forEach(function(c){if(g.indexOf(c.grp)<0)g.push(c.grp);});return g;}
function initials(n){var w=n.replace(/[^A-Za-z0-9 ]/g,' ').split(/\s+/).filter(Boolean);return (w.length>1?w.map(function(x){return x[0];}).join(''):(w[0]||'KS').slice(0,3)).toUpperCase().slice(0,4);}
function whereMsg(){return isAdmin()?'Disimpan ke GitHub dan tampil untuk semua pengunjung.':'Disimpan di browser ini saja. Hubungkan GitHub (menu Sinkron GitHub) agar tampil untuk semua.';}
function formCat(id){
  var f=id?findRec('cats',id,'id'):null,ex=f?f.rec:null;if(f&&!canEdit(f.store))return;
  openDlg({title:ex?'Edit kategori':'Tambah kategori',intro:'Kategori muncul di menu samping, beranda, dan pencarian. '+whereMsg(),groups:groupsList(),
   fields:[{id:'name',label:'Nama kategori',req:1,value:ex?ex.name:'',ph:'mis. Tiket Wifi.id',max:60},
    {id:'grp',label:'Grup menu',req:1,value:ex?ex.grp:'Kategori Kustom',list:'grplist',max:40,hint:'Pilih grup yang ada atau ketik nama grup baru.'},
    {id:'ic',label:'Kode singkat (maks. 4 karakter)',value:ex?ex.ic:'',max:4,hint:'Kosongkan agar dibuat otomatis dari nama.'},
    {id:'desc',label:'Deskripsi',type:'textarea',rows:2,value:ex?ex.desc:''}],
   onOk:function(v){
    var nm=v.name.trim();
    if(CATS.some(function(c){return c.name.toLowerCase()===nm.toLowerCase()&&(!ex||c.id!==ex.id);}))return 'Nama kategori sudah dipakai.';
    var rec={id:ex?ex.id:uid('c'),grp:v.grp.trim(),name:nm,ic:(v.ic.trim()||initials(nm)).toUpperCase(),desc:v.desc.trim()},st=f?f.store:target();
    if(ex)Object.assign(ex,rec);else{st.cats.push(rec);S.view=rec.id;S.gq='';$('gq').value='';S.page=0;}
    applyCustom();persist(st);window.scrollTo(0,0);say(ex?'Kategori diperbarui':'Kategori ditambahkan');
   }});
}
function formGuide(catId,cid){
  var f=cid?findRec('items',cid):null,ex=f?f.rec:null,c=CATMAP[ex?ex.cat:catId];if(!c||(f&&!canEdit(f.store)))return;
  openDlg({title:(ex?'Edit panduan':'Tambah panduan')+' - '+c.name,intro:'Isi satu baris per butir pada kolom berbaris. '+whereMsg(),
   fields:[{id:'title',label:'Judul panduan',req:1,value:ex?ex.title:'',max:150},
    {id:'jenis',label:'Jenis permintaan (satu baris per butir)',type:'textarea',rows:3,value:ex?ex.jenis.join('\n'):''},
    {id:'reason',label:'Reason KIP (satu baris per butir)',type:'textarea',rows:3,value:ex?ex.reason.join('\n'):'',hint:'Awali dengan kode KIP, mis. "A01 - ...", agar kode tampil sebagai label.'},
    {id:'tpl',label:'Template tiket (Mandatory KIP)',req:1,type:'textarea',rows:7,value:ex?ex.tpl.join('\n'):'',ph:'Nama Pelapor :\nNo. Layanan :\nKeluhan :'}],
   onOk:function(v){
    var rec={cid:ex?ex.cid:uid('g'),cat:c.id,title:v.title.trim(),jenis:lines(v.jenis),reason:lines(v.reason),tpl:tplLines(v.tpl)},st=f?f.store:target();
    if(ex)Object.assign(ex,rec);else st.items.push(rec);
    applyCustom();persist(st);say(ex?'Panduan diperbarui':'Panduan ditambahkan');
   }});
}
function formKip(cid){
  var f=cid?findRec('kip',cid):null,ex=f?f.rec:null;if(f&&!canEdit(f.store))return;
  openDlg({title:ex?'Edit entri KIP':'Tambah entri Master KIP',intro:whereMsg(),
   fields:[{id:'sub',label:'KIP sub area',req:1,value:ex?ex.sub:'',max:200},
    {id:'tujuan',label:'Tujuan eskalasi',value:ex?ex.tujuan:'',max:200},
    {id:'unit',label:'Unit solver',value:ex?ex.unit:'',max:200},
    {id:'wsa',label:'Status WSA',type:'select',options:['WSA','Non WSA','-'],value:ex?ex.wsa:'-'}],
   onOk:function(v){
    var rec={cid:ex?ex.cid:uid('k'),sub:v.sub.trim(),tujuan:v.tujuan.trim(),unit:v.unit.trim(),wsa:v.wsa},st=f?f.store:target();
    if(ex)Object.assign(ex,rec);else st.kip.push(rec);
    applyCustom();persist(st);say(ex?'Entri KIP diperbarui':'Entri KIP ditambahkan');
   }});
}
function delRec(kind,key,id,title,msg,done){
  var f=findRec(kind,id,key);if(!f||!canEdit(f.store))return;
  confirmDlg(title,msg,'Hapus',function(){
    f.store[kind]=f.store[kind].filter(function(x){return x[key]!==id;});
    if(done)done(f.store);
    applyCustom();persist(f.store);say('Data dihapus');
  });
}
function formBackup(){
  openDlg({title:'Cadangan data lokal',intro:'Hanya untuk data yang tersimpan di browser ini (bukan data bersama GitHub). Salin teks di bawah sebagai cadangan, atau tempel teks cadangan lalu klik Pulihkan.',
   fields:[{id:'json',label:'Data lokal (JSON)',type:'textarea',rows:10,value:JSON.stringify(L)}],cancel:'Tutup',ok:false,
   extra:[{label:'Salin',fn:function(v){copyText(v.json).then(function(ok){dlgErr(ok?'Disalin ke clipboard.':'Gagal menyalin, blok teks secara manual.');});}},
    {label:'Pulihkan dari teks',fn:function(v){
      var r=null;try{r=sanitize(JSON.parse(v.json));}catch(e){}
      if(!r){dlgErr('Teks bukan data cadangan yang valid.');return;}
      L=r;saveL();applyCustom();dlgClose();say('Data lokal dipulihkan');}},
    {label:'Hapus semua data lokal',danger:true,fn:function(){confirmDlg('Hapus semua data lokal?','Semua tambahan di browser ini akan dihapus. Data bersama GitHub dan data workbook tidak terpengaruh.','Hapus semua',function(){L=EMPTY();saveL();applyCustom();say('Data lokal dihapus');});}}]});
}
function formGH(){
  var g=Object.assign(ghDefaults(),GH||{});
  var intro=isAdmin()?'Terhubung sebagai admin. Perubahan data otomatis di-commit ke repository, lalu GitHub Pages terbarui.':'Isi detail repository dan Personal Access Token (fine-grained, hanya untuk repository ini, izin Contents: Read and write). Token hanya disimpan di browser ini, tidak pernah masuk ke repository.';
  var extra=[];
  if(isAdmin()){
    extra.push({label:'Sinkronkan sekarang',fn:function(){dlgClose();pushR();}});
    extra.push({label:'Unggah data lokal ke GitHub',fn:function(){
      var nl=L.cats.length+L.items.length+L.kip.length;if(!nl){dlgErr('Tidak ada data lokal untuk diunggah.');return;}
      ['cats','items','kip'].forEach(function(k){var key=k==='cats'?'id':'cid';L[k].forEach(function(x){if(!R[k].some(function(y){return y[key]===x[key];}))R[k].push(x);});});
      L=EMPTY();saveL();applyCustom();dlgClose();pushR();}});
    extra.push({label:'Putuskan (hapus token)',danger:true,fn:function(){GH=null;lsSet(GKEY,null);R=EMPTY();ghState='';dlgClose();applyCustom();initRemote();say('GitHub diputuskan');}});
  }
  openDlg({title:'Sinkron GitHub',intro:intro,
   fields:[{id:'owner',label:'Username / organisasi GitHub',req:1,value:g.owner},
    {id:'repo',label:'Nama repository',req:1,value:g.repo},
    {id:'branch',label:'Cabang (branch)',req:1,value:g.branch},
    {id:'path',label:'Lokasi file data di repository',req:1,value:g.path},
    {id:'token',label:'Personal Access Token',type:'password',value:'',hint:isAdmin()?'Kosongkan untuk tetap memakai token yang tersimpan.':'Contoh awalan: github_pat_...'}],
   ok:isAdmin()?'Simpan & tes':'Hubungkan',extra:extra,
   onOk:async function(v){
    var cfg={owner:v.owner.trim(),repo:v.repo.trim(),branch:v.branch.trim()||'main',path:v.path.trim().replace(/^\/+/,'')||'data/custom.json',token:v.token.trim()||(GH&&GH.token)||''};
    if(!cfg.token)return 'Token wajib diisi.';
    var old=GH;GH=cfg;
    try{
      var rr=await ghFetch(ghRepoUrl());
      if(!rr.ok){GH=old;return ghMsg(rr.status);}
      var info=await rr.json();
      if(info.permissions&&info.permissions.push===false){GH=old;return 'Token terhubung tetapi tidak punya izin menulis (butuh Contents: Read and write).';}
      var rem=await ghRead();
      lsSet(GKEY,cfg);R=rem;ghState='Terhubung ke GitHub.';
    }catch(e){GH=old;return 'Gagal terhubung: '+(e&&e.message||e);}
    applyCustom();say('Terhubung ke GitHub');
   }});
}
document.addEventListener('click',function(e){
  var t=e.target.closest?e.target.closest('button'):null;if(!t)return;
  if(t.closest('#dlg')){dlgClick(t);return;}
  var g=function(a){return t.getAttribute(a);};
  if(t.hasAttribute('data-addcat'))formCat();
  else if(t.hasAttribute('data-editcat'))formCat(g('data-editcat'));
  else if(t.hasAttribute('data-delcat')){var id=g('data-delcat'),c=CATMAP[id],f=findRec('cats',id,'id');if(c&&f){var n=f.store.items.filter(function(x){return x.cat===id;}).length;delRec('cats','id',id,'Hapus kategori "'+c.name+'"?',n?'Kategori beserta '+n+' panduan di dalamnya akan dihapus.':'Kategori ini kosong.',function(st){st.items=st.items.filter(function(x){return x.cat!==id;});});}}
  else if(t.hasAttribute('data-addguide'))formGuide(g('data-addguide'));
  else if(t.hasAttribute('data-editg'))formGuide(null,g('data-editg'));
  else if(t.hasAttribute('data-delg')){var gid=g('data-delg'),it=findRec('items',gid);if(it)delRec('items','cid',gid,'Hapus panduan ini?',it.rec.title);}
  else if(t.hasAttribute('data-addkip'))formKip();
  else if(t.hasAttribute('data-editk'))formKip(g('data-editk'));
  else if(t.hasAttribute('data-delk')){var kid=g('data-delk'),k=findRec('kip',kid);if(k)delRec('kip','cid',kid,'Hapus entri KIP ini?',k.rec.sub);}
  else if(t.hasAttribute('data-backup'))formBackup();
  else if(t.hasAttribute('data-gh'))formGH();
});
document.addEventListener('keydown',function(e){
  if(e.key==='Enter'&&e.target.tagName==='INPUT'&&e.target.closest&&e.target.closest('#dlg')){e.preventDefault();var b=document.querySelector('#dlg [data-dok]');if(b)b.click();}
});

/* ---------- data ---------- */
async function refresh(){
  var r=await Promise.all([
    readDataset(function(){return window.getDataBindingValue('tiket_net');}),
    readDataset(function(){return window.getDataBindingValue('tiket_itsd');}),
    readDataset(function(){return window.getDataBindingValue('tiket_bestfix');}),
    readDataset(function(){return window.getDataBindingValue('reaktivasi');}),
    readDataset(function(){return window.getDataBindingValue('tiket_mobile');}),
    readDataset(function(){return window.getDataBindingValue('tiket_orbit');}),
    readDataset(function(){return window.getDataBindingValue('byu');}),
    readDataset(function(){return window.getDataBindingValue('master_kip');})
  ]);
  var map={net:r[0],itsd:r[1],best:r[2],reak:r[3],mob:r[4],orbit:r[5],byu:r[6],kip:r[7]};
  var items=[],ok={},kip=[];
  CATS.forEach(function(c){
    var rows=map[c.id];ok[c.sheet]=!!rows;
    if(!rows)return;
    try{
      if(c.kind==='A')parseA(rows,c).forEach(function(x){items.push(x);});
      else if(c.kind==='B')parseB(rows,c).forEach(function(x){items.push(x);});
      else if(c.kind==='S')parseS(rows,c).forEach(function(x){items.push(x);});
      else if(c.kind==='K')kip=parseKip(rows);
    }catch(err){ok[c.sheet]=false;}
  });
  D.base={items:items,kip:kip};D.ok=ok;mergeCustom();
  var bad=CATS.filter(function(c){return !ok[c.sheet];}).length;
  $('stamp').textContent='Sinkron '+new Date().toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})+(bad?' ('+bad+' sheet gagal dibaca)':'');
  updFoot();
  if(S.view!=='home'&&!CATMAP[S.view])S.view='home';
  render();
}
window.addEventListener('dataBindingKeyChanged',function(ev){
  var k=ev&&ev.detail?ev.detail.key:'';
  if(['tiket_net','tiket_itsd','tiket_bestfix','reaktivasi','tiket_mobile','tiket_orbit','byu','master_kip'].indexOf(k)>=0)refresh();
});
loadLocal();rebuildCats();try{render();}catch(e){}
refresh();initRemote();
})();
