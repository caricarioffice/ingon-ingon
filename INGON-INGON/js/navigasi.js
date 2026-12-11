// ===================================================
// INGON INGON - navigasi.js
// Membuat tombol "kembali" di HP menutup popup,
// bukan keluar dari website.
// Dimuat SETELAH script.js dan checkout.js.
// ===================================================

(function () {
  // Daftar "lapisan" yang bisa terbuka di atas halaman
  const lapisan = [
    { el: modalDetail, kelas: "tampil", tutup: tutupPopupDetail },
    { el: panelKeranjang, kelas: "buka", tutup: tutupPanel },
    { el: modalCheckout, kelas: "tampil", tutup: tutupFormCheckout }
  ];

  let tumpukan = [];  // lapisan yang sedang terbuka, urut dari bawah ke atas
  let abaikan = 0;    // penanda: abaikan satu kejadian "kembali" buatan sendiri

  function sedangTerbuka(l) {
    return l.el.classList.contains(l.kelas);
  }

  // Menyamakan catatan riwayat browser dengan lapisan yang benar-benar terbuka
  function sinkronkan() {
    const sekarang = lapisan.filter(sedangTerbuka);
    const tertutup = tumpukan.filter(function (l) { return !sekarang.includes(l); });
    const baru = sekarang.filter(function (l) { return !tumpukan.includes(l); });

    tumpukan = tumpukan.filter(function (l) { return sekarang.includes(l); }).concat(baru);

    const selisih = baru.length - tertutup.length;

    if (selisih > 0) {
      // Ada popup baru terbuka: catat satu langkah di riwayat
      for (let i = 0; i < selisih; i++) {
        history.pushState({ ingon: true }, "");
      }
    } else if (selisih < 0) {
      // Popup ditutup lewat tombol ✕ / area gelap / Esc: hapus catatannya
      abaikan = 1;
      history.go(selisih);
    }
    // selisih = 0 (misalnya keranjang -> form pemesanan): riwayat tidak berubah
  }

  // Pantau perubahan class pada tiap popup
  const pengamat = new MutationObserver(sinkronkan);
  lapisan.forEach(function (l) {
    pengamat.observe(l.el, { attributes: true, attributeFilter: ["class"] });
  });

  // Saat tombol "kembali" ditekan
  window.addEventListener("popstate", function () {
    if (abaikan > 0) {
      abaikan = 0;
      return;
    }
    if (tumpukan.length === 0) return;

    const atas = tumpukan.pop(); // tutup lapisan paling atas saja
    atas.tutup();
  });
})();

