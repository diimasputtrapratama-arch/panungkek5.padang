// Draft CPE, kirim ke ASM, dashboard ASM, notifikasi
const WA_ASM='6281266329249';
const toast=t=>{const d=el('div',t,document.body);d.style.cssText='position:fixed;top:12px;left:12px;right:12px;z-index:30;background:#0c2340;color:#fff;padding:14px;border-radius:8px';navigator.vibrate?.(200);setTimeout(()=>d.remove(),6000)};
const semua=()=>idb('readonly',s=>s.getAll());
const hari=t=>new Date(t).toLocaleDateString('en-CA',{timeZone:'Asia/Jakarta'});
// Draft CPE
async function daftarDraf(){const L=$('drafs');L.textContent='';(await semua()).filter(x=>x.draf&&x.sales==localStorage.sess).forEach(x=>{const i=el('div','',L);i.className='item';el('div',`IMEI ${x.imei} | SN ${x.sn||'-'} | ${x.nama||'belum ada nama'}`,i);
 el('button','Buka',i).onclick=()=>{R={...x};delete R.draf;render();draft();scrollTo(0,0)};
 el('button','Hapus',i).onclick=async()=>{if(confirm('Hapus draft ini?')){await idb('readwrite',s=>s.delete(x.id));daftarDraf()}}})}
$('sd').onclick=async()=>{if(!R.imei)return alert('Scan atau isi IMEI dulu.');await idb('readwrite',s=>s.put({...R,draf:true}));R=fresh();applyUser();await draft();daftarDraf();toast('Tersimpan di Draft')};
$('nf').addEventListener('click',daftarDraf);
function tempo(rows){const batas=hari(Date.now()+3*864e5),n=rows.filter(x=>!x.draf&&x.id!='draft'&&x.sales==localStorage.sess&&x.tempo&&x.tempo<=batas&&x.tempo>=hari(Date.now()));if(n.length)toast('Jatuh tempo dalam 3 hari: '+n.map(x=>x.nama+' ('+x.tempo+')').join(', '))}
// Sesi DTD (WIB), tiap AE 1 kali per sesi
const SESI={'1':'08:00-11:59','2':'12:00-14:59','3':'15:00-17:30','4':'17:31-22:00'};
const sesiKini=()=>{const j=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Jakarta'}).slice(0,5);return Object.keys(SESI).find(k=>{const[a,b]=SESI[k].split('-');return j>=a&&j<=b})};
// Kirim ke ASM
async function kirim(jenis,teks,blob){if(!sb)throw Error('Supabase belum terhubung');let foto=null;
 if(blob){const{data}=await sb.auth.getUser();foto=data.user.id+'/'+Date.now()+'.jpg';const u=await sb.storage.from('foto').upload(foto,blob,{contentType:blob.type||'image/jpeg'});if(u.error)throw u.error}
 const q=await sb.from('laporan').insert({jenis,teks,foto});if(q.error)throw q.error}
const PESAN='Mohon dibantu percepat CID untuk FAB berikut : ';
$('kss').onchange=async()=>{const f=$('kss').files[0];if(!f||$('kj').value!='sundulan')return;$('ks').textContent='Membaca FAB...';
 try{const{data}=await(await ocr()).recognize(f);const m=data.text.toUpperCase().match(/FAB\W{0,8}(?:(?:NO|NUMBER|ID)\W{0,4})?([A-Z0-9\/-]*\d[A-Z0-9\/-]{3,})/);
  if(m)$('kt').value=PESAN+m[1];$('ks').textContent=m?'Cek nomor FAB sebelum kirim.':'FAB tidak terbaca, ketik manual.'}catch(e){$('ks').textContent='Gagal membaca, ketik manual.'}};
$('kj').onchange=()=>{$('kt').value=$('kj').value=='sundulan'?PESAN:''};
$('kk').onclick=async()=>{const j=$('kj').value,t=$('kt').value.trim();let f=$('kss').files[0];
 if(j=='dtd'&&!f)return alert('Pilih foto DTD.');if(j!='dtd'&&!t)return alert('Isi teksnya.');
 $('kk').disabled=true;$('ks').textContent='Mengirim...';
 try{let s;if(j=='dtd'){s=sesiKini();if(!s)throw Error('Di luar jam DTD (08:00-22:00 WIB)');
  const c=await sb.from('laporan').select('id').eq('code',R.sales).eq('tanggal',hari(Date.now())).eq('sesi',s);if(c.data?.length)throw Error('Foto DTD sesi '+SESI[s]+' sudah dikirim');
  f=await stamp(f,['FOTO DTD | '+R.ae+' | '+R.sales,'Sesi '+SESI[s],'Dikirim: '+wib(Date.now())])}
  await kirim(j,t,f);$('ks').textContent='Terkirim ke dashboard ASM.';$('kss').value='';riwayatKirim()}
 catch(e){$('ks').textContent='Gagal: '+e.message}$('kk').disabled=false};
$('kwa').onclick=()=>window.open('https://wa.me/'+WA_ASM+'?text='+encodeURIComponent($('kt').value),'_blank','noopener');
async function riwayatKirim(){const q=await sb.from('laporan').select().order('id',{ascending:false}).limit(30),L=$('kl');L.textContent='';(q.data||[]).forEach(x=>el('div',`${wib(x.dibuat)} | ${x.jenis}${x.sesi?' sesi '+SESI[x.sesi]:''} ${x.teks||''}`,L).className='item')}
$('nk').onclick=()=>{show('kirim');if(sb)riwayatKirim()};
// Dashboard ASM
const unduhFoto=async p=>(await sb.storage.from('foto').download(p)).data;
async function muatAsm(){const d=$('ad').value,s=$('as').value,q=await sb.from('laporan').select().gte('dibuat',d+'T00:00:00+07:00').lte('dibuat',d+'T23:59:59+07:00').order('code').order('id'),W=$('at');
 if(q.error)return toast(q.error.message);W.textContent='';
 const dtd=q.data.filter(x=>x.jenis=='dtd'&&x.sesi==s);
 const tabel=(judul,rows,isi)=>{el('h2',judul+' ('+rows.length+')',W);if(!rows.length)return el('p','Belum ada.',W).className='s';
  const v=el('div','',W);v.style.overflowX='auto';const T=el('table','',v);T.border=1;T.cellPadding=6;T.style.cssText='border-collapse:collapse;font-size:13px;width:100%';
  const h=el('tr','',T);['Jam','Sales Code','Nama AE','Isi'].forEach(n=>el('th',n,h));
  rows.forEach(x=>{const r=el('tr','',T);[new Date(x.dibuat).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit'}),x.code,x.nama].forEach(v=>el('td',v,r));isi(el('td','',r),x)})};
 const lihat=(c,x)=>{if(x.foto)el('button','Lihat foto',c).onclick=async()=>{const b=await unduhFoto(x.foto);if(!b)return toast('Foto gagal dimuat');$('zoom').querySelector('img').src=URL.createObjectURL(b);$('zoom').hidden=false}};
 const teks=(c,x)=>{el('div',x.teks||'',c);if(x.teks){const b=el('button','Copy',c);b.onclick=async()=>{try{await navigator.clipboard.writeText(x.teks);b.textContent='✓ Disalin'}catch(e){alert(x.teks)}}}lihat(c,x)};
 tabel('Foto DTD '+SESI[s],dtd,(c,x)=>{if(x.teks)el('div',x.teks,c);lihat(c,x)});
 tabel('Sundulan',q.data.filter(x=>x.jenis=='sundulan'),teks);
 tabel('Laporan',q.data.filter(x=>x.jenis=='laporan'),teks);
 $('ak').onclick=async()=>{if(!dtd.length)return alert('Belum ada foto DTD di sesi ini.');
  const n=Math.ceil(Math.sqrt(dtd.length)),S=600,H=70,c=document.createElement('canvas');c.width=n*S;c.height=H+Math.ceil(dtd.length/n)*(S+50);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.fillStyle='#0c2340';g.font='30px sans-serif';g.fillText('FOTO DTD '+d+' | '+SESI[s],16,46,c.width-32);g.font='24px sans-serif';
  for(const[i,x]of dtd.entries()){const b=await unduhFoto(x.foto);if(!b)return alert('Ada foto gagal dimuat, coba lagi.');const m=await createImageBitmap(b),k=Math.min(S/m.width,S/m.height),X=i%n*S,Y=H+Math.floor(i/n)*(S+50);
   g.drawImage(m,X+(S-m.width*k)/2,Y+(S-m.height*k)/2,m.width*k,m.height*k);g.fillText(x.code+' | '+x.nama,X+12,Y+S+32,S-24)}
  const a=document.createElement('a');a.href=c.toDataURL('image/jpeg',.9);a.download='kolase-dtd-'+d+'-sesi'+s+'.jpg';a.click()}}
$('ad').value=hari(Date.now());for(const k in SESI)el('option',SESI[k],$('as')).value=k;$('as').value=sesiKini()||'1';
$('ad').onchange=$('as').onchange=$('ar').onclick=muatAsm;$('ao').onclick=()=>$('out').click();
let kanal;
window.onUser=async()=>{if(!sb||kanal)return;kanal=true;
 const q=await sb.from('sales').select('peran').single(),asm=q.data?.peran=='asm';$('asm').hidden=!asm;
 kanal=sb.channel('lap').on('postgres_changes',{event:'INSERT',schema:'public',table:'laporan'},p=>{if(asm){toast(`Kiriman ${p.new.jenis} dari ${p.new.nama}`);muatAsm()}}).subscribe();
 if(asm)muatAsm();else{daftarDraf();tempo(await semua())}};
if(localStorage.sess&&db)onUser();
