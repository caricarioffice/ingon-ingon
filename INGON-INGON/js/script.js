// ===================================================
// INGON INGON - script.js (versi lengkap sampai Fase 9)
// ===================================================

// ===== 1. DATA PRODUK =====
// hargaAsli : harga sebelum diskon (opsional)
// terlaris  : true untuk masuk bagian "Produk Terlaris" (opsional)
const produk = [
  { id: 1, nama: "Kucing Persia", kategori: "Hewan", jenis: "Kucing", harga: 1500000, hargaAsli: 1800000, terlaris: true, gambar: "images/kucing-persia.jpg" },
  { id: 2, nama: "Anjing Golden Retriever", kategori: "Hewan", jenis: "Anjing", harga: 3500000, terlaris: true, gambar: "images/anjing-golden.jpg" },
  { id: 3, nama: "Kucing Anggora", kategori: "Hewan", jenis: "Kucing", harga: 1200000, gambar: "images/kucing-anggora.jpg" },
  { id: 4, nama: "Kucing British Shorthair", kategori: "Hewan", jenis: "Kucing", harga: 1200000, gambar: "images/british-shorthair.jpg" },
  { id: 5, nama: "Kucing Sphynx", kategori: "Hewan", jenis: "Kucing", harga: 3000000, gambar: "images/kucing-sphynx.jpg" },
  { id: 6, nama: "Makanan Kucing 1 Kg", kategori: "Makanan", jenis: "Kucing", harga: 70000, hargaAsli: 80000, terlaris: true, gambar: "images/makanan-kucing.jpg" },
  { id: 7, nama: "Makanan Anjing 1 Kg", kategori: "Makanan", jenis: "Anjing", harga: 75000, gambar: "images/makanan-anjing.jpg" },
  { id: 8, nama: "Vitamin Bulu Kucing", kategori: "Vitamin", jenis: "Kucing", harga: 45000, hargaAsli: 55000, terlaris: true, gambar: "images/vitamin-bulu-kucing.jpg" },
  { id: 9, nama: "Vitamin Tulang Anjing", kategori: "Vitamin", jenis: "Anjing", harga: 55000, gambar: "images/vitamin-anjing.jpg" },
  { id: 10, nama: "Kalung Kucing", kategori: "Aksesoris", jenis: "Kucing", harga: 25000, gambar: "images/kalung-kucing.jpg" },
  { id: 11, nama: "Tempat Makan Anjing", kategori: "Aksesoris", jenis: "Anjing", harga: 35000, gambar: "images/tempat-makan-anjing.jpg" },
  { id: 12, nama: "Kandang Kucing", kategori: "Aksesoris", jenis: "Kucing", harga: 350000, gambar: "images/kandang-kucing.jpg" },
  { id: 13, nama: "Sapi Limousin", kategori: "Hewan", jenis: "Sapi", harga: 15000000, gambar: "images/sapi-limousin.jpg" },
  { id: 14, nama: "Kambing Etawa", kategori: "Hewan", jenis: "Kambing", harga: 3000000, gambar: "images/kambing-etawa.jpg" },
  { id: 15, nama: "Iguana Hijau", kategori: "Hewan", jenis: "Iguana", harga: 1500000, gambar: "images/iguana-hijau.jpg" },
  { id: 16, nama: "Kura-kura Brazil", kategori: "Hewan", jenis: "Kura-kura", harga: 150000, gambar: "images/kura-kura-brazil.jpg" },
  { id: 17, nama: "Burung Lovebird", kategori: "Hewan", jenis: "Burung", harga: 250000, gambar: "images/burung-lovebird.jpg" },
  { id: 18, nama: "Leopard Gecko", kategori: "Hewan", jenis: "Reptil", harga: 500000, gambar: "images/leopard-gecko.jpg" },
  { id: 19, nama: "Ayam Kate", kategori: "Hewan", jenis: "Ayam", harga: 100000, gambar: "images/ayam-kate.jpg" },
  { id: 20, nama: "Ikan Cupang", kategori: "Hewan", jenis: "Ikan", harga: 35000, gambar: "images/ikan-cupang.jpg" },
  { id: 21, nama: "Kelinci Lop", kategori: "Hewan", jenis: "Kelinci", harga: 250000, gambar: "images/kelinci-lop.jpg" },
  { id: 22, nama: "Pakan Ikan Cupang", kategori: "Makanan", jenis: "Ikan", harga: 15000, gambar: "images/pakan-ikan-cupang.jpg" },
  { id: 23, nama: "Pelet Kelinci 1 Kg", kategori: "Makanan", jenis: "Kelinci", harga: 40000, gambar: "images/pelet-kelinci.jpg" }
];



// ===== 2. DATA DETAIL (kunci = id produk) =====
// stok: 0 berarti tampil "Terjual"
const detailProduk = {
  1: { deskripsi: "Kucing Persia dengan bulu tebal dan wajah menggemaskan. Sudah terbiasa dengan manusia.", stok: 1,
       info: [["Umur", "3 bulan"], ["Jenis Kelamin", "Jantan"], ["Vaksin", "Sudah vaksin 1"], ["Kondisi", "Sehat dan aktif"]] },
  2: { deskripsi: "Anjing Golden Retriever yang ramah, cerdas, dan cocok untuk keluarga.", stok: 1,
       info: [["Umur", "2 bulan"], ["Jenis Kelamin", "Betina"], ["Vaksin", "Sudah vaksin 1"], ["Kondisi", "Sehat dan aktif"]] },
  3: { deskripsi: "Kucing Anggora berbulu halus dengan sifat manja.", stok: 1,
       info: [["Umur", "3 bulan"], ["Jenis Kelamin", "Betina"], ["Vaksin", "Sudah vaksin 1"], ["Kondisi", "Sehat dan aktif"]] },
  4: { deskripsi: "British Shorthair dengan pipi bulat dan bulu pendek yang padat.", stok: 0,
       info: [["Umur", "4 bulan"], ["Jenis Kelamin", "Jantan"], ["Vaksin", "Sudah vaksin 2"], ["Kondisi", "Sehat dan aktif"]] },
  5: { deskripsi: "Kucing Sphynx tanpa bulu yang unik dan penyayang.", stok: 1,
       info: [["Umur", "4 bulan"], ["Jenis Kelamin", "Betina"], ["Vaksin", "Sudah vaksin 2"], ["Kondisi", "Sehat dan aktif"]] },
  6: { deskripsi: "Makanan kering bergizi untuk kucing dewasa.", stok: 20,
       info: [["Berat", "1 Kg"], ["Cocok untuk", "Kucing dewasa"], ["Bentuk", "Kering (dry food)"]] },
  7: { deskripsi: "Makanan kering bergizi untuk anjing dewasa.", stok: 15,
       info: [["Berat", "1 Kg"], ["Cocok untuk", "Anjing dewasa"], ["Bentuk", "Kering (dry food)"]] },
  8: { deskripsi: "Vitamin untuk membantu menjaga bulu kucing tetap sehat dan mengkilap.", stok: 12,
       info: [["Isi", "60 tablet"], ["Cocok untuk", "Kucing"], ["Cara pakai", "Lihat petunjuk di kemasan"]] },
  9: { deskripsi: "Vitamin untuk membantu menjaga kesehatan tulang dan sendi anjing.", stok: 10,
       info: [["Isi", "60 tablet"], ["Cocok untuk", "Anjing"], ["Cara pakai", "Lihat petunjuk di kemasan"]] },
  10: { deskripsi: "Kalung kucing yang nyaman dan ringan, dilengkapi lonceng kecil.", stok: 30,
        info: [["Bahan", "Nilon"], ["Ukuran", "Dapat disesuaikan"], ["Warna", "Merah"]] },
  11: { deskripsi: "Tempat makan anjing berbahan stainless, kuat dan mudah dibersihkan.", stok: 18,
        info: [["Bahan", "Stainless steel"], ["Diameter", "20 cm"], ["Warna", "Perak"]] },
  12: { deskripsi: "Kandang kucing yang kokoh dan berventilasi baik.", stok: 5,
        info: [["Bahan", "Besi dan plastik"], ["Ukuran", "60 x 40 x 45 cm"], ["Warna", "Hitam"]] },
  13: { deskripsi: "Sapi Limousin dengan postur besar dan sehat.", stok: 1,
        info: [["Umur", "2 tahun"], ["Jenis Kelamin", "Jantan"], ["Perkiraan Berat", "400 kg"], ["Kondisi", "Sehat"]] },
  14: { deskripsi: "Kambing Etawa dengan telinga panjang yang khas.", stok: 2,
        info: [["Umur", "8 bulan"], ["Jenis Kelamin", "Betina"], ["Perkiraan Berat", "30 kg"], ["Kondisi", "Sehat"]] },
  15: { deskripsi: "Iguana hijau yang jinak dan aktif.", stok: 1,
        info: [["Umur", "1 tahun"], ["Panjang", "60 cm"], ["Kondisi", "Sehat dan aktif"]] },
  16: { deskripsi: "Kura-kura Brazil berukuran kecil, cocok untuk akuarium.", stok: 5,
        info: [["Ukuran", "8 cm"], ["Habitat", "Air tawar"], ["Kondisi", "Sehat dan aktif"]] },
  17: { deskripsi: "Lovebird yang aktif dan bersuara merdu.", stok: 2,
        info: [["Umur", "6 bulan"], ["Warna", "Hijau kuning"], ["Kondisi", "Sehat dan aktif"]] },
  18: { deskripsi: "Leopard gecko dengan corak menarik dan mudah dirawat.", stok: 2,
        info: [["Umur", "5 bulan"], ["Panjang", "15 cm"], ["Kondisi", "Sehat dan aktif"]] },
  19: { deskripsi: "Ayam kate berukuran mungil dengan bulu cantik.", stok: 6,
        info: [["Umur", "3 bulan"], ["Jenis Kelamin", "Jantan"], ["Kondisi", "Sehat dan aktif"]] },
  20: { deskripsi: "Ikan cupang dengan warna sirip cerah.", stok: 10,
        info: [["Jenis", "Cupang hias"], ["Ukuran", "5 cm"], ["Kondisi", "Sehat dan aktif"]] },
  21: { deskripsi: "Kelinci Lop bertelinga panjang dan jinak.", stok: 3,
        info: [["Umur", "3 bulan"], ["Jenis Kelamin", "Betina"], ["Vaksin", "Belum"], ["Kondisi", "Sehat dan aktif"]] },
  22: { deskripsi: "Pakan khusus ikan cupang yang bergizi.", stok: 20,
        info: [["Berat", "50 gram"], ["Cocok untuk", "Ikan cupang"], ["Bentuk", "Pelet"]] },
  23: { deskripsi: "Pelet bergizi untuk kelinci dewasa.", stok: 12,
        info: [["Berat", "1 Kg"], ["Cocok untuk", "Kelinci"], ["Bentuk", "Pelet"]] }
};

// Gambar pengganti jika foto produk belum ada
const GAMBAR_CADANGAN = "data:image/svg+xml," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300">' +
  '<rect width="100%" height="100%" fill="#ffe0b8"/>' +
  '<text x="50%" y="50%" font-size="80" text-anchor="middle" dominant-baseline="middle">🐾</text>' +
  '</svg>'
);

// ===== 3. PENGATURAN =====
const NOMOR_WA = "6285784833537"; // GANTI dengan nomor WhatsApp Anda

// ===== 4. MENGAMBIL ELEMEN DARI HTML =====
const daftarProduk = document.getElementById("daftar-produk");
const daftarTerlaris = document.getElementById("daftar-terlaris");
const kolomCari = document.getElementById("kolom-cari");
const tombolFilter = document.querySelectorAll(".filter button");
const pesanKosong = document.getElementById("pesan-kosong");
const pilihJenis = document.getElementById("pilih-jenis");
const pilihUrutan = document.getElementById("pilih-urutan");
const infoJumlah = document.getElementById("info-jumlah");

const tombolKeranjang = document.getElementById("tombol-keranjang");
const tutupKeranjang = document.getElementById("tutup-keranjang");
const panelKeranjang = document.getElementById("panel-keranjang");
const overlay = document.getElementById("overlay");
const isiKeranjang = document.getElementById("isi-keranjang");
const totalHarga = document.getElementById("total-harga");
const jumlahKeranjang = document.getElementById("jumlah-keranjang");
const tombolPesan = document.getElementById("tombol-pesan");

const modalDetail = document.getElementById("modal-detail");
const isiDetail = document.getElementById("isi-detail");
const tutupDetail = document.getElementById("tutup-detail");

const slides = document.querySelectorAll(".slide");
const wadahTitik = document.getElementById("titik-slide");

// ===== 5. VARIABEL & FUNGSI BANTU =====
let kategoriAktif = "Semua";

function formatRupiah(angka) {
  return "Rp " + angka.toLocaleString("id-ID");
}

function cariProduk(id) {
  return produk.find(function (p) {
    return p.id === id;
  });
}

function stokHabis(p) {
  const d = detailProduk[p.id];
  return d ? d.stok <= 0 : false;
}

// Harga, dengan harga coret jika ada diskon
function hargaHtml(p) {
  let html = `<p class="harga">${formatRupiah(p.harga)}`;
  if (p.hargaAsli) {
    html += `<span class="harga-coret">${formatRupiah(p.hargaAsli)}</span>`;
  }
  html += `</p>`;
  return html;
}

// Label di pojok foto: diskon, terlaris, terjual
function labelHtml(p) {
  let label = "";
  if (stokHabis(p)) {
    label += '<span class="label label-terjual">Terjual</span>';
  } else {
    if (p.hargaAsli) {
      const persen = Math.round((1 - p.harga / p.hargaAsli) * 100);
      label += `<span class="label label-diskon">-${persen}%</span>`;
    }
    if (p.terlaris) {
      label += '<span class="label label-laris">🔥 Terlaris</span>';
    }
  }
  return `<div class="label-wadah">${label}</div>`;
}

// HTML satu kartu produk (dipakai daftar utama dan Terlaris)
function kartuHtml(item) {
  const habis = stokHabis(item);
  return `
    <div class="kartu ${habis ? "terjual" : ""}">
      <div class="foto-kartu">
        <img src="${item.gambar}" alt="${item.nama}" data-detail="${item.id}"
             onerror="this.onerror=null; this.src='${GAMBAR_CADANGAN}'">
        ${labelHtml(item)}
      </div>
      <h3 data-detail="${item.id}">${item.nama}</h3>
      <p class="kategori">${item.kategori} • ${item.jenis}</p>
      ${hargaHtml(item)}
      <button class="btn-detail" data-detail="${item.id}">Lihat Detail</button>
      <button data-id="${item.id}" ${habis ? "disabled" : ""}>
        ${habis ? "Terjual" : "Tambah ke Keranjang"}
      </button>
    </div>
  `;
}

// Menangani klik pada kartu (dipakai daftar utama dan Terlaris)
function tanganiKlikKartu(e) {
  // 1) Tombol tambah ke keranjang
  const tombolTambah = e.target.closest("button[data-id]");
  if (tombolTambah) {
    tambahKeKeranjang(Number(tombolTambah.dataset.id));
    return;
  }
  // 2) Foto, nama, atau tombol Lihat Detail
  const el = e.target.closest("[data-detail]");
  if (el) {
    bukaDetail(Number(el.dataset.detail));
  }
}

// ===== 6. MENAMPILKAN PRODUK =====
function tampilkanProduk() {
  const kataKunci = kolomCari.value.toLowerCase();
  const jenisDipilih = pilihJenis.value;
  const urutan = pilihUrutan.value;

  const hasil = produk.filter(function (item) {
    const cocokKategori = kategoriAktif === "Semua" || item.kategori === kategoriAktif;
    const cocokJenis = jenisDipilih === "Semua" || item.jenis === jenisDipilih;
    const cocokNama = item.nama.toLowerCase().includes(kataKunci);
    return cocokKategori && cocokJenis && cocokNama;
  });

  if (urutan === "termurah") {
    hasil.sort(function (a, b) { return a.harga - b.harga; });
  } else if (urutan === "termahal") {
    hasil.sort(function (a, b) { return b.harga - a.harga; });
  } else {
    hasil.sort(function (a, b) { return b.id - a.id; });
  }

  daftarProduk.innerHTML = "";
  hasil.forEach(function (item) {
    daftarProduk.innerHTML += kartuHtml(item);
  });

  infoJumlah.textContent = "Menampilkan " + hasil.length + " produk";
  pesanKosong.style.display = hasil.length === 0 ? "block" : "none";
}

function tampilkanTerlaris() {
  const laris = produk.filter(function (p) {
    return p.terlaris;
  }).slice(0, 4);

  daftarTerlaris.innerHTML = "";
  laris.forEach(function (item) {
    daftarTerlaris.innerHTML += kartuHtml(item);
  });

  // Sembunyikan seluruh bagian jika belum ada produk terlaris
  daftarTerlaris.parentElement.style.display = laris.length === 0 ? "none" : "block";
}

tombolFilter.forEach(function (tombol) {
  tombol.addEventListener("click", function () {
    pilihKategori(tombol.dataset.kategori, false);
  });
});

// Mengatur kategori aktif. Jika meluncur = true, halaman scroll ke produk.
function pilihKategori(nama, meluncur) {
  kategoriAktif = nama;
  tombolFilter.forEach(function (t) {
    t.classList.toggle("aktif", t.dataset.kategori === nama);
  });
  tampilkanProduk();
  if (meluncur) {
    document.getElementById("produk").scrollIntoView({ behavior: "smooth" });
  }
}

// Ikon kategori cepat di bawah slider
document.querySelectorAll(".item-kat").forEach(function (item) {
  item.addEventListener("click", function () {
    pilihKategori(item.dataset.kat, true);
  });
});

kolomCari.addEventListener("input", tampilkanProduk);
pilihJenis.addEventListener("change", tampilkanProduk);
pilihUrutan.addEventListener("change", tampilkanProduk);

daftarProduk.addEventListener("click", tanganiKlikKartu);
daftarTerlaris.addEventListener("click", tanganiKlikKartu);

// ===== 7. KERANJANG =====
let keranjang = JSON.parse(localStorage.getItem("keranjang-ingon")) || [];

keranjang = keranjang.filter(function (c) {
  return cariProduk(c.id);
});

function simpanDanTampilkan() {
  localStorage.setItem("keranjang-ingon", JSON.stringify(keranjang));
  tampilkanKeranjang();
}

function tambahKeKeranjang(id) {
  const ada = keranjang.find(function (c) {
    return c.id === id;
  });
  if (ada) {
    ada.jumlah += 1;
  } else {
    keranjang.push({ id: id, jumlah: 1 });
  }
  simpanDanTampilkan();
}

function ubahJumlah(id, perubahan) {
  const item = keranjang.find(function (c) {
    return c.id === id;
  });
  if (!item) return;

  item.jumlah += perubahan;
  if (item.jumlah <= 0) {
    hapusItem(id);
    return;
  }
  simpanDanTampilkan();
}

function hapusItem(id) {
  keranjang = keranjang.filter(function (c) {
    return c.id !== id;
  });
  simpanDanTampilkan();
}

function tampilkanKeranjang() {
  let total = 0;
  let jumlahSemua = 0;

  if (keranjang.length === 0) {
    isiKeranjang.innerHTML = '<p class="keranjang-kosong">Keranjang masih kosong 🛒</p>';
  } else {
    isiKeranjang.innerHTML = "";

    keranjang.forEach(function (c) {
      const p = cariProduk(c.id);
      total += p.harga * c.jumlah;
      jumlahSemua += c.jumlah;

      isiKeranjang.innerHTML += `
        <div class="item-keranjang">
          <img src="${p.gambar}" alt="${p.nama}"
               onerror="this.onerror=null; this.src='${GAMBAR_CADANGAN}'">
          <div class="info-item">
            <h4>${p.nama}</h4>
            <p>${formatRupiah(p.harga)}</p>
            <div class="atur-jumlah">
              <button data-aksi="kurang" data-id="${p.id}">−</button>
              <span>${c.jumlah}</span>
              <button data-aksi="tambah" data-id="${p.id}">+</button>
              <button data-aksi="hapus" data-id="${p.id}">🗑</button>
            </div>
          </div>
        </div>
      `;
    });
  }

  totalHarga.textContent = formatRupiah(total);
  jumlahKeranjang.textContent = jumlahSemua;
}

function bukaPanel() {
  panelKeranjang.classList.add("buka");
  overlay.classList.add("tampil");
}

function tutupPanel() {
  panelKeranjang.classList.remove("buka");
  overlay.classList.remove("tampil");
}

tombolKeranjang.addEventListener("click", bukaPanel);
tutupKeranjang.addEventListener("click", tutupPanel);
overlay.addEventListener("click", tutupPanel);

// Klik tombol + - 🗑 di dalam keranjang
isiKeranjang.addEventListener("click", function (e) {
  const aksi = e.target.dataset.aksi;
  const id = Number(e.target.dataset.id);

  if (aksi === "tambah") ubahJumlah(id, 1);
  if (aksi === "kurang") ubahJumlah(id, -1);
  if (aksi === "hapus") hapusItem(id);
});

// Kirim pesanan ke WhatsApp
tombolPesan.addEventListener("click", function () {
  if (keranjang.length === 0) {
    alert("Keranjang masih kosong. Pilih produk dulu ya 🐾");
    return;
  }

  let pesan = "Halo Ingon Ingon, saya ingin memesan:\n\n";
  let total = 0;

  keranjang.forEach(function (c, urutan) {
    const p = cariProduk(c.id);
    const subtotal = p.harga * c.jumlah;
    total += subtotal;
    pesan += `${urutan + 1}. ${p.nama} x${c.jumlah} = ${formatRupiah(subtotal)}\n`;
  });

  pesan += `\nTotal: ${formatRupiah(total)}\n\n`;
  pesan += "Nama:\nAlamat:\n\nTerima kasih!";

  const link = `https://wa.me/${NOMOR_WA}?text=${encodeURIComponent(pesan)}`;
  window.open(link, "_blank");
});

// ===== 8. POPUP DETAIL PRODUK =====
function bukaDetail(id) {
  const p = cariProduk(id);
  if (!p) return;

  const d = detailProduk[id] || {
    deskripsi: "Hubungi kami untuk informasi lebih lanjut.",
    stok: 1,
    info: []
  };

  const habis = d.stok <= 0;

  const baris = d.info.map(function (x) {
    return `<tr><td>${x[0]}</td><td>${x[1]}</td></tr>`;
  }).join("");

  const terkait = produk.filter(function (t) {
    return t.jenis === p.jenis && t.kategori !== p.kategori;
  }).slice(0, 3);

  let htmlTerkait = "";
  if (terkait.length > 0) {
    htmlTerkait = `
      <div class="terkait">
        <h3>Lengkapi kebutuhan ${p.jenis}</h3>
        <div class="daftar-terkait">
          ${terkait.map(function (t) {
            return `
              <div class="item-terkait" data-aksi="buka" data-id="${t.id}">
                <img src="${t.gambar}" alt="${t.nama}"
                     onerror="this.onerror=null; this.src='${GAMBAR_CADANGAN}'">
                <p>${t.nama}</p>
                <p class="harga-kecil">${formatRupiah(t.harga)}</p>
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  isiDetail.innerHTML = `
    <div class="detail-grid">
      <img class="detail-foto" src="${p.gambar}" alt="${p.nama}"
           onerror="this.onerror=null; this.src='${GAMBAR_CADANGAN}'">
      <div class="detail-info">
        <p class="kategori">${p.kategori} • ${p.jenis}</p>
        <h2>${p.nama}</h2>
        ${hargaHtml(p)}
        <p class="stok ${habis ? "habis" : ""}">
          ${habis ? "Terjual" : "Stok: " + d.stok}
        </p>
        <p class="deskripsi">${d.deskripsi}</p>
        <table class="tabel-detail">${baris}</table>
        <div class="aksi-detail">
          <button class="btn-keranjang" data-aksi="keranjang" data-id="${p.id}"
                  ${habis ? "disabled" : ""}>
            ${habis ? "Sudah Terjual" : "Tambah ke Keranjang"}
          </button>
          <button class="btn-tanya" data-aksi="tanya" data-id="${p.id}">
            Tanya via WhatsApp
          </button>
        </div>
      </div>
    </div>
    ${htmlTerkait}
  `;

  modalDetail.classList.add("tampil");
  modalDetail.scrollTop = 0;
  document.body.style.overflow = "hidden";
}

function tutupPopupDetail() {
  modalDetail.classList.remove("tampil");
  document.body.style.overflow = "";
}

tutupDetail.addEventListener("click", tutupPopupDetail);

modalDetail.addEventListener("click", function (e) {
  if (e.target === modalDetail) tutupPopupDetail();
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") tutupPopupDetail();
});

isiDetail.addEventListener("click", function (e) {
  const el = e.target.closest("[data-aksi]");
  if (!el) return;

  const aksi = el.dataset.aksi;
  const id = Number(el.dataset.id);

  if (aksi === "keranjang") {
    tambahKeKeranjang(id);
    el.textContent = "✓ Ditambahkan";
    setTimeout(function () {
      el.textContent = "Tambah ke Keranjang";
    }, 1500);
  }

  if (aksi === "tanya") {
    const p = cariProduk(id);
    const pesan = `Halo Ingon Ingon, saya tertarik dengan ${p.nama} (${formatRupiah(p.harga)}). Apakah masih tersedia?`;
    window.open(`https://wa.me/${NOMOR_WA}?text=${encodeURIComponent(pesan)}`, "_blank");
  }

  if (aksi === "buka") {
    bukaDetail(id);
  }
});

// ===== 9. SLIDER BANNER =====
let slideAktif = 0;
let timerSlide;

// Buat titik penanda sesuai jumlah slide
slides.forEach(function (s, i) {
  const titik = document.createElement("button");
  titik.addEventListener("click", function () {
    tampilSlide(i);
    mulaiOtomatis();
  });
  wadahTitik.appendChild(titik);
});

function tampilSlide(nomor) {
  // Rumus ini membuat slide berputar: setelah terakhir kembali ke pertama
  slideAktif = (nomor + slides.length) % slides.length;

  slides.forEach(function (s, i) {
    s.classList.toggle("aktif", i === slideAktif);
  });
  wadahTitik.querySelectorAll("button").forEach(function (t, i) {
    t.classList.toggle("aktif", i === slideAktif);
  });
}

function mulaiOtomatis() {
  clearInterval(timerSlide);
  timerSlide = setInterval(function () {
    tampilSlide(slideAktif + 1);
  }, 5000);
}

document.getElementById("slide-kiri").addEventListener("click", function () {
  tampilSlide(slideAktif - 1);
  mulaiOtomatis();
});

document.getElementById("slide-kanan").addEventListener("click", function () {
  tampilSlide(slideAktif + 1);
  mulaiOtomatis();
});

// ===== 10. WHATSAPP MELAYANG =====
document.getElementById("wa-melayang").href =
  "https://wa.me/" + NOMOR_WA + "?text=" +
  encodeURIComponent("Halo Ingon Ingon, saya ingin bertanya.");

// ===== 11. JALANKAN PERTAMA KALI =====
tampilkanProduk();
tampilkanTerlaris();
tampilkanKeranjang();
tampSlideAwal();

function tampSlideAwal() {
  tampilSlide(0);
  mulaiOtomatis();
}