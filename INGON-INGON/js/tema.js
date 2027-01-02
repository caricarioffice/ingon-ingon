// ===================================================
// INGON INGON - tema.js
// Pencarian di header (tersambung ke kolom cari di bagian Produk)
// dan tombol Akun di menu bawah HP.
// Dimuat PALING AKHIR di index.html.
// ===================================================
(function () {
  const form = document.getElementById("cari-header");
  const kolomHeader = document.getElementById("cari-header-input");
  const kolomProduk = document.getElementById("kolom-cari");

  if (form && kolomHeader && kolomProduk) {
    // Ketik di header -> kolom cari produk ikut terisi dan daftar langsung tersaring
    kolomHeader.addEventListener("input", function () {
      kolomProduk.value = kolomHeader.value;
      kolomProduk.dispatchEvent(new Event("input", { bubbles: true }));
    });

    // Tekan Enter atau tombol cari -> gulir ke daftar produk
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      const bagianProduk = document.getElementById("produk");
      if (bagianProduk) bagianProduk.scrollIntoView({ behavior: "smooth", block: "start" });
      kolomHeader.blur();
    });

    // Kalau kolom di bagian Produk diubah, kolom header mengikuti
    kolomProduk.addEventListener("input", function () {
      if (kolomHeader.value !== kolomProduk.value) kolomHeader.value = kolomProduk.value;
    });
  }

  // Tombol Akun di menu bawah = sama seperti tombol Masuk / Akun di header
  const menuAkun = document.getElementById("menu-akun");
  if (menuAkun) {
    menuAkun.addEventListener("click", function () {
      if (window.IngonAuth && typeof window.IngonAuth.masuk === "function") {
        window.IngonAuth.masuk();
      } else {
        const t = document.getElementById("tombol-akun");
        if (t) t.click();
      }
    });
  }
})();
