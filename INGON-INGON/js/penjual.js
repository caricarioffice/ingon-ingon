// ===================================================
// INGON INGON - penjual.js (Fase 20)
// Halaman penjual: ajukan toko, tambah/ubah/hapus produk, unggah foto.
// Dimuat SETELAH supabase-data.js dan auth.js.
// Semua teks dari pengguna ditampilkan dengan textContent (aman dari kode jahat).
// ===================================================
(function () {
  const app = document.getElementById("penjual-app");
  if (!app) return;

  if (typeof SUPABASE_URL === "undefined" || !window.IngonAuth) {
    app.textContent = "Halaman belum siap. Pastikan supabase-data.js dan auth.js dimuat sebelum penjual.js.";
    return;
  }

  const BUCKET = "foto-produk";
  const KATEGORI = ["Hewan", "Makanan", "Vitamin", "Aksesoris"];
  const JENIS = ["Kucing", "Anjing", "Sapi", "Kambing", "Iguana", "Kura-kura", "Burung", "Reptil", "Ayam", "Ikan", "Kelinci"];
  const JENIS_WASPADA = ["Burung", "Reptil", "Kura-kura", "Iguana"];
  const TEMPLATE_INFO = {
    Hewan: ["Umur", "Jenis Kelamin", "Vaksin", "Warna"],
    Makanan: ["Berat", "Cocok untuk"],
    Vitamin: ["Isi", "Cocok untuk"],
    Aksesoris: ["Bahan", "Ukuran"]
  };
  const STATUS = { menunggu: "Menunggu persetujuan", disetujui: "Tayang", ditolak: "Ditolak" };
  const TERLARANG = /[<>"'`]/;

  let uidTampil = null;   // akun yang sedang ditampilkan
  let toko = null;        // data toko akun ini
  let daftarProduk = [];
  let nomorRender = 0;    // mencegah balasan lama menimpa tampilan baru

  // ===== ALAT KECIL =====
  function h(tag, atribut) {
    const e = document.createElement(tag);
    if (atribut) {
      Object.keys(atribut).forEach(function (k) {
        const v = atribut[k];
        if (k === "class") e.className = v;
        else if (k === "teks") e.textContent = v;
        else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v);
      });
    }
    for (let i = 2; i < arguments.length; i++) {
      [].concat(arguments[i]).forEach(function (a) {
        if (a === null || a === undefined || a === false) return;
        e.appendChild(typeof a === "string" ? document.createTextNode(a) : a);
      });
    }
    return e;
  }
  const rupiah = function (n) { return "Rp " + new Intl.NumberFormat("id-ID").format(n); };
  function urlGambar(g) {
    if (!g) return "";
    return g.indexOf("/") === -1 ? "images/" + g : g;
  }
  function tampilkan() { app.replaceChildren.apply(app, arguments); }
  function pesanBox() { return h("div", { class: "pj-pesan", role: "status", "aria-live": "polite" }); }
  function tulis(box, teks, jenis) {
    box.textContent = teks || "";
    box.className = "pj-pesan " + (jenis || "");
  }

  // ===== BICARA DENGAN SUPABASE =====
  const PESAN_ATURAN = {
    produk_nama_aman: "Nama produk harus 2-100 huruf dan tidak boleh memuat tanda < > \" ' `.",
    produk_jenis_aman: "Jenis hewan tidak valid.",
    produk_deskripsi_aman: "Deskripsi maksimal 2000 huruf dan tidak boleh memuat tanda < > \" ' `.",
    produk_gambar_aman: "Nama file foto tidak valid. Coba unggah ulang fotonya.",
    produk_info_aman: "Info tambahan tidak boleh memuat tanda < > \" ' ` dan maksimal 12 baris.",
    produk_harga_wajar: "Harga tidak wajar. Harga coret harus lebih besar dari harga jual.",
    produk_harga_check: "Harga harus lebih dari 0.",
    produk_stok_wajar: "Stok terlalu besar.",
    produk_stok_check: "Stok tidak boleh negatif.",
    penjual_nama_toko_aman: "Nama toko harus 2-60 huruf dan tidak boleh memuat tanda < > \" ' `.",
    penjual_whatsapp_format: "Nomor WhatsApp tidak valid."
  };
  function pesanServer(status, data) {
    const teks = (data && (data.message || data.msg || data.error_description || data.error)) || "";
    const kode = (data && data.code) || "";
    const cocok = /constraint "([a-z_]+)"/.exec(teks);
    if (cocok && PESAN_ATURAN[cocok[1]]) return PESAN_ATURAN[cocok[1]];
    if (kode === "23505") return "Data ini sudah ada. Anda hanya bisa punya satu toko.";
    if (kode === "42501" || /row-level security|permission denied/i.test(teks)) {
      return "Anda tidak punya izin untuk ini. Pastikan toko Anda sudah disetujui admin.";
    }
    if (status === 401 || status === 403) return "Sesi berakhir. Silakan masuk lagi.";
    if (status >= 500) return "Server sedang bermasalah. Coba lagi nanti.";
    return "Gagal menyimpan. Periksa isian Anda lalu coba lagi.";
  }

  async function api(path, metode, isi, tambahan) {
    const token = await window.IngonAuth.token();
    if (!token) throw new Error("Sesi berakhir. Silakan masuk lagi.");
    const headers = { apikey: SUPABASE_KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" };
    if (tambahan) Object.keys(tambahan).forEach(function (k) { headers[k] = tambahan[k]; });
    let res;
    try {
      res = await fetch(SUPABASE_URL + path, {
        method: metode, headers: headers,
        body: isi !== undefined ? JSON.stringify(isi) : undefined
      });
    } catch (e) {
      throw new Error("Tidak bisa terhubung. Periksa internet Anda.");
    }
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) throw new Error(pesanServer(res.status, data));
    return data;
  }

  // ===== FOTO =====
  async function kecilkanFoto(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Gunakan foto JPG, PNG, atau WebP.");
    if (file.size > 20 * 1024 * 1024) throw new Error("Foto terlalu besar (maksimal 20 MB).");
    let gambar;
    try { gambar = await createImageBitmap(file); } catch (e) { throw new Error("Foto tidak bisa dibaca. Coba foto lain."); }
    const MAKS = 1200;
    const skala = Math.min(1, MAKS / Math.max(gambar.width, gambar.height));
    const w = Math.max(1, Math.round(gambar.width * skala));
    const t = Math.max(1, Math.round(gambar.height * skala));
    const kanvas = document.createElement("canvas");
    kanvas.width = w; kanvas.height = t;
    const g = kanvas.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, w, t);
    g.drawImage(gambar, 0, 0, w, t);
    if (gambar.close) gambar.close();
    const kualitas = [0.85, 0.72, 0.6, 0.45];
    for (let i = 0; i < kualitas.length; i++) {
      const blob = await new Promise(function (ok) { kanvas.toBlob(ok, "image/jpeg", kualitas[i]); });
      if (blob && blob.size <= 1.9 * 1024 * 1024) return blob;
    }
    throw new Error("Foto masih terlalu besar setelah dikecilkan. Coba foto lain.");
  }

  function namaFileBaru() {
    const a = new Uint8Array(6);
    crypto.getRandomValues(a);
    const acak = Array.prototype.map.call(a, function (x) { return (x % 36).toString(36); }).join("");
    return Date.now() + "-" + acak + ".jpg";
  }
  function awalanPublik() { return SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/"; }

  async function unggahFoto(blob) {
    const token = await window.IngonAuth.token();
    if (!token) throw new Error("Sesi berakhir. Silakan masuk lagi.");
    const uid = window.IngonAuth.pengguna().id;
    const path = uid + "/" + namaFileBaru();
    let res;
    try {
      res = await fetch(SUPABASE_URL + "/storage/v1/object/" + BUCKET + "/" + path, {
        method: "POST",
        headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token, "Content-Type": "image/jpeg", "x-upsert": "false" },
        body: blob
      });
    } catch (e) {
      throw new Error("Tidak bisa mengunggah foto. Periksa internet Anda.");
    }
    if (!res.ok) throw new Error("Foto gagal diunggah. Pastikan toko Anda sudah disetujui admin.");
    return awalanPublik() + path;
  }

  // Hapus foto lama dari penyimpanan (hanya foto di folder milik sendiri). Tidak wajib berhasil.
  async function hapusFoto(url) {
    try {
      const uid = window.IngonAuth.pengguna().id;
      const awal = awalanPublik() + uid + "/";
      if (!url || url.indexOf(awal) !== 0) return;
      const token = await window.IngonAuth.token();
      if (!token) return;
      await fetch(SUPABASE_URL + "/storage/v1/object/" + BUCKET + "/" + url.slice(awalanPublik().length), {
        method: "DELETE", headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token }
      });
    } catch (e) {}
  }

  // ===== TAMPILAN 1: BELUM MASUK =====
  function tampilBelumMasuk() {
    tampilkan(h("div", { class: "pj-kartu" },
      h("h2", { teks: "Halaman Penjual" }),
      h("p", { teks: "Masuk atau daftar dulu untuk membuka toko Anda di Ingon Ingon." }),
      h("button", { type: "button", class: "pj-tombol", onclick: function () { window.IngonAuth.masuk(); } }, "Masuk / Daftar")
    ));
  }

  // ===== TAMPILAN 2: AJUKAN TOKO =====
  function normalWA(teks) {
    let n = String(teks || "").replace(/\D/g, "");
    if (n.indexOf("0") === 0) n = "62" + n.slice(1);
    return n;
  }

  function tampilDaftarToko() {
    const pesan = pesanBox();
    const nama = h("input", { type: "text", id: "t-nama", maxlength: "60", autocomplete: "off" });
    const wa = h("input", { type: "tel", id: "t-wa", placeholder: "08xxxxxxxxxx", autocomplete: "tel" });
    const kirim = h("button", { type: "submit", class: "pj-tombol" }, "Ajukan Toko");
    const form = h("form", { novalidate: "" },
      h("label", { for: "t-nama" }, "Nama toko"), nama,
      h("label", { for: "t-wa" }, "Nomor WhatsApp (untuk dihubungi pembeli)"), wa,
      h("div", { class: "pj-catatan", teks: "Nomor ini akan tampil di website. Pembeli memesan lewat WhatsApp langsung ke Anda." }),
      h("div", { style: "margin-top:16px" }, kirim), pesan
    );
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const namaToko = nama.value.trim();
      const nomor = normalWA(wa.value);
      if (namaToko.length < 2 || namaToko.length > 60) return tulis(pesan, "Nama toko harus 2-60 huruf.", "salah");
      if (TERLARANG.test(namaToko)) return tulis(pesan, "Nama toko tidak boleh memuat tanda < > \" ' `.", "salah");
      if (!/^62[0-9]{8,13}$/.test(nomor)) return tulis(pesan, "Nomor WhatsApp tidak valid. Contoh: 081234567890.", "salah");
      kirim.disabled = true;
      tulis(pesan, "Mengirim...", "info");
      try {
        await api("/rest/v1/penjual", "POST",
          { nama_toko: namaToko, whatsapp: nomor, user_id: window.IngonAuth.pengguna().id },
          { Prefer: "return=representation" });
        await muat();
      } catch (err) {
        kirim.disabled = false;
        tulis(pesan, err.message, "salah");
      }
    });
    tampilkan(h("div", { class: "pj-kartu" },
      h("h2", { teks: "Buka Toko Anda" }),
      h("p", { teks: "Isi data toko. Setelah disetujui admin, Anda bisa mulai menjual hewan, makanan, vitamin, dan aksesoris." }),
      form
    ));
  }

  // ===== FORM UBAH DATA TOKO (dipakai saat menunggu & di dasbor) =====
  function kartuDataToko() {
    const pesan = pesanBox();
    const nama = h("input", { type: "text", maxlength: "60" });
    const wa = h("input", { type: "tel" });
    nama.value = toko.nama_toko;
    wa.value = "0" + toko.whatsapp.slice(2);
    const simpan = h("button", { type: "submit", class: "pj-tombol kecil" }, "Simpan");
    const form = h("form", { novalidate: "", style: "display:none" },
      h("label", {}, "Nama toko"), nama,
      h("label", {}, "Nomor WhatsApp"), wa,
      h("div", { style: "margin-top:12px" }, simpan), pesan
    );
    const tombolBuka = h("button", { type: "button", class: "pj-tombol abu kecil" }, "Ubah data toko");
    tombolBuka.addEventListener("click", function () {
      form.style.display = form.style.display === "none" ? "block" : "none";
    });
    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const namaToko = nama.value.trim();
      const nomor = normalWA(wa.value);
      if (namaToko.length < 2 || namaToko.length > 60) return tulis(pesan, "Nama toko harus 2-60 huruf.", "salah");
      if (TERLARANG.test(namaToko)) return tulis(pesan, "Nama toko tidak boleh memuat tanda < > \" ' `.", "salah");
      if (!/^62[0-9]{8,13}$/.test(nomor)) return tulis(pesan, "Nomor WhatsApp tidak valid.", "salah");
      simpan.disabled = true;
      tulis(pesan, "Menyimpan...", "info");
      try {
        const hasil = await api("/rest/v1/penjual?id=eq." + toko.id, "PATCH",
          { nama_toko: namaToko, whatsapp: nomor }, { Prefer: "return=representation" });
        if (!hasil || !hasil.length) throw new Error("Perubahan tidak tersimpan.");
        await muat();
      } catch (err) {
        simpan.disabled = false;
        tulis(pesan, err.message, "salah");
      }
    });
    return h("div", { class: "pj-kartu" },
      h("h3", { teks: toko.nama_toko }),
      h("div", { class: "pj-kecil", teks: "WhatsApp: " + toko.whatsapp }),
      h("div", { style: "margin-top:10px" }, tombolBuka), form
    );
  }

  // ===== TAMPILAN 3: MENUNGGU PERSETUJUAN =====
  function tampilMenunggu() {
    tampilkan(
      h("div", { class: "pj-kartu" },
        h("h2", { teks: "Menunggu Persetujuan" }),
        h("p", { teks: "Pengajuan toko Anda sudah kami terima. Admin akan memeriksa dan menyetujuinya. Setelah disetujui, muat ulang halaman ini lalu Anda bisa menambah produk." })
      ),
      kartuDataToko()
    );
  }

  // ===== TAMPILAN 4: DASBOR PENJUAL =====
  function tampilDasbor(pesanAwal) {
    const pesan = pesanBox();
    if (pesanAwal) tulis(pesan, pesanAwal, "baik");
    const wadahForm = h("div");
    const daftar = h("div", { class: "pj-kartu" });

    const tombolTambah = h("button", { type: "button", class: "pj-tombol" }, "+ Tambah Produk");
    tombolTambah.addEventListener("click", function () {
      wadahForm.replaceChildren(buatFormProduk(null, function (teks) {
        wadahForm.replaceChildren();
        isiDaftar();
        tulis(pesan, teks, "baik");
      }, function () { wadahForm.replaceChildren(); }));
      wadahForm.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    function isiDaftar() {
      daftar.replaceChildren(h("h3", { teks: "Produk Saya (" + daftarProduk.length + ")" }));
      if (!daftarProduk.length) {
        daftar.appendChild(h("p", { teks: "Belum ada produk. Klik \"Tambah Produk\" untuk mulai." }));
        return;
      }
      daftarProduk.forEach(function (p) {
        const foto = h("img", { alt: "", loading: "lazy" });
        foto.src = urlGambar(p.gambar);
        const ubah = h("button", { type: "button", class: "pj-tombol abu kecil" }, "Ubah");
        const hapus = h("button", { type: "button", class: "pj-tombol merah kecil" }, "Hapus");
        ubah.addEventListener("click", function () {
          wadahForm.replaceChildren(buatFormProduk(p, function (teks) {
            wadahForm.replaceChildren();
            isiDaftar();
            tulis(pesan, teks, "baik");
          }, function () { wadahForm.replaceChildren(); }));
          wadahForm.scrollIntoView({ behavior: "smooth", block: "start" });
        });
        hapus.addEventListener("click", async function () {
          if (!window.confirm("Hapus produk \"" + p.nama + "\"? Ini tidak bisa dibatalkan.")) return;
          hapus.disabled = true;
          try {
            const hasil = await api("/rest/v1/produk?id=eq." + p.id, "DELETE", undefined, { Prefer: "return=representation" });
            if (!hasil || !hasil.length) throw new Error("Produk tidak bisa dihapus.");
            await hapusFoto(p.gambar);
            daftarProduk = daftarProduk.filter(function (x) { return x.id !== p.id; });
            isiDaftar();
            tulis(pesan, "Produk dihapus.", "baik");
          } catch (err) {
            hapus.disabled = false;
            tulis(pesan, err.message, "salah");
          }
        });
        daftar.appendChild(h("div", { class: "pj-item" },
          foto,
          h("div", { class: "pj-isi" },
            h("div", { class: "pj-nama", teks: p.nama }),
            h("div", { class: "pj-kecil", teks: p.kategori + " • " + p.jenis + " • " + rupiah(p.harga) + " • Stok " + p.stok }),
            h("span", { class: "pj-lencana " + p.status, teks: STATUS[p.status] || p.status })
          ),
          h("div", { class: "pj-aksi" }, ubah, hapus)
        ));
      });
    }

    isiDaftar();
    tampilkan(
      kartuDataToko(),
      h("div", { class: "pj-kartu" },
        h("div", { class: "pj-baris", style: "align-items:center;justify-content:space-between" },
          h("h2", { style: "margin:0", teks: "Halaman Penjual" }), tombolTambah),
        pesan
      ),
      wadahForm,
      daftar
    );
  }

  // ===== FORM TAMBAH / UBAH PRODUK =====
  function buatFormProduk(produkLama, selesai, batal) {
    const edit = !!produkLama;
    const pesan = pesanBox();
    let fotoBlob = null;

    const nama = h("input", { type: "text", maxlength: "100", id: "f-nama", autocomplete: "off" });
    const kategori = h("select", { id: "f-kategori" }, KATEGORI.map(function (k) { return h("option", { value: k, teks: k }); }));
    const jenis = h("select", { id: "f-jenis" }, JENIS.map(function (j) { return h("option", { value: j, teks: j }); }));
    const harga = h("input", { type: "number", id: "f-harga", min: "1", step: "1", inputmode: "numeric" });
    const hargaAsli = h("input", { type: "number", id: "f-harga-asli", min: "1", step: "1", inputmode: "numeric" });
    const stok = h("input", { type: "number", id: "f-stok", min: "0", step: "1", inputmode: "numeric" });
    const deskripsi = h("textarea", { id: "f-deskripsi", maxlength: "2000" });
    const berkasFoto = h("input", { type: "file", id: "f-foto", accept: "image/jpeg,image/png,image/webp" });
    const pratinjau = h("img", { class: "pj-pratinjau", alt: "Pratinjau foto", style: "display:none" });
    const infoFoto = h("div", { class: "pj-catatan" });
    const wadahInfo = h("div", { id: "f-info" });
    const kotakAman = h("input", { type: "checkbox", id: "f-aman" });
    const blokAman = h("div", { class: "pj-peringatan", style: "display:none" },
      h("label", { style: "margin:0;font-weight:400" }, kotakAman,
        " Saya menyatakan hewan ini sehat, milik saya, dan BUKAN satwa liar yang dilindungi atau dilarang diperjualbelikan."),
      h("div", { class: "pj-catatan", id: "f-waspada", style: "display:none", teks: "Burung, reptil, dan kura-kura sebagian dilindungi undang-undang. Jika ragu, tanyakan ke BKSDA sebelum menjual." })
    );
    const kirim = h("button", { type: "submit", class: "pj-tombol" }, edit ? "Simpan Perubahan" : "Simpan Produk");
    const tombolBatal = h("button", { type: "button", class: "pj-tombol abu" }, "Batal");
    tombolBatal.addEventListener("click", batal);

    function barisInfo(label, isi) {
      const l = h("input", { type: "text", maxlength: "40", placeholder: "Contoh: Umur", "aria-label": "Nama info" });
      const v = h("input", { type: "text", maxlength: "80", placeholder: "Contoh: 3 bulan", "aria-label": "Isi info" });
      l.value = label || ""; v.value = isi || "";
      const hapus = h("button", { type: "button", class: "pj-tombol abu kecil", "aria-label": "Hapus baris" }, "×");
      const baris = h("div", { class: "pj-info-baris" }, l, v, hapus);
      hapus.addEventListener("click", function () { baris.remove(); });
      return baris;
    }
    function isiTemplateInfo() {
      wadahInfo.replaceChildren();
      (TEMPLATE_INFO[kategori.value] || []).forEach(function (lb) { wadahInfo.appendChild(barisInfo(lb, "")); });
    }
    function infoSemuaKosong() {
      return Array.prototype.every.call(wadahInfo.querySelectorAll(".pj-info-baris"), function (b) {
        return !b.children[1].value.trim();
      });
    }
    function perbaruiBlokAman() {
      const hewan = kategori.value === "Hewan";
      blokAman.style.display = hewan ? "block" : "none";
      const waspada = hewan && JENIS_WASPADA.indexOf(jenis.value) !== -1;
      blokAman.querySelector("#f-waspada").style.display = waspada ? "block" : "none";
    }
    kategori.addEventListener("change", function () {
      if (infoSemuaKosong()) isiTemplateInfo();
      perbaruiBlokAman();
    });
    jenis.addEventListener("change", perbaruiBlokAman);

    berkasFoto.addEventListener("change", async function () {
      fotoBlob = null;
      pratinjau.style.display = "none";
      infoFoto.textContent = "";
      const file = berkasFoto.files && berkasFoto.files[0];
      if (!file) return;
      infoFoto.textContent = "Memproses foto...";
      try {
        fotoBlob = await kecilkanFoto(file);
        pratinjau.src = URL.createObjectURL(fotoBlob);
        pratinjau.style.display = "block";
        infoFoto.textContent = "Foto siap diunggah (" + Math.round(fotoBlob.size / 1024) + " KB).";
      } catch (err) {
        berkasFoto.value = "";
        infoFoto.textContent = "";
        tulis(pesan, err.message, "salah");
      }
    });

    // Isi awal
    if (edit) {
      nama.value = produkLama.nama;
      kategori.value = produkLama.kategori;
      jenis.value = produkLama.jenis;
      harga.value = produkLama.harga;
      hargaAsli.value = produkLama.harga_asli || "";
      stok.value = produkLama.stok;
      deskripsi.value = produkLama.deskripsi || "";
      (Array.isArray(produkLama.info) ? produkLama.info : []).forEach(function (par) {
        if (Array.isArray(par)) wadahInfo.appendChild(barisInfo(String(par[0] || ""), String(par[1] || "")));
      });
      if (produkLama.gambar) {
        pratinjau.src = urlGambar(produkLama.gambar);
        pratinjau.style.display = "block";
        infoFoto.textContent = "Foto saat ini. Pilih file baru hanya jika ingin menggantinya.";
      }
    } else {
      stok.value = 1;
      isiTemplateInfo();
    }
    perbaruiBlokAman();

    const tambahInfo = h("button", { type: "button", class: "pj-tombol abu kecil" }, "+ Tambah info");
    tambahInfo.addEventListener("click", function () {
      if (wadahInfo.children.length >= 12) return tulis(pesan, "Maksimal 12 baris info.", "salah");
      wadahInfo.appendChild(barisInfo("", ""));
    });

    const form = h("form", { class: "pj-kartu", novalidate: "" },
      h("h3", { teks: edit ? "Ubah Produk" : "Tambah Produk" }),
      h("label", { for: "f-nama" }, "Nama produk"), nama,
      h("div", { class: "pj-baris" },
        h("div", {}, h("label", { for: "f-kategori" }, "Kategori"), kategori),
        h("div", {}, h("label", { for: "f-jenis" }, "Untuk / jenis hewan"), jenis)),
      h("div", { class: "pj-baris" },
        h("div", {}, h("label", { for: "f-harga" }, "Harga (Rp)"), harga),
        h("div", {}, h("label", { for: "f-harga-asli" }, "Harga coret (opsional)"), hargaAsli),
        h("div", {}, h("label", { for: "f-stok" }, "Stok"), stok)),
      h("label", { for: "f-foto" }, "Foto produk"), berkasFoto, pratinjau, infoFoto,
      h("label", { for: "f-deskripsi" }, "Deskripsi"), deskripsi,
      h("label", {}, "Info tambahan"), wadahInfo, tambahInfo,
      h("div", { style: "margin-top:14px" }, blokAman),
      h("div", { style: "margin-top:12px;display:flex;gap:8px" }, kirim, tombolBatal),
      pesan
    );

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      const nm = nama.value.trim();
      const ds = deskripsi.value.trim();
      const hg = Number(harga.value);
      const hgAsli = hargaAsli.value.trim() === "" ? null : Number(hargaAsli.value);
      const st = Number(stok.value);

      if (nm.length < 2 || nm.length > 100) return tulis(pesan, "Nama produk harus 2-100 huruf.", "salah");
      if (TERLARANG.test(nm)) return tulis(pesan, "Nama produk tidak boleh memuat tanda < > \" ' `.", "salah");
      if (!Number.isInteger(hg) || hg < 1) return tulis(pesan, "Isi harga dengan angka bulat lebih dari 0.", "salah");
      if (hgAsli !== null && (!Number.isInteger(hgAsli) || hgAsli <= hg)) {
        return tulis(pesan, "Harga coret harus lebih besar dari harga jual (atau kosongkan).", "salah");
      }
      if (!Number.isInteger(st) || st < 0) return tulis(pesan, "Stok harus angka 0 atau lebih.", "salah");
      if (!edit && !fotoBlob) return tulis(pesan, "Pilih foto produk dulu.", "salah");
      if (ds.length > 2000) return tulis(pesan, "Deskripsi maksimal 2000 huruf.", "salah");
      if (TERLARANG.test(ds)) return tulis(pesan, "Deskripsi tidak boleh memuat tanda < > \" ' `.", "salah");
      if (kategori.value === "Hewan" && !kotakAman.checked) {
        return tulis(pesan, "Centang pernyataan bahwa hewan ini bukan satwa yang dilindungi.", "salah");
      }

      const info = [];
      const barisSemua = wadahInfo.querySelectorAll(".pj-info-baris");
      for (let i = 0; i < barisSemua.length; i++) {
        const lb = barisSemua[i].children[0].value.trim();
        const isi = barisSemua[i].children[1].value.trim();
        if (!isi) continue;  // baris tanpa isi (misalnya contoh bawaan) diabaikan
        if (!lb) return tulis(pesan, "Beri nama untuk info \"" + isi + "\" (misalnya Umur), atau hapus barisnya.", "salah");
        if (TERLARANG.test(lb) || TERLARANG.test(isi)) return tulis(pesan, "Info tidak boleh memuat tanda < > \" ' `.", "salah");
        info.push([lb, isi]);
      }

      kirim.disabled = true;
      let fotoBaruUrl = null;
      try {
        if (fotoBlob) {
          tulis(pesan, "Mengunggah foto...", "info");
          fotoBaruUrl = await unggahFoto(fotoBlob);
        }
        tulis(pesan, "Menyimpan produk...", "info");
        const badan = {
          nama: nm, kategori: kategori.value, jenis: jenis.value,
          harga: hg, harga_asli: hgAsli, stok: st,
          gambar: fotoBaruUrl || produkLama.gambar,
          deskripsi: ds || null, info: info
        };
        let baris;
        if (edit) {
          const hasil = await api("/rest/v1/produk?id=eq." + produkLama.id, "PATCH", badan, { Prefer: "return=representation" });
          if (!hasil || !hasil.length) throw new Error("Perubahan tidak tersimpan.");
          baris = hasil[0];
          if (fotoBaruUrl) await hapusFoto(produkLama.gambar);
          daftarProduk = daftarProduk.map(function (x) { return x.id === baris.id ? baris : x; });
        } else {
          badan.penjual_id = toko.id;
          const hasil = await api("/rest/v1/produk", "POST", badan, { Prefer: "return=representation" });
          baris = hasil && hasil[0];
          if (!baris) throw new Error("Produk tidak tersimpan.");
          daftarProduk.unshift(baris);
        }
        selesai(baris.status === "disetujui"
          ? "Produk tersimpan dan sudah tayang di toko."
          : "Produk tersimpan. Menunggu persetujuan admin sebelum tampil di toko.");
      } catch (err) {
        kirim.disabled = false;
        // Foto sudah terunggah tapi produk gagal disimpan: bersihkan agar tidak menumpuk
        if (fotoBaruUrl) hapusFoto(fotoBaruUrl);
        tulis(pesan, err.message, "salah");
      }
    });

    return form;
  }

  // ===== MEMUAT DATA & MENENTUKAN TAMPILAN =====
  async function muat(pesanAwal) {
    const ini = ++nomorRender;
    const pengguna = window.IngonAuth.pengguna();
    uidTampil = pengguna ? pengguna.id : null;
    if (!pengguna) { toko = null; return tampilBelumMasuk(); }

    tampilkan(h("div", { class: "pj-kartu" }, "Memuat..."));
    try {
      const t = await api("/rest/v1/penjual?select=id,nama_toko,whatsapp,disetujui&user_id=eq." +
        encodeURIComponent(pengguna.id), "GET");
      if (ini !== nomorRender) return;
      toko = t && t[0] ? t[0] : null;
      if (!toko) return tampilDaftarToko();
      if (!toko.disetujui) return tampilMenunggu();

      const p = await api("/rest/v1/produk?select=*&penjual_id=eq." + toko.id + "&order=id.desc", "GET");
      if (ini !== nomorRender) return;
      daftarProduk = Array.isArray(p) ? p : [];
      tampilDasbor(pesanAwal);
    } catch (err) {
      if (ini !== nomorRender) return;
      if (!window.IngonAuth.pengguna()) return tampilBelumMasuk();
      const ulang = h("button", { type: "button", class: "pj-tombol" }, "Coba lagi");
      ulang.addEventListener("click", function () { muat(); });
      tampilkan(h("div", { class: "pj-kartu" },
        h("div", { class: "pj-pesan salah", teks: err.message }), ulang));
    }
  }

  // Muat ulang hanya kalau akun yang masuk berubah (masuk / keluar)
  document.addEventListener("ingon-auth-berubah", function () {
    const pengguna = window.IngonAuth.pengguna();
    const uid = pengguna ? pengguna.id : null;
    if (uid !== uidTampil) muat();
  });

  muat();
})();