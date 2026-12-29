const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rp=n=>'Rp'+(+n||0).toLocaleString('id-ID',{maximumFractionDigits:2}),angka=v=>Math.max(0,+v||0);
const KAT=['tepung','gula','dairy','cokelat','telur','lemak','topping','filling','bahan tambahan','lainnya'];
const SAT={gram:['gram',1],kg:['gram',1000],ml:['ml',1],liter:['ml',1000],pcs:['pcs',1]};
const hariIni=()=>new Date().toLocaleDateString('en-CA');
let kol={},bahan=[],resep=[],tab='bahan',draf=null,cari='',saring='',siap={},sibuk=false;
const perSatuan=b=>b.harga/(b.ukuran*SAT[b.satuan][1]);
const cariBahan=id=>bahan.find(b=>b.id===id);
function info(t){const e=$('#info');e.textContent=t;e.hidden=false;clearTimeout(info.t);info.t=setTimeout(()=>e.hidden=true,4000)}
function hitung(r){
 const bh=r.items.reduce((s,i)=>s+angka(i.qty)*angka(i.per),0),total=bh+angka(r.kemasan)+angka(r.produksi);
 const hpp=angka(r.hasil)?Math.ceil(total/r.hasil-1e-9):0,m=Math.min(angka(r.margin),95);
 const saran=Math.ceil(hpp/(1-m/100)/500-1e-9)*500,jual=angka(r.jual)||saran;
 return{bh,total,hpp,saran,jual,untung:jual-hpp,m:jual?(jual-hpp)/jual*100:0}}
const berubah=r=>r.items.some(i=>{const b=cariBahan(i.bid);return b&&Math.abs(perSatuan(b)-i.per)>1e-9});
async function tulis(aksi,pesan){
 if(sibuk)return;sibuk=true;
 try{await aksi();draf=null;info(pesan);gambar()}
 catch(e){info('Gagal menyimpan. Periksa koneksi lalu coba lagi.')}
 sibuk=false}
const simpanDoc=(k,d)=>{const{id,...isi}=d;return kol[k].doc(id).set(isi)};
const idBaru=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);

function gambar(){
 $('#nav').innerHTML=['bahan','resep','stok','po','kas','data'].map(t=>`<button data-a="tab" data-id="${t}" class="${t===tab?'utama':''}">${{bahan:'Bahan',resep:'Resep',stok:'Stok',po:'Open PO',kas:'Kas',data:'Data'}[t]}</button>`).join('');
 if(tab==='stok'||tab==='data')return gambarEx();
 if(tab==='po'||tab==='kas')return gambarPO();
 if(draf)return tab==='bahan'?formBahan():formResep();
 $('#isi').innerHTML=`<button class="utama" data-a="baru">Tambah ${tab}</button>
 <label>Cari nama${tab==='bahan'?' atau kategori':' resep'}<input id="cari" value="${esc(cari)}"></label>
 ${tab==='bahan'?`<select id="saring" aria-label="Filter kategori"><option value="">Semua kategori</option>${opsi(KAT,saring)}</select>`:''}<div id="daftar"></div>`;
 daftar()}
const opsi=(a,v)=>a.map(x=>`<option ${x===v?'selected':''}>${x}</option>`).join('');
function daftar(){
 const q=cari.toLowerCase();let h;
 if(tab==='bahan')h=bahan.filter(b=>!b.arsip&&(!saring||b.kategori===saring)&&(b.nama+' '+b.kategori).toLowerCase().includes(q))
  .sort((a,b)=>a.nama.localeCompare(b.nama)).map(b=>`<div class="item baris"><div style="flex:3"><b>${esc(b.nama)}</b><div class="kecil">${esc(b.kategori)} ${esc(b.merek)}<br>${b.ukuran} ${b.satuan} seharga ${rp(b.harga)}<br><b>${rp(perSatuan(b))} per ${SAT[b.satuan][0]}</b></div></div><button data-a="ubah" data-id="${b.id}">Edit</button></div>`);
 else h=resep.filter(r=>r.nama.toLowerCase().includes(q)).sort((a,b)=>a.nama.localeCompare(b.nama)).map(r=>{const x=hitung(r);return`<div class="item"><b>${esc(r.nama)}</b><div class="kecil">HPP ${rp(x.hpp)}/pcs, jual ${rp(x.jual)}, margin ${x.m.toFixed(1)}%</div>${berubah(r)?'<div class="awas kecil">Harga bahan berubah. Buka Edit untuk memilih.</div>':''}<div class="baris"><button data-a="ubah" data-id="${r.id}">Edit</button><button data-a="duplikat" data-id="${r.id}">Duplikat</button></div></div>`});
 $('#daftar').innerHTML=h.join('')||`<p class="kecil">Belum ada data yang cocok.</p>`}

const fld=(n,l,v,t='text',x='')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" ${t==='number'?'min="0" step="any" inputmode="decimal"':''} ${x}></label>`;
const tombol=ada=>`<button class="utama">Simpan</button><div class="baris" style="margin-top:8px"><button type="button" data-a="batal">Batal</button>${ada?'<button type="button" class="awas" data-a="hapus">Hapus</button>':''}</div>`;
function formBahan(){
 const d=draf;$('#isi').innerHTML=`<form>${fld('nama','Nama bahan',d.nama,'text','required')}
 <label>Kategori<select name="kategori">${opsi(KAT,d.kategori)}</select></label>
 ${fld('merek','Merek',d.merek)}${fld('toko','Toko atau supplier (opsional)',d.toko)}
 <div class="baris">${fld('ukuran','Ukuran kemasan',d.ukuran,'number','required')}<label>Satuan<select name="satuan">${opsi(Object.keys(SAT),d.satuan)}</select></label></div>
 ${fld('harga','Harga beli (Rp)',d.harga,'number','required')}${fld('min','Peringatan stok menipis (satuan dasar)',d.min??'','number')}${fld('tanggal','Tanggal harga',d.tanggal,'date')}${fld('catatan','Catatan (opsional)',d.catatan)}
 <div class="struk" id="hasil"></div>${tombol(d.id)}</form>
 ${d.riwayat.length?'<h3>Riwayat harga</h3>'+d.riwayat.slice().reverse().map(h=>`<div class="item kecil">${esc(h.tanggal)}: ${h.ukuran} ${h.satuan} seharga ${rp(h.harga)}</div>`).join(''):''}`;
 segar()}
function formResep(){
 const d=draf,aktif=bahan.filter(b=>!b.arsip);
 $('#isi').innerHTML=`<form>${fld('nama','Nama produk',d.nama,'text','required')}<h3>Bahan</h3>
 ${d.items.map((i,n)=>`<div class="item"><select data-i="${n}" data-k="bid" aria-label="Bahan" required><option value="">Pilih bahan</option>${aktif.map(b=>`<option value="${b.id}" ${b.id===i.bid?'selected':''}>${esc(b.nama)} ${esc(b.merek)}</option>`).join('')}${i.bid&&!aktif.some(b=>b.id===i.bid)?`<option value="${i.bid}" selected>${esc(i.nama)} (dihapus)</option>`:''}</select>
 <div class="baris" style="margin-top:6px"><input data-i="${n}" data-k="qty" type="number" min="0" step="any" required value="${esc(i.qty)}" aria-label="Jumlah pakai" placeholder="Jumlah"><span>${i.satuan||''}</span><button type="button" data-a="buang" data-id="${n}">Buang</button></div><div class="kecil" id="b${n}"></div></div>`).join('')}
 <button type="button" data-a="tambahItem">Tambah bahan ke resep</button>
 ${aktif.length?'':'<p class="awas">Isi database bahan baku dulu.</p>'}
 ${fld('hasil','Hasil produksi (pcs)',d.hasil,'number','required')}${fld('kemasan','Biaya kemasan per resep (Rp)',d.kemasan,'number')}${fld('produksi','Gas, listrik, tenaga per resep (Rp)',d.produksi,'number')}
 ${fld('margin','Target margin (%)',d.margin,'number','max="95"')}${fld('jual','Harga jual dipakai (kosong = ikut saran)',d.jual,'number')}
 ${d.id&&berubah(d)?'<p class="awas">Harga bahan sudah berubah. Simpan apa adanya untuk mempertahankan harga lama, atau:</p><button type="button" data-a="terbaru">Gunakan harga terbaru</button>':''}
 <div class="struk" id="hasil"></div>${tombol(d.id)}</form>
 ${d.versi.length?'<h3>Versi sebelumnya</h3>'+d.versi.slice().reverse().map(v=>`<div class="item kecil">${esc(v.tanggal)}: HPP ${rp(v.hpp)}, jual ${rp(v.jual)}</div>`).join(''):''}`;
 segar()}
function segar(){
 const d=draf;if(tab==='bahan'){$('#hasil').innerHTML=angka(d.ukuran)?`<div><span>Harga per ${SAT[d.satuan][0]}</span><span class="besar">${rp(perSatuan(d))}</span></div>`:'Isi ukuran dan harga.';return}
 d.items.forEach((i,n)=>$('#b'+n).textContent=i.bid?`${rp(i.per)}/${i.satuan} × ${angka(i.qty)} = ${rp(angka(i.qty)*i.per)}`:'');
 const x=hitung(d),l=(a,b,c='')=>`<div class="${c}"><span>${a}</span><span>${b}</span></div>`;
 $('#hasil').innerHTML=l('Bahan',rp(x.bh))+l('Total biaya resep',rp(x.total))+l('HPP per pcs',rp(x.hpp),'besar')+l('Saran harga jual',rp(x.saran))+l('Untung kotor per pcs',rp(x.untung),x.untung<0?'awas':'')+l('Margin harga dipakai',x.m.toFixed(1)+'%')}

document.addEventListener('input',e=>{const t=e.target;
 if(t.id==='cari'){cari=t.value;return daftar()}
 if(t.id==='saring'){saring=t.value;return daftar()}
 if(!draf)return;
 if(t.dataset.k){const i=draf.items[t.dataset.i];
  if(t.dataset.k==='qty')i.qty=t.value;
  else if(t.value!==i.bid){const b=cariBahan(t.value);Object.assign(i,b?{bid:b.id,nama:b.nama,satuan:SAT[b.satuan][0],per:perSatuan(b)}:{bid:'',satuan:'',per:0});return formResep()}}
 else if(t.name)draf[t.name]=t.value;
 segar()});

document.addEventListener('submit',e=>{if(e.target.dataset.f)return;e.preventDefault();const d=draf;d.nama=d.nama.trim();
 if(!d.nama)return info('Nama wajib diisi.');
 const id=d.id||idBaru();
 if(tab==='bahan'){
  d.ukuran=angka(d.ukuran);d.harga=angka(d.harga);
  if(!d.ukuran||!d.harga)return info('Ukuran dan harga harus lebih dari 0.');
  const lama=cariBahan(d.id),dipakai=(resep.some(r=>r.items.some(i=>i.bid===d.id))||D.stok.some(x=>x.bid===d.id));
  if(lama&&dipakai&&SAT[lama.satuan][0]!==SAT[d.satuan][0])return info('Jenis satuan tidak bisa diganti karena bahan sudah dipakai resep.');
  const harga=!lama||['ukuran','satuan','harga','tanggal'].some(k=>lama[k]!==d[k]);
  const riwayat=harga?[...d.riwayat,{tanggal:d.tanggal,ukuran:d.ukuran,satuan:d.satuan,harga:d.harga}]:d.riwayat;
  tulis(()=>simpanDoc('bahan',{...d,id,riwayat}),harga&&dipakai?'Tersimpan. Resep lama tetap memakai harga sebelumnya.':'Bahan tersimpan.')
 }else{
  if(!d.items.length||d.items.some(i=>!i.bid||!angka(i.qty)))return info('Lengkapi minimal satu bahan beserta jumlahnya.');
  if(!angka(d.hasil))return info('Hasil produksi harus lebih dari 0.');
  const x=hitung(d),lama=resep.find(r=>r.id===d.id);let versi=d.versi;
  if(lama){const l=hitung(lama);if(l.hpp!==x.hpp||l.jual!==x.jual)versi=[...versi,{tanggal:lama.diubah,hpp:l.hpp,jual:l.jual,items:lama.items}].slice(-20)}
  tulis(()=>simpanDoc('resep',{...d,id,versi,hpp:x.hpp,diubah:hariIni()}),'Resep tersimpan.')
 }});

document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;
 const{a,id}=el.dataset,list=tab==='bahan'?bahan:resep;
 if(a==='tab'){tab=id;draf=null;pd=null;cari=''}
 else if(a==='baru')draf=tab==='bahan'?{nama:'',kategori:'tepung',merek:'',toko:'',ukuran:'',satuan:'gram',harga:'',tanggal:hariIni(),catatan:'',riwayat:[]}:{nama:'',items:[{bid:'',qty:''}],hasil:'',kemasan:'',produksi:'',margin:40,jual:'',versi:[]};
 else if(a==='ubah')draf=structuredClone(list.find(x=>x.id===id));
 else if(a==='batal')draf=null;
 else if(a==='tambahItem')draf.items.push({bid:'',qty:''});
 else if(a==='buang')draf.items.splice(id,1);
 else if(a==='terbaru')draf.items.forEach(i=>{const b=cariBahan(i.bid);if(b)i.per=perSatuan(b)});
 else if(a==='duplikat'){const s=structuredClone(resep.find(x=>x.id===id));return void tulis(()=>simpanDoc('resep',{...s,id:idBaru(),nama:s.nama+' (salinan)',versi:[],diubah:hariIni()}),'Resep diduplikasi.')}
 else if(a==='hapus'){
  if(!el.dataset.yakin){el.dataset.yakin=1;el.textContent='Ketuk lagi untuk hapus';return}
  const d=cariBahan(draf.id),dipakai=tab==='bahan'&&(resep.some(r=>r.items.some(i=>i.bid===draf.id))||D.stok.some(x=>x.bid===draf.id));
  return void tulis(()=>dipakai?simpanDoc('bahan',{...d,arsip:true}):kol[tab].doc(draf.id).delete(),'Data dihapus.')}
 gambar()});

let D={po:[],pesanan:[],kas:[],stok:[]},pd=null,poId=null;
const jml=(a,f)=>a.reduce((s,x)=>s+f(x),0),bulat=v=>Math.round(angka(v));
function nilai(o){const omzet=jml(o.items,i=>i.qty*i.harga),modal=jml(o.items,i=>i.qty*i.hpp),bayar=jml(o.bayar,b=>b.n);
 const am=modal>=omzet?bayar:Math.round(modal*bayar/omzet);return{omzet,modal,profit:omzet-modal,bayar,piutang:omzet-bayar,am,ap:bayar-am}}
function rekap(list){const t={omzet:0,modal:0,profit:0,bayar:0,piutang:0,am:0,ap:0};list.forEach(o=>{const v=nilai(o);for(const k in t)t[k]+=v[k]});return t}
function keuangan(){const t=rekap(D.pesanan),s={luar:0,jual:t.bayar,modal:0,profit:0},p={modal:0,profit:0};
 D.kas.forEach(k=>k.gerak.forEach(g=>{s[g.dari]-=g.n;s[g.ke]+=g.n;if(k.jenis==='pisah'){if(g.dari==='jual')p[g.ke]+=g.n;else p[g.dari]-=g.n}}));
 const beli=jml(D.stok.filter(x=>x.jenis==='beli'),x=>x.total);s.modal-=beli;s.luar+=beli;
 return{beli,t,s,belumModal:t.am-p.modal,belumProfit:t.ap-p.profit,ops:jml(D.kas.filter(k=>k.jenis==='operasional'),k=>k.gerak[0].n)}}
const brs=(a,b,c='')=>`<div class="${c}"><span>${a}</span><span>${b}</span></div>`;
const tb=(p,label,id='',c='')=>`<button type="button" data-p="${p}" data-id="${id}" class="${c}">${label}</button>`;
const JENIS={awal:['Modal awal / tambahan pribadi','luar','modal'],belanja:['Biaya produksi lain (bahan dicatat di Stok)','modal','luar'],operasional:['Pengeluaran operasional','profit','luar'],tarik:['Tarik profit pemilik','profit','luar']};
function gambarPO(){
 const el=$('#isi');
 if(tab==='kas'){const k=keuangan();
  el.innerHTML=`<div class="struk">${brs('Kas modal',rp(k.s.modal),'besar')}${brs('Kas profit',rp(k.s.profit),'besar')}${brs('Kas penjualan (belum dipisah)',rp(k.s.jual))}${brs('Total omzet',rp(k.t.omzet))}${brs('Total modal pesanan',rp(k.t.modal))}${brs('Laba kotor',rp(k.t.profit))}${brs('Laba bersih',rp(k.t.profit-k.ops))}${brs('Uang diterima',rp(k.t.bayar))}${brs('Piutang',rp(k.t.piutang))}${brs('Pembelian bahan',rp(k.beli))}${brs('Pengeluaran operasional',rp(k.ops))}</div>
  ${k.belumModal||k.belumProfit?`<p>Perlu dipindahkan dari penjualan: modal ${rp(k.belumModal)}, profit ${rp(k.belumProfit)}${k.belumModal<0||k.belumProfit<0?' (minus berarti dikembalikan ke penjualan)':''}.</p>${tb('pisah','Pisahkan sekarang','','utama')}`:''}
  <form data-f="kas"><label>Catat uang<select name="jenis">${Object.entries(JENIS).map(([v,j])=>`<option value="${v}">${j[0]}</option>`).join('')}</select></label>${fld('n','Jumlah (Rp)','','number','required')}${fld('ket','Catatan','')}${fld('tgl','Tanggal',hariIni(),'date')}<button class="utama">Catat</button></form>
  ${D.kas.slice().sort((a,b)=>b.tgl.localeCompare(a.tgl)).map(x=>`<div class="item baris"><div class="kecil" style="flex:3">${esc(x.tgl)} ${x.jenis==='pisah'?'Pemisahan':JENIS[x.jenis][0]} ${esc(x.ket)}<br>${x.gerak.map(g=>`${g.dari} ke ${g.ke}: ${rp(g.n)}`).join(', ')}</div>${tb('hapusKas','Hapus',x.id)}</div>`).join('')}`;return}
 if(pd){el.innerHTML=`<form data-f="order">${fld('pelanggan','Nama pelanggan',pd.pelanggan,'text','required')}${fld('hp','Nomor HP',pd.hp)}
  ${pd.items.map((i,n)=>`<div class="item"><select data-n="${n}" data-o="rid" aria-label="Produk" required><option value="">Pilih produk</option>${resep.map(r=>`<option value="${r.id}" ${r.id===i.rid?'selected':''}>${esc(r.nama)}</option>`).join('')}${i.rid&&!resep.some(r=>r.id===i.rid)?`<option value="${i.rid}" selected>${esc(i.nama)}</option>`:''}</select>
  <div class="baris"><label>Jumlah<input type="number" min="1" step="1" required data-n="${n}" data-o="qty" value="${i.qty}"></label><label>Harga jual<input type="number" min="0" required data-n="${n}" data-o="harga" value="${i.harga}"></label></div><div class="kecil">HPP tersimpan ${rp(i.hpp)}/pcs</div>${tb('buang','Buang',n)}</div>`).join('')}
  ${tb('tambah','Tambah produk')}<div class="struk" id="tot"></div><button class="utama">Simpan pesanan</button>${tb('batal','Batal')}</form>`;return total()}
 const po=D.po.find(p=>p.id===poId);
 if(!po){el.innerHTML=`<form data-f="po">${fld('nama','Nama periode Open PO','','text','required')}${fld('tgl','Tanggal kirim',hariIni(),'date')}<button class="utama">Buka PO</button></form>`+D.po.slice().sort((a,b)=>b.tgl.localeCompare(a.tgl)).map(p=>{const r=rekap(D.pesanan.filter(o=>o.poId===p.id));return`<div class="item"><b>${esc(p.nama)}</b><div class="kecil">${esc(p.tgl)}, omzet ${rp(r.omzet)}, piutang ${rp(r.piutang)}</div>${tb('buka','Lihat pesanan',p.id)}</div>`}).join('');return}
 const L=D.pesanan.filter(o=>o.poId===poId);
 el.innerHTML=`${tb('kembali','Semua PO')}<h3>${esc(po.nama)}</h3>${tampilLaporan(laporan(poId))}
 ${tb('baru','Tambah pesanan','','utama')}${L.map(o=>{const v=nilai(o);return`<div class="item"><b>${esc(o.pelanggan)}</b><div class="kecil">${o.items.map(i=>`${i.qty} ${esc(i.nama)} @${rp(i.harga)}`).join(', ')}<br>Total ${rp(v.omzet)}, modal ${rp(v.modal)}, profit ${rp(v.profit)}<br>Diterima ${rp(v.bayar)} (modal ${rp(v.am)}, profit ${rp(v.ap)})</div><b>${v.piutang?'Piutang '+rp(v.piutang):'Lunas'}</b>
 ${o.bayar.map((b,n)=>`<div class="baris kecil"><span style="flex:3">${esc(b.tgl)} ${b.lunas?'Pelunasan':'DP'} ${rp(b.n)}</span>${tb('hapusBayar','Hapus',o.id+':'+n)}</div>`).join('')}
 ${v.piutang>0?`<form data-f="bayar" data-id="${o.id}" class="baris"><input name="n" type="number" min="1" max="${v.piutang}" required placeholder="Jumlah bayar" aria-label="Jumlah bayar"><button>Catat bayar</button></form>`:''}<div class="baris">${tb('edit','Edit',o.id)}${tb('hapus','Hapus',o.id)}</div></div>`}).join('')}`}
function total(){const v=nilai({items:pd.items,bayar:pd.bayar});$('#tot').innerHTML=brs('Omzet',rp(v.omzet),'besar')+brs('Modal',rp(v.modal))+brs('Profit',rp(v.profit),v.profit<0?'awas':'')}
const tandai=(o)=>{const omzet=nilai(o).omzet;let s=0;o.bayar.forEach(b=>{s+=b.n;b.lunas=s>=omzet});return o};
const yakin=el=>{if(el.dataset.yakin)return true;el.dataset.yakin=1;el.textContent='Ketuk lagi untuk hapus';return false};
document.addEventListener('input',e=>{const t=e.target,k=t.dataset.o;if(!pd)return;
 if(k){const i=pd.items[t.dataset.n];if(k==='rid'){if(t.value===i.rid)return;const r=resep.find(x=>x.id===t.value),x=r&&hitung(r);Object.assign(i,{rid:t.value,nama:r?r.nama:'',harga:x?x.jual:'',hpp:x?x.hpp:0});return gambarPO()}i[k]=angka(t.value)}
 else if(t.name)pd[t.name]=t.value;total()});
document.addEventListener('submit',e=>{const f=e.target.dataset.f;if(!f)return;e.preventDefault();const v=Object.fromEntries(new FormData(e.target));
 if(f==='po'){const id=idBaru();tulis(async()=>{await simpanDoc('po',{id,nama:v.nama.trim(),tgl:v.tgl});poId=id},'Periode PO dibuka.')}
 if(f==='order'){const o=structuredClone(pd);o.items.forEach(i=>{i.qty=bulat(i.qty);i.harga=bulat(i.harga)});
  if(!o.pelanggan.trim()||!o.items.length||o.items.some(i=>!i.rid||!i.qty))return info('Isi nama, produk, dan jumlah.');
  if(nilai(o).piutang<0)return info('Total tidak boleh lebih kecil dari uang yang sudah diterima.');
  tulis(async()=>{await simpanDoc('pesanan',tandai(o));pd=null},'Pesanan tersimpan.')}
 if(f==='bayar'){const o=structuredClone(D.pesanan.find(x=>x.id===e.target.dataset.id)),n=bulat(v.n);
  if(!n||n>nilai(o).piutang)return info('Jumlah harus di antara 1 dan sisa piutang.');
  o.bayar.push({tgl:hariIni(),n});tulis(()=>simpanDoc('pesanan',tandai(o)),'Pembayaran dicatat. Buka Kas untuk memisahkan.')}
 if(f==='kas'){const n=bulat(v.n),[,dari,ke]=JENIS[v.jenis];if(!n)return info('Jumlah harus lebih dari 0.');
  if(dari!=='luar'&&n>keuangan().s[dari])return info('Saldo kas '+dari+' tidak cukup.');
  tulis(()=>simpanDoc('kas',{id:idBaru(),jenis:v.jenis,tgl:v.tgl||hariIni(),ket:v.ket,gerak:[{dari,ke,n}]}),'Tercatat.')}});
document.addEventListener('click',e=>{const el=e.target.closest('[data-p]');if(!el)return;const{p,id}=el.dataset;
 if(p==='buka')poId=id;else if(p==='kembali')poId=null;
 else if(p==='pdf'||p==='xlsx')return void ekspor(p);
 else if(p==='baru'){if(!resep.length)return info('Buat resep dulu.');pd={id:idBaru(),poId,pelanggan:'',hp:'',items:[{rid:'',qty:1,harga:'',hpp:0}],bayar:[]}}
 else if(p==='edit')pd=structuredClone(D.pesanan.find(x=>x.id===id));
 else if(p==='batal')pd=null;else if(p==='tambah')pd.items.push({rid:'',qty:1,harga:'',hpp:0});else if(p==='buang')pd.items.splice(id,1);
 else if(p==='hapus'){const o=D.pesanan.find(x=>x.id===id);if(o.bayar.length)return info('Hapus pembayarannya dulu.');if(!yakin(el))return;return void tulis(()=>kol.pesanan.doc(id).delete(),'Pesanan dihapus.')}
 else if(p==='hapusBayar'){if(!yakin(el))return;const[oid,n]=id.split(':'),o=structuredClone(D.pesanan.find(x=>x.id===oid));o.bayar.splice(n,1);return void tulis(()=>simpanDoc('pesanan',tandai(o)),'Pembayaran dihapus. Cek menu Kas.')}
 else if(p==='hapusKas'){if(!yakin(el))return;const x=D.kas.find(k=>k.id===id),s=keuangan().s;if(x.gerak.some(g=>g.ke!=='luar'&&s[g.ke]<g.n))return info('Tidak bisa dihapus, saldo akan minus.');return void tulis(()=>kol.kas.doc(id).delete(),'Dihapus.')}
 else if(p==='pisah'){const k=keuangan(),gerak=[['modal',k.belumModal],['profit',k.belumProfit]].filter(x=>x[1]).map(([w,n])=>n>0?{dari:'jual',ke:w,n}:{dari:w,ke:'jual',n:-n});
  if(gerak.some(g=>g.dari!=='jual'&&k.s[g.dari]<g.n))return info('Saldo tidak cukup untuk koreksi.');
  return void tulis(()=>simpanDoc('kas',{id:idBaru(),jenis:'pisah',tgl:hariIni(),ket:'',gerak}),'Modal dan profit dipisahkan.')}
 gambarPO()});
let unduh=null;
function laporan(id){
 const po=D.po.find(p=>p.id===id),L=D.pesanan.filter(o=>o.poId===id),r=rekap(L),prod={},pel={},trx=[];
 let dp=0,lunas=0;
 L.forEach(o=>{const v=nilai(o),k=(o.pelanggan.trim()+'|'+o.hp.trim()).toLowerCase();
  const c=pel[k]=pel[k]||[o.pelanggan,o.hp,0,0,0,0];c[2]++;c[3]+=v.omzet;c[4]+=v.bayar;c[5]+=v.piutang;
  o.items.forEach(i=>{const p=prod[i.rid+'|'+i.nama]=prod[i.rid+'|'+i.nama]||[i.nama,0,0,0,0];p[1]+=i.qty;p[2]+=i.qty*i.harga;p[3]+=i.qty*i.hpp;p[4]+=i.qty*(i.harga-i.hpp);trx.push([o.pelanggan,i.nama,i.qty,i.harga,i.hpp,i.qty*i.harga,i.qty*i.hpp])});
  o.bayar.forEach(b=>b.lunas?lunas+=b.n:dp+=b.n)});
 const produk=Object.values(prod),pelanggan=Object.values(pel);
 return{po,produk,pelanggan,trx,ringkas:[['Total omzet',r.omzet],['Total modal',r.modal],['Profit kotor',r.profit],['Pembayaran diterima',r.bayar],['DP',dp],['Pelunasan',lunas],['Piutang',r.piutang],['Modal yang perlu disisihkan',r.modal],['Modal sudah tertutup pembayaran',r.am],['Modal belum tertutup',Math.max(0,r.modal-r.am)],['Profit terealisasi',r.ap]],jumlah:[['Pelanggan',pelanggan.length],['Produk terjual',jml(produk,p=>p[1])]]}}
const HP=['Produk','Qty','Omzet','Modal','Profit'],HC=['Pelanggan','Nomor HP','Pesanan','Omzet','Diterima','Piutang'],HT=['Pelanggan','Produk','Qty','Harga','HPP','Omzet','Modal'];
function tampilLaporan(x){
 const baris=(judul,a)=>`<h3>${judul}</h3>`+(a.join('')||'<p class="kecil">Belum ada pesanan.</p>');
 return`<div class="struk">${x.jumlah.map(a=>brs(a[0],a[1])).join('')}${x.ringkas.map(a=>brs(a[0],rp(a[1]))).join('')}</div>
 <div class="baris">${tb('pdf','Unduh PDF')}${tb('xlsx','Unduh Excel')}</div>
 ${baris('Penjualan per produk',x.produk.map(p=>`<div class="item"><b>${esc(p[0])}</b> × ${p[1]}<div class="kecil">Omzet ${rp(p[2])}, modal ${rp(p[3])}, profit ${rp(p[4])}</div></div>`))}
 ${baris('Penjualan per pelanggan',x.pelanggan.map(c=>`<div class="item"><b>${esc(c[0])}</b><div class="kecil">${c[2]} pesanan, omzet ${rp(c[3])}, diterima ${rp(c[4])}, piutang ${rp(c[5])}</div></div>`))}<h3>Pesanan</h3>`}
async function ekspor(jenis){
 if(!unduh)return info('Unduhan tidak tersedia di tampilan ini.');
 if(jenis==='pdf'?!window.jspdf:!window.XLSX)return info('Pustaka ekspor gagal dimuat. Periksa koneksi lalu muat ulang.');
 const x=laporan(poId),nama=`laporan-${x.po.nama.replace(/[^a-z0-9]+/gi,'-')}-${hariIni()}.${jenis}`;
 const tabel=[['Ringkasan',['Keterangan','Jumlah'],x.jumlah.concat(x.ringkas)],['Produk',HP,x.produk],['Pelanggan',HC,x.pelanggan],['Transaksi',HT,x.trx]];
 try{let data;
  if(jenis==='xlsx'){const wb=XLSX.utils.book_new();tabel.forEach(([n,h,b])=>{const ws=XLSX.utils.aoa_to_sheet([h,...b]);ws['!cols']=h.map((_,i)=>({wch:i?18:32}));XLSX.utils.book_append_sheet(wb,ws,n)});
   data=new Blob([XLSX.write(wb,{type:'array',bookType:'xlsx'})])}
  else{const doc=new jspdf.jsPDF();doc.text(`Laporan ${x.po.nama}`,14,15);doc.setFontSize(9);doc.text(`Tanggal kirim ${x.po.tgl}, dibuat ${hariIni()}`,14,21);
   let y=26;tabel.forEach(([n,h,b],t)=>{const uang=(v,i)=>typeof v==='number'&&!['Qty','Pesanan'].includes(h[i])&&!(t===0&&b.indexOf(v)>=0)?rp(v):v;
    doc.autoTable({startY:y,head:[h],body:t===0?x.jumlah.concat(x.ringkas.map(a=>[a[0],rp(a[1])])):b.map(r=>r.map(uang)),styles:{fontSize:8},headStyles:{fillColor:[142,47,85]}});y=doc.lastAutoTable.finalY+6});
   data=doc.output('blob')}
  await unduh.save({filename:nama,data});info('Laporan diunduh.')}
 catch(e){info('Unduhan batal atau gagal.')}}

