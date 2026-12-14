# wallet-delegation-guard (Bahasa Indonesia)

Alat baris perintah dan library *read-only* untuk memeriksa apakah sebuah
alamat EVM memasang **delegasi EIP-7702** di tiap chain — sebelum alamat itu
diisi dana, dipakai mint, atau dipercaya menerima klaim.

Sejak EIP-7702 aktif, alamat wallet biasa bisa menunjuk ke kontrak yang
bertindak dengan kewenangan penuh alamat tersebut di chain itu. Smart account
memakainya secara sah. Penyerang yang mendapatkan private key juga memakainya:
delegasi tetap terpasang, dan dana yang nanti masuk ke alamat itu bisa disapu
oleh kontrak delegate. Memeriksa satu chain di satu explorer mudah terlewat;
alat ini memeriksa sembilan chain dalam satu perintah dan tidak akan menyebut
chain yang tidak terjangkau sebagai "bersih".

**Alat ini tidak pernah meminta private key atau seed phrase, tidak pernah
menandatangani transaksi, dan hanya mengirim `eth_chainId` dan
`eth_getCode`.** Satu-satunya yang keluar dari komputer Anda adalah alamat
yang Anda ketik, dikirim ke endpoint RPC di
[`src/chains.js`](src/chains.js) — atau ke node Anda sendiri lewat `--rpc`.

## Mulai cepat

Butuh Node.js 18 atau lebih baru. Tanpa dependensi.

```bash
git clone https://github.com/baronxtr/wallet-delegation-guard.git
cd wallet-delegation-guard
node bin/cli.js 0xd8dA6BF26964aF9D7eed9e03E53415D37aA96045
```

## Membaca hasil

- **plain EOA** — tidak ada kode di chain itu, tidak ada delegasi saat ini.
- **DELEGATED to 0x…** — designator EIP-7702 menunjuk ke kontrak tersebut.
  Ini **bukan bukti alamat sudah dibobol**: smart account sah memang
  mendelegasikan. Tetapi kalau delegate-nya tidak Anda kenali, jangan isi
  dana atau pakai alamat itu sebelum paham. Mencabut delegasi butuh transaksi
  yang ditandatangani alamat itu sendiri; kalau penyerang juga memegang
  key-nya, delegasi bisa dipasang lagi — anggap alamat itu hangus dan pindah
  ke alamat baru.
- **contract** — alamat berisi bytecode lain (smart contract / smart account).
- **unknown** — endpoint RPC tidak menjawab atau menjawab untuk chain ID yang
  salah. Unknown tidak pernah dilaporkan sebagai bersih.

Kode keluar: `0` tidak ada delegasi, `2` ada delegasi yang perlu ditinjau,
`3` tidak ada chain yang berhasil diperiksa, `64` kesalahan penggunaan.

Dokumentasi lengkap dalam Bahasa Inggris: [README.md](README.md).
Lisensi: [MIT](LICENSE).
