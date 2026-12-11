// ===================================================
// INGON INGON - sheets.js (Fase 15)
// Mengambil data produk dari Google Sheets.
// Dimuat PALING AKHIR, setelah script.js, checkout.js, navigasi.js, ikon-jenis.js.
// ===================================================

// ===== 1. PENGATURAN =====
const URL_SHEET = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTqFAaLqRCozbnD7S1Xapl_nJv65C-YHwuB9KLYQsGY7BPJ3YEvJlwfrI6BEgw8IklxYAIdLlqO9rx8/pub?output=csv";

// ===== 2. MEMBACA TEKS CSV MENJADI TABEL =====
function bacaCSV(teks) {
  const semuaBaris = [];
  let baris = [];
  let sel = "";
  let dalamKutip = false;

  teks = teks.replace(/^﻿/, "");

  for (let i = 0; i < teks.length; i++) {
    const h = teks[i];

    if (dalamKutip) {
      if (h === '"' && teks[i + 1] === '"') {
        sel += '"';
        i++;
      } else if (h === '"') {
        dalamKutip = false;
      } else {
        sel += h;
      }
    } else if (h === '"') {
      dalamKutip = true;
    } else if (h === ",") {
      baris.push(sel);
      sel = "";
    } else if (h === "\n" || h === "\r") {
      if (h === "\r" && teks[i + 1] === "\n") i++;
      baris.push(sel);
      sel = "";
      semuaBaris.push(baris);
      baris = [];
    } else {
      sel += h;
    }
  }

  if (sel !== "" || baris.length > 0) {
    baris.push(sel);
    semuaBaris.push(baris);
  }

  return semuaBaris;
}

// ===== 3. FUNGSI PEMBANTU =====
function keAngka(nilai) {
  return Number(String(nilai || "").replace(/\D/g, "")) || 0;
}

// "kura-kura" atau "KURA-KURA" menjadi "Kura-kura"
function rapikanHuruf(teks) {
  return teks.charAt(0).toUpperCase() + teks.slice(1).toLowerCase();
}

// "Umur=3 bulan; Vaksin=Sudah" menjadi [["Umur","3 bulan"],["Vaksin","Sudah"]]
function bacaInfo(teks) {
  if (!teks) return [];
  return teks.split(";").map(function (butir) {
    const posisi = butir.indexOf("=");
    if (posisi === -1) return null;
    return [butir.slice(0, posisi).trim(), butir.slice(posisi + 1).trim()];
  }).filter(function (x) {
    return x && x[0] && x[1];
  });
}

// ===== 4. MENGUBAH TABEL MENJADI DATA PRODUK =====
function ubahJadiProduk(tabel) {
  const judul = tabel[0].map(function (j) {
    return j.trim().toLowerCase();
  });

  const hasilProduk = [];
  const hasilDetail = {};

  for (let i = 1; i < tabel.length; i++) {
    const data = {};
    judul.forEach(function (j, k) {
      data[j] = (tabel[i][k] || "").trim();
    });

    const id = keAngka(data.id);
    const harga = keAngka(data.harga);

    // Lewati baris kosong atau tidak lengkap
    if (!id || !data.nama || !harga) continue;

    const item = {
      id: id,
      nama: data.nama,
      kategori: rapikanHuruf(data.kategori || "Hewan"),
      jenis: rapikanHuruf(data.jenis || "Kucing"),
      harga: harga,
      gambar: data.gambar.indexOf("/") === -1 ? "images/" + data.gambar : data.gambar
    };

    const hargaAsli = keAngka(data.harga_asli);
    if (hargaAsli > harga) item.hargaAsli = hargaAsli;

    const laris = (data.terlaris || "").toLowerCase();
    if (laris === "ya" || laris === "true" || laris === "1") item.terlaris = true;

    hasilProduk.push(item);

    hasilDetail[id] = {
      deskripsi: data.deskripsi || "Hubungi kami untuk informasi lebih lanjut.",
      stok: keAngka(data.stok),
      info: bacaInfo(data.info)
    };
  }

  return { produk: hasilProduk, detail: hasilDetail };
}

// ===== 5. AMBIL DATA DARI GOOGLE SHEETS =====
async function muatDariSheet() {
  if (URL_SHEET.indexOf("PASTE_LINK") !== -1) {
    console.warn("sheets.js: link Google Sheets belum diisi. Memakai data cadangan.");
    return;
  }

  infoJumlah.textContent = "Memuat produk...";

  try {
    const pemisah = URL_SHEET.indexOf("?") === -1 ? "?" : "&";
    const respon = await fetch(URL_SHEET + pemisah + "nocache=" + Date.now());
    if (!respon.ok) throw new Error("Status " + respon.status);

    const teks = await respon.text();
    const hasil = ubahJadiProduk(bacaCSV(teks));

    if (hasil.produk.length === 0) {
      throw new Error("Tidak ada produk valid di sheet");
    }

    // Ganti isi data lama dengan data dari sheet
    produk.length = 0;
    hasil.produk.forEach(function (p) {
      produk.push(p);
    });

    Object.keys(detailProduk).forEach(function (k) {
      delete detailProduk[k];
    });
    Object.assign(detailProduk, hasil.detail);

    // Buang isi keranjang yang produknya sudah tidak ada di sheet
    keranjang = keranjang.filter(function (c) {
      return cariProduk(c.id);
    });
    simpanDanTampilkan();

    tampilkanProduk();
    tampilkanTerlaris();
  } catch (galat) {
    console.warn("sheets.js: gagal memuat Google Sheets, memakai data cadangan.", galat);
    tampilkanProduk();
  }
}

// ===== 6. JALANKAN =====
muatDariSheet();