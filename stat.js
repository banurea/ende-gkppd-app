/* Statistik pengunjung Ende GKPPD — tanpa akun, tanpa cookie.
 * - "kunjungan"  : +1 setiap kali halaman/aplikasi dibuka (per sesi browser)
 * - "pengunjung" : +1 sekali per HP/browser
 * - wilayah      : provinsi (Indonesia) atau negara, sekali per HP/browser.
 *   Lokasi diperkirakan dari jaringan internet (GeoJS); alamat IP tidak disimpan.
 * Penghitung: Abacus (abacus.jasoncameron.dev). Dipakai juga oleh statistik/index.html.
 */
(function (w) {
  var API = 'https://abacus.jasoncameron.dev';
  var NS = 'ende-gkppd-banurea';

  // [kunci, nama provinsi, nama lain dari layanan lokasi...]
  var PROV = [
    ['aceh', 'Aceh'], ['sumut', 'Sumatera Utara', 'north sumatra'], ['sumbar', 'Sumatera Barat', 'west sumatra'],
    ['riau', 'Riau'], ['kepri', 'Kepulauan Riau', 'riau islands'], ['jambi', 'Jambi'],
    ['sumsel', 'Sumatera Selatan', 'south sumatra'], ['babel', 'Kep. Bangka Belitung', 'bangka belitung islands', 'bangka belitung', 'kepulauan bangka belitung'],
    ['bengkulu', 'Bengkulu'], ['lampung', 'Lampung'],
    ['dki', 'DKI Jakarta', 'jakarta', 'special capital region of jakarta', 'daerah khusus ibukota jakarta'],
    ['jabar', 'Jawa Barat', 'west java'], ['banten', 'Banten'], ['jateng', 'Jawa Tengah', 'central java'],
    ['diy', 'DI Yogyakarta', 'yogyakarta', 'special region of yogyakarta', 'daerah istimewa yogyakarta'],
    ['jatim', 'Jawa Timur', 'east java'], ['bali', 'Bali'],
    ['ntb', 'Nusa Tenggara Barat', 'west nusa tenggara'], ['ntt', 'Nusa Tenggara Timur', 'east nusa tenggara'],
    ['kalbar', 'Kalimantan Barat', 'west kalimantan'], ['kalteng', 'Kalimantan Tengah', 'central kalimantan'],
    ['kalsel', 'Kalimantan Selatan', 'south kalimantan'], ['kaltim', 'Kalimantan Timur', 'east kalimantan'],
    ['kaltara', 'Kalimantan Utara', 'north kalimantan'],
    ['sulut', 'Sulawesi Utara', 'north sulawesi'], ['gorontalo', 'Gorontalo'], ['sulteng', 'Sulawesi Tengah', 'central sulawesi'],
    ['sulbar', 'Sulawesi Barat', 'west sulawesi'], ['sulsel', 'Sulawesi Selatan', 'south sulawesi'],
    ['sultra', 'Sulawesi Tenggara', 'southeast sulawesi'], ['maluku', 'Maluku'], ['malut', 'Maluku Utara', 'north maluku'],
    ['papua', 'Papua'], ['pabar', 'Papua Barat', 'west papua'], ['papsel', 'Papua Selatan', 'south papua'],
    ['papteng', 'Papua Tengah', 'central papua'], ['pappeg', 'Papua Pegunungan', 'highland papua'],
    ['pbd', 'Papua Barat Daya', 'southwest papua']
  ];
  var NEG = {
    MY: 'Malaysia', SG: 'Singapura', TL: 'Timor Leste', AU: 'Australia', NZ: 'Selandia Baru', JP: 'Jepang',
    KR: 'Korea Selatan', TW: 'Taiwan', HK: 'Hong Kong', CN: 'Tiongkok', SA: 'Arab Saudi', AE: 'Uni Emirat Arab',
    NL: 'Belanda', DE: 'Jerman', GB: 'Inggris', US: 'Amerika Serikat', CA: 'Kanada'
  };

  function slug(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function provKey(region) {
    var r = slug(region);
    for (var i = 0; i < PROV.length; i++) {
      for (var j = 1; j < PROV[i].length; j++) if (slug(PROV[i][j]) === r) return PROV[i][0];
    }
    return 'lainnya';
  }
  function hit(k) { return fetch(API + '/hit/' + NS + '/' + k).then(function (r) { return r.json(); }).catch(function () { return null; }); }
  function get(k) {
    return fetch(API + '/get/' + NS + '/' + k).then(function (r) { return r.ok ? r.json() : { value: 0 }; })
      .then(function (j) { return j.value || 0; }).catch(function () { return null; });
  }

  w.EndeStat = { API: API, NS: NS, PROV: PROV, NEG: NEG, get: get };

  // Hanya situs resmi yang dihitung (tes di komputer sendiri tidak ikut).
  if (location.hostname !== 'banurea.github.io') return;
  try {
    if (!sessionStorage.getItem('eg_kunjungan')) { sessionStorage.setItem('eg_kunjungan', '1'); hit('kunjungan'); }
    if (!localStorage.getItem('eg_pengunjung')) {
      localStorage.setItem('eg_pengunjung', String(Date.now()));
      hit('pengunjung');
      fetch('https://get.geojs.io/v1/ip/geo.json').then(function (r) { return r.json(); }).then(function (g) {
        var cc = (g.country_code || '').toUpperCase();
        hit(cc === 'ID' ? 'wil-' + provKey(g.region) : 'neg-' + (NEG[cc] ? cc.toLowerCase() : 'lainnya'));
      }).catch(function () { hit('wil-tidak-diketahui'); });
    }
  } catch (e) { /* mode privat: abaikan */ }
})(window);
