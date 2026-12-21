// ===================================================
// INGON INGON - laporan.js (Fase 23)
// Tombol "Laporkan produk" di popup detail.
// Dimuat SETELAH auth.js dan supabase-data.js (lihat urutan di index.html).
// Syarat database: supabase-laporan.sql sudah dijalankan.
// Keamanan sebenarnya ada di database; file ini hanya tampilan.
// ===================================================
(function () {
  const isiDetail = document.getElementById("isi-detail");
  if (!isiDetail || typeof SUPABASE_URL === "undefined" || !window.IngonAuth) return;

  const ALASAN = [
    ["satwa_dilindungi", "Diduga satwa dilindungi"],
    ["penipuan", "Diduga penipuan"],
    ["foto_tidak_sesuai", "Foto tidak sesuai produk"],
    ["harga_tidak_wajar", "Harga tidak wajar"],
    ["lainnya", "Alasan lain"]
  ];
  const TERLARANG = /[<>"'`]/;

  // ===== TAMPILAN (dibuat sekali, disembunyikan dulu) =====
  const gaya = document.createElement("style");
  gaya.textContent = [
    ".lapor-latar{position:fixed;inset:0;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;z-index:9000;padding:16px}",
    ".lapor-latar.tampil{display:flex}",
    ".lapor-kotak{background:#fff;border-radius:14px;padding:22px;width:100%;max-width:420px;max-height:90vh;overflow:auto}",
    ".lapor-kotak h3{color:#c75f00;margin-bottom:6px}",
    ".lapor-kotak label{display:block;font-weight:700;margin:12px 0 5px}",
    ".lapor-kotak select,.lapor-kotak textarea{width:100%;padding:10px 12px;border:2px solid #ffc27a;border-radius:10px;font:inherit;font-size:15px}",
    ".lapor-kotak textarea{min-height:80px;resize:vertical}",
    ".lapor-aksi{display:flex;gap:8px;margin-top:14px}",
    ".lapor-aksi button{flex:1;padding:11px;border:none;border-radius:10px;font:inherit;font-weight:700;cursor:pointer}",
    ".lapor-kirim{background:#d9534f;color:#fff}",
    ".lapor-batal{background:#eee;color:#333}",
    ".lapor-kirim:disabled{opacity:.6;cursor:not-allowed}",
    ".lapor-pesan{margin-top:10px;font-size:14px;min-height:18px}",
    ".lapor-pesan.salah{color:#b71c1c}.lapor-pesan.baik{color:#1b5e20}",
    ".btn-lapor{background:none;border:none;color:#888;font:inherit;font-size:13px;text-decoration:underline;cursor:pointer;margin-top:12px;padding:0}",
    ".btn-lapor:hover{color:#d9534f}"
  ].join("");
  document.head.appendChild(gaya);

  function h(tag, atribut) {
    const e = document.createElement(tag);
    Object.keys(atribut || {}).forEach(function (k) {
      if (k === "teks") e.textContent = atribut[k];
      else if (k === "class") e.className = atribut[k];
      else e.setAttribute(k, atribut[k]);
    });
    for (let i = 2; i < arguments.length; i++) if (arguments[i]) e.appendChild(arguments[i]);
    return e;
  }

  const pilih = h("select", { id: "lapor-alasan" });
  ALASAN.forEach(function (a) { pilih.appendChild(h("option", { value: a[0], teks: a[1] })); });
  const ket = h("textarea", { id: "lapor-ket", maxlength: "300", placeholder: "Contoh: hewan ini tampak seperti kukang" });
  const judulProduk = h("p", { class: "pj-kecil", style: "color:#666;font-size:14px" });
  const pesan = h("div", { class: "lapor-pesan", role: "status", "aria-live": "polite" });
  const kirim = h("button", { type: "button", class: "lapor-kirim", teks: "Kirim Laporan" });
  const batal = h("button", { type: "button", class: "lapor-batal", teks: "Batal" });
  const latar = h("div", { class: "lapor-latar", role: "dialog", "aria-modal": "true", "aria-label": "Laporkan produk" },
    h("div", { class: "lapor-kotak" },
      h("h3", { teks: "Laporkan Produk" }),
      judulProduk,
      h("label", { for: "lapor-alasan", teks: "Alasan" }), pilih,
      h("label", { for: "lapor-ket", teks: "Keterangan (boleh dikosongkan)" }), ket,
      pesan,
      h("div", { class: "lapor-aksi" }, kirim, batal)
    )
  );
  document.body.appendChild(latar);

  let produkId = null;

  function tulis(teks, jenis) {
    pesan.textContent = teks || "";
    pesan.className = "lapor-pesan " + (jenis || "");
  }
  function tutup() { latar.classList.remove("tampil"); }
  function bukaForm(id, nama) {
    produkId = id;
    judulProduk.textContent = "Produk: " + nama;
    pilih.value = "satwa_dilindungi";
    ket.value = "";
    kirim.disabled = false;
    tulis("");
    latar.classList.add("tampil");
    pilih.focus();
  }

  batal.addEventListener("click", tutup);
  latar.addEventListener("click", function (e) { if (e.target === latar) tutup(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") tutup(); });

  // ===== MENGIRIM LAPORAN =====
  async function kirimLaporan() {
    const pengguna = window.IngonAuth.pengguna();
    if (!pengguna) { tutup(); window.IngonAuth.masuk(); return; }

    const keterangan = ket.value.trim();
    if (keterangan && keterangan.length < 3) return tulis("Keterangan terlalu pendek (minimal 3 huruf) atau kosongkan saja.", "salah");
    if (TERLARANG.test(keterangan)) return tulis("Keterangan tidak boleh memuat tanda < > \" ' `.", "salah");

    kirim.disabled = true;
    tulis("Mengirim...", "");
    try {
      const token = await window.IngonAuth.token();
      if (!token) { tutup(); window.IngonAuth.masuk(); return; }
      const res = await fetch(SUPABASE_URL + "/rest/v1/laporan", {
        method: "POST",
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({
          produk_id: produkId,
          pelapor_id: pengguna.id,
          alasan: pilih.value,
          keterangan: keterangan || null
        })
      });
      if (res.ok) {
        tulis("Terima kasih! Laporan Anda sudah diterima dan akan diperiksa admin.", "baik");
        setTimeout(tutup, 2200);
        return;
      }
      let data = null;
      try { data = await res.json(); } catch (e) {}
      kirim.disabled = false;
      if (data && data.code === "23505") return tulis("Anda sudah pernah melaporkan produk ini. Terima kasih.", "salah");
      if (data && data.code === "P0001" && data.message) return tulis(data.message + ".", "salah");
      if (data && data.code === "23514") return tulis("Isian tidak valid. Periksa keterangan Anda.", "salah");
      if (res.status === 401) return tulis("Sesi berakhir. Silakan masuk lagi.", "salah");
      tulis("Laporan gagal dikirim. Coba lagi nanti.", "salah");
    } catch (e) {
      kirim.disabled = false;
      tulis("Tidak bisa terhubung. Periksa internet Anda.", "salah");
    }
  }
  kirim.addEventListener("click", kirimLaporan);

  // ===== TOMBOL DI POPUP DETAIL =====
  // script.js membuat tombol dengan data-aksi="lapor"; di sini kita menanganinya.
  isiDetail.addEventListener("click", function (e) {
    const t = e.target.closest('[data-aksi="lapor"]');
    if (!t) return;
    const id = Number(t.dataset.id);
    const p = typeof cariProduk === "function" ? cariProduk(id) : null;
    if (!p) return;
    if (!window.IngonAuth.pengguna()) {
      window.IngonAuth.masuk(); // masuk dulu, lalu klik Laporkan lagi
      return;
    }
    bukaForm(id, p.nama);
  });
})();
