// ===================================================
// INGON INGON - ikon-jenis.js (Fase 14)
// Klik ikon hewan = memilih jenis di dropdown, lalu menampilkan produknya.
// Dimuat SETELAH script.js.
// ===================================================

const semuaIkonJenis = document.querySelectorAll(".item-jenis");

// Menandai ikon yang sedang dipilih (sesuai dropdown)
function tandaiIkonAktif() {
  const dipilih = pilihJenis.value;
  semuaIkonJenis.forEach(function (ikon) {
    ikon.classList.toggle("aktif", ikon.dataset.jenis === dipilih);
  });
}

semuaIkonJenis.forEach(function (ikon) {
  ikon.addEventListener("click", function () {
    const jenis = ikon.dataset.jenis;

    // Klik ikon yang sama sekali lagi = batalkan pilihan
    pilihJenis.value = (pilihJenis.value === jenis) ? "Semua" : jenis;

    // Tampilkan semua kategori (hewan, makanan, vitamin, aksesoris) untuk jenis itu,
    // lalu meluncur ke daftar produk
    pilihKategori("Semua", true);
    tandaiIkonAktif();
  });
});

// Jika dropdown diganti manual, ikon ikut menyesuaikan
pilihJenis.addEventListener("change", tandaiIkonAktif);

tandaiIkonAktif();