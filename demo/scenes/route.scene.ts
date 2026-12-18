import { scene } from 'video-demo/scene';

scene('route-recommendation', { title: 'Dari tujuan ke rute yang lebih aman', blurb: 'NYARIS memindai peta dan merekomendasikan rute dengan lebih sedikit titik rawan.' }, async ({ actor, page, shot }) => {
  await actor.beat(1200);
  await actor.click(page.getByText('Telusuri tujuan di sini'));
  await actor.settle();
  await actor.say('Di NYARIS, perjalanan dimulai dengan memilih tujuan.');
  const input = page.getByPlaceholder('Mau ke mana?');
  await actor.fill(input, 'Alun-Alun');
  await actor.settle();
  await actor.click(page.getByText('Alun-Alun Sidoarjo', { exact: true }));
  await actor.settle();
  await actor.say('NYARIS kemudian membandingkan rute berdasarkan titik rawan yang terverifikasi.');
  await actor.spotlight(page.getByText('Rekomendasi aman NYARIS'), 'Rute ini dipilih sebagai rekomendasi aman NYARIS karena tidak memiliki titik rawan terverifikasi.', { scale: 1.5, stay: true });
  await shot('recommended-route');
  await actor.beat(1000);
});
