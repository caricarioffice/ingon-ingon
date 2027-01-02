// ===================================================
// INGON INGON - checkout.js
// Form pemesanan. Dimuat SETELAH script.js (memakai keranjang, cariProduk,
// kelompokPerToko, formatRupiah, dll. dari sana).
// Fase 22: pesanan dipecah per toko dan dikirim ke WhatsApp toko masing-masing.
// ===================================================

// ===== 1. MENGAMBIL ELEMEN =====
const modalCheckout = document.getElementById("modal-checkout");
const tutupCheckout = document.getElementById("tutup-checkout");
const judulCheckout = modalCheckout.querySelector(".judul-checkout");
const ringkasanCheckout = document.getElementById("ringkasan-checkout");
const formCheckout = document.getElementById("form-checkout");
const kotakAlamat = document.getElementById("kotak-alamat");
const langkahKirim = document.getElementById("langkah-kirim");

// ===== 2. TOMBOL "LANJUT KE PEMESANAN" DI KERANJANG =====
tombolPesan.addEventListener("click", bukaCheckout);

// ===== 3. MEMBUKA & MENUTUP FORM =====
function bukaCheckout() {
  if (kelompokPerToko().length === 0) {
    alert("Keranjang masih kosong. Pilih produk dulu ya 🐾");
    return;
  }

  // Pastikan jumlah tidak melebihi stok
  for (const c of keranjang) {
    const p = cariProduk(c.id);
    const d = detailProduk[c.id];
    if (p && d && c.jumlah > d.stok) {
      alert("Stok " + p.nama + " hanya " + d.stok + ". Kurangi jumlahnya di keranjang ya.");
      return;
    }
  }

  tutupPanel(); // tutup panel keranjang
  tampilkanForm();
  isiRingkasan();
  isiDataTersimpan();
  aturKotakAlamat();

  modalCheckout.classList.add("tampil");
  modalCheckout.scrollTop = 0;
  document.body.style.overflow = "hidden";
}

function tutupFormCheckout() {
  modalCheckout.classList.remove("tampil");
  document.body.style.overflow = "";
}

// Tampilan 1: form data pembeli (tampilan 2 = daftar tombol kirim per toko)
function tampilkanForm() {
  judulCheckout.textContent = "Data Pemesanan";
  ringkasanCheckout.style.display = "";
  formCheckout.style.display = "";
  langkahKirim.style.display = "none";
  langkahKirim.replaceChildren();
}

tutupCheckout.addEventListener("click", tutupFormCheckout);

modalCheckout.addEventListener("click", function (e) {
  if (e.target === modalCheckout) tutupFormCheckout();
});

document.addEventListener("keydown", function (e) {
  if (e.key === "Escape") tutupFormCheckout();
});

// ===== 4. RINGKASAN PESANAN (dikelompokkan per toko) =====
function isiRingkasan() {
  const kelompok = kelompokPerToko();
  const banyakToko = kelompok.length > 1;
  let total = 0;
  let html = "";

  kelompok.forEach(function (g) {
    total += g.total;
    html += `<p style="margin:10px 0 4px;font-weight:700;color:#1557a8">🏪 ${esc(g.nama)}</p>`;
    g.baris.forEach(function (b) {
      html += `
        <div class="baris">
          <span>${esc(b.p.nama)} x${b.jumlah}</span>
          <span>${formatRupiah(b.subtotal)}</span>
        </div>
      `;
    });
    if (banyakToko) {
      html += `
        <div class="baris">
          <span><em>Subtotal ${esc(g.nama)}</em></span>
          <span><em>${formatRupiah(g.total)}</em></span>
        </div>
      `;
    }
  });

  html += `
    <div class="baris baris-total">
      <span>Total barang</span>
      <span>${formatRupiah(total)}</span>
    </div>
  `;

  if (banyakToko) {
    html += `
      <p class="catatan-kecil">
        Keranjang berisi produk dari ${kelompok.length} toko. Pesanan akan dikirim
        terpisah ke WhatsApp masing-masing toko.
      </p>
    `;
  }

  ringkasanCheckout.innerHTML = html;
}

// ===== 5. KOTAK ALAMAT HANYA MUNCUL JIKA "DIANTAR" =====
function aturKotakAlamat() {
  const pengiriman = formCheckout.elements["pengiriman"].value;
  const diantar = pengiriman === "Antar ke alamat";
  kotakAlamat.style.display = diantar ? "block" : "none";
}

formCheckout.querySelectorAll('input[name="pengiriman"]').forEach(function (radio) {
  radio.addEventListener("change", aturKotakAlamat);
});

// ===== 6. INGAT DATA PEMBELI (agar tidak mengetik ulang) =====
function isiDataTersimpan() {
  let tersimpan = {};
  try {
    tersimpan = JSON.parse(localStorage.getItem("data-pembeli-ingon")) || {};
  } catch (e) {}
  formCheckout.elements["nama"].value = tersimpan.nama || "";
  formCheckout.elements["hp"].value = tersimpan.hp || "";
  formCheckout.elements["alamat"].value = tersimpan.alamat || "";
}

// ===== 7. MENYUSUN PESAN WHATSAPP UNTUK SATU TOKO =====
function susunPesan(grup, data) {
  let pesan = "*PESANAN BARU - INGON INGON*\n";
  pesan += `Untuk: *${grup.nama}*\n\n`;
  pesan += "*Daftar Pesanan*\n";

  grup.baris.forEach(function (b, urutan) {
    pesan += `${urutan + 1}. ${b.p.nama} x${b.jumlah} = ${formatRupiah(b.subtotal)}\n`;
  });

  pesan += `\n*Total barang: ${formatRupiah(grup.total)}*\n`;
  pesan += "(belum termasuk ongkos kirim)\n\n";

  pesan += "*Data Pembeli*\n";
  pesan += `Nama: ${data.nama}\n`;
  pesan += `No. WhatsApp: ${data.hp}\n`;
  pesan += `Pengiriman: ${data.pengiriman}\n`;
  if (data.pengiriman === "Antar ke alamat") {
    pesan += `Alamat: ${data.alamat}\n`;
  }
  pesan += `Pembayaran: ${data.pembayaran}\n`;
  if (data.catatan) {
    pesan += `Catatan: ${data.catatan}\n`;
  }
  pesan += "\nMohon konfirmasi ketersediaan dan total pembayaran. Terima kasih!";
  return pesan;
}

function linkWhatsApp(grup, data) {
  return `https://wa.me/${grup.wa}?text=${encodeURIComponent(susunPesan(grup, data))}`;
}

// ===== 8. KIRIM PESANAN =====
formCheckout.addEventListener("submit", function (e) {
  e.preventDefault(); // cegah halaman refresh

  const data = {
    nama: formCheckout.elements["nama"].value.trim(),
    hp: formCheckout.elements["hp"].value.trim(),
    pengiriman: formCheckout.elements["pengiriman"].value,
    alamat: formCheckout.elements["alamat"].value.trim(),
    pembayaran: formCheckout.elements["pembayaran"].value,
    catatan: formCheckout.elements["catatan"].value.trim()
  };

  // Validasi sederhana
  const angkaHp = data.hp.replace(/\D/g, ""); // buang semua selain angka
  if (angkaHp.length < 9 || angkaHp.length > 15) {
    alert("Nomor WhatsApp belum benar. Contoh: 081234567890");
    return;
  }
  if (data.pengiriman === "Antar ke alamat" && data.alamat.length < 10) {
    alert("Mohon isi alamat lengkap untuk pengiriman.");
    return;
  }

  // Simpan data pembeli untuk pesanan berikutnya
  localStorage.setItem("data-pembeli-ingon", JSON.stringify({
    nama: data.nama,
    hp: data.hp,
    alamat: data.alamat
  }));

  const kelompok = kelompokPerToko();
  if (kelompok.length === 0) {
    alert("Keranjang masih kosong. Pilih produk dulu ya 🐾");
    return;
  }

  if (kelompok.length === 1) {
    // Satu toko: langsung buka WhatsApp toko itu
    window.open(linkWhatsApp(kelompok[0], data), "_blank");

    // Tawarkan mengosongkan keranjang (aman jika WhatsApp gagal terbuka)
    setTimeout(function () {
      if (confirm("Pesanan sudah terkirim lewat WhatsApp?\nKlik OK untuk mengosongkan keranjang.")) {
        keranjang = [];
        simpanDanTampilkan();
        tutupFormCheckout();
      }
    }, 600);
  } else {
    // Beberapa toko: WhatsApp tidak bisa membuka beberapa chat sekaligus,
    // jadi pembeli menekan tombol kirim untuk tiap toko satu per satu.
    tampilkanLangkahKirim(kelompok, data);
  }
});

// ===== 9. LANGKAH KIRIM UNTUK BANYAK TOKO =====
function tampilkanLangkahKirim(kelompok, data) {
  judulCheckout.textContent = "Kirim Pesanan ke Tiap Toko";
  ringkasanCheckout.style.display = "none";
  formCheckout.style.display = "none";
  langkahKirim.style.display = "block";

  const keterangan = document.createElement("p");
  keterangan.className = "catatan-kecil";
  keterangan.textContent =
    "Pesanan Anda berisi produk dari " + kelompok.length + " toko. " +
    "Tekan tombol di bawah untuk membuka WhatsApp setiap toko, lalu kirim pesannya.";
  langkahKirim.appendChild(keterangan);

  let sisa = kelompok.length;

  kelompok.forEach(function (g) {
    const kotak = document.createElement("div");
    kotak.style.cssText = "margin-top:14px;padding:12px;border:1px solid #eee;border-radius:12px";

    const tautan = document.createElement("a");
    tautan.className = "tombol-kirim";
    tautan.href = linkWhatsApp(g, data);
    tautan.target = "_blank";
    tautan.rel = "noopener";
    tautan.style.cssText = "display:block;text-align:center;text-decoration:none;box-sizing:border-box";
    tautan.textContent = "Kirim ke " + g.nama + " (" + formatRupiah(g.total) + ")";

    const hapus = document.createElement("button");
    hapus.type = "button";
    hapus.textContent = "Sudah terkirim, hapus dari keranjang";
    hapus.style.cssText = "display:none;margin-top:8px;width:100%;padding:8px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer";

    tautan.addEventListener("click", function () {
      hapus.style.display = "block"; // muncul setelah pembeli membuka WhatsApp
    });

    hapus.addEventListener("click", function () {
      // Buang hanya produk milik toko ini
      keranjang = keranjang.filter(function (c) {
        const p = cariProduk(c.id);
        return !(p && tokoDari(p).wa === g.wa);
      });
      simpanDanTampilkan();
      kotak.replaceChildren(document.createTextNode("✓ Pesanan untuk " + g.nama + " selesai."));
      sisa -= 1;
      if (sisa === 0) {
        setTimeout(tutupFormCheckout, 800);
      }
    });

    kotak.append(tautan, hapus);
    langkahKirim.appendChild(kotak);
  });

  const kembali = document.createElement("button");
  kembali.type = "button";
  kembali.textContent = "← Kembali ke form";
  kembali.style.cssText = "margin-top:16px;padding:8px 12px;border-radius:8px;border:1px solid #ccc;background:#fff;cursor:pointer";
  kembali.addEventListener("click", function () {
    tampilkanForm();
    isiRingkasan();
  });
  langkahKirim.appendChild(kembali);

  modalCheckout.scrollTop = 0;
}
