const STORES=['bahan','resep','po','pesanan','kas','stok'];let idb;
const janji=q=>new Promise((ok,no)=>{q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
const selesai=t=>new Promise((ok,no)=>{t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error)});
const semua=k=>janji(idb.transaction(k).objectStore(k).getAll());
async function muat(k){const d=await semua(k);if(k==='bahan')bahan=d;else if(k==='resep')resep=d;else D[k]=d}
async function ubah(k,aksi){const t=idb.transaction(k,'readwrite'),done=selesai(t);aksi(t.objectStore(k));await done;await muat(k)}
STORES.forEach(k=>kol[k]={doc:id=>({set:d=>ubah(k,o=>o.put({...d,id})),delete:()=>ubah(k,o=>o.delete(id))})});
const arah={awal:1,beli:1,keluar:-1},NAMA={awal:'Stok awal',beli:'Pembelian',keluar:'Pemakaian'};
const sisa=(bid,list=D.stok)=>Math.round(list.filter(x=>x.bid===bid).reduce((s,x)=>s+arah[x.jenis]*x.qty,0)*1000)/1000;
function gambarEx(){
 if(tab==='data'){$('#isi').innerHTML=`<p>Data hanya tersimpan di HP ini. Buat backup secara rutin dan simpan di luar HP.</p><button class="utama" data-s="backup">Unduh backup</button><p class="kecil">Backup terakhir: ${esc(localStorage.getItem('jhbBackup')||'belum pernah')}</p><label>Pulihkan dari file backup<input type="file" id="berkas" accept=".json,application/json"></label><button data-s="pulihkan">Pulihkan (mengganti semua data)</button>`;return}
 $('#isi').innerHTML=`<form data-f="stok"><label>Bahan<select name="bid" required><option value="">Pilih bahan</option>${bahan.filter(b=>!b.arsip).map(b=>`<option value="${b.id}">${esc(b.nama)} (${SAT[b.satuan][0]})</option>`).join('')}</select></label>
 <label>Jenis<select name="jenis"><option value="beli">Pembelian (bayar dari kas modal)</option><option value="awal">Stok awal</option><option value="keluar">Pemakaian</option></select></label>
 ${fld('qty','Jumlah (gram, ml, atau pcs)','','number','required')}${fld('total','Total harga (hanya pembelian)','','number')}${fld('tgl','Tanggal',hariIni(),'date')}<button class="utama">Catat stok</button></form>
 ${bahan.filter(b=>!b.arsip).map(b=>{const m=D.stok.filter(x=>x.bid===b.id),j=t=>m.filter(x=>x.jenis===t).reduce((s,x)=>s+x.qty,0),a=sisa(b.id);return`<div class="item"><b>${esc(b.nama)}</b>: ${a} ${SAT[b.satuan][0]}<div class="kecil">Awal ${j('awal')}, masuk ${j('beli')}, keluar ${j('keluar')}</div>${+b.min&&a<=b.min?'<div class="awas">Stok menipis</div>':''}</div>`}).join('')}
 <h3>Riwayat</h3>${D.stok.slice().sort((a,b)=>b.tgl.localeCompare(a.tgl)).map(x=>`<div class="item baris"><span class="kecil" style="flex:3">${esc(x.tgl)} ${NAMA[x.jenis]} ${esc(x.nama)}: ${x.qty}${x.total?', '+rp(x.total):''}</span><button data-s="hapusStok" data-id="${x.id}">Hapus</button></div>`).join('')}`}
function cekBackup(j){
 const aman=v=>typeof v==='string'?!v.includes('<'):!v||typeof v!=='object'||Object.values(v).every(aman);
 const angkaSah=(o,k)=>k.every(x=>Number.isFinite(o[x]));
 const sah={bahan:x=>SAT[x.satuan]&&angkaSah(x,['ukuran','harga'])&&Array.isArray(x.riwayat),resep:x=>Array.isArray(x.items)&&Array.isArray(x.versi),po:x=>typeof x.tgl==='string',pesanan:x=>Array.isArray(x.items)&&Array.isArray(x.bayar)&&x.items.every(i=>angkaSah(i,['qty','harga','hpp']))&&x.bayar.every(b=>angkaSah(b,['n'])),kas:x=>Array.isArray(x.gerak)&&x.gerak.every(g=>angkaSah(g,['n'])),stok:x=>arah[x.jenis]&&angkaSah(x,['qty','total'])};
 return j?.app==='jhb'&&j.versi===1&&STORES.every(k=>Array.isArray(j.data?.[k])&&j.data[k].every(x=>/^[\w-]+$/.test(x?.id)&&aman(x)&&sah[k](x)))}
async function pulihkan(j){const t=idb.transaction(STORES,'readwrite'),done=selesai(t);STORES.forEach(k=>{const o=t.objectStore(k);o.clear();j.data[k].forEach(x=>o.put(x))});await done;for(const k of STORES)await muat(k)}
document.addEventListener('submit',async e=>{if(e.target.dataset.f!=='stok')return;
 const v=Object.fromEntries(new FormData(e.target)),b=cariBahan(v.bid),qty=angka(v.qty),total=v.jenis==='beli'?bulat(v.total):0,tgl=v.tgl||hariIni();
 if(!b||!qty)return info('Pilih bahan dan isi jumlah.');
 if(v.jenis==='beli'&&!total)return info('Isi total harga pembelian.');
 if(total>keuangan().s.modal)return info('Saldo kas modal tidak cukup. Tambah modal di menu Kas.');
 if(v.jenis==='keluar'&&qty>sisa(b.id))return info('Stok tidak cukup.');
 tulis(async()=>{await simpanDoc('stok',{id:idBaru(),bid:b.id,nama:b.nama,jenis:v.jenis,qty,total,tgl});
  if(total){const h={ukuran:qty,satuan:SAT[b.satuan][0],harga:total,tanggal:tgl};await simpanDoc('bahan',{...b,...h,riwayat:[...b.riwayat,h]})}},'Stok dicatat.')});
document.addEventListener('click',async e=>{const el=e.target.closest('[data-s]');if(!el)return;const{s,id}=el.dataset;
 if(s==='backup'){const data={};for(const k of STORES)data[k]=await semua(k);const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({app:'jhb',versi:1,data})],{type:'application/json'}));a.download=`backup-jendela-${hariIni()}.json`;a.click();localStorage.setItem('jhbBackup',hariIni());gambar()}
 if(s==='pulihkan'){const f=$('#berkas').files[0];if(!f)return info('Pilih file backup dulu.');
  if(!el.dataset.yakin){el.dataset.yakin=1;el.textContent='Ketuk lagi: data sekarang akan diganti';return}
  try{const j=JSON.parse(await f.text());if(!cekBackup(j))throw 0;await pulihkan(j);gambar();info('Data dipulihkan.')}catch(x){info('File backup tidak sah. Data tidak diubah.')}}
 if(s==='hapusStok'){const x=D.stok.find(y=>y.id===id);if(sisa(x.bid,D.stok.filter(y=>y.id!==id))<0)return info('Tidak bisa dihapus, stok akan minus.');
  if(!yakin(el))return;tulis(()=>kol.stok.doc(id).delete(),'Catatan stok dihapus.')}});
unduh={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click()}};
(async()=>{try{const q=indexedDB.open('jendela',1);q.onupgradeneeded=()=>STORES.forEach(k=>q.result.createObjectStore(k,{keyPath:'id'}));idb=await janji(q);
 for(const k of STORES)await muat(k);gambar();navigator.storage?.persist?.();if('serviceWorker'in navigator)navigator.serviceWorker.register('sw.js')}
catch(e){$('#isi').textContent='Penyimpanan tidak bisa dibuka. Jangan gunakan mode samaran.'}})();
