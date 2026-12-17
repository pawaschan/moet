// ====== ISI API KEY DARI SUPABASE (Project Settings → API) ======
const SUPABASE_URL = "https://rxqvduyhtvmqlrqbybln.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_g1qxF2wQemz10t8UXGYu8w_Mfl5uKJT";

// ================================================================

const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = (id) => document.getElementById(id);
let pin = "";

function configured() {
  return (
    Boolean(SUPABASE_URL) &&
    !SUPABASE_URL.includes("XXXXXXXX") &&
    Boolean(SUPABASE_ANON_KEY) &&
    !SUPABASE_ANON_KEY.startsWith("ISI_")
  );
}

async function rpc(name, args) {
  if (!configured()) throw new Error("Supabase belum dikonfigurasi");
  const { data, error } = await sb.rpc(name, args);
  if (error) throw error;
  return data;
}

// ---------- jam & tanggal real time ----------
function tick() {
  const d = new Date();
  $("today").textContent =
    d.toLocaleDateString("id-ID", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }) +
    " · " +
    d
      .toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
      .replace(/\./g, ":");
}
tick();
setInterval(tick, 1000);

// ---------- helper tampilan ----------
function say(id, text, cls) {
  const m = $(id);
  m.textContent = text;
  m.className = "msg " + (cls || "");
}

function pill(s) {
  const e = document.createElement("span");
  e.className = "pill " + s;
  e.textContent = { hadir: "Hadir", tidak: "Tidak Hadir", belum: "Belum absen" }[s];
  return e;
}

function show(v) {
  ["home", "pinBox", "userView", "adminView"].forEach((id) => {
    $(id).hidden = id !== v;
  });
  $("backBtn").hidden = v === "home";
  $("slider").hidden = v !== "home";
  window.scrollTo(0, 0);
}

// ---------- PESERTA ----------
function formData() {
  return {
    noUrut: parseInt($("noUrut").value, 10) || 0,
    nama: $("nama").value.trim(),
    jk: $("jk").value,
    hp: $("hp").value.trim(),
    email: $("email").value.trim(),
    alamat: $("alamat").value.trim(),
  };
}

function resetForm() {
  ["noUrut", "nama", "hp", "email", "alamat"].forEach((id) => {
    $(id).value = "";
  });
  $("jk").value = "";
  say("msg", "");
}

async function submit(status) {
  const f = formData();
  if (!(f.noUrut > 0)) return say("msg", "No. urut wajib diisi.", "e");
  if (!f.nama) return say("msg", "Nama wajib diisi.", "e");
  if (!f.jk) return say("msg", "Pilih jenis kelamin.", "e");

  $("hadirBtn").disabled = $("tidakBtn").disabled = true;
  say("msg", "Mengirim…");
  let sukses = false;

  try {
    const r = await rpc("submit_absensi", {
      p_no_urut: f.noUrut,
      p_nama: f.nama,
      p_jk: f.jk,
      p_hp: f.hp,
      p_alamat: f.alamat,
      p_email: f.email,
      p_status: status,
    });
    if (r && r.ok) {
      sukses = true;
      say(
        "msg",
        status === "Hadir"
          ? "Kehadiran dicatat. Terima kasih!"
          : "Status tidak hadir dicatat.",
        "g"
      );
    } else {
      say("msg", (r && r.error) || "Gagal mengirim.", "e");
    }
  } catch (e) {
    say("msg", "Gagal terhubung ke server. Coba lagi.", "e");
  }

  if (sukses) {
    setTimeout(() => {
      resetForm();
      $("hadirBtn").disabled = $("tidakBtn").disabled = false;
      show("home");
    }, 2000);
  } else {
    $("hadirBtn").disabled = $("tidakBtn").disabled = false;
  }
}

$("hadirBtn").onclick = () => submit("Hadir");
$("tidakBtn").onclick = () => submit("Tidak Hadir");

// ---------- ADMIN ----------
function renderAdmin(r) {
  const by = {};
  (r.rows || []).forEach((x) => {
    const p = by[x.no_urut] || (by[x.no_urut] = {});
    Object.assign(p, {
      no_urut: x.no_urut,
      nama: x.nama,
      jk: x.jk,
      hp: x.hp,
      alamat: x.alamat,
      email: x.email,
    });
    if (x.tanggal === r.today) {
      p.st = x.status === "Tidak Hadir" ? "tidak" : "hadir";
    }
  });

  const list = Object.values(by).sort((a, b) => a.no_urut - b.no_urut);

  let h = 0,
    t = 0;
  list.forEach((p) => {
    if (p.st === "hadir") h++;
    else if (p.st === "tidak") t++;
  });

  $("sAll").textContent = list.length;
  $("sH").textContent = h;
  $("sT").textContent = t;
  $("sB").textContent = list.length - h - t;
  $("count").textContent = list.length ? "(" + list.length + ")" : "";

  const tb = $("rows");
  tb.textContent = "";
  if (!list.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.className = "mu";
    td.textContent = "Belum ada peserta.";
    tr.appendChild(td);
    tb.appendChild(tr);
  }

  list.forEach((p) => {
    const tr = document.createElement("tr");
    const c0 = document.createElement("td");
    c0.textContent = p.no_urut;
    tr.appendChild(c0);

    const c1 = document.createElement("td");
    const nm = document.createElement("div");
    nm.className = "nm";
    const av = document.createElement("div");
    av.className = "av";
    av.textContent = (p.nama || "?").charAt(0).toUpperCase();
    const sp = document.createElement("span");
    sp.textContent = p.nama || "-";
    nm.appendChild(av);
    nm.appendChild(sp);
    c1.appendChild(nm);
    tr.appendChild(c1);

    [p.jk, p.hp, p.alamat, p.email].forEach((v) => {
      const td = document.createElement("td");
      td.textContent = v || "-";
      tr.appendChild(td);
    });

    const st = document.createElement("td");
    st.appendChild(pill(p.st || "belum"));
    tr.appendChild(st);

    const ac = document.createElement("td");
    const bt = document.createElement("button");
    bt.className = "del";
    bt.textContent = "Hapus";
    bt.onclick = async () => {
      if (!confirm("Hapus semua data " + (p.nama || "ini") + " (No. " + p.no_urut + ")?")) return;
      try {
        const r2 = await rpc("admin_hapus", { p_pin: pin, p_no_urut: p.no_urut });
        if (r2 && r2.ok) loadAdmin();
        else say("admMsg", (r2 && r2.error) || "Gagal menghapus.", "e");
      } catch (e) {
        say("admMsg", "Gagal terhubung ke server.", "e");
      }
    };
    ac.appendChild(bt);
    tr.appendChild(ac);
    tb.appendChild(tr);
  });
}

async function loadAdmin() {
  say("admMsg", "Memuat…");
  try {
    const r = await rpc("admin_list", { p_pin: pin });
    if (r && r.ok) {
      renderAdmin(r);
      say("admMsg", "");
    } else {
      say("admMsg", (r && r.error) || "Gagal memuat.", "e");
    }
  } catch (e) {
    say("admMsg", "Gagal terhubung ke server.", "e");
  }
}

let fails = 0,
  lockUntil = 0;

$("pinGo").onclick = async () => {
  if (Date.now() < lockUntil) return say("pinMsg", "Tunggu 30 detik.", "e");
  say("pinMsg", "Memeriksa…");
  try {
    const input = $("pinIn").value;
    const r = await rpc("admin_list", { p_pin: input });
    if (r && r.ok) {
      pin = input;
      $("pinIn").value = "";
      say("pinMsg", "");
      renderAdmin(r);
      show("adminView");
    } else {
      fails++;
      if (fails >= 5) {
        lockUntil = Date.now() + 30000;
        fails = 0;
      }
      say("pinMsg", (r && r.error) || "PIN salah.", "e");
    }
  } catch (e) {
    say("pinMsg", "Gagal: " + (e.message || e), "e");
  }
};

$("pinIn").onkeydown = (e) => {
  if (e.key === "Enter") $("pinGo").onclick();
};
$("refBtn").onclick = loadAdmin;

// ---------- navigasi ----------
$("goUser").onclick = () => show("userView");
$("goAdmin").onclick = () => {
  show("pinBox");
  $("pinIn").focus();
};
$("backBtn").onclick = () => {
  pin = "";
  show("home");
};

// ---------- slide otomatis ----------
const TEXT_SLIDES = [
  { title: "MOET", sub: "Member of Eighteen" },
  { title: "Absensi Angkatan", sub: "Isi kehadiran dengan cepat & mudah" },
  { title: "Peserta", sub: "Masukkan No. Urut lalu pilih Hadir / Tidak Hadir" },
  { title: "Kebersamaan", sub: "Satu angkatan, satu keluarga" },
];
const SLIDE_MS = 4000;

function probeImg(url) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(url);
    im.onerror = () => res(null);
    im.src = url;
  });
}

async function findPhotos() {
  const out = [];
  for (let n = 1; n <= 10; n++) {
    let found = null;
    for (const dir of ["assets/slides/", "assets/"]) {
      for (const ext of ["jpg", "jpeg", "png", "webp"]) {
        found = await probeImg(dir + n + "." + ext);
        if (found) break;
      }
      if (found) break;
    }
    if (found) out.push(found);
  }
  return out;
}

function initSlider(SLIDES) {
  const track = $("slTrack"),
    dots = $("slDots"),
    box = $("slider");
  let cur = 0,
    timer = null,
    sx = null;

  SLIDES.forEach((s, i) => {
    const el = document.createElement("div");
    el.className = "sl g" + (i % 4);
    if (s.img) {
      el.classList.add("ph");
      const bg = document.createElement("div");
      bg.className = "bg";
      bg.style.backgroundImage = "url('" + s.img + "')";
      const im = document.createElement("img");
      im.className = "im";
      im.src = s.img;
      im.alt = "Foto MOET";
      el.appendChild(bg);
      el.appendChild(im);
    }
    if (s.title) {
      const cap = document.createElement("div");
      cap.className = "cap";
      const b = document.createElement("b");
      b.textContent = s.title;
      const sp = document.createElement("span");
      sp.textContent = s.sub || "";
      cap.appendChild(b);
      cap.appendChild(sp);
      el.appendChild(cap);
    }
    track.appendChild(el);

    const d = document.createElement("button");
    d.setAttribute("aria-label", "Slide " + (i + 1));
    d.onclick = () => {
      go(i);
      restart();
    };
    dots.appendChild(d);
  });

  function go(i) {
    cur = (i + SLIDES.length) % SLIDES.length;
    track.style.transform = "translateX(" + -100 * cur + "%)";
    [...dots.children].forEach((d, k) => d.classList.toggle("on", k === cur));
  }

  function restart() {
    clearInterval(timer);
    timer = setInterval(() => go(cur + 1), SLIDE_MS);
  }

  $("slPrev").onclick = () => {
    go(cur - 1);
    restart();
  };
  $("slNext").onclick = () => {
    go(cur + 1);
    restart();
  };
  box.addEventListener(
    "touchstart",
    (e) => {
      sx = e.touches[0].clientX;
      clearInterval(timer);
    },
    { passive: true }
  );
  box.addEventListener("touchend", (e) => {
    if (sx !== null) {
      const dx = e.changedTouches[0].clientX - sx;
      if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
    }
    sx = null;
    restart();
  });
  document.addEventListener("visibilitychange", () => {
    document.hidden ? clearInterval(timer) : restart();
  });

  go(0);
  restart();
}

findPhotos().then((p) => {
  initSlider(p.length ? p.map((img) => ({ img })) : TEXT_SLIDES);
});