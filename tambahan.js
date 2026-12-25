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
// Kirim ke ASM
async function kirim(jenis,teks,blob){if(!sb)throw Error('Supabase belum terhubung');let foto=null;
 if(blob){const{data}=await sb.auth.getUser();foto=data.user.id+'/'+Date.now()+'.jpg';const u=await sb.storage.from('foto').upload(foto,blob,{contentType:blob.type||'image/jpeg'});if(u.error)throw u.error}
 const q=await sb.from('laporan').insert({jenis,teks,foto});if(q.error)throw q.error}
$('kss').onchange=async()=>{const f=$('kss').files[0];if(!f||$('kj').value!='sundulan')return;$('ks').textContent='Membaca FAB...';
 try{const{data}=await(await ocr()).recognize(f);const m=data.text.toUpperCase().match(/FAB\W{0,8}(?:(?:NO|NUMBER|ID)\W{0,4})?([A-Z0-9\/-]*\d[A-Z0-9\/-]{3,})/);
  if(m)$('kt').value='Percepat pengeluaran CID untuk FAB berikut: '+m[1];$('ks').textContent=m?'Cek nomor FAB sebelum kirim.':'FAB tidak terbaca, ketik manual.'}catch(e){$('ks').textContent='Gagal membaca, ketik manual.'}};
$('kj').onchange=()=>{$('kt').value=$('kj').value=='sundulan'?'Percepat pengeluaran CID untuk FAB berikut: ':''};
$('kk').onclick=async()=>{const j=$('kj').value,t=$('kt').value.trim();let f=$('kss').files[0];
 if(j=='dtd'&&!f)return alert('Pilih foto DTD.');if(j!='dtd'&&!t)return alert('Isi teksnya.');
 $('kk').disabled=true;$('ks').textContent='Mengirim...';
 try{if(j=='dtd')f=await stamp(f,['FOTO DTD | '+R.ae+' | '+R.sales,'Dikirim: '+wib(Date.now())]);
  await kirim(j,t,f);$('ks').textContent='Terkirim ke dashboard ASM.';$('kss').value='';riwayatKirim()}
 catch(e){$('ks').textContent='Gagal: '+e.message}$('kk').disabled=false};
$('kwa').onclick=()=>window.open('https://wa.me/'+WA_ASM+'?text='+encodeURIComponent($('kt').value),'_blank','noopener');
async function riwayatKirim(){const q=await sb.from('laporan').select().order('id',{ascending:false}).limit(30),L=$('kl');L.textContent='';(q.data||[]).forEach(x=>el('div',`${wib(x.dibuat)} | ${x.jenis} | ${x.status} ${x.teks||''}`,L).className='item')}
$('nk').onclick=()=>{show('kirim');if(sb)riwayatKirim()};
// Dashboard ASM
const unduhFoto=async p=>(await sb.storage.from('foto').download(p)).data;
async function muatAsm(){const d=$('ad').value,q=await sb.from('laporan').select().gte('dibuat',d+'T00:00:00+07:00').lte('dibuat',d+'T23:59:59+07:00').order('code').order('id'),T=$('at');T.textContent='';
 if(q.error)return toast(q.error.message);
 const h=el('tr','',T);['Jam','Sales Code','Nama AE','Jenis','Isi','Foto','Status'].forEach(n=>el('th',n,h));
 q.data.forEach(x=>{const r=el('tr','',T);[new Date(x.dibuat).toLocaleTimeString('id-ID',{timeZone:'Asia/Jakarta'}),x.code,x.nama,x.jenis,x.teks||''].forEach(v=>el('td',v,r));
  const f=el('td','',r);if(x.foto)el('button','Lihat',f).onclick=async()=>{const b=await unduhFoto(x.foto);if(!b)return toast('Foto gagal dimuat');$('zoom').querySelector('img').src=URL.createObjectURL(b);$('zoom').hidden=false};
  const s=el('button',x.status,el('td','',r));s.onclick=async()=>{await sb.from('laporan').update({status:'diproses'}).eq('id',x.id);muatAsm()}});
 $('ak').onclick=async()=>{const foto=q.data.filter(x=>x.jenis=='dtd'&&x.foto);if(!foto.length)return alert('Belum ada foto DTD.');
  const n=Math.ceil(Math.sqrt(foto.length)),S=600,c=document.createElement('canvas');c.width=n*S;c.height=Math.ceil(foto.length/n)*(S+50);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.font='24px sans-serif';
  for(const[i,x]of foto.entries()){const b=await unduhFoto(x.foto);if(!b)return alert('Ada foto gagal dimuat, coba lagi.');const m=await createImageBitmap(b),k=Math.min(S/m.width,S/m.height),X=i%n*S,Y=Math.floor(i/n)*(S+50);
   g.drawImage(m,X+(S-m.width*k)/2,Y+(S-m.height*k)/2,m.width*k,m.height*k);g.fillStyle='#0c2340';g.fillText(x.code+' | '+x.nama,X+12,Y+S+32,S-24)}
  const a=document.createElement('a');a.href=c.toDataURL('image/jpeg',.9);a.download='kolase-dtd-'+d+'.jpg';a.click()}}
$('ad').value=hari(Date.now());$('ad').onchange=$('ar').onclick=muatAsm;$('ao').onclick=()=>$('out').click();
let kanal;
window.onUser=async()=>{if(!sb||kanal)return;kanal=true;
 const q=await sb.from('sales').select('peran').single(),asm=q.data?.peran=='asm';$('asm').hidden=!asm;
 kanal=sb.channel('lap').on('postgres_changes',{event:'*',schema:'public',table:'laporan'},p=>{if(asm&&p.eventType=='INSERT'){toast(`Kiriman ${p.new.jenis} dari ${p.new.nama}`);muatAsm()}if(!asm&&p.eventType=='UPDATE')toast(`Kiriman ${p.new.jenis} Anda: ${p.new.status}`)}).subscribe();
 if(asm)muatAsm();else{daftarDraf();tempo(await semua())}};
if(localStorage.sess&&db)onUser();
