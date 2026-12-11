// ===================================================
// INGON INGON - lokasi.js (Fase 16)
// Peta, alamat, dan status buka/tutup.
// ===================================================

// ===== 1. PENGATURAN (UBAH SESUAI TOKO ANDA) =====
const ALAMAT_TOKO = "Jl. Raya Kalirungkut No. 37a, Surabaya, Jawa Timur";

// Jam buka tiap hari, format "JJ:MM". Isi null jika libur.
// Urutan: Minggu, Senin, Selasa, Rabu, Kamis, Jumat, Sabtu
const JAM_BUKA = [
  { hari: "Minggu", buka: "09:00", tutup: "15:00" },
  { hari: "Senin",  buka: "08:00", tutup: "20:00" },
  { hari: "Selasa", buka: "08:00", tutup: "20:00" },
  { hari: "Rabu",   buka: "08:00", tutup: "20:00" },
  { hari: "Kamis",  buka: "08:00", tutup: "20:00" },
  { hari: "Jumat",  buka: "08:00", tutup: "20:00" },
  { hari: "Sabtu",  buka: "08:00", tutup: "20:00" }
];
// Contoh libur hari Minggu: { hari: "Minggu", buka: null, tutup: null }

// ===== 2. ALAMAT, PETA, DAN TOMBOL RUTE =====
document.getElementById("teks-alamat").textContent = ALAMAT_TOKO;

document.getElementById("peta").src =
  "https://www.google.com/maps?q=" + encodeURIComponent(ALAMAT_TOKO) + "&output=embed";

document.getElementById("tombol-rute").href =
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(ALAMAT_TOKO);

// ===== 3. WAKTU SEKARANG DI WIB (bukan jam HP pembeli) =====
function waktuWIB() {
  const bagian = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).formatToParts(new Date());

  const ambil = function (jenis) {
    return bagian.find(function (b) { return b.type === jenis; }).value;
  };

  const urutanHari = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  return {
    hari: urutanHari.indexOf(ambil("weekday")),
    menit: Number(ambil("hour")) % 24 * 60 + Number(ambil("minute"))
  };
}

function keMenit(teks) {
  const p = teks.split(":");
  return Number(p[0]) * 60 + Number(p[1]);
}

// ===== 4. TABEL JAM & STATUS =====
function tampilkanJam() {
  const sekarang = waktuWIB();
  const tabel = document.getElementById("tabel-jam");
  const status = document.getElementById("status-buka");

  tabel.innerHTML = JAM_BUKA.map(function (j, i) {
    const jam = j.buka ? j.buka + " - " + j.tutup + " WIB" : "Libur";
    return `<tr class="${i === sekarang.hari ? "hari-ini" : ""}">
              <td>${j.hari}</td><td>${jam}</td>
            </tr>`;
  }).join("");

  const hariIni = JAM_BUKA[sekarang.hari];
  const terbuka = hariIni.buka &&
    sekarang.menit >= keMenit(hariIni.buka) &&
    sekarang.menit < keMenit(hariIni.tutup);

  status.textContent = terbuka
    ? "Buka sekarang (sampai " + hariIni.tutup + " WIB)"
    : "Tutup sekarang";
  status.className = "status-buka " + (terbuka ? "buka" : "tutup");
}

tampilkanJam();
setInterval(tampilkanJam, 60000); // perbarui tiap menit