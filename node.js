/* Daily Dashboard - plain JavaScript, data saved in Local Storage */
(function () {
  'use strict';

  const $ = (sel) => document.querySelector(sel);
  const simpan = {
    ambil(kunci, cadangan) {
      try { const v = JSON.parse(localStorage.getItem(kunci)); return v ?? cadangan; }
      catch (e) { return cadangan; }
    },
    tulis(kunci, nilai) {
      try { localStorage.setItem(kunci, JSON.stringify(nilai)); } catch (e) { /* storage full or blocked */ }
    }
  };
  const nol = (n) => String(n).padStart(2, '0');
  function buat(tag, props, ...anak) {
    const node = document.createElement(tag);
    Object.assign(node, props || {});
    anak.forEach((a) => node.append(a));
    return node;
  }
  /* Writes text into an element and wraps every number in .angka so it uses the Kids Magazine font */
  function isiAngka(el, teks) {
    el.replaceChildren(...String(teks).split(/(\d+)/).filter(Boolean).map((bagian) =>
      /^\d+$/.test(bagian) ? buat('span', { className: 'angka', textContent: bagian }) : document.createTextNode(bagian)));
  }

  /* ---------- Light / dark theme ---------- */
  const akar = document.documentElement;
  const tombolTema = $('#tombolTema');
  function terapkanTema(tema) {
    akar.setAttribute('data-tema', tema);
    $('#labelTema').textContent = tema === 'gelap' ? 'Light' : 'Dark';
    tombolTema.setAttribute('aria-label', 'Switch to ' + (tema === 'gelap' ? 'light' : 'dark') + ' mode');
  }
  terapkanTema(simpan.ambil('dasbor.tema', 'terang'));
  tombolTema.addEventListener('click', () => {
    const berikut = akar.getAttribute('data-tema') === 'gelap' ? 'terang' : 'gelap';
    terapkanTema(berikut);
    simpan.tulis('dasbor.tema', berikut);
  });

  /* ---------- Greeting, clock, date, sun or moon ---------- */
  let namaPengguna = simpan.ambil('dasbor.nama', '');
  let tanggalTerakhir = '';
  function sapaanUntuk(jam) {
    if (jam >= 5 && jam < 12) return 'Good morning';
    if (jam >= 12 && jam < 17) return 'Good afternoon';
    if (jam >= 17 && jam < 21) return 'Good evening';
    return 'Good night';
  }
  function perbaruiJam() {
    const sekarang = new Date();
    const jam = sekarang.getHours();
    $('#jam').textContent = nol(jam) + ':' + nol(sekarang.getMinutes());
    $('#detik').textContent = nol(sekarang.getSeconds());
    $('#sapaan').textContent = sapaanUntuk(jam) + (namaPengguna ? ', ' + namaPengguna : '');
    $('#sampul').dataset.fase = (jam >= 5 && jam < 18) ? 'siang' : 'malam';
    const tanggal = sekarang.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (tanggal !== tanggalTerakhir) { tanggalTerakhir = tanggal; isiAngka($('#tanggal'), tanggal); }
  }
  perbaruiJam();
  setInterval(perbaruiJam, 1000);

  /* ---------- Name in the greeting ---------- */
  const tombolNama = $('#tombolNama'), formNama = $('#formNama'), inputNama = $('#inputNama');
  function tampilkanTombolNama() {
    tombolNama.textContent = namaPengguna ? 'Change name' : 'Add your name';
    tombolNama.hidden = false;
    formNama.hidden = true;
  }
  tombolNama.addEventListener('click', () => {
    tombolNama.hidden = true;
    formNama.hidden = false;
    inputNama.value = namaPengguna;
    inputNama.focus();
  });
  formNama.addEventListener('submit', (e) => {
    e.preventDefault();
    namaPengguna = inputNama.value.trim();
    simpan.tulis('dasbor.nama', namaPengguna);
    tampilkanTombolNama();
    perbaruiJam();
  });
  inputNama.addEventListener('keydown', (e) => { if (e.key === 'Escape') tampilkanTombolNama(); });
  tampilkanTombolNama();

  /* ---------- Focus timer (duration can be changed) ---------- */
  const KELILING = 2 * Math.PI * 54;
  const inputDurasi = $('#inputDurasi');
  let durasi = simpan.ambil('dasbor.durasi', 20) * 60;
  let sisa = durasi;
  let selesaiPada = 0;
  let pewaktu = null;
  const tombolMulai = $('#tombolMulai'), tombolJeda = $('#tombolJeda'), tombolUlang = $('#tombolUlang');

  function aturDurasi(menit) {
    const menitBaru = Math.min(180, Math.max(1, Math.round(menit)));
    durasi = menitBaru * 60;
    simpan.tulis('dasbor.durasi', menitBaru);
    inputDurasi.value = menitBaru;
  }
  inputDurasi.value = Math.round(durasi / 60);
  inputDurasi.addEventListener('change', () => {
    if (inputDurasi.value === '') return;
    aturDurasi(Number(inputDurasi.value) || 20);
    hentikanTimer();
    sisa = durasi;
    gambarTimer('Ready to focus');
  });

  function gambarTimer(status) {
    const teks = nol(Math.floor(sisa / 60)) + ':' + nol(sisa % 60);
    $('#tampilanWaktu').textContent = teks;
    $('#batangCincin').style.strokeDashoffset = KELILING * (1 - sisa / durasi);
    if (status) $('#statusWaktu').textContent = status;
    document.title = pewaktu ? teks + ' · Focus' : 'Daily Dashboard';
  }
  function detak() {
    sisa = Math.max(0, Math.round((selesaiPada - Date.now()) / 1000));
    if (sisa === 0) {
      hentikanTimer();
      gambarTimer("Time's up! Take a break.");
      return;
    }
    gambarTimer();
  }
  function hentikanTimer() {
    clearInterval(pewaktu);
    pewaktu = null;
    tombolMulai.disabled = false;
    tombolJeda.disabled = true;
  }
  tombolMulai.addEventListener('click', () => {
    if (pewaktu) return;
    if (sisa === 0) sisa = durasi;
    selesaiPada = Date.now() + sisa * 1000;
    pewaktu = setInterval(detak, 250);
    tombolMulai.disabled = true;
    tombolJeda.disabled = false;
    gambarTimer('Stay focused');
  });
  tombolJeda.addEventListener('click', () => {
    if (!pewaktu) return;
    detak();
    hentikanTimer();
    gambarTimer('Paused');
  });
  tombolUlang.addEventListener('click', () => {
    hentikanTimer();
    aturDurasi(20);
    sisa = durasi;
    gambarTimer('Ready to focus');
  });
  gambarTimer();

  /* ---------- Task list ---------- */
  let tugas = simpan.ambil('dasbor.tugas', []);
  const daftarTugas = $('#daftarTugas');
  const simpanTugas = () => simpan.tulis('dasbor.tugas', tugas);

  /* Sort order: changes the view and remembers the choice */
  let modeUrut = simpan.ambil('dasbor.urutan', 'baru');
  const pilihUrutan = $('#pilihUrutan');
  pilihUrutan.value = modeUrut;
  pilihUrutan.addEventListener('change', () => { modeUrut = pilihUrutan.value; simpan.tulis('dasbor.urutan', modeUrut); gambarTugas(); });
  function tugasTerurut() {
    const salinan = tugas.slice();
    if (modeUrut === 'lama') return salinan.sort((a, b) => a.id - b.id);
    if (modeUrut === 'abjad') return salinan.sort((a, b) => a.teks.localeCompare(b.teks, 'en', { sensitivity: 'base' }));
    if (modeUrut === 'belum') return salinan.sort((a, b) => (a.selesai - b.selesai) || (b.id - a.id));
    return salinan.sort((a, b) => b.id - a.id);
  }

  function gambarTugas() {
    daftarTugas.replaceChildren();
    tugasTerurut().forEach((t) => {
      const li = buat('li', { className: t.selesai ? 'selesai' : '' });
      const centang = buat('button', { className: 'centang', type: 'button' });
      centang.setAttribute('aria-label', (t.selesai ? 'Tandai belum selesai: ' : 'Tandai selesai: ') + t.teks);
      centang.setAttribute('aria-pressed', String(t.selesai));
      centang.addEventListener('click', () => { t.selesai = !t.selesai; simpanTugas(); gambarTugas(); });

      const teks = buat('span', { className: 'teks-tugas', textContent: t.teks });
      const ubah = buat('button', { className: 'tombol-kecil', type: 'button', textContent: 'Ubah' });
      ubah.addEventListener('click', () => mulaiUbah(li, t, teks, ubah));
      const hapus = buat('button', { className: 'tombol-kecil hapus', type: 'button', textContent: 'Hapus' });
      hapus.setAttribute('aria-label', 'Hapus tugas: ' + t.teks);
      hapus.addEventListener('click', () => { tugas = tugas.filter((x) => x.id !== t.id); simpanTugas(); gambarTugas(); });

      li.append(centang, teks, ubah, hapus);
      daftarTugas.append(li);
    });
    isiAngka($('#jumlahTugas'), tugas.filter((t) => !t.selesai).length + ' tugas');
    $('#tugasKosong').hidden = tugas.length > 0;
  }

  function mulaiUbah(li, tugasIni, elTeks, tombolUbah) {
    const isian = buat('input', { type: 'text', className: 'input-ubah', value: tugasIni.teks, maxLength: 120 });
    isian.setAttribute('aria-label', 'Ubah tugas');
    li.replaceChild(isian, elTeks);
    tombolUbah.textContent = 'Simpan';
    isian.focus();
    isian.select();
    let tuntas = false;
    const akhiri = (simpanPerubahan) => {
      if (tuntas) return;
      tuntas = true;
      const nilai = isian.value.trim();
      if (simpanPerubahan && nilai) { tugasIni.teks = nilai; simpanTugas(); }
      gambarTugas();
    };
    isian.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') akhiri(true);
      if (e.key === 'Escape') akhiri(false);
    });
    isian.addEventListener('blur', () => akhiri(true));
  }

  $('#formTugas').addEventListener('submit', (e) => {
    e.preventDefault();
    const isian = $('#inputTugas');
    const nilai = isian.value.trim();
    if (!nilai) return;
    tugas.unshift({ id: Date.now(), teks: nilai, selesai: false });
    simpanTugas();
    gambarTugas();
    isian.value = '';
    isian.focus();
  });
  gambarTugas();

  /* ---------- Quick links ---------- */
  const tautanAwal = [
    { id: 1, nama: 'Google', url: 'https://www.google.com' },
    { id: 2, nama: 'YouTube', url: 'https://www.youtube.com' },
    { id: 3, nama: 'GitHub', url: 'https://github.com' }
  ];
  let tautan = simpan.ambil('dasbor.tautan', tautanAwal);
  const daftarTautan = $('#daftarTautan');
  const simpanTautan = () => simpan.tulis('dasbor.tautan', tautan);

  function rapikanUrl(mentah) {
    const nilai = mentah.trim();
    const denganSkema = /^https?:\/\//i.test(nilai) ? nilai : 'https://' + nilai;
    try { return new URL(denganSkema).href; } catch (e) { return null; }
  }

  function gambarTautan() {
    daftarTautan.replaceChildren();
    tautan.forEach((t) => {
      const a = buat('a', { href: t.url, target: '_blank', rel: 'noopener noreferrer' },
        buat('span', { className: 'inisial', textContent: t.nama.charAt(0).toUpperCase() }),
        t.nama);
      const hapus = buat('button', { className: 'tombol-kecil hapus', type: 'button', textContent: '✕' });
      hapus.setAttribute('aria-label', 'Delete link: ' + t.nama);
      hapus.addEventListener('click', () => { tautan = tautan.filter((x) => x.id !== t.id); simpanTautan(); gambarTautan(); });
      daftarTautan.append(buat('li', { className: 'chip-tautan' }, a, hapus));
    });
  }

  $('#formTautan').addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = $('#namaTautan').value.trim();
    const url = rapikanUrl($('#urlTautan').value);
    if (!nama) return;
    if (!url) { $('#urlTautan').setCustomValidity('Enter a valid address, for example: example.com'); $('#urlTautan').reportValidity(); return; }
    tautan.push({ id: Date.now(), nama, url });
    simpanTautan();
    gambarTautan();
    e.target.reset();
  });
  $('#urlTautan').addEventListener('input', (e) => e.target.setCustomValidity(''));
  gambarTautan();
})();