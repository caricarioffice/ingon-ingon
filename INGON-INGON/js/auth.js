// ===================================================
// INGON INGON - auth.js (Fase 19)
// Tombol Masuk / Daftar / Keluar memakai Supabase Auth.
// Dimuat SETELAH supabase-data.js (memakai SUPABASE_URL & SUPABASE_KEY dari sana).
// Hanya memakai kunci publishable. Password tidak pernah disimpan di website.
// ===================================================
(function () {
  if (typeof SUPABASE_URL === "undefined" || typeof SUPABASE_KEY === "undefined") {
    console.warn("auth.js: supabase-data.js belum dimuat. Login dimatikan.");
    return;
  }

  const KUNCI_SESI = "ingon_sesi";
  const NAMA_PERAN = { pembeli: "Pembeli", penjual: "Penjual", admin: "Admin" };

  let sesi = null;    // { access_token, refresh_token, expires_at, user }
  let profil = null;  // { nama, peran }

  // ===== 1. PENYIMPANAN SESI DI BROWSER =====
  function bacaSesi() {
    try {
      const s = JSON.parse(localStorage.getItem(KUNCI_SESI));
      return s && s.access_token && s.refresh_token ? s : null;
    } catch (e) {
      return null;
    }
  }
  function simpanSesi(data) {
    sesi = {
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      expires_at: data.expires_at || Math.floor(Date.now() / 1000) + (data.expires_in || 3600),
      user: data.user
    };
    try { localStorage.setItem(KUNCI_SESI, JSON.stringify(sesi)); } catch (e) {}
  }
  function hapusSesi() {
    sesi = null;
    profil = null;
    try { localStorage.removeItem(KUNCI_SESI); } catch (e) {}
  }

  // ===== 2. BICARA DENGAN SUPABASE =====
  async function panggil(path, metode, isi, token) {
    const headers = { apikey: SUPABASE_KEY, "Content-Type": "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    const res = await fetch(SUPABASE_URL + path, {
      method: metode,
      headers: headers,
      body: isi ? JSON.stringify(isi) : undefined
    });
    let data = null;
    try { data = await res.json(); } catch (e) {}
    return { ok: res.ok, status: res.status, data: data };
  }

  function pesanError(r) {
    const kode = (r.data && (r.data.error_code || r.data.code)) || "";
    const peta = {
      invalid_credentials: "Email atau password salah.",
      user_already_exists: "Email ini sudah terdaftar. Silakan masuk.",
      email_exists: "Email ini sudah terdaftar. Silakan masuk.",
      weak_password: "Password terlalu lemah. Gunakan minimal 8 karakter.",
      validation_failed: "Email atau password tidak valid.",
      email_address_invalid: "Alamat email tidak valid.",
      signup_disabled: "Pendaftaran sedang ditutup.",
      over_request_rate_limit: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
      over_email_send_rate_limit: "Terlalu banyak email terkirim. Coba lagi nanti.",
      email_not_confirmed: "Email Anda belum dikonfirmasi. Cek kotak masuk email."
    };
    if (peta[kode]) return peta[kode];
    if (r.status === 429) return "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.";
    if (r.status === 0 || r.status >= 500) return "Server sedang bermasalah. Coba lagi nanti.";
    return "Terjadi kesalahan. Periksa data Anda lalu coba lagi.";
  }

  async function ambilProfil() {
    if (!sesi) { profil = null; return; }
    try {
      const r = await panggil(
        "/rest/v1/profil?select=nama,peran&id=eq." + encodeURIComponent(sesi.user.id),
        "GET", null, sesi.access_token
      );
      profil = r.ok && r.data && r.data[0] ? r.data[0] : { nama: null, peran: "pembeli" };
    } catch (e) {
      profil = { nama: null, peran: "pembeli" };
    }
  }

  // Memperbarui token yang hampir habis. Mengembalikan token yang masih berlaku (atau null).
  async function tokenSekarang() {
    if (!sesi) return null;
    const sekarang = Math.floor(Date.now() / 1000);
    if (sesi.expires_at - 60 > sekarang) return sesi.access_token;
    try {
      const r = await panggil("/auth/v1/token?grant_type=refresh_token", "POST",
        { refresh_token: sesi.refresh_token });
      if (r.ok && r.data && r.data.access_token) {
        simpanSesi(r.data);
        return sesi.access_token;
      }
      if (r.status >= 400 && r.status < 500) { hapusSesi(); beritahu(); }
    } catch (e) { /* gagal jaringan: biarkan sesi, coba lagi nanti */ }
    return null;
  }

  async function daftar(nama, email, password) {
    const r = await panggil("/auth/v1/signup", "POST",
      { email: email, password: password, data: { nama: nama } });
    if (!r.ok) return { ok: false, pesan: pesanError(r) };
    if (r.data && r.data.access_token) {
      simpanSesi(r.data);
      await ambilProfil();
      return { ok: true };
    }
    // Konfirmasi email menyala: akun dibuat tapi belum bisa masuk
    return { ok: true, perluKonfirmasi: true };
  }

  async function masuk(email, password) {
    const r = await panggil("/auth/v1/token?grant_type=password", "POST",
      { email: email, password: password });
    if (!r.ok || !r.data || !r.data.access_token) return { ok: false, pesan: pesanError(r) };
    simpanSesi(r.data);
    await ambilProfil();
    return { ok: true };
  }

  async function keluar() {
    // Keluar dulu di browser (langsung terasa), baru beri tahu server.
    const token = sesi ? sesi.access_token : null;
    hapusSesi();
    beritahu();
    if (token) {
      try { await panggil("/auth/v1/logout", "POST", null, token); } catch (e) {}
    }
  }

  function beritahu() {
    tampilkanTombol();
    document.dispatchEvent(new CustomEvent("ingon-auth-berubah"));
  }

  // ===== 3. TAMPILAN =====
  const gaya = document.createElement("style");
  gaya.textContent = [
    ".btn-akun{background:#fff;color:#c2600a;border:none;border-radius:999px;padding:10px 16px;font:inherit;font-weight:700;cursor:pointer;margin-right:8px}",
    ".btn-akun:hover{background:#fff3e6}",
    ".akun-latar{position:fixed;inset:0;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;z-index:10000;padding:16px}",
    ".akun-latar.buka{display:flex}",
    ".akun-kotak{background:#fff;color:#333;border-radius:16px;width:100%;max-width:380px;padding:24px;box-shadow:0 10px 40px rgba(0,0,0,.3);position:relative;max-height:92vh;overflow:auto}",
    ".akun-tutup{position:absolute;top:10px;right:14px;background:none;border:none;font-size:26px;cursor:pointer;color:#888}",
    ".akun-tab{display:flex;gap:8px;margin-bottom:18px}",
    ".akun-tab button{flex:1;padding:10px;border:none;border-bottom:3px solid #eee;background:none;font:inherit;font-weight:700;color:#888;cursor:pointer}",
    ".akun-tab button.aktif{color:#c2600a;border-bottom-color:#ff8c1a}",
    ".akun-kotak label{display:block;font-weight:600;margin:12px 0 4px;font-size:14px}",
    ".akun-kotak input{width:100%;padding:11px 12px;border:1px solid #ccc;border-radius:10px;font:inherit;box-sizing:border-box}",
    ".akun-kotak input:focus{outline:2px solid #ff8c1a;border-color:#ff8c1a}",
    ".akun-kirim{width:100%;margin-top:18px;padding:12px;border:none;border-radius:10px;background:#ff8c1a;color:#fff;font:inherit;font-weight:700;cursor:pointer}",
    ".akun-kirim:disabled{opacity:.6;cursor:wait}",
    ".akun-pesan{margin-top:12px;font-size:14px;min-height:18px}",
    ".akun-pesan.salah{color:#c62828}",
    ".akun-pesan.baik{color:#2e7d32}",
    ".akun-info{line-height:1.7;margin:8px 0}",
    ".akun-keluar{background:#fff;color:#c62828;border:2px solid #c62828}",
    "@media(max-width:600px){.btn-akun .nama-akun{display:none}.btn-akun{padding:10px 12px}}"
  ].join("\n");
  document.head.appendChild(gaya);

  const tombol = document.createElement("button");
  tombol.type = "button";
  tombol.className = "btn-akun";
  tombol.id = "tombol-akun";

  const latar = document.createElement("div");
  latar.className = "akun-latar";
  latar.id = "akun-latar";
  latar.innerHTML =
    '<div class="akun-kotak" role="dialog" aria-modal="true" aria-label="Akun">' +
      '<button type="button" class="akun-tutup" aria-label="Tutup">&times;</button>' +
      '<div id="akun-isi"></div>' +
    '</div>';

  const nav = document.querySelector("header nav");
  const tombolKeranjang = document.getElementById("tombol-keranjang");
  if (nav) {
    nav.insertBefore(tombol, tombolKeranjang && tombolKeranjang.parentNode === nav ? tombolKeranjang : null);
  } else {
    console.warn("auth.js: <nav> tidak ditemukan, tombol Masuk tidak ditampilkan.");
  }
  document.body.appendChild(latar);

  const isi = latar.querySelector("#akun-isi");

  function namaTampil() {
    if (profil && profil.nama) return profil.nama;
    if (sesi && sesi.user && sesi.user.email) return sesi.user.email.split("@")[0];
    return "Akun";
  }

  function tampilkanTombol() {
    tombol.textContent = "";
    const ikon = document.createTextNode("👤 ");
    const teks = document.createElement("span");
    teks.className = "nama-akun";
    teks.textContent = sesi ? namaTampil() : "Masuk";
    tombol.appendChild(ikon);
    tombol.appendChild(teks);
  }

  function buka(tampilan) {
    if (sesi) tampilanAkun(); else tampilanForm(tampilan || "masuk");
    latar.classList.add("buka");
  }
  function tutup() { latar.classList.remove("buka"); }

  function tampilanForm(mode) {
    const daftarMode = mode === "daftar";
    isi.innerHTML =
      '<div class="akun-tab">' +
        '<button type="button" data-mode="masuk" class="' + (daftarMode ? "" : "aktif") + '">Masuk</button>' +
        '<button type="button" data-mode="daftar" class="' + (daftarMode ? "aktif" : "") + '">Daftar</button>' +
      '</div>' +
      '<form id="akun-form" novalidate>' +
        (daftarMode ? '<label for="akun-nama">Nama</label><input id="akun-nama" type="text" autocomplete="name" maxlength="60">' : "") +
        '<label for="akun-email">Email</label><input id="akun-email" type="email" autocomplete="email" inputmode="email">' +
        '<label for="akun-sandi">Password' + (daftarMode ? " (minimal 8 karakter)" : "") + '</label>' +
        '<input id="akun-sandi" type="password" autocomplete="' + (daftarMode ? "new-password" : "current-password") + '">' +
        '<button type="submit" class="akun-kirim">' + (daftarMode ? "Daftar" : "Masuk") + '</button>' +
        '<div class="akun-pesan" id="akun-pesan" role="status" aria-live="polite"></div>' +
      '</form>';

    isi.querySelectorAll(".akun-tab button").forEach(function (b) {
      b.addEventListener("click", function () { tampilanForm(b.dataset.mode); });
    });

    const form = isi.querySelector("#akun-form");
    const pesan = isi.querySelector("#akun-pesan");
    const kirim = isi.querySelector(".akun-kirim");

    function tulis(teks, jenis) {
      pesan.textContent = teks;
      pesan.className = "akun-pesan " + (jenis || "");
    }

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const nama = daftarMode ? form.querySelector("#akun-nama").value.trim() : "";
      const email = form.querySelector("#akun-email").value.trim();
      const sandi = form.querySelector("#akun-sandi").value;

      if (daftarMode && !nama) return tulis("Isi nama Anda.", "salah");
      if (!email || email.indexOf("@") < 1) return tulis("Isi alamat email yang benar.", "salah");
      if (!sandi) return tulis("Isi password.", "salah");
      if (daftarMode && sandi.length < 8) return tulis("Password minimal 8 karakter.", "salah");

      kirim.disabled = true;
      tulis("Mohon tunggu...", "");
      let hasil;
      try {
        hasil = daftarMode ? await daftar(nama, email, sandi) : await masuk(email, sandi);
      } catch (err) {
        hasil = { ok: false, pesan: "Tidak bisa terhubung. Periksa internet Anda." };
      }
      kirim.disabled = false;

      if (!hasil.ok) return tulis(hasil.pesan, "salah");
      if (hasil.perluKonfirmasi) {
        return tulis("Pendaftaran berhasil. Cek email Anda untuk konfirmasi, lalu masuk.", "baik");
      }
      beritahu();
      tampilanAkun();
    });

    const pertama = isi.querySelector("input");
    if (pertama) pertama.focus();
  }

  function tampilanAkun() {
    isi.innerHTML =
      '<h3 style="margin:0 0 8px">Akun Saya</h3>' +
      '<div class="akun-info"><strong>Nama:</strong> <span id="ak-nama"></span><br>' +
      '<strong>Email:</strong> <span id="ak-email"></span><br>' +
      '<strong>Peran:</strong> <span id="ak-peran"></span></div>' +
      '<a class="akun-kirim" id="ak-penjual" href="penjual.html" style="display:block;text-align:center;text-decoration:none;box-sizing:border-box">Halaman Penjual</a>' +
      '<button type="button" class="akun-kirim akun-keluar" id="ak-keluar">Keluar</button>';
    isi.querySelector("#ak-nama").textContent = (profil && profil.nama) || "-";
    isi.querySelector("#ak-email").textContent = (sesi && sesi.user && sesi.user.email) || "-";
    isi.querySelector("#ak-peran").textContent =
      NAMA_PERAN[(profil && profil.peran) || "pembeli"] || "Pembeli";
    isi.querySelector("#ak-keluar").addEventListener("click", async function () {
      await keluar();
      tutup();
    });
  }

  tombol.addEventListener("click", function () { buka("masuk"); });
  latar.querySelector(".akun-tutup").addEventListener("click", tutup);
  latar.addEventListener("click", function (e) { if (e.target === latar) tutup(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") tutup(); });

  // ===== 4. MULAI: pulihkan sesi lama bila ada =====
  tampilkanTombol();
  sesi = bacaSesi();
  if (sesi) {
    tokenSekarang().then(function (t) {
      if (t) return ambilProfil();
    }).then(function () { beritahu(); });
  }

  // Dipakai fase berikutnya (halaman penjual, admin)
  window.IngonAuth = {
    pengguna: function () { return sesi ? sesi.user : null; },
    profil: function () { return profil; },
    token: tokenSekarang,
    masuk: function () { buka("masuk"); },
    keluar: keluar
  };
})();