
const $=i=>document.getElementById(i),F=['tempo','ae','sales','nama','fab','cid','imei','sn','msisdn'];
const fresh=()=>({id:'T'+Date.now(),img:{},log:[],status:'Belum dikirim',created:Date.now()});
let R=fresh(),db,stream,run=0,worker;
const luhn=s=>/^\d{15}$/.test(s)&&[...s].reverse().reduce((t,c,i)=>{let n=+c*(i%2?2:1);return t+(n>9?n-9:n)},0)%10==0;
const valid={imei:luhn,sn:s=>/^(?=.*[A-Z])[A-Z0-9]{10,20}$/.test(s),msisdn:s=>/^62999\d{7,9}$/.test(s)};
const wib=t=>new Date(t).toLocaleString('id-ID',{timeZone:'Asia/Jakarta',dateStyle:'short',timeStyle:'medium'})+' WIB';
const idb=(mode,fn)=>new Promise((ok,no)=>{const t=db.transaction('r',mode),q=fn(t.objectStore('r'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)});
const draft=()=>idb('readwrite',s=>s.put({...R,id:'draft',real:R.real||R.id})).catch(()=>alert('Draf gagal disimpan. Cek ruang penyimpanan HP.'));
const el=(tag,text,parent)=>{const e=document.createElement(tag);e.textContent=text;parent.append(e);return e};
function pic(blob,parent){const i=el('img','',parent);i.className='th';i.src=URL.createObjectURL(blob);i.onclick=()=>{$('zoom').querySelector('img').src=i.src;$('zoom').hidden=false}}
$('zoom').onclick=()=>$('zoom').hidden=true;
function render(){
 F.forEach(k=>$(k).value=R[k]||'');update();
 for(const k of['dev','cus','ss']){const v=$('v_'+k),p=R.img[k];v.textContent='';if(p){pic(p.mark||p.orig,v);el('div',p.src+', '+wib(p.added),v).className='s'}}
}
function update(){
 $('who').textContent=R.ae?'AE: '+R.ae:'Isi nama AE untuk mulai';
 for(const k in valid){const s=$('s'+k),v=R[k];s.textContent=!v?'':valid[k](v)?'✓ format sesuai':'periksa lagi';s.className='s'+(v&&valid[k](v)?' ok':'')}
 $('scan').disabled=$('shoot').disabled=!R.ae;
 const c=[['Data identitas',['ae','sales','nama','fab','cid'].every(k=>R[k])],['Data perangkat',Object.keys(valid).every(k=>valid[k](R[k]||''))],['Foto perangkat',R.img.dev],['Foto pelanggan',R.img.cus],['Screenshot',R.img.ss]];
 $('check').textContent='';c.forEach(([n,o])=>el('div',(o?'✓ ':'○ ')+n+(o?': lengkap':': belum'),$('check')).className=o?'ok':'');
 $('next').disabled=!c.every(x=>x[1]);
}
F.forEach(k=>{$(k).oninput=e=>{R[k]=k=='sn'?e.target.value.toUpperCase().trim():e.target.value.trim();if(k=='ae'||k=='sales')try{localStorage[k]=R[k]}catch(e){}update()};
 $(k).onchange=()=>{if(valid[k])R.log.push(wib(Date.now())+' edit manual '+k+': '+R[k]);draft()}});
// Watermark di pita tambahan di bawah foto, jadi tidak menutupi wajah atau label
async function stamp(blob,lines){
 const b=await createImageBitmap(blob),s=Math.min(1,4096/Math.max(b.width,b.height)),w=b.width*s,h=b.height*s,f=Math.max(14,w/38),c=document.createElement('canvas');
 c.width=w;c.height=h+f*1.4*lines.length+f;const x=c.getContext('2d');x.drawImage(b,0,0,w,h);x.fillStyle='#0c2340';x.fillRect(0,h,w,c.height-h);x.fillStyle='#fff';x.font=f+'px sans-serif';
 lines.forEach((t,i)=>x.fillText(t,f,h+f*1.5+i*f*1.4,w-2*f));
 return new Promise(r=>c.toBlob(r,'image/jpeg',.92));
}
async function addPhoto(k,blob,src,fileTime){
 const added=Date.now(),p={orig:blob,src,added,fileTime};
 if(k!='ss'){const L=['PANUNGKEK 5 PADANG','AE: '+R.ae];
  if(src=='Impor galeri')L.push('FOTO IMPOR dari galeri','Waktu file: '+(fileTime?wib(fileTime):'tidak tersedia'),'Dimasukkan: '+wib(added));else L.push('Waktu: '+wib(added));
  if(k=='dev')L.push('IMEI: '+(R.imei||'-'),'SN: '+(R.sn||'-'));
  L.push('DOCUMENTED VIA PANUNGKEK 5 PADANG, ID '+R.id);p.mark=await stamp(blob,L)}
 R.img[k]=p;render();await draft();
}
document.querySelectorAll('input[type=file]').forEach(i=>i.onchange=async()=>{const f=i.files[0];if(!f)return;
 if(!R.ae)alert('Isi nama AE dulu.');else try{await addPhoto(i.dataset.k,f,i.dataset.src,f.lastModified)}catch(e){alert('Gambar tidak bisa dibaca. Pilih file lain.')}i.value=''});
$('delss').onclick=()=>{delete R.img.ss;render();draft()};
// Kamera dan scanner
const frame=()=>{const v=$('vid'),c=document.createElement('canvas');c.width=v.videoWidth;c.height=v.videoHeight;c.getContext('2d').drawImage(v,0,0);return c};
function quality(c){const s=document.createElement('canvas');s.width=320;s.height=240;const x=s.getContext('2d');x.drawImage(c,0,0,320,240);const d=x.getImageData(0,0,320,240).data,g=[];for(let i=0;i<d.length;i+=4)g.push(d[i]*.3+d[i+1]*.6+d[i+2]*.1);
 let a=0,b=0,n=0;for(let y=1;y<239;y++)for(let X=1;X<319;X++){const i=y*320+X,l=4*g[i]-g[i-1]-g[i+1]-g[i-320]-g[i+320];a+=l;b+=l*l;n++}return{sharp:b/n-(a/n)**2,g}}
function stop(){run++;stream?.getTracks().forEach(t=>t.stop());stream=null;$('cam').hidden=true;render()}
let taking=false;
const take=async auto=>{if(taking||!$('vid').videoWidth)return;const c=frame();if(auto!==true&&quality(c).sharp<60&&!confirm('Foto terlihat buram. Tetap pakai?'))return;taking=true;
 let b;try{b=await new ImageCapture(stream.getVideoTracks()[0]).takePhoto()}catch(e){b=await new Promise(r=>c.toBlob(r,'image/jpeg',.95))}
 stop();try{await addPhoto('dev',b,'Kamera')}finally{taking=false}};
async function open(scanning){
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment',width:{ideal:4096},height:{ideal:2160}}});stream.getVideoTracks()[0].applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{})}
 catch(e){return alert('Kamera tidak bisa dibuka. Buka lewat alamat https di Chrome dan izinkan kamera.')}
 $('cam').hidden=false;$('vid').srcObject=stream;await $('vid').play();$('hint').textContent=scanning?'Arahkan seluruh label ke layar, tahan HP tetap diam':'Pastikan label jelas, lalu ambil foto';
 if(scanning)loop(++run);
}
function accept(k,v,how){if(!valid[k](v)||R[k])return;R[k]=v;R.log.push(wib(Date.now())+' '+how+' '+k+': '+v);navigator.vibrate?.(80)}
const ocr=()=>worker=worker||Tesseract.createWorker('eng').catch(e=>{worker=null;throw e});
async function loop(me){
 let det,busy=false,last={};const t0=Date.now();try{det=new BarcodeDetector()}catch(e){}
 const read=async c=>{busy=true;try{const k=Math.min(1,1600/c.width),m=document.createElement('canvas');m.width=c.width*k;m.height=c.height*k;m.getContext('2d').drawImage(c,0,0,m.width,m.height);
  const{data}=await(await ocr()).recognize(m);if(me==run)for(const line of data.lines){if(line.confidence<65)continue;const t=line.text.toUpperCase();
   const f={imei:t.match(/IMEI\D{0,3}(\d{15})/)?.[1],sn:t.match(/S\s*\/\s*N\W{0,3}([A-Z0-9]{10,20})/)?.[1],msisdn:t.match(/\b62999\d{7,9}\b/)?.[0]};
   for(const x in f){if(!f[x])continue;if(last[x]==f[x])accept(x,f[x],'OCR 2x sama');last[x]=f[x]}}}catch(e){}busy=false};
 while(me==run){
  const c=frame();if(c.width){
   let codes=[];try{codes=det?await det.detect(c):[]}catch(e){}
   if(me!=run)return;
   codes.forEach(({rawValue:v})=>{v=v.trim().toUpperCase();if(luhn(v))accept('imei',v,'barcode');else if(valid.msisdn(v))accept('msisdn',v,'barcode');else if(/^[A-Z]{3,}[A-Z0-9]{7,}$/.test(v))accept('sn',v,'barcode')});
   const done=['imei','sn','msisdn'].filter(k=>R[k]);
   update();F.forEach(k=>$(k).value=R[k]||'');
   $('hint').textContent=done.length==3?'SCAN BERHASIL, mengambil foto':'Terbaca: '+(done.join(', ').toUpperCase()||'belum ada')+(Date.now()-t0>5000?'. Dekatkan, tambah cahaya, atau tutup dan isi manual':'');
   if(done.length==3&&quality(c).sharp>60&&(!det||codes.some(x=>x.rawValue==R.imei))){draft();return take(true)}
   if(done.length<3&&!busy)read(c);
  }
  await new Promise(r=>setTimeout(r,120));
 }
}
$('scan').onclick=()=>open(true);$('shoot').onclick=()=>open(false);$('snap').onclick=take;$('close').onclick=stop;
// Review, kirim, riwayat
function show(id,push=true){['form','review','hist','wa','me','kirim'].forEach(s=>$(s).hidden=s!=id);$('bk').hidden=id=='form';if(push&&window.history.state?.s!=id)window.history.pushState({s:id},'');scrollTo(0,0)}
const text=()=>`PANUNGKEK 5 PADANG\n\nDATA PETUGAS\nNama AE: ${R.ae}\nSales Code: ${R.sales||'-'}\n\nDATA PELANGGAN\nNama: ${R.nama}\nFAB: ${R.fab}\nCID: ${R.cid}\n\nDATA PERANGKAT\nIMEI: ${R.imei}\nSN: ${R.sn}\nMSISDN: ${R.msisdn}`;
const files=()=>['dev','cus','ss'].map(k=>{const b=R.img[k].mark||R.img[k].orig;return new File([b],k+'-'+R.id+(b.type=='image/png'?'.png':'.jpg'),{type:b.type||'image/jpeg'})});
const persist=()=>idb('readwrite',s=>s.put(R));
function review(){$('msg').textContent=text();$('rimg').textContent='';files().forEach(f=>pic(f,$('rimg')));$('meta').textContent=R.status+'. Catatan: '+R.log.join(' | ');show('review')}
$('next').onclick=async()=>{const all=await idb('readonly',s=>s.getAll());
 if(all.some(x=>x.id!='draft'&&!x.draf&&x.id!=R.id&&x.imei==R.imei)&&!confirm('IMEI ini sudah ada di riwayat. Simpan sebagai data baru?'))return;
 await persist();review()};
$('back').onclick=()=>{show('form');render()};
$('send').onclick=async()=>{const f=files();navigator.clipboard?.writeText(text()).catch(()=>{});
 if(!navigator.canShare?.({files:f}))return alert('Browser ini tidak bisa membagikan 3 file. Pakai tombol Unduh.');
 try{await navigator.share({files:f,text:text()});R.status='Sudah dibagikan '+wib(Date.now())+' (terkirim belum terkonfirmasi)';await persist();review()}catch(e){if(e.name!='AbortError')alert('Gagal membagikan. Pakai tombol Unduh.')}};
$('save').onclick=()=>{navigator.clipboard?.writeText(text()).catch(()=>{});files().forEach(f=>{const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click()});alert('Lampirkan 3 foto dari folder Download di WhatsApp, lalu tempel teksnya.')};
async function loadHist(){const q=$('q').value.toLowerCase(),d=$('d').value,all=(await idb('readonly',s=>s.getAll())).filter(x=>x.id!='draft'&&!x.draf&&x.sales==localStorage.sess).reverse();
 const L=$('list');L.textContent='';
 all.filter(x=>(x.nama.toLowerCase().includes(q)||x.imei.includes(q))&&(!d||new Date(x.created).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'})==d)).forEach(x=>{const i=el('div','',L);i.className='item';
  el('b',x.nama,i);el('div',`AE ${x.ae}, ${wib(x.created)}`,i);el('div',`IMEI ${x.imei}, SN ${x.sn}, MSISDN ${x.msisdn}`,i);el('div',x.status+(x.tempo?' | Jatuh tempo '+x.tempo:''),i).className='s';el('button','Hapus',i).onclick=async()=>{if(confirm('Hapus riwayat '+x.nama+'?')){await idb('readwrite',s=>s.delete(x.id));loadHist()}};
  el('button','Buka',i).onclick=()=>{R=x;render();draft();review()}});
 if(!L.children.length)el('p','Belum ada data yang cocok.',L)}
$('q').oninput=$('d').onchange=loadHist;$('nh').onclick=()=>{show('hist');loadHist()};$('nf').onclick=()=>{show('form');render()};
$('nn').onclick=()=>{if(!confirm('Kosongkan form untuk data baru? Data yang belum lewat "Selanjutnya" akan hilang.'))return;const{ae,sales}=R;R=fresh();R.ae=ae;R.sales=sales;setTimeout(applyUser);draft();show('form');render()};
const o=indexedDB.open('p5',1);o.onupgradeneeded=()=>o.result.createObjectStore('r',{keyPath:'id'});o.onerror=()=>alert('Penyimpanan tidak tersedia. Jangan pakai mode samaran.');
o.onsuccess=async()=>{db=o.result;const s=await idb('readonly',s=>s.get('draft'));if(s){R={...s,id:s.real};delete R.real}setTimeout(applyUser);try{R.ae=R.ae||localStorage.ae||'';R.sales=R.sales||localStorage.sales||''}catch(e){}render()};


{const URLF='https://docs.google.com/forms/d/e/1FAIpQLSeRYFTWol_jiSs2EObIMa8ifj4cCbA2UxanbQfyWAMYNl48rg/viewform';
const open_=()=>new Promise((ok,no)=>{const o=indexedDB.open('p5form',1);o.onupgradeneeded=()=>o.result.createObjectStore('b',{keyPath:'t'});o.onsuccess=()=>ok(o.result);o.onerror=()=>no(o.error)});
const tx=async(m,fn)=>{const d=await open_();return new Promise((ok,no)=>{const t=d.transaction('b',m),q=fn(t.objectStore('b'));t.oncomplete=()=>ok(q.result);t.onerror=()=>no(t.error)})};
const list=async()=>{const all=(await tx('readonly',s=>s.getAll())).reverse(),L=$('gl');L.textContent='';all.forEach(x=>{const i=el('div','',L);i.className='item';el('b',x.nama,i);el('div',wib(x.t),i).className='s';pic(x.img,i)});if(!all.length)el('p','Belum ada bukti.',L)};
$('mb').onclick=()=>{$('menu').hidden=false;list()};$('gx').onclick=()=>$('menu').hidden=true;
let waiting=false;$('gf').onclick=()=>{waiting=true;window.open(URLF,'_blank','noopener')};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&waiting){waiting=false;setTimeout(()=>$('gs').click(),400)}});
$('gs').onclick=async()=>{if(!R.ae||!R.nama)return alert('Isi Nama AE dan Nama pelanggan dulu.');
 if(!confirm('Formulir untuk '+R.nama+' sudah terkirim? Tekan Batal jika belum.'))return;
 const t=Date.now(),L=['PANUNGKEK 5 PADANG','BUKTI PENGISIAN FORMULIR','',...[['Nama AE','ae'],['Sales Code','sales'],['Nama','nama'],['FAB','fab'],['CID','cid'],['IMEI','imei'],['SN','sn'],['MSISDN','msisdn']].map(([n,k])=>n+': '+(R[k]||'-')),'','Disimpan: '+wib(t),'Status kirim dikonfirmasi petugas'];
 const c=document.createElement('canvas');c.width=800;c.height=60+L.length*44;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,800,c.height);x.fillStyle='#0c2340';x.font='28px sans-serif';L.forEach((s,i)=>x.fillText(s,40,60+i*44,720));
 const img=await new Promise(r=>c.toBlob(r,'image/png'));
 try{await tx('readwrite',s=>s.put({t,nama:R.nama,img}));list()}catch(e){alert('Bukti gagal disimpan.')}};}


{const br=el('label','Branch',$('menu').firstElementChild);$('gc').before(br);const inp=el('input','',br);inp.type='text';
try{inp.value=localStorage.branch||''}catch(e){}
// Urutan tombol mengikuti formulir pusat
const isi=()=>[['Branch',inp.value.trim()],['Sales Code',(R.sales||'').replace(/\D/g,'')],['Nama AE',R.ae],['SN',R.sn],['MSISDN',R.msisdn],['Customer ID',R.cid]];
const tombol=()=>{const L=$('gc');L.textContent='';isi().forEach(([n,v])=>{const b=el('button','Salin '+n+(v?': '+v:' (kosong)'),L);b.style.cssText='display:block;width:100%;text-align:left';b.disabled=!v;
 b.onclick=async()=>{try{await navigator.clipboard.writeText(v);b.textContent='✓ '+n+' disalin'}catch(e){alert(n+': '+v)}}})};
inp.oninput=()=>{try{localStorage.branch=inp.value.trim()}catch(e){}tombol()};
$('mb').addEventListener('click',tombol);
$('gp').textContent='Siapkan foto serah terima';
$('gp').onclick=()=>{const p=R.img.cus;if(!p)return alert('Foto bersama pelanggan belum ada.');const b=p.mark||p.orig;
 if(b.size>10485760)return alert('Foto lebih dari 10 MB. Ambil ulang fotonya.');
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='serah-terima-'+(R.cid||R.id).replace(/[^\w-]+/g,'_')+'.jpg';a.click();alert('Foto serah terima ada di folder Download.')};}

window.history.replaceState({s:'form'},'');
$('bk').onclick=()=>window.history.back();
onpopstate=e=>{if(stream)stop();$('menu').hidden=$('zoom').hidden=true;const id=e.state?.s||'form';show(id,false);if(id=='hist')loadHist();if(id=='form'&&db)render()};
$('nw').onclick=()=>show('wa');
$('ns').onclick=()=>{$('prof').textContent=(R.ae||'')+' | Sales Code '+(localStorage.sess||'');show('me')};
const grup=()=>localStorage.grp||'CLOSING PANUNGKEK 5 PADANG';
$('grp').value=grup();$('send').textContent='Kirim ke '+grup();
$('grp').oninput=e=>{localStorage.grp=e.target.value.trim();$('send').textContent='Kirim ke '+grup()};
$('waw').onclick=()=>window.open('https://web.whatsapp.com','_blank','noopener');
// Login lewat Supabase. Sales Code dicek oleh database (lihat supabase.sql)
let sb=null;try{sb=supabase.createClient(SUPABASE_URL,SUPABASE_KEY)}catch(e){}
function applyUser(){const c=localStorage.sess;if(!c)return;R.sales=c;R.ae=localStorage.nama||'';$('ae').readOnly=$('sales').readOnly=true;$('login').hidden=true;if(db)render();if(window.Tesseract)ocr().catch(()=>{});window.onUser?.()}
async function masuk(daftar){const c=$('lc').value.trim().toUpperCase(),p=$('lp').value,say=t=>$('lm').textContent=t;
 if(!sb)return say('Supabase belum terhubung. Cek internet dan config.js.');
 if(!/^[A-Z0-9]+$/.test(c))return say('Sales Code hanya huruf dan angka.');
 if(p.length<6)return say('Kata sandi minimal 6 karakter.');
 $('lin').disabled=$('lreg').disabled=true;say('Memeriksa...');
 try{const cred={email:c.toLowerCase()+'@panungkek5.app',password:p};
  const{data,error}=await(daftar?sb.auth.signUp(cred):sb.auth.signInWithPassword(cred));
  if(error)return say(daftar?'Gagal daftar: Sales Code tidak ada di database atau sudah terdaftar. ('+error.message+')':'Gagal masuk: cek Sales Code dan kata sandi. ('+error.message+')');
  if(!data.session)return say('Matikan "Confirm email" di pengaturan Supabase, lalu hubungi admin untuk menghapus akun ini.');
  const q=await sb.from('sales').select('code,nama').single();
  if(q.error)return say('Profil tidak terbaca: '+q.error.message);
  localStorage.sess=q.data.code;localStorage.nama=q.data.nama;$('lp').value='';say('');R.sales=R.ae='';applyUser();draft()
 }finally{$('lin').disabled=$('lreg').disabled=false}}
$('lin').onclick=()=>masuk(false);$('lreg').onclick=()=>masuk(true);
const lupa=()=>{delete localStorage.sess;delete localStorage.nama;location.reload()};
$('out').onclick=async()=>{await sb?.auth.signOut({scope:'local'});lupa()};
if(sb&&localStorage.sess&&navigator.onLine)sb.auth.getSession().then(({data,error})=>{if(!error&&!data.session)lupa()});

