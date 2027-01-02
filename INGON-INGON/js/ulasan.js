// ===================================================
// INGON INGON - ulasan.js (Fase 23C)
// Bintang di kartu produk + daftar ulasan dan formulir di popup detail.
// Dimuat SETELAH script.js, supabase-data.js dan auth.js.
// Syarat database: supabase-ulasan.sql sudah dijalankan.
// Keamanan sebenarnya ada di database; file ini hanya tampilan.
// Semua teks dari pengguna dipasang dengan textContent (aman dari XSS).
// ===================================================
(function () {
  if (typeof SUPABASE_URL === "undefined" || !window.IngonAuth || typeof ringkasanUlasan === "undefined") return;

  const TERLARANG = /[<>"'`]/;

  const gaya = document.createElement("style");
  gaya.textContent = [
    ".ulasan-kotak{margin-top:26px;border-top:1px solid #eee;padding-top:18px}",
    ".ulasan-kotak h3{color:#1557a8;margin-bottom:8px}",
    ".ulasan-item{padding:10px 0;border-bottom:1px solid #f1f1f1}",
    ".ulasan-item .u-atas{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}",
    ".ulasan-item .u-bintang{color:#f5a623;letter-spacing:1px}",
    ".ulasan-item .u-nama{font-weight:700}",
    ".ulasan-item .u-tanggal{font-size:12px;color:#999}",
    ".ulasan-item .u-isi{margin-top:3px;overflow-wrap:anywhere;white-space:pre-wrap}",
    ".ulasan-form{margin-top:14px;background:#f4f8fe;border:1px solid #dcebfc;border-radius:12px;padding:14px}",
    ".ulasan-form .u-pilih{display:flex;gap:2px;margin-bottom:8px}",
    ".ulasan-form .u-pilih button{background:none;border:none;font-size:30px;line-height:1;color:#ccc;cursor:pointer;padding:0 2px}",
    ".ulasan-form .u-pilih button.nyala{color:#f5a623}",
    ".ulasan-form textarea{width:100%;min-height:70px;padding:10px 12px;border:2px solid #a9cbf3;border-radius:10px;font:inherit;font-size:15px;resize:vertical}",
    ".ulasan-form .u-aksi{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}",
    ".ulasan-form .u-aksi button,.ulasan-masuk{padding:10px 16px;border:none;border-radius:10px;font:inherit;font-weight:700;cursor:pointer}",
    ".u-kirim{background:#1f7ae0;color:#fff}.u-hapus{background:#eee;color:#b71c1c}",
    ".ulasan-masuk{background:#1f7ae0;color:#fff;margin-top:12px}",
    ".ulasan-form button:disabled{opacity:.6;cursor:not-allowed}",
    ".u-pesan{margin-top:8px;font-size:14px;min-height:18px}.u-pesan.salah{color:#b71c1c}.u-pesan.baik{color:#1b5e20}"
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
  const bintangTeks = function (n) { return "★".repeat(n) + "☆".repeat(5 - n); };

  // ----- bicara dengan Supabase (token pengguna bila sudah masuk) -----
  async function panggil(path, metode, isi, perluMasuk) {
    let token = null;
    if (window.IngonAuth.pengguna()) token = await window.IngonAuth.token();
    if (perluMasuk && !token) throw new Error("Silakan masuk dulu.");
    const header = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
    header.Authorization = "Bearer " + (token || SUPABASE_KEY);
    if (metode !== "GET") header.Prefer = "return=minimal";
    let res;
    try {
      res = await fetch(SUPABASE_URL + path, { method: metode, headers: header, body: isi !== undefined ? JSON.stringify(isi) : undefined });
    } catch (e) {
      throw new Error("Tidak bisa terhubung. Periksa internet Anda.");
    }
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      if (data && data.code === "23505") throw new Error("Anda sudah mengulas produk ini.");
      if (data && data.code === "P0001" && data.message) throw new Error(data.message + ".");
      if (data && data.code === "23514") throw new Error("Isian tidak valid. Periksa komentar Anda.");
      if (res.status === 401) throw new Error("Sesi berakhir. Silakan masuk lagi.");
      throw new Error("Gagal. Coba lagi nanti.");
    }
    return data;
  }

  // ===== 1. BINTANG DI KARTU PRODUK =====
  async function muatRingkasan() {
    try {
      const baris = await panggil("/rest/v1/rpc/ringkasan_ulasan", "POST", {});
      if (!Array.isArray(baris)) return;
      const peta = {};
      baris.forEach(function (r) { peta[r.produk_id] = { rata: Number(r.rata), jumlah: Number(r.jumlah) }; });
      Object.keys(ringkasanUlasan).forEach(function (k) { delete ringkasanUlasan[k]; });
      Object.assign(ringkasanUlasan, peta);
      tampilkanProduk();
      tampilkanTerlaris();
    } catch (e) {
      // SQL ulasan belum dijalankan atau jaringan bermasalah: kartu tampil tanpa bintang
    }
  }
  muatRingkasan();

  // ===== 2. ULASAN DI POPUP DETAIL =====
  async function isiUlasan(id) {
    const wadah = document.getElementById("ulasan-wadah");
    if (!wadah || Number(wadah.dataset.id) !== id) return;
    wadah.replaceChildren(h("div", { class: "ulasan-kotak" }, h("h3", { teks: "Ulasan Pembeli" }), h("p", { teks: "Memuat..." })));

    let daftar = [], saya = null;
    try {
      daftar = await panggil("/rest/v1/rpc/daftar_ulasan", "POST", { p_produk: id });
      if (window.IngonAuth.pengguna()) {
        const milik = await panggil("/rest/v1/ulasan?select=id,bintang,komentar&produk_id=eq." + id, "GET");
        saya = Array.isArray(milik) && milik[0] ? milik[0] : null;
      }
    } catch (e) {
      if (document.getElementById("ulasan-wadah") === wadah) wadah.replaceChildren(); // fitur belum aktif: sembunyikan
      return;
    }
    if (document.getElementById("ulasan-wadah") !== wadah || Number(wadah.dataset.id) !== id) return;

    const jumlah = daftar.length;
    const rata = jumlah ? Math.round(daftar.reduce(function (a, u) { return a + u.bintang; }, 0) / jumlah * 10) / 10 : 0;
    const kotak = h("div", { class: "ulasan-kotak" },
      h("h3", { teks: jumlah ? "Ulasan Pembeli ★ " + rata + " (" + jumlah + ")" : "Ulasan Pembeli" }));

    if (!jumlah) kotak.appendChild(h("p", { class: "pj-kecil", style: "color:#888", teks: "Belum ada ulasan. Jadilah yang pertama!" }));
    daftar.forEach(function (u) {
      kotak.appendChild(h("div", { class: "ulasan-item" },
        h("div", { class: "u-atas" },
          h("span", { class: "u-bintang", teks: bintangTeks(u.bintang) }),
          h("span", { class: "u-nama", teks: u.nama + (u.milik_saya ? " (Anda)" : "") }),
          h("span", { class: "u-tanggal", teks: new Date(u.dibuat).toLocaleDateString("id-ID") })),
        u.komentar ? h("div", { class: "u-isi", teks: u.komentar }) : null));
    });

    kotak.appendChild(formUlasan(id, saya));
    wadah.replaceChildren(kotak);
  }

  function formUlasan(id, saya) {
    if (!window.IngonAuth.pengguna()) {
      const b = h("button", { type: "button", class: "ulasan-masuk", teks: "Masuk untuk menulis ulasan" });
      b.addEventListener("click", function () { window.IngonAuth.masuk(); });
      return b;
    }
    let bintang = saya ? saya.bintang : 0;
    const pilih = h("div", { class: "u-pilih", role: "radiogroup", "aria-label": "Beri bintang" });
    const tombolBintang = [];
    function warna() { tombolBintang.forEach(function (b, i) { b.className = i < bintang ? "nyala" : ""; b.textContent = i < bintang ? "★" : "☆"; }); }
    for (let i = 1; i <= 5; i++) {
      const b = h("button", { type: "button", "aria-label": i + " bintang" });
      b.addEventListener("click", function () { bintang = i; warna(); });
      tombolBintang.push(b); pilih.appendChild(b);
    }
    warna();
    const komentar = h("textarea", { maxlength: "300", placeholder: "Ceritakan pengalaman Anda (boleh dikosongkan)", "aria-label": "Komentar" });
    komentar.value = saya && saya.komentar ? saya.komentar : "";
    const pesan = h("div", { class: "u-pesan", role: "status", "aria-live": "polite" });
    const kirim = h("button", { type: "button", class: "u-kirim", teks: saya ? "Perbarui Ulasan" : "Kirim Ulasan" });
    const aksi = h("div", { class: "u-aksi" }, kirim);
    function tulis(t, j) { pesan.textContent = t || ""; pesan.className = "u-pesan " + (j || ""); }

    kirim.addEventListener("click", async function () {
      const k = komentar.value.trim();
      if (!bintang) return tulis("Pilih jumlah bintang dulu.", "salah");
      if (k && k.length < 3) return tulis("Komentar terlalu pendek (minimal 3 huruf) atau kosongkan saja.", "salah");
      if (TERLARANG.test(k)) return tulis("Komentar tidak boleh memuat tanda < > \" ' `.", "salah");
      kirim.disabled = true; tulis("Mengirim...", "");
      try {
        const uid = window.IngonAuth.pengguna().id;
        if (saya) {
          await panggil("/rest/v1/ulasan?id=eq." + encodeURIComponent(saya.id), "PATCH", { bintang: bintang, komentar: k || null }, true);
        } else {
          await panggil("/rest/v1/ulasan", "POST", { produk_id: id, penulis_id: uid, bintang: bintang, komentar: k || null }, true);
        }
        muatRingkasan();
        isiUlasan(id);
      } catch (e) {
        kirim.disabled = false; tulis(e.message, "salah");
      }
    });

    if (saya) {
      const hapus = h("button", { type: "button", class: "u-hapus", teks: "Hapus Ulasan" });
      hapus.addEventListener("click", async function () {
        if (!window.confirm("Hapus ulasan Anda untuk produk ini?")) return;
        hapus.disabled = true;
        try {
          await panggil("/rest/v1/ulasan?id=eq." + encodeURIComponent(saya.id), "DELETE", undefined, true);
          muatRingkasan();
          isiUlasan(id);
        } catch (e) { hapus.disabled = false; tulis(e.message, "salah"); }
      });
      aksi.appendChild(hapus);
    }
    return h("div", { class: "ulasan-form" },
      h("strong", { teks: saya ? "Ulasan Anda" : "Tulis ulasan" }), pilih, komentar, aksi, pesan);
  }

  document.addEventListener("ingon-detail-dibuka", function (e) { isiUlasan(e.detail.id); });
  // Setelah masuk/keluar, formulir di popup yang sedang terbuka ikut menyesuaikan
  document.addEventListener("ingon-auth-berubah", function () {
    const w = document.getElementById("ulasan-wadah");
    if (w && document.getElementById("modal-detail").classList.contains("tampil")) isiUlasan(Number(w.dataset.id));
  });
})();
