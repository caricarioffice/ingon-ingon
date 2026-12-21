// ===================================================
// INGON INGON - admin.js (Fase 21)
// Panel admin: setujui / tolak toko dan produk, dan tangani laporan pembeli (Fase 23).
// Dimuat SETELAH supabase-data.js dan auth.js.
// Keamanan sebenarnya ada di database (fungsi admin_* memeriksa peran admin).
// Halaman ini hanya tampilan. Semua teks pengguna memakai textContent.
// ===================================================
(function () {
  const app = document.getElementById("admin-app");
  if (!app) return;

  if (typeof SUPABASE_URL === "undefined" || !window.IngonAuth) {
    app.textContent = "Halaman belum siap. Pastikan supabase-data.js dan auth.js dimuat sebelum admin.js.";
    return;
  }

  const STATUS = { menunggu: "Menunggu", disetujui: "Tayang", ditolak: "Ditolak" };
  const FILTER = [["menunggu", "Menunggu"], ["disetujui", "Tayang"], ["ditolak", "Ditolak"], ["semua", "Semua"]];
  const ALASAN_CEPAT = ["Satwa dilindungi, lampirkan izin", "Foto kurang jelas", "Harga tidak wajar", "Informasi kurang lengkap"];
  const ALASAN_LAPOR = {
    satwa_dilindungi: "Diduga satwa dilindungi",
    penipuan: "Diduga penipuan",
    foto_tidak_sesuai: "Foto tidak sesuai produk",
    harga_tidak_wajar: "Harga tidak wajar",
    lainnya: "Alasan lain"
  };
  const TERLARANG = /[<>"'`]/;

  let tab = "produk";
  let filter = "menunggu";
  let uidTampil = null;
  let daftarToko = [];
  let daftarLaporan = [];
  let daftarUlasan = [];
  let nomorRender = 0;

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
  function tulis(box, teks, jenis) {
    box.textContent = teks || "";
    box.className = "pj-pesan " + (jenis || "");
  }

  // ===== BICARA DENGAN SUPABASE =====
  async function api(path, metode, isi) {
    const token = await window.IngonAuth.token();
    if (!token) throw new Error("Sesi berakhir. Silakan masuk lagi.");
    let res;
    try {
      res = await fetch(SUPABASE_URL + path, {
        method: metode,
        headers: { apikey: SUPABASE_KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" },
        body: isi !== undefined ? JSON.stringify(isi) : undefined
      });
    } catch (e) {
      throw new Error("Tidak bisa terhubung. Periksa internet Anda.");
    }
    let data = null;
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      // Pesan dari fungsi admin (bahasa Indonesia, aman ditampilkan)
      if (data && (data.code === "P0001" || data.code === "42501") && data.message) throw new Error(data.message);
      if (res.status === 401 || res.status === 403) throw new Error("Sesi berakhir atau Anda bukan admin.");
      if (res.status >= 500) throw new Error("Server sedang bermasalah. Coba lagi nanti.");
      throw new Error("Aksi gagal. Muat ulang halaman lalu coba lagi.");
    }
    return data;
  }

  // ===== TAMPILAN AWAL =====
  function tampilBelumMasuk() {
    tampilkan(h("div", { class: "pj-kartu" },
      h("h2", { teks: "Panel Admin" }),
      h("p", { teks: "Masuk dengan akun admin untuk membuka halaman ini." }),
      h("button", { type: "button", class: "pj-tombol", onclick: function () { window.IngonAuth.masuk(); } }, "Masuk")
    ));
  }
  function tampilBukanAdmin() {
    tampilkan(h("div", { class: "pj-kartu" },
      h("h2", { teks: "Khusus Admin" }),
      h("p", { teks: "Akun ini bukan admin, jadi halaman ini tidak bisa dibuka." }),
      h("a", { class: "pj-tombol", href: "index.html", style: "text-decoration:none" }, "Kembali ke Toko")
    ));
  }

  // ===== KERANGKA PANEL =====
  function bangunPanel() {
    const pesan = h("div", { class: "pj-pesan", role: "status", "aria-live": "polite" });
    const tombolProduk = h("button", { type: "button", class: "pj-tab" });
    const tombolToko = h("button", { type: "button", class: "pj-tab" });
    const tombolLaporan = h("button", { type: "button", class: "pj-tab" });
    const tombolUlasan = h("button", { type: "button", class: "pj-tab" });
    const isi = h("div");
    let hitungProduk = 0;

    function labelTab() {
      const tokoMenunggu = daftarToko.filter(function (t) { return !t.disetujui && t.user_id; }).length;
      tombolProduk.textContent = "Produk" + (hitungProduk ? " (" + hitungProduk + " menunggu)" : "");
      tombolToko.textContent = "Toko" + (tokoMenunggu ? " (" + tokoMenunggu + " menunggu)" : "");
      const laporBaru = daftarLaporan.filter(function (l) { return l.status === "baru"; }).length;
      tombolLaporan.textContent = "Laporan" + (laporBaru ? " (" + laporBaru + " baru)" : "");
      tombolUlasan.textContent = "Ulasan";
      tombolUlasan.className = "pj-tab" + (tab === "ulasan" ? " aktif" : "");
      tombolLaporan.className = "pj-tab" + (tab === "laporan" ? " aktif" : "");
      tombolProduk.className = "pj-tab" + (tab === "produk" ? " aktif" : "");
      tombolToko.className = "pj-tab" + (tab === "toko" ? " aktif" : "");
    }

    async function segarkanHitungan() {
      const hasil = await Promise.all([
        api("/rest/v1/rpc/admin_daftar_toko", "POST", {}),
        api("/rest/v1/produk?select=id&status=eq.menunggu", "GET"),
        api("/rest/v1/rpc/admin_daftar_laporan", "POST", {}).catch(function () { return []; }), // belum ada SQL laporan: abaikan
        api("/rest/v1/rpc/admin_daftar_ulasan", "POST", {}).catch(function () { return []; })  // belum ada SQL ulasan: abaikan
      ]);
      daftarUlasan = Array.isArray(hasil[3]) ? hasil[3] : [];
      daftarLaporan = Array.isArray(hasil[2]) ? hasil[2] : [];
      daftarToko = Array.isArray(hasil[0]) ? hasil[0] : [];
      hitungProduk = Array.isArray(hasil[1]) ? hasil[1].length : 0;
      labelTab();
    }

    async function jalankan(aksi, pesanSukses, tombol) {
      if (tombol) tombol.disabled = true;
      try {
        await aksi();
        await segarkan();
        tulis(pesan, pesanSukses, "baik");
      } catch (err) {
        if (tombol) tombol.disabled = false;
        tulis(pesan, err.message, "salah");
      }
    }

    // ---------- TAB PRODUK ----------
    async function isiProduk() {
      const saring = h("div", { class: "pj-baris", style: "gap:8px;margin-bottom:12px" });
      FILTER.forEach(function (f) {
        const b = h("button", { type: "button", class: "pj-tombol kecil " + (filter === f[0] ? "" : "abu") }, f[1]);
        b.addEventListener("click", function () { filter = f[0]; segarkan(); });
        saring.appendChild(b);
      });
      const daftar = h("div");
      isi.replaceChildren(h("div", { class: "pj-kartu" }, saring, daftar));
      daftar.textContent = "Memuat...";

      const q = "/rest/v1/produk?select=*,penjual(nama_toko,whatsapp)&order=id.desc&limit=200" +
        (filter === "semua" ? "" : "&status=eq." + filter);
      const baris = await api(q, "GET");
      daftar.replaceChildren();
      if (!baris || !baris.length) {
        daftar.appendChild(h("p", { teks: filter === "menunggu" ? "Tidak ada produk yang menunggu. 🎉" : "Tidak ada produk." }));
        return;
      }
      baris.forEach(function (p) { daftar.appendChild(kartuProduk(p)); });
    }

    function kartuProduk(p) {
      const foto = h("img", { alt: "Foto " + p.nama, loading: "lazy", style: "cursor:zoom-in" });
      foto.src = urlGambar(p.gambar);
      foto.addEventListener("click", function () { window.open(foto.src, "_blank", "noopener"); });

      const info = (Array.isArray(p.info) ? p.info : []).filter(Array.isArray).map(function (par) {
        return h("div", { class: "pj-kecil", teks: String(par[0]) + ": " + String(par[1]) });
      });
      const toko = p.penjual ? p.penjual.nama_toko + " • WA " + p.penjual.whatsapp : "(toko tidak diketahui)";
      const aksi = h("div", { class: "pj-aksi", style: "justify-content:flex-start;margin-top:10px" });
      const formTolak = h("div", { style: "display:none;margin-top:10px" });

      if (p.status !== "disetujui") {
        const setuju = h("button", { type: "button", class: "pj-tombol kecil" }, "Setujui");
        setuju.addEventListener("click", function () {
          jalankan(function () {
            return api("/rest/v1/rpc/admin_atur_produk", "POST", { p_id: p.id, p_status: "disetujui", p_catatan: null });
          }, "\"" + p.nama + "\" disetujui dan tayang.", setuju);
        });
        aksi.appendChild(setuju);
      }
      if (p.status !== "ditolak") {
        const tolak = h("button", { type: "button", class: "pj-tombol merah kecil" }, "Tolak");
        tolak.addEventListener("click", function () {
          formTolak.style.display = formTolak.style.display === "none" ? "block" : "none";
        });
        aksi.appendChild(tolak);
      }
      if (p.status === "disetujui") {
        const lb = h("button", { type: "button", class: "pj-tombol abu kecil" }, p.terlaris ? "Lepas Terlaris" : "Tandai Terlaris");
        lb.addEventListener("click", function () {
          jalankan(function () {
            return api("/rest/v1/rpc/admin_atur_terlaris", "POST", { p_id: p.id, p_terlaris: !p.terlaris });
          }, p.terlaris ? "Label Terlaris dilepas." : "Ditandai Terlaris.", lb);
        });
        aksi.appendChild(lb);
      }

      // Form penolakan: alasan wajib
      const alasan = h("input", { type: "text", maxlength: "200", placeholder: "Alasan penolakan (dibaca penjual)", "aria-label": "Alasan penolakan" });
      const kirimTolak = h("button", { type: "button", class: "pj-tombol merah kecil", style: "margin-top:8px" }, "Kirim Penolakan");
      const pesanTolak = h("div", { class: "pj-pesan" });
      const chips = h("div", { class: "pj-baris", style: "gap:6px;margin-top:8px" });
      ALASAN_CEPAT.forEach(function (a) {
        const c = h("button", { type: "button", class: "pj-tombol abu kecil" }, a);
        c.addEventListener("click", function () { alasan.value = a; });
        chips.appendChild(c);
      });
      kirimTolak.addEventListener("click", function () {
        const a = alasan.value.trim();
        if (a.length < 3) return tulis(pesanTolak, "Tulis alasan penolakan (minimal 3 huruf).", "salah");
        if (TERLARANG.test(a)) return tulis(pesanTolak, "Alasan tidak boleh memuat tanda < > \" ' `.", "salah");
        jalankan(function () {
          return api("/rest/v1/rpc/admin_atur_produk", "POST", { p_id: p.id, p_status: "ditolak", p_catatan: a });
        }, "\"" + p.nama + "\" ditolak.", kirimTolak);
      });
      formTolak.append(alasan, chips, kirimTolak, pesanTolak);

      return h("div", { class: "pj-item", style: "align-items:flex-start" },
        h("div", { style: "flex:none" }, foto),
        h("div", { class: "pj-isi" },
          h("div", { class: "pj-nama", teks: "#" + p.id + " " + p.nama }),
          h("div", { class: "pj-kecil", teks: p.kategori + " • " + p.jenis + " • " + rupiah(p.harga) +
            (p.harga_asli ? " (coret " + rupiah(p.harga_asli) + ")" : "") + " • Stok " + p.stok }),
          h("div", { class: "pj-kecil", teks: "Toko: " + toko }),
          h("div", { style: "margin:6px 0" },
            h("span", { class: "pj-lencana " + p.status, teks: STATUS[p.status] || p.status }),
            p.terlaris ? h("span", { class: "pj-lencana disetujui", style: "margin-left:6px", teks: "Terlaris" }) : null),
          p.deskripsi ? h("div", { class: "pj-kecil", style: "white-space:pre-wrap;color:#333;margin-bottom:4px", teks: p.deskripsi }) : null,
          info,
          p.status === "ditolak" && p.catatan_admin
            ? h("div", { class: "pj-kecil", style: "margin-top:4px", teks: "Alasan penolakan: " + p.catatan_admin }) : null,
          aksi, formTolak
        )
      );
    }

    // ---------- TAB TOKO ----------
    function isiToko() {
      const kartu = h("div", { class: "pj-kartu" }, h("h3", { teks: "Daftar Toko (" + daftarToko.length + ")" }));
      if (!daftarToko.length) kartu.appendChild(h("p", { teks: "Belum ada toko." }));
      const saya = window.IngonAuth.pengguna();
      daftarToko.forEach(function (t) {
        const milikSendiri = saya && t.user_id === saya.id;
        const tombol = t.disetujui
          ? h("button", { type: "button", class: "pj-tombol merah kecil" }, "Cabut Persetujuan")
          : h("button", { type: "button", class: "pj-tombol kecil" }, "Setujui Toko");
        if (t.disetujui && milikSendiri) {
          tombol.disabled = true;
          tombol.title = "Toko Anda sendiri tidak bisa dicabut";
        }
        tombol.addEventListener("click", function () {
          if (t.disetujui && !window.confirm("Cabut persetujuan toko \"" + t.nama_toko + "\"? Semua produknya akan hilang dari website.")) return;
          jalankan(function () {
            return api("/rest/v1/rpc/admin_setujui_penjual", "POST", { p_id: t.id, p_setuju: !t.disetujui });
          }, t.disetujui ? "Persetujuan \"" + t.nama_toko + "\" dicabut." : "\"" + t.nama_toko + "\" disetujui.", tombol);
        });
        kartu.appendChild(h("div", { class: "pj-item" },
          h("div", { class: "pj-isi" },
            h("div", { class: "pj-nama", teks: t.nama_toko + (milikSendiri ? " (toko Anda)" : "") }),
            h("div", { class: "pj-kecil", teks: (t.nama_akun || "-") + " • " + (t.email || "tanpa akun") }),
            h("div", { class: "pj-kecil", teks: "WA " + t.whatsapp + " • " + t.jumlah_produk + " produk" +
              (Number(t.jumlah_menunggu) ? " (" + t.jumlah_menunggu + " menunggu)" : "") }),
            h("span", { class: "pj-lencana " + (t.disetujui ? "disetujui" : "menunggu"), teks: t.disetujui ? "Disetujui" : "Menunggu" })
          ),
          h("div", { class: "pj-aksi" }, tombol)
        ));
      });
      isi.replaceChildren(kartu);
    }

    // ---------- TAB LAPORAN ----------
    function isiLaporan() {
      const kartu = h("div", { class: "pj-kartu" }, h("h3", { teks: "Laporan Pembeli (" + daftarLaporan.length + ")" }));
      if (!daftarLaporan.length) kartu.appendChild(h("p", { teks: "Belum ada laporan. 🎉" }));
      daftarLaporan.forEach(function (l) {
        const baru = l.status === "baru";
        const foto = h("img", { alt: "Foto " + l.produk_nama, loading: "lazy" });
        foto.src = urlGambar(l.gambar);
        const aksi = h("div", { class: "pj-aksi" });
        if (baru) {
          if (l.produk_status === "disetujui") {
            const turun = h("button", { type: "button", class: "pj-tombol merah kecil" }, "Turunkan Produk");
            turun.addEventListener("click", function () {
              if (!window.confirm("Turunkan \"" + l.produk_nama + "\" dari website? Penjual akan melihat alasannya.")) return;
              jalankan(function () {
                return api("/rest/v1/rpc/admin_selesaikan_laporan", "POST", { p_id: l.id, p_tindakan: "produk_ditolak" });
              }, "\"" + l.produk_nama + "\" diturunkan.", turun);
            });
            aksi.appendChild(turun);
          }
          const abai = h("button", { type: "button", class: "pj-tombol abu kecil" }, "Abaikan");
          abai.addEventListener("click", function () {
            jalankan(function () {
              return api("/rest/v1/rpc/admin_selesaikan_laporan", "POST", { p_id: l.id, p_tindakan: "diabaikan" });
            }, "Laporan diabaikan.", abai);
          });
          aksi.appendChild(abai);
        }
        const status = baru ? "Baru"
          : (l.tindakan === "produk_ditolak" ? "Selesai: produk diturunkan" : "Selesai: diabaikan");
        kartu.appendChild(h("div", { class: "pj-item", style: "align-items:flex-start" + (baru ? "" : ";opacity:.65") },
          h("div", { style: "flex:none" }, foto),
          h("div", { class: "pj-isi" },
            h("div", { class: "pj-nama", teks: "#" + l.produk_id + " " + l.produk_nama }),
            h("div", { class: "pj-kecil", teks: "Toko: " + (l.nama_toko || "-") + " • Status produk: " + (STATUS[l.produk_status] || l.produk_status) }),
            h("div", { style: "margin:6px 0" },
              h("span", { class: "pj-lencana " + (baru ? "ditolak" : "disetujui"), teks: ALASAN_LAPOR[l.alasan] || l.alasan }),
              h("span", { class: "pj-kecil", style: "margin-left:8px", teks: status })),
            l.keterangan ? h("div", { class: "pj-kecil", style: "color:#333;white-space:pre-wrap", teks: "\"" + l.keterangan + "\"" }) : null,
            h("div", { class: "pj-kecil", teks: "Pelapor: " + (l.email_pelapor || "-") + " • " +
              new Date(l.dibuat).toLocaleDateString("id-ID") +
              (Number(l.laporan_produk_ini) > 1 ? " • " + l.laporan_produk_ini + " laporan untuk produk ini" : "") })
          ),
          aksi
        ));
      });
      isi.replaceChildren(kartu);
    }

    // ---------- TAB ULASAN ----------
    function isiUlasan() {
      const kartu = h("div", { class: "pj-kartu" }, h("h3", { teks: "Ulasan Pembeli (" + daftarUlasan.length + ")" }));
      if (!daftarUlasan.length) kartu.appendChild(h("p", { teks: "Belum ada ulasan." }));
      daftarUlasan.forEach(function (u) {
        const tombol = h("button", { type: "button", class: "pj-tombol kecil " + (u.tersembunyi ? "" : "merah") },
          u.tersembunyi ? "Tampilkan Lagi" : "Sembunyikan");
        tombol.addEventListener("click", function () {
          jalankan(function () {
            return api("/rest/v1/rpc/admin_atur_ulasan", "POST", { p_id: u.id, p_sembunyi: !u.tersembunyi });
          }, u.tersembunyi ? "Ulasan ditampilkan lagi." : "Ulasan disembunyikan dari website.", tombol);
        });
        kartu.appendChild(h("div", { class: "pj-item", style: "align-items:flex-start" + (u.tersembunyi ? ";opacity:.6" : "") },
          h("div", { class: "pj-isi" },
            h("div", { class: "pj-nama", teks: "★".repeat(u.bintang) + "☆".repeat(5 - u.bintang) + "  " + u.produk_nama }),
            h("div", { class: "pj-kecil", teks: "Toko: " + (u.nama_toko || "-") + " • Penulis: " + (u.email_penulis || "-") + " • " + new Date(u.dibuat).toLocaleDateString("id-ID") }),
            u.komentar ? h("div", { style: "white-space:pre-wrap;margin-top:4px", teks: u.komentar }) : null,
            u.tersembunyi ? h("span", { class: "pj-lencana ditolak", teks: "Disembunyikan" }) : null),
          h("div", { class: "pj-aksi" }, tombol)));
      });
      isi.replaceChildren(kartu);
    }

    // ---------- PEMUAT ----------
    async function segarkan() {
      try {
        await segarkanHitungan();
        if (tab === "produk") await isiProduk();
        else if (tab === "laporan") isiLaporan();
        else if (tab === "ulasan") isiUlasan();
        else isiToko();
      } catch (err) {
        tulis(pesan, err.message, "salah");
      }
    }

    tombolProduk.addEventListener("click", function () { tab = "produk"; segarkan(); });
    tombolToko.addEventListener("click", function () { tab = "toko"; segarkan(); });
    tombolLaporan.addEventListener("click", function () { tab = "laporan"; segarkan(); });
    tombolUlasan.addEventListener("click", function () { tab = "ulasan"; segarkan(); });

    tampilkan(
      h("div", { class: "pj-kartu" },
        h("h2", { style: "margin:0 0 12px", teks: "Panel Admin" }),
        h("div", { class: "pj-baris", style: "gap:8px;flex-wrap:wrap" }, tombolProduk, tombolToko, tombolLaporan, tombolUlasan),
        pesan
      ),
      isi
    );
    labelTab();
    segarkan();
  }

  // ===== MENENTUKAN TAMPILAN =====
  async function muat() {
    const ini = ++nomorRender;
    const pengguna = window.IngonAuth.pengguna();
    uidTampil = pengguna ? pengguna.id : null;
    if (!pengguna) return tampilBelumMasuk();

    tampilkan(h("div", { class: "pj-kartu" }, "Memuat..."));
    try {
      const p = await api("/rest/v1/profil?select=peran&id=eq." + encodeURIComponent(pengguna.id), "GET");
      if (ini !== nomorRender) return;
      if (!p || !p[0] || p[0].peran !== "admin") return tampilBukanAdmin();
      bangunPanel();
    } catch (err) {
      if (ini !== nomorRender) return;
      if (!window.IngonAuth.pengguna()) return tampilBelumMasuk();
      const ulang = h("button", { type: "button", class: "pj-tombol" }, "Coba lagi");
      ulang.addEventListener("click", muat);
      tampilkan(h("div", { class: "pj-kartu" }, h("div", { class: "pj-pesan salah", teks: err.message }), ulang));
    }
  }

  document.addEventListener("ingon-auth-berubah", function () {
    const pengguna = window.IngonAuth.pengguna();
    const uid = pengguna ? pengguna.id : null;
    if (uid !== uidTampil) muat();
  });

  muat();
})();
