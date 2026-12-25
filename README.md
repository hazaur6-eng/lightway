# LightWay

İslami veb tətbiq: namaz vaxtları, Quran, qiblə, təsbeh, dualar və kitablar.
Tamamilə bir Cloudflare Worker üzərində işləyir.

| Hissə | Harada |
| --- | --- |
| Sayt (React + Vite) | `src/`, `public/` |
| API (kitablar, admin girişi, statistika) | `worker/` |
| Baza və PDF faylları | Durable Object daxilindəki SQLite (`worker/library.ts`) |
| Cloudflare ayarları | `wrangler.jsonc` |

Bazanı əl ilə yaratmaq lazım deyil, ilk deploy zamanı özü yaranır.

## Cloudflare-ə yükləmək

Node.js 20.19 və ya daha yeni versiya lazımdır.

```sh
npm install
npx wrangler login
npm run deploy
npx wrangler secret put ADMIN_PASSWORD
```

Sonuncu əmr admin panelin (`/admin`) parolunu soruşur. Uzun və təsadüfi parol
seçin. Parolu dəyişəndə bütün açıq admin sessiyaları bağlanır.

Sonrakı yeniləmələr üçün yalnız `npm run deploy` kifayətdir. Kitablar və
statistika deploy zamanı silinmir.

## Lokal işlətmək

`.dev.vars.example` faylını `.dev.vars` adı ilə kopyalayın, sonra:

```sh
npm run preview
```

Sayt http://localhost:8787 ünvanında açılır. Kodu dəyişərkən dərhal yenilənmə
üçün iki terminalda `npm run dev:api` və `npm run dev` işlədin.

Yoxlamalar: `npm run typecheck` və `npm run check`.

## Namaz vaxtları

Vaxtlar namazvaxti.az saytının aylıq cədvəlindən götürülür (`worker/prayer-times.ts`)
və bazada saxlanılır. Buna görə həmin sayt müvəqqəti açılmasa da, ayın saxlanmış
vaxtları göstərilir. Cədvəlin quruluşu dəyişsə, səhv vaxt əvəzinə xəta göstərilir.

## Kitablar

Kitablar `/admin` səhifəsindən əlavə olunur (PDF, ən çoxu 95 MB). Köhnə saytda
koda yazılmış dörd kitabın PDF faylları bu repo-da yoxdur, ona görə onları
yenidən yükləmək lazımdır:

| Ad | Müəllif | Təsvir |
| --- | --- | --- |
| Sadece Allah'a Bağlılık 2 | Naməlum | Yalnız Allaha bağlılıq mövzusunda İslami kitab. |
| Kayıp Besmele | Serhat Ahmet Tan | Bəsmələ mövzusunda dərin düşüncələr. |
| İslamda Anne Baba Hakkı | İbnul Cevzi | İslamda valideyn haqları haqqında klassik əsər. |
| İslamda Cinsellik | Arif Tekin | İslamda ailə həyatı və cinsellik mövzusunda araşdırma. |

## Quran mealı

Oxucu Quran səhifəsində iki meal arasında seçim edir (seçim brauzerdə saxlanır):

- **Azərbaycanca:** Vasim Məmmədəliyev, Ziya Bünyadov (standart).
- **Türkcə, şərhlə:** Prof. Dr. Gazi Özdemir, "Son Davet Kuran". Mətn `public/meal/<surə>.json` fayllarındadır:
  `[{ "from", "to", "text", "notes" }]`. `from` və `to` fərqlidirsə, kitabda həmin ayələr birlikdə tərcümə olunub.
  Mətn skan edilmiş kitabdan proqramla oxunub, ona görə tək-tək hərf səhvləri ola bilər.
