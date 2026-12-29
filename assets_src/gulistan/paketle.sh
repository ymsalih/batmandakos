#!/bin/bash
# pismis/ içindekileri tek dosyada birleştirip sıkıştırır → yetistir/public
cd "$(dirname "$(realpath "$0")")"; P=../../yetistir/public; mkdir -p ara  # draco/ ve sky.hdr zaten $P içinde
shopt -s extglob
npx gltf-transform merge pismis/!(k_@(topcu|sdayi|teyze|gkiz|gerkek)|s_*|z_*|v_*|a_*|g_*).glb ara/_hepsi.glb --merge-scenes >/dev/null && node renk.mjs ara/_hepsi.glb && npx gltf-transform draco ara/_hepsi.glb $P/gulistan.glb --method edgebreaker >/dev/null
# Oynanan beş karakter (kisi.py)
npx gltf-transform merge pismis/k_@(topcu|sdayi|teyze|gkiz|gerkek).glb ara/_kosan.glb --merge-scenes >/dev/null && npx gltf-transform draco ara/_kosan.glb $P/kosan.glb --method edgebreaker >/dev/null
# Elma Sokağı ayrı dosyada
npx gltf-transform merge pismis/s_*.glb ara/_elma.glb --merge-scenes >/dev/null && node renk.mjs ara/_elma.glb && npx gltf-transform draco ara/_elma.glb $P/elma.glb --method edgebreaker >/dev/null
# Alo Tevşo Çarşısı tablaları
npx gltf-transform merge pismis/z_*.glb ara/_carsi.glb --merge-scenes >/dev/null && node renk.mjs ara/_carsi.glb && npx gltf-transform draco ara/_carsi.glb $P/carsi.glb --method edgebreaker >/dev/null
# Turgut Özal Bulvarı (akşam): binalar, araçlar, lambalar
npx gltf-transform merge pismis/v_*.glb ara/_bulvar.glb --merge-scenes >/dev/null && node renk.mjs ara/_bulvar.glb && npx gltf-transform draco ara/_bulvar.glb $P/bulvar.glb --method edgebreaker >/dev/null
# Atatürk Bulvarı (gündüz): apartmanlar, cami, refüj, simit arabası
npx gltf-transform merge pismis/a_*.glb ara/_ata.glb --merge-scenes >/dev/null && node renk.mjs ara/_ata.glb && npx gltf-transform draco ara/_ata.glb $P/ata.glb --method edgebreaker >/dev/null
# Şehir dışı: Malabadi, Hasankeyf anıtları, kamelyalar
npx gltf-transform merge pismis/g_*.glb ara/_gezi.glb --merge-scenes >/dev/null && node renk.mjs ara/_gezi.glb && npx gltf-transform draco ara/_gezi.glb $P/gezi.glb --method edgebreaker >/dev/null
cp pismis/*.webp $P/; node renk.mjs $P/uzak*.webp; ls -la $P | awk '{print $5,$9}'

# Telefon için küçük dokulu takım (public/m)
node mobil.mjs
