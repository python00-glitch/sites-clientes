// Agenda de apresentações do Tô Aqui Bar.
// Para atualizar: adicione um objeto por noite. date = AAAA-MM-DD, time = HH:MM.
// genre: rock | anos80 | forro | sertanejo. couvert em reais (null = consultar).
// demo: true marca datas ilustrativas da prévia (aparecem com aviso no site).

export const GENRES = {
  rock: { label: 'Rock', color: '#ff3b3b' },
  anos80: { label: 'Anos 80', color: '#ff4fd8' },
  forro: { label: 'Forró', color: '#ffb020' },
  sertanejo: { label: 'Sertanejo', color: '#7fd34e' },
};

export const EVENTS = [
  // ---- Noites que já rolaram (cartazes reais do Instagram) ----
  { date: '2026-07-04', time: '20:00', genre: 'forro', title: 'Forró Karro Kebrado', subtitle: 'Ao vivo e mais gostoso', couvert: null, poster: 'img/ig/cartaz-forro-2.jpg', extras: ['Caldos deliciosos'] },
  { date: '2026-08-01', time: '20:30', genre: 'rock', title: 'Jacke Ruas & Mauro Malkavian', subtitle: 'Rock cover · Sarzedo Metal Produções', couvert: 5, poster: 'img/ig/cartaz-rock.jpg', extras: ['Sábado é dia de rock'] },
  { date: '2026-08-15', time: '20:30', genre: 'anos80', title: 'Anos 80 com DJ Max Dee', subtitle: 'Clima retrô · Sarzedo Retrô', couvert: 5, poster: 'img/ig/cartaz-anos80.jpg', extras: ['Os clássicos que nunca saem de moda'] },
  { date: '2026-09-26', time: '20:00', genre: 'forro', title: 'Forró Karro Kebrado', subtitle: 'Ao vivo e mais gostoso', couvert: null, poster: 'img/ig/cartaz-forro-1.jpg', extras: [] },

  // ---- Prévia: datas ilustrativas com os artistas da casa ----
  { date: '2026-12-05', time: '20:30', genre: 'rock', title: 'Jacke Ruas & Mauro Malkavian', subtitle: 'Rock cover · Sarzedo Metal Produções', couvert: 5, poster: 'img/ig/cartaz-rock.jpg', extras: ['Sábado é dia de rock'], demo: true },
  { date: '2026-12-11', time: '20:30', genre: 'anos80', title: 'Anos 80 com DJ Max Dee', subtitle: 'Os clássicos que nunca saem de moda', couvert: 5, poster: 'img/ig/cartaz-anos80.jpg', extras: [], demo: true },
  { date: '2026-12-12', time: '20:00', genre: 'forro', title: 'Forró Karro Kebrado', subtitle: 'Ao vivo e mais gostoso', couvert: null, poster: 'img/ig/cartaz-forro-1.jpg', extras: ['Caldos deliciosos'], demo: true },
  { date: '2026-12-19', time: '20:30', genre: 'sertanejo', title: 'Sábado Sertanejo com Guégueu Dias', subtitle: 'Música ao vivo', couvert: 0, poster: 'img/ig/cartaz-sertanejo.jpg', extras: ['Baldinho de Brahma: 5 un. por R$ 35'], demo: true },
  { date: '2026-12-26', time: '20:30', genre: 'rock', title: 'Jacke Ruas & Mauro Malkavian', subtitle: 'Uma noite de clássicos do rock', couvert: 5, poster: 'img/ig/cartaz-rock-2.jpg', extras: ['Sábado é dia de rock'], demo: true },
  { date: '2027-01-09', time: '20:00', genre: 'forro', title: 'Forró Karro Kebrado', subtitle: 'Ao vivo e mais gostoso', couvert: null, poster: 'img/ig/cartaz-forro-2.jpg', extras: [], demo: true },
  { date: '2027-01-16', time: '20:30', genre: 'rock', title: 'Jacke Ruas & Mauro Malkavian', subtitle: 'Rock cover', couvert: 5, poster: 'img/ig/cartaz-rock.jpg', extras: [], demo: true },
  { date: '2027-01-23', time: '20:30', genre: 'anos80', title: 'Anos 80 com DJ Max Dee', subtitle: 'Clima retrô', couvert: 5, poster: 'img/ig/cartaz-anos80.jpg', extras: [], demo: true },
];
