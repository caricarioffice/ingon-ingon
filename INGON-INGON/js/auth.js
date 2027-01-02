// ===================================================
// INGON INGON - auth.js (Fase 19 + login Google + lupa kata sandi)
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
      email_not_confirmed: "Email Anda belum dikonfirmasi. Cek kotak masuk email.",
      same_password: "Password baru harus berbeda dari password lama."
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

  // ----- Masuk dengan Google (lewat Supabase) -----
  // Browser dikirim ke Supabase -> Google -> kembali ke halaman ini dengan
  // token di bagian # alamat. Token itu dibaca sekali lalu dibersihkan.
  function mulaiGoogle() {
    const kembali = location.origin + location.pathname;
    location.href = SUPABASE_URL + "/auth/v1/authorize?provider=google&redirect_to=" +
      encodeURIComponent(kembali);
  }

  // Dipanggil sekali saat halaman dimuat. Mengembalikan:
  //   { token: {...} }  jika baru kembali dari Google dengan sukses,
  //   { galat: "..." }  jika Google/Supabase mengirim galat,
  //   null              jika ini kunjungan biasa.
  function bacaHasilGoogle() {
    const mentah = (location.hash || "").replace(/^#/, "");
    if (!mentah || (mentah.indexOf("access_token=") < 0 && mentah.indexOf("error") < 0)) return null;
    const p = new URLSearchParams(mentah);
    // Bersihkan alamat segera supaya token tidak tertinggal di riwayat browser.
    try { history.replaceState(history.state, "", location.pathname + location.search); } catch (e) {}
    if (p.get("access_token") && p.get("refresh_token")) {
      return {
        pulihkan: p.get("type") === "recovery",
        token: {
          access_token: p.get("access_token"),
          refresh_token: p.get("refresh_token"),
          expires_in: Number(p.get("expires_in")) || 3600,
          expires_at: Number(p.get("expires_at")) || undefined
        }
      };
    }
    if (p.get("error") || p.get("error_code")) {
      if (p.get("error_code") === "otp_expired") {
        return { galat: "Tautan sudah kedaluwarsa atau sudah dipakai. Klik Lupa password untuk meminta tautan baru." };
      }
      return { galat: "Masuk dengan Google dibatalkan atau gagal. Silakan coba lagi." };
    }
    return null;
  }

  async function selesaikanGoogle(token) {
    const r = await panggil("/auth/v1/user", "GET", null, token.access_token);
    if (!r.ok || !r.data || !r.data.id) return { ok: false, pesan: "Masuk dengan Google gagal. Silakan coba lagi." };
    token.user = r.data;
    simpanSesi(token);
    await ambilProfil();
    return { ok: true };
  }

  // ----- Lupa kata sandi -----
  // Supabase mengirim email berisi tautan. Tautan itu membawa pengguna kembali ke
  // halaman ini dengan #access_token=...&type=recovery (dibaca di bacaHasilGoogle).
  async function kirimReset(email) {
    const kembali = location.origin + location.pathname;
    const r = await panggil("/auth/v1/recover?redirect_to=" + encodeURIComponent(kembali), "POST", { email: email });
    if (!r.ok) return { ok: false, pesan: pesanError(r) };
    return { ok: true };
  }

  async function gantiSandi(passwordBaru) {
    const token = await tokenSekarang();
    if (!token) return { ok: false, pesan: "Sesi habis. Minta tautan reset baru lewat Lupa password." };
    const r = await panggil("/auth/v1/user", "PUT", { password: passwordBaru }, token);
    if (!r.ok) return { ok: false, pesan: pesanError(r) };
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
    ".akun-latar{position:fixed;inset:0;background:rgba(30,20,10,.6);display:none;align-items:center;justify-content:center;z-index:10000;padding:16px}",
    ".akun-latar.buka{display:flex}",
    ".akun-kotak{background:#fff;color:#2b2b2b;border-radius:22px;width:100%;max-width:400px;padding:0;box-shadow:0 20px 60px rgba(0,0,0,.35);position:relative;max-height:94vh;overflow:auto;font-family:inherit}",
    ".akun-kepala{background:linear-gradient(135deg,#ff9f3a,#ff7a00);color:#fff;text-align:center;padding:26px 24px 22px;border-radius:22px 22px 0 0}",
    ".akun-logo{font-size:34px;line-height:1;margin-bottom:6px}",
    ".akun-judul{margin:0;font-size:22px;font-weight:800}",
    ".akun-sub{margin:6px 0 0;font-size:14px;opacity:.95;line-height:1.5}",
    ".akun-badan{padding:20px 24px 24px}",
    ".akun-tutup{position:absolute;top:10px;right:12px;width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,.25);border:none;font-size:22px;line-height:1;cursor:pointer;color:#fff;display:flex;align-items:center;justify-content:center}",
    ".akun-tutup:hover{background:rgba(255,255,255,.4)}",
    ".akun-tab{display:flex;gap:4px;background:#f3eee8;border-radius:999px;padding:4px;margin-bottom:6px}",
    ".akun-tab button{flex:1;padding:10px;border:none;border-radius:999px;background:none;font:inherit;font-weight:700;color:#7a6a5a;cursor:pointer}",
    ".akun-tab button.aktif{background:#fff;color:#c2600a;box-shadow:0 2px 6px rgba(0,0,0,.12)}",
    ".akun-kotak label{display:block;font-weight:700;margin:14px 0 6px;font-size:14px;color:#4a3d30}",
    ".akun-kotak input{width:100%;padding:13px 14px;border:1.5px solid #ddd3c8;border-radius:12px;font:inherit;font-size:16px;box-sizing:border-box;background:#fffdfb;color:#2b2b2b}",
    ".akun-kotak input:focus{outline:none;border-color:#ff8c1a;box-shadow:0 0 0 3px rgba(255,140,26,.2)}",
    ".akun-sandi-wrap{position:relative}",
    ".akun-sandi-wrap input{padding-right:52px}",
    ".akun-mata{position:absolute;right:6px;top:50%;transform:translateY(-50%);width:40px;height:40px;border:none;background:none;font-size:18px;cursor:pointer;border-radius:10px}",
    ".akun-mata:hover{background:#f3eee8}",
    ".akun-bantu{margin:6px 0 0;font-size:12.5px;color:#8a7a6a}",
    ".akun-kirim{width:100%;margin-top:20px;padding:14px;border:none;border-radius:12px;background:#ff8c1a;color:#fff;font:inherit;font-size:16px;font-weight:700;cursor:pointer;box-shadow:0 4px 12px rgba(255,140,26,.35)}",
    ".akun-kirim:hover{background:#f07f0c}",
    ".akun-kirim:disabled{opacity:.6;cursor:wait}",
    ".akun-pesan{margin-top:12px;font-size:14px;min-height:18px;line-height:1.5}",
    ".akun-pesan.salah{color:#c62828;background:#fdecea;border-radius:10px;padding:9px 12px}",
    ".akun-pesan.baik{color:#2e7d32;background:#eaf6ea;border-radius:10px;padding:9px 12px}",
    ".akun-pesan:empty{padding:0;background:none}",
    ".akun-avatar{width:68px;height:68px;border-radius:50%;background:#fff;color:#ff7a00;font-size:30px;font-weight:800;display:flex;align-items:center;justify-content:center;margin:0 auto 8px;box-shadow:0 4px 12px rgba(0,0,0,.18)}",
    ".akun-info{background:#faf6f1;border-radius:14px;padding:12px 16px;line-height:1.9;margin:0 0 4px;font-size:15px}",
    ".akun-info strong{color:#7a6a5a;font-weight:600;display:inline-block;min-width:54px}",
    ".akun-lencana{display:inline-block;background:#fff3e6;color:#c2600a;border-radius:999px;padding:2px 12px;font-weight:700;font-size:13px}",
    ".akun-google{width:100%;margin-top:14px;padding:13px;border:1.5px solid #ddd3c8;border-radius:12px;background:#fff;color:#2b2b2b;font:inherit;font-size:16px;font-weight:700;cursor:pointer}",
    ".akun-google:hover{background:#faf6f1}",
    ".akun-atau{display:flex;align-items:center;gap:10px;margin:16px 0 0;color:#9a8a7a;font-size:13px}",
    ".akun-atau::before,.akun-atau::after{content:'';flex:1;height:1px;background:#e6ddd3}",
    ".akun-lupa{display:block;margin:10px 0 0;padding:0;border:none;background:none;font:inherit;font-size:14px;font-weight:600;color:#c2600a;cursor:pointer;text-decoration:underline}",
    ".akun-setuju{margin:16px 0 0;font-size:12px;line-height:1.5;color:#8a7a6a;text-align:center}",
    ".akun-setuju a{color:#c2600a}",
    ".akun-keluar{background:#fff;color:#c62828;border:2px solid #e8b4b0;box-shadow:none}",
    ".akun-keluar:hover{background:#fdecea}",
    "@media(max-width:600px){.btn-akun .nama-akun{display:none}.btn-akun{padding:10px 12px}.akun-kepala{padding:22px 18px 18px}.akun-badan{padding:16px 18px 20px}}"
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
      '<div class="akun-kepala">' +
        '<div class="akun-logo" aria-hidden="true">🐾</div>' +
        '<h3 class="akun-judul">' + (daftarMode ? "Buat Akun Baru" : "Selamat Datang") + '</h3>' +
        '<p class="akun-sub">' + (daftarMode
          ? "Daftar gratis untuk memesan, melapor, dan memberi ulasan."
          : "Masuk untuk memesan, melapor, dan memberi ulasan di Ingon Ingon.") + '</p>' +
      '</div>' +
      '<div class="akun-badan">' +
      '<div class="akun-tab">' +
        '<button type="button" data-mode="masuk" class="' + (daftarMode ? "" : "aktif") + '">Masuk</button>' +
        '<button type="button" data-mode="daftar" class="' + (daftarMode ? "aktif" : "") + '">Daftar</button>' +
      '</div>' +
      '<button type="button" class="akun-google" id="akun-google">Lanjutkan dengan Google</button>' +
      '<div class="akun-atau">atau pakai email</div>' +
      '<form id="akun-form" novalidate>' +
        (daftarMode ? '<label for="akun-nama">Nama</label><input id="akun-nama" type="text" autocomplete="name" maxlength="60" placeholder="Nama Anda">' : "") +
        '<label for="akun-email">Email</label><input id="akun-email" type="email" autocomplete="email" inputmode="email" placeholder="contoh@email.com">' +
        '<label for="akun-sandi">Password</label>' +
        '<div class="akun-sandi-wrap">' +
          '<input id="akun-sandi" type="password" autocomplete="' + (daftarMode ? "new-password" : "current-password") + '" placeholder="' + (daftarMode ? "Minimal 8 karakter" : "Password Anda") + '">' +
          '<button type="button" class="akun-mata" aria-label="Tampilkan password" aria-pressed="false">👁</button>' +
        '</div>' +
        (daftarMode ? '<p class="akun-bantu">Gunakan minimal 8 karakter.</p>'
                    : '<button type="button" class="akun-lupa" id="akun-lupa">Lupa password?</button>') +
        '<button type="submit" class="akun-kirim">' + (daftarMode ? "Daftar" : "Masuk") + '</button>' +
        '<div class="akun-pesan" id="akun-pesan" role="status" aria-live="polite"></div>' +
      '</form>' +
      KALIMAT_SETUJU +
      '</div>';

    isi.querySelector("#akun-google").addEventListener("click", mulaiGoogle);
    const lupa = isi.querySelector("#akun-lupa");
    if (lupa) lupa.addEventListener("click", function () {
      const e = isi.querySelector("#akun-email");
      tampilanLupa(e ? e.value.trim() : "");
    });

    const mata = isi.querySelector(".akun-mata");
    mata.addEventListener("click", function () {
      const kolom = isi.querySelector("#akun-sandi");
      const lihat = kolom.type === "password";
      kolom.type = lihat ? "text" : "password";
      mata.setAttribute("aria-pressed", lihat ? "true" : "false");
      mata.setAttribute("aria-label", lihat ? "Sembunyikan password" : "Tampilkan password");
      mata.textContent = lihat ? "🙈" : "👁";
      kolom.focus();
    });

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

  const KALIMAT_SETUJU =
    '<p class="akun-setuju">Dengan melanjutkan, Anda menyetujui ' +
    '<a href="syarat-layanan.html" target="_blank" rel="noopener">Syarat Layanan</a> dan ' +
    '<a href="kebijakan-privasi.html" target="_blank" rel="noopener">Kebijakan Privasi</a>.</p>';

  function kepala(judul, sub) {
    return '<div class="akun-kepala">' +
      '<div class="akun-logo" aria-hidden="true">🐾</div>' +
      '<h3 class="akun-judul">' + judul + '</h3>' +
      '<p class="akun-sub">' + sub + '</p></div>';
  }

  function tampilanLupa(emailAwal) {
    isi.innerHTML =
      kepala("Lupa Password", "Masukkan email akun Anda. Kami kirim tautan untuk membuat password baru.") +
      '<div class="akun-badan">' +
      '<form id="akun-form-lupa" novalidate>' +
        '<label for="akun-email">Email</label>' +
        '<input id="akun-email" type="email" autocomplete="email" inputmode="email" placeholder="contoh@email.com">' +
        '<button type="submit" class="akun-kirim">Kirim tautan reset</button>' +
        '<div class="akun-pesan" id="akun-pesan" role="status" aria-live="polite"></div>' +
      '</form>' +
      '<button type="button" class="akun-lupa" id="akun-kembali">← Kembali ke Masuk</button>' +
      '</div>';
    const form = isi.querySelector("#akun-form-lupa");
    const pesan = isi.querySelector("#akun-pesan");
    const kirim = isi.querySelector(".akun-kirim");
    const kolom = isi.querySelector("#akun-email");
    kolom.value = emailAwal || "";
    isi.querySelector("#akun-kembali").addEventListener("click", function () { tampilanForm("masuk"); });
    function tulis(t, j) { pesan.textContent = t; pesan.className = "akun-pesan " + (j || ""); }
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const email = kolom.value.trim();
      if (!email || email.indexOf("@") < 1) return tulis("Isi alamat email yang benar.", "salah");
      kirim.disabled = true; tulis("Mohon tunggu...", "");
      let h;
      try { h = await kirimReset(email); }
      catch (err) { h = { ok: false, pesan: "Tidak bisa terhubung. Periksa internet Anda." }; }
      kirim.disabled = false;
      if (!h.ok) return tulis(h.pesan, "salah");
      tulis("Jika email itu terdaftar, tautan reset sudah dikirim. Cek kotak masuk dan folder spam.", "baik");
    });
    kolom.focus();
  }

  function tampilanSandiBaru() {
    isi.innerHTML =
      kepala("Password Baru", "Buat password baru untuk akun Anda.") +
      '<div class="akun-badan">' +
      '<form id="akun-form-baru" novalidate>' +
        '<label for="akun-sandi">Password baru</label>' +
        '<div class="akun-sandi-wrap">' +
          '<input id="akun-sandi" type="password" autocomplete="new-password" placeholder="Minimal 8 karakter">' +
          '<button type="button" class="akun-mata" aria-label="Tampilkan password" aria-pressed="false">👁</button>' +
        '</div>' +
        '<label for="akun-sandi2">Ulangi password baru</label>' +
        '<input id="akun-sandi2" type="password" autocomplete="new-password" placeholder="Ketik ulang">' +
        '<button type="submit" class="akun-kirim">Simpan password</button>' +
        '<div class="akun-pesan" id="akun-pesan" role="status" aria-live="polite"></div>' +
      '</form></div>';
    const form = isi.querySelector("#akun-form-baru");
    const pesan = isi.querySelector("#akun-pesan");
    const kirim = isi.querySelector(".akun-kirim");
    const mata = isi.querySelector(".akun-mata");
    mata.addEventListener("click", function () {
      const k1 = isi.querySelector("#akun-sandi"), k2 = isi.querySelector("#akun-sandi2");
      const lihat = k1.type === "password";
      k1.type = k2.type = lihat ? "text" : "password";
      mata.setAttribute("aria-pressed", lihat ? "true" : "false");
      mata.textContent = lihat ? "🙈" : "👁";
    });
    function tulis(t, j) { pesan.textContent = t; pesan.className = "akun-pesan " + (j || ""); }
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const a = form.querySelector("#akun-sandi").value, b = form.querySelector("#akun-sandi2").value;
      if (a.length < 8) return tulis("Password minimal 8 karakter.", "salah");
      if (a !== b) return tulis("Kedua password tidak sama.", "salah");
      kirim.disabled = true; tulis("Mohon tunggu...", "");
      let h;
      try { h = await gantiSandi(a); }
      catch (err) { h = { ok: false, pesan: "Tidak bisa terhubung. Periksa internet Anda." }; }
      kirim.disabled = false;
      if (!h.ok) return tulis(h.pesan, "salah");
      tulis("Password berhasil diganti.", "baik");
      kirim.disabled = true;
      setTimeout(tampilanAkun, 1200);
    });
    form.querySelector("#akun-sandi").focus();
  }

  function tulisGalatForm(teks) {
    const p = isi.querySelector("#akun-pesan");
    if (p) { p.textContent = teks; p.className = "akun-pesan salah"; }
  }

  function tampilanAkun() {
    isi.innerHTML =
      '<div class="akun-kepala">' +
        '<div class="akun-avatar" id="ak-avatar" aria-hidden="true"></div>' +
        '<h3 class="akun-judul">Akun Saya</h3>' +
      '</div>' +
      '<div class="akun-badan">' +
      '<div class="akun-info"><strong>Nama</strong> <span id="ak-nama"></span><br>' +
      '<strong>Email</strong> <span id="ak-email"></span><br>' +
      '<strong>Peran</strong> <span id="ak-peran" class="akun-lencana"></span></div>' +
      '<a class="akun-kirim" id="ak-penjual" href="penjual.html" style="display:block;text-align:center;text-decoration:none;box-sizing:border-box">Halaman Penjual</a>' +
      (profil && profil.peran === 'admin'
        ? '<a class="akun-kirim" id="ak-admin" href="admin.html" style="display:block;text-align:center;text-decoration:none;box-sizing:border-box;background:#6a3fb5;box-shadow:none">Panel Admin</a>'
        : '') +
      '<button type="button" class="akun-kirim akun-keluar" id="ak-keluar">Keluar</button>' +
      '</div>';
    isi.querySelector("#ak-avatar").textContent = (namaTampil().trim().charAt(0) || "?").toUpperCase();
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
  const dariGoogle = bacaHasilGoogle();
  if (dariGoogle && dariGoogle.token) {
    selesaikanGoogle(dariGoogle.token).then(function (h) {
      beritahu();
      if (h.ok && dariGoogle.pulihkan) { tampilanSandiBaru(); latar.classList.add("buka"); }
      else if (h.ok) { tampilanAkun(); latar.classList.add("buka"); }
      else { tampilanForm("masuk"); latar.classList.add("buka"); tulisGalatForm(h.pesan); }
    });
  } else {
    sesi = bacaSesi();
    if (sesi) {
      tokenSekarang().then(function (t) {
        if (t) return ambilProfil();
      }).then(function () { beritahu(); });
    }
    if (dariGoogle && dariGoogle.galat) {
      tampilanForm("masuk"); latar.classList.add("buka"); tulisGalatForm(dariGoogle.galat);
    }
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
