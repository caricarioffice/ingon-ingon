// ===================================================
// INGON INGON - supabase-data.js (Fase 18)
// Mengambil produk dari database Supabase.
// Menggantikan sheets.js (hapus baris <script> sheets.js dari index.html).
// Dimuat PALING AKHIR, setelah script.js, checkout.js, navigasi.js, ikon-jenis.js.
// ===================================================

// ===== 1. PENGATURAN (ISI DENGAN DATA PROYEK SUPABASE ANDA) =====
const SUPABASE_URL = "https://mpktydtylomlcdhawsnw.supabase.co";   // contoh: https://abcdefgh.supabase.co
const SUPABASE_KEY = "sb_publishable_88UB8iEG2NzN8XH2CcRi2Q_9MZD-dwI"; // diawali sb_publishable_...

// ===== 2. MENGUBAH BARIS DATABASE MENJADI FORMAT WEBSITE =====
function ubahBarisSupabase(baris) {
  const hasilProduk = [];
  const hasilDetail = {};

  baris.forEach(function (r) {
    const item = {
      id: r.id,
      nama: r.nama,
      kategori: r.kategori,
      jenis: r.jenis,
      harga: r.harga,
      // Nama file saja -> ditambah "images/". Alamat lengkap (https://...) dibiarkan.
      gambar: !r.gambar ? "" :
        (r.gambar.indexOf("/") === -1 ? "images/" + r.gambar : r.gambar),
      // Disiapkan untuk marketplace: toko penjual produk ini
      penjual: r.penjual ? { nama: r.penjual.nama_toko, wa: r.penjual.whatsapp } : null
    };

    if (r.harga_asli && r.harga_asli > r.harga) item.hargaAsli = r.harga_asli;
    if (r.terlaris) item.terlaris = true;

    hasilProduk.push(item);

    hasilDetail[r.id] = {
      deskripsi: r.deskripsi || "Hubungi kami untuk informasi lebih lanjut.",
      stok: r.stok || 0,
      info: Array.isArray(r.info) ? r.info : []
    };
  });

  return { produk: hasilProduk, detail: hasilDetail };
}

// ===== 3. AMBIL DATA DARI SUPABASE =====
async function muatDariSupabase() {
  if (SUPABASE_URL.indexOf("PASTE_") !== -1 || SUPABASE_KEY.indexOf("PASTE_") !== -1) {
    console.warn("supabase-data.js: URL atau key belum diisi. Memakai data cadangan.");
    return;
  }

  infoJumlah.textContent = "Memuat produk...";

  try {
    const alamat = SUPABASE_URL.replace(/\/+$/, "") +
      "/rest/v1/produk?select=*,penjual(nama_toko,whatsapp)&order=id.desc";

    const respon = await fetch(alamat, {
      headers: { apikey: SUPABASE_KEY }
    });
    if (!respon.ok) throw new Error("Status " + respon.status);

    const baris = await respon.json();
    const hasil = ubahBarisSupabase(baris);

    if (hasil.produk.length === 0) {
      throw new Error("Tidak ada produk yang disetujui di database");
    }

    // Ganti isi data lama dengan data dari database
    produk.length = 0;
    hasil.produk.forEach(function (p) {
      produk.push(p);
    });

    Object.keys(detailProduk).forEach(function (k) {
      delete detailProduk[k];
    });
    Object.assign(detailProduk, hasil.detail);

    // Buang isi keranjang yang produknya sudah tidak ada
    keranjang = keranjang.filter(function (c) {
      return cariProduk(c.id);
    });
    simpanDanTampilkan();

    tampilkanProduk();
    tampilkanTerlaris();
  } catch (galat) {
    console.warn("supabase-data.js: gagal memuat database, memakai data cadangan.", galat);
    tampilkanProduk();
  }
}

// ===== 4. JALANKAN =====
if (typeof infoJumlah !== "undefined") muatDariSupabase();