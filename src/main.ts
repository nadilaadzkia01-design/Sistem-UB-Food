// Program Pre-Order Makanan - Kedai Jakarta 48
// Dijalankan lewat terminal. Alur program mengikuti flowchart pada laporan.
//halo
//tests
//haloooo

import * as readline from "readline";

// ===================== TIPE DATA =====================
type Status = "Menunggu" | "Diproses" | "Siap Diambil" | "Selesai";
type Metode = "QRIS" | "Kupon" | "Tunai";

interface Menu {
  kode: number;
  nama: string;
  harga: number;
  stok: number;
}

interface Item {
  kode: number;
  nama: string;
  harga: number;
  porsi: number;
  subtotal: number;
}

interface Pesanan {
  noPesanan: string;
  pelanggan: string;
  items: Item[];
  total: number;
  metode: Metode;
  statusBayar: "Lunas" | "Belum Lunas";
  menitAmbil: number;
  status: Status;
}

// ===================== DATA AWAL =====================
// Kedai punya 10 menu makanan dengan harga Rp13.000 - Rp25.000
const daftarMenu: Menu[] = [
  { kode: 1, nama: "Soto Betawi", harga: 25000, stok: 10 },
  { kode: 2, nama: "Soto Mie Bogor", harga: 15000, stok: 8 },
  { kode: 3, nama: "Laksa Ayam Betawi", harga: 17000, stok: 12 },
  { kode: 4, nama: "Gado-gado Biasa", harga: 14000, stok: 10 },
  { kode: 5, nama: "Gado-gado Telur", harga: 17000, stok: 6 },
  { kode: 6, nama: "Ketoprak Biasa", harga: 13000, stok: 10 },
  { kode: 7, nama: "Ketoprak Telur", harga: 16000, stok: 10 },
  { kode: 8, nama: "Nasi Gonjes Daging", harga: 19000, stok: 8 },
  { kode: 9, nama: "Nasi Gonjes Ayam", harga: 18000, stok: 8 },
  { kode: 10, nama: "Nasi Gonjes Cumi", harga: 18000, stok: 5 },
];

const urutanStatus: Status[] = ["Menunggu", "Diproses", "Siap Diambil", "Selesai"];
const daftarMetode: Metode[] = ["QRIS", "Kupon", "Tunai"];

const semuaPesanan: Pesanan[] = []; // Array untuk menyimpan pesanan
const pesananPerNomor = new Map<string, Pesanan>(); // Map untuk mencari pesanan lewat nomor

// ===================== INPUT / OUTPUT =====================
const rl = readline.createInterface({ input: process.stdin });
const antrianBaris: string[] = [];
const penunggu: ((v: string | null) => void)[] = [];
let inputSelesai = false;

rl.on("line", (baris: string) => {
  const tunggu = penunggu.shift();
  if (tunggu) tunggu(baris);
  else antrianBaris.push(baris);
});
rl.on("close", () => {
  inputSelesai = true;
  while (penunggu.length > 0) penunggu.shift()!(null);
});

// Menampilkan pertanyaan lalu menunggu satu baris input
function tanya(teks: string): Promise<string> {
  process.stdout.write(teks);
  return new Promise((resolve) => {
    const selesaiBaca = (baris: string | null) => {
      if (baris === null) {
        console.log("\n[Input habis, program dihentikan]");
        process.exit(0);
        return;
      }
      console.log(baris); // supaya input terlihat saat dijalankan lewat file/pipe
      resolve(baris.trim());
    };
    if (antrianBaris.length > 0) selesaiBaca(antrianBaris.shift()!);
    else if (inputSelesai) selesaiBaca(null);
    else penunggu.push(selesaiBaca);
  });
}

// Membaca angka bulat dalam rentang tertentu, mengembalikan null jika tidak valid
function bacaAngka(teks: string, min: number, max: number): Promise<number | null> {
  return tanya(teks).then((s) => {
    if (!/^\d+$/.test(s)) return null;
    const n = parseInt(s, 10);
    return n >= min && n <= max ? n : null;
  });
}

function rupiah(angka: number): string {
  return "Rp" + angka.toLocaleString("id-ID");
}

function garis(): void {
  console.log("-".repeat(60));
}

// ===================== FUNGSI BANTU =====================
function cariMenu(kode: number): Menu | undefined {
  return daftarMenu.find((m) => m.kode === kode);
}

// Format nomor pesanan: DDMMYY-XX (XX = urutan pesanan pada hari itu)
function buatNomorPesanan(): string {
  const t = new Date();
  const dd = String(t.getDate()).padStart(2, "0");
  const mm = String(t.getMonth() + 1).padStart(2, "0");
  const yy = String(t.getFullYear()).slice(-2);
  const awal = `${dd}${mm}${yy}-`;
  const urutan = semuaPesanan.filter((p) => p.noPesanan.startsWith(awal)).length + 1;
  return awal + String(urutan).padStart(2, "0");
}

function cetakNota(p: Pesanan): void {
  garis();
  console.log("NOTA PESANAN - KEDAI JAKARTA 48");
  garis();
  console.log(`No. Pesanan   : ${p.noPesanan}`);
  console.log(`Pelanggan     : ${p.pelanggan}`);
  console.log(`Diambil dalam : ${p.menitAmbil} menit`);
  for (const it of p.items) {
    console.log(`  ${it.nama} x${it.porsi} @${rupiah(it.harga)} = ${rupiah(it.subtotal)}`);
  }
  console.log(`Total bayar   : ${rupiah(p.total)}`);
  console.log(`Metode bayar  : ${p.metode}`);
  console.log(`Status bayar  : ${p.statusBayar}`);
  console.log(`Status pesanan: ${p.status}`);
  garis();
}

// ===================== MENU PEMBELI =====================
function lihatMenu(): void {
  console.log("\n=== DAFTAR MENU ===");
  console.log("Kode  Menu                    Harga       Stok");
  for (const m of daftarMenu) {
    console.log(
      `${String(m.kode).padEnd(6)}${m.nama.padEnd(24)}${rupiah(m.harga).padEnd(12)}${m.stok}`
    );
  }
}

async function buatPesanan(): Promise<void> {
  console.log("\n=== BUAT PESANAN ===");

  // Input nama pelanggan (tidak boleh kosong)
  let nama = "";
  while (nama === "") {
    nama = await tanya("Nama pelanggan: ");
    if (nama === "") console.log("Nama wajib diisi.");
  }

  const keranjang: Item[] = [];
  const stokSementara = new Map<number, number>(); // stok sisa selama pesanan dibuat
  for (const m of daftarMenu) stokSementara.set(m.kode, m.stok);

  let tambahLagi = true;
  while (tambahLagi) {
    const kode = await bacaAngka("Kode menu (1-10): ", 1, 10);
    if (kode === null) {
      console.log("Kode menu tidak valid.");
      continue;
    }
    const menu = cariMenu(kode)!;
    const sisa = stokSementara.get(kode)!;
    if (sisa <= 0) {
      console.log(`Menu ${menu.nama} habis / stok tidak cukup.`);
      continue;
    }

    // Jumlah porsi harus 1 sampai sisa stok, diulang sampai valid
    let porsi: number | null = null;
    while (porsi === null) {
      porsi = await bacaAngka(`Jumlah porsi (1-${sisa}): `, 1, sisa);
      if (porsi === null) console.log(`Jumlah porsi tidak valid (harus 1 sampai ${sisa}).`);
    }

    keranjang.push({
      kode: menu.kode,
      nama: menu.nama,
      harga: menu.harga,
      porsi,
      subtotal: menu.harga * porsi,
    });
    stokSementara.set(kode, sisa - porsi);
    console.log(`Ditambahkan: ${menu.nama} x${porsi} = ${rupiah(menu.harga * porsi)}`);

    const lagi = (await tanya("Tambah menu lain? (y/n): ")).toLowerCase();
    tambahLagi = lagi === "y";
  }

  // Waktu pengambilan
  let menit: number | null = null;
  while (menit === null) {
    menit = await bacaAngka("Diambil berapa menit lagi (10-120): ", 10, 120);
    if (menit === null) console.log("Waktu pengambilan harus 10 sampai 120 menit.");
  }

  // Metode pembayaran
  let pilihBayar: number | null = null;
  while (pilihBayar === null) {
    pilihBayar = await bacaAngka("Metode bayar (1 QRIS, 2 Kupon, 3 Tunai): ", 1, 3);
    if (pilihBayar === null) console.log("Pilihan metode tidak valid.");
  }
  const metode = daftarMetode[pilihBayar - 1];

  // Hitung total, buat nomor pesanan
  const total = keranjang.reduce((jumlah, it) => jumlah + it.subtotal, 0);
  const pesanan: Pesanan = {
    noPesanan: buatNomorPesanan(),
    pelanggan: nama,
    items: keranjang,
    total,
    metode,
    statusBayar: metode === "Tunai" ? "Belum Lunas" : "Lunas",
    menitAmbil: menit,
    status: "Menunggu",
  };

  // Kurangi stok, simpan pesanan
  for (const it of keranjang) cariMenu(it.kode)!.stok -= it.porsi;
  semuaPesanan.push(pesanan);
  pesananPerNomor.set(pesanan.noPesanan, pesanan);

  console.log("\nPesanan berhasil dibuat.");
  cetakNota(pesanan);
}

async function cekPesanan(): Promise<void> {
  console.log("\n=== CEK PESANAN ===");
  const no = (await tanya("No. Pesanan: ")).toUpperCase();
  const p = pesananPerNomor.get(no);
  if (!p) {
    console.log("Pesanan tidak ditemukan.");
    return;
  }
  cetakNota(p);
}

async function menuPembeli(): Promise<void> {
  while (true) {
    console.log("\n=== MENU PEMBELI ===");
    console.log("1. Lihat menu\n2. Buat pesanan\n3. Cek pesanan\n0. Kembali");
    const pilih = await bacaAngka("Pilih (0-3): ", 0, 3);
    if (pilih === null) {
      console.log("Input tidak valid.");
      continue;
    }
    if (pilih === 0) return;
    if (pilih === 1) lihatMenu();
    else if (pilih === 2) await buatPesanan();
    else await cekPesanan();
  }
}

// ===================== MENU PENJUAL =====================
async function updateStatus(): Promise<void> {
  console.log("\n=== UPDATE STATUS PESANAN ===");
  const no = (await tanya("No. Pesanan: ")).toUpperCase();
  const p = pesananPerNomor.get(no);
  if (!p) {
    console.log("Pesanan tidak ditemukan.");
    return;
  }
  if (p.status === "Selesai") {
    console.log("Status sudah Selesai, tidak bisa diubah lagi.");
    return;
  }

  const berikutnya = urutanStatus[urutanStatus.indexOf(p.status) + 1];
  const yakin = (await tanya(`Ubah status ${p.status} -> ${berikutnya}? (y/n): `)).toLowerCase();
  if (yakin !== "y") {
    console.log("Perubahan dibatalkan.");
    return;
  }

  // Saat pesanan diserahkan, nama pengambil harus sama dengan nama pemesan
  if (berikutnya === "Selesai") {
    let cocok = false;
    while (!cocok) {
      const pengambil = await tanya("Nama pengambil: ");
      if (pengambil.toLowerCase() === p.pelanggan.toLowerCase()) cocok = true;
      else console.log("Nama tidak cocok dengan nama pemesan.");
    }
  }

  p.status = berikutnya;
  if (berikutnya === "Selesai" && p.metode === "Tunai") p.statusBayar = "Lunas";
  console.log(`Status pesanan ${p.noPesanan} berhasil diubah menjadi ${p.status}.`);
}

async function daftarPesanan(): Promise<void> {
  console.log("\n=== DAFTAR PESANAN ===");
  if (semuaPesanan.length === 0) {
    console.log("Belum ada pesanan.");
    return;
  }

  let filter: number | null = null;
  while (filter === null) {
    filter = await bacaAngka("Filter (1 aktif, 2 semua): ", 1, 2);
    if (filter === null) console.log("Pilihan filter tidak valid.");
  }

  const hasil = filter === 1 ? semuaPesanan.filter((p) => p.status !== "Selesai") : semuaPesanan;
  if (hasil.length === 0) {
    console.log("Tidak ada pesanan sesuai filter.");
    return;
  }

  console.log("No. Pesanan  Pelanggan   Total       Metode  Bayar        Status");
  for (const p of hasil) {
    console.log(
      `${p.noPesanan.padEnd(13)}${p.pelanggan.padEnd(12)}${rupiah(p.total).padEnd(12)}` +
        `${p.metode.padEnd(8)}${p.statusBayar.padEnd(13)}${p.status}`
    );
  }
  console.log(`Jumlah: ${hasil.length} pesanan`);
}

function rekapDanStok(): void {
  console.log("\n=== REKAP PENJUALAN & STOK ===");
  const porsiPerMenu = new Map<string, number>();
  const omzetPerMetode = new Map<Metode, number>();
  for (const m of daftarMetode) omzetPerMetode.set(m, 0);
  const pelangganUnik = new Set<string>();
  let selesai = 0;

  for (const p of semuaPesanan) {
    if (p.status === "Selesai") selesai++;
    pelangganUnik.add(p.pelanggan.toLowerCase());
    omzetPerMetode.set(p.metode, omzetPerMetode.get(p.metode)! + p.total);
    for (const it of p.items) {
      porsiPerMenu.set(it.nama, (porsiPerMenu.get(it.nama) ?? 0) + it.porsi);
    }
  }

  let omzetTotal = 0;
  omzetPerMetode.forEach((v) => (omzetTotal += v));

  console.log(`Total pesanan     : ${semuaPesanan.length}`);
  console.log(`Aktif / Selesai   : ${semuaPesanan.length - selesai} / ${selesai}`);
  console.log(`Pelanggan unik    : ${pelangganUnik.size}`);
  console.log("Porsi terjual per menu:");
  if (porsiPerMenu.size === 0) console.log("  (belum ada)");
  porsiPerMenu.forEach((porsi, nama) => console.log(`  ${nama}: ${porsi} porsi`));
  console.log("Omzet per metode bayar:");
  omzetPerMetode.forEach((v, metode) => console.log(`  ${metode}: ${rupiah(v)}`));
  console.log(`Omzet total       : ${rupiah(omzetTotal)}`);
  console.log("Sisa stok:");
  for (const m of daftarMenu) console.log(`  ${m.nama}: ${m.stok}`);
}

async function menuPenjual(): Promise<void> {
  while (true) {
    console.log("\n=== MENU PENJUAL ===");
    console.log("1. Update status pesanan\n2. Daftar pesanan\n3. Rekap & stok\n0. Kembali");
    const pilih = await bacaAngka("Pilih (0-3): ", 0, 3);
    if (pilih === null) {
      console.log("Input tidak valid.");
      continue;
    }
    if (pilih === 0) return;
    if (pilih === 1) await updateStatus();
    else if (pilih === 2) await daftarPesanan();
    else rekapDanStok();
  }
}

// ===================== PROGRAM UTAMA =====================
async function main(): Promise<void> {
  console.log("==============================================");
  console.log("   PRE-ORDER KEDAI JAKARTA 48 (06.00 - 15.00)");
  console.log("==============================================");
  while (true) {
    console.log("\n1. Pembeli\n2. Penjual\n0. Keluar");
    const pilih = await bacaAngka("Pilih peran (0-2): ", 0, 2);
    if (pilih === null) {
      console.log("Input tidak valid.");
      continue;
    }
    if (pilih === 0) {
      console.log("Terima kasih, sampai jumpa.");
      rl.close();
      return;
    }
    if (pilih === 1) await menuPembeli();
    else await menuPenjual();
  }
}

main();
