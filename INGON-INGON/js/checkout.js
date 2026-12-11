// ===================================================
// INGON INGON - checkout.js (Fase 10)
// File ini dipakai bersama script.js, jadi harus dimuat SETELAH script.js
// ===================================================

// ===== 1. MENGAMBIL ELEMEN =====
const modalCheckout = document.getElementById("modal-checkout");
const tutupCheckout = document.getElementById("tutup-checkout");
const ringkasanCheckout = document.getElementById("ringkasan-checkout");
const formCheckout = document.getElementById("form-checkout");
const kotakAlamat = document.getElementById("kotak-alamat");
const inputAlamat = document.getElementById("input-alamat");

// ===== 2. GANTI PERILAKU TOMBOL "PESAN" DI KERANJANG =====
// Tombol lama langsung membuka WhatsApp. Kita buat salinan tombolnya
// (tanpa perilaku lama), lalu pasang perilaku baru: membuka form.
const tombolLama = document.getElementById("tombol-pesan");
const tombolBaru = tombolLama.cloneNode(true);
tombolLama.replaceWith(tombolBaru);
tombolBaru.textContent = "Lanjut ke Pemesanan";
tombolBaru.addEventListener("click", bukaCheckout);

// ===== 3. MEMBUKA FORM =====
function bukaCheckout() {
  if (keranjang.length === 0) {
    alert("Keranjang masih kosong. Pilih produk dulu ya 🐾");
    return;
  }

  // Pastikan jumlah tidak melebihi stok
  for (const c of keranjang) {
    const d = detailProduk[c.id];
    const p = cariProduk(c.id);
    if (d && c.jumlah > d.stok) {
      alert("Stok " + p.nama + " hanya " + d.stok + ". Kurangi jumlahnya di keranjang ya.");
      return;
    }
  }

  tutupPanel(); // tutup panel keranjang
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

tutupCheckout.addEventListener("click", tutupFormCheckout);

modalCheckout.addEventListener("click", function (e) {
  if (e.target === modalCheckout) tutupFormCheckout();
});

// ===== 4. RINGKASAN PESANAN =====
function isiRingkasan() {
  let total = 0;
  let html = "";

  keranjang.forEach(function (c) {
    const p = cariProduk(c.id);
    const subtotal = p.harga * c.jumlah;
    total += subtotal;
    html += `
      <div class="baris">
        <span>${p.nama} x${c.jumlah}</span>
        <span>${formatRupiah(subtotal)}</span>
      </div>
    `;
  });

  html += `
    <div class="baris baris-total">
      <span>Total barang</span>
      <span>${formatRupiah(total)}</span>
    </div>
  `;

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
  const tersimpan = JSON.parse(localStorage.getItem("data-pembeli-ingon")) || {};
  formCheckout.elements["nama"].value = tersimpan.nama || "";
  formCheckout.elements["hp"].value = tersimpan.hp || "";
  formCheckout.elements["alamat"].value = tersimpan.alamat || "";
}

// ===== 7. KIRIM PESANAN =====
formCheckout.addEventListener("submit", function (e) {
  e.preventDefault(); // cegah halaman refresh

  const nama = formCheckout.elements["nama"].value.trim();
  const hp = formCheckout.elements["hp"].value.trim();
  const pengiriman = formCheckout.elements["pengiriman"].value;
  const alamat = formCheckout.elements["alamat"].value.trim();
  const pembayaran = formCheckout.elements["pembayaran"].value;
  const catatan = formCheckout.elements["catatan"].value.trim();

  // Validasi sederhana
  const angkaHp = hp.replace(/\D/g, ""); // buang semua selain angka
  if (angkaHp.length < 9 || angkaHp.length > 15) {
    alert("Nomor WhatsApp belum benar. Contoh: 081234567890");
    return;
  }
  if (pengiriman === "Antar ke alamat" && alamat.length < 10) {
    alert("Mohon isi alamat lengkap untuk pengiriman.");
    return;
  }

  // Simpan data pembeli untuk pesanan berikutnya
  localStorage.setItem("data-pembeli-ingon", JSON.stringify({
    nama: nama,
    hp: hp,
    alamat: alamat
  }));

  // Susun pesan
  let pesan = "*PESANAN BARU - INGON INGON*\n\n";
  pesan += "*Daftar Pesanan*\n";

  let total = 0;
  keranjang.forEach(function (c, urutan) {
    const p = cariProduk(c.id);
    const subtotal = p.harga * c.jumlah;
    total += subtotal;
    pesan += `${urutan + 1}. ${p.nama} x${c.jumlah} = ${formatRupiah(subtotal)}\n`;
  });

  pesan += `\n*Total barang: ${formatRupiah(total)}*\n`;
  pesan += "(belum termasuk ongkos kirim)\n\n";

  pesan += "*Data Pembeli*\n";
  pesan += `Nama: ${nama}\n`;
  pesan += `No. WhatsApp: ${hp}\n`;
  pesan += `Pengiriman: ${pengiriman}\n`;
  if (pengiriman === "Antar ke alamat") {
    pesan += `Alamat: ${alamat}\n`;
  }
  pesan += `Pembayaran: ${pembayaran}\n`;
  if (catatan) {
    pesan += `Catatan: ${catatan}\n`;
  }
  pesan += "\nMohon konfirmasi ketersediaan dan total pembayaran. Terima kasih!";

  const link = `https://wa.me/${NOMOR_WA}?text=${encodeURIComponent(pesan)}`;
  window.open(link, "_blank");

  // Tawarkan mengosongkan keranjang (aman jika WhatsApp gagal terbuka)
  setTimeout(function () {
    if (confirm("Pesanan sudah terkirim lewat WhatsApp?\nKlik OK untuk mengosongkan keranjang.")) {
      keranjang = [];
      simpanDanTampilkan();
      tutupFormCheckout();
    }
  }, 600);
});