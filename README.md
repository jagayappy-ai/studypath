# StudyPath

StudyPath — Oʻzbekistonlik oʻquvchilar uchun universitet tanlash va unga kirishga tayyorlanish sayti. Sayt xorijiy va Oʻzbekiston universitetlarining talablarini, hujjatlarini, muddatlarini, narxlarini, stipendiyalarini hamda bosqichma-bosqich tayyorgarlik rejasini koʻrsatadi.

Sayt uch tilda ishlaydi: **oʻzbekcha (lotin, asosiy til)**, **ruscha** va **inglizcha**. Kunduzgi va tungi rejimlari bor.

Saytdagi maʼlumotlar **haqiqiy manbalardan** olinadi va **oʻzi yangilanadi** (pastdagi “Maʼlumotlar” boʻlimiga qarang). Sayt telefonga ilova sifatida oʻrnatiladi (PWA) va 320 px dan katta ekranlargacha toʻgʻri ishlaydi.

> Saytdan foydalanish uchun hisob kerak. Hisobga kirmagan mehmon faqat `/welcome`, `/login`, `/register`, `/privacy` va `/terms` sahifalarini koʻradi. Hisoblar va foydalanuvchi maʼlumotlari **Supabase**da saqlanadi.

Jonli sayt: **https://studypath-uz.vercel.app**
Admin panel: **https://studypath-admin.vercel.app** (saytda unga havola yoʻq, faqat administratorlar kira oladi)

---

## 1. Kompyuterda ishga tushirish

Kerakli dastur: **Node.js 20 yoki undan yangi** ([nodejs.org](https://nodejs.org) dan yuklab oling).

```bash
npm install            # kutubxonalarni oʻrnatish (faqat birinchi marta)
cp .env.example .env   # soʻng .env ichiga Supabase manzili va kalitini yozing (3-boʻlim)
npm run dev            # saytni ishga tushirish
```

Soʻng brauzerda **http://localhost:5173** manzilini oching.

Boshqa buyruqlar:

| Buyruq                 | Nima qiladi                                             |
| ---------------------- | ------------------------------------------------------- |
| `npm run build`        | Tayyor (production) versiyani `dist/` papkasiga yigʻadi |
| `npm run preview`      | Yigʻilgan versiyani lokal koʻrish                       |
| `npm run lint`         | ESLint bilan kodni tekshirish                           |
| `npm run format`       | Prettier bilan kodni formatlash                         |
| `npm run typecheck`    | TypeScript xatolarini tekshirish                        |
| `npm run data:update`  | Barcha manbalardan maʼlumotlarni yuklab, Supabase’ga yozish |
| `npm run data:sync`    | Yuklangan maʼlumotlarni Supabase’ga qayta yozish        |
| `npm run check:data`   | Saytda maʼlumot fayllari yoʻqligini tekshirish          |
| `npm run dev:admin`    | Admin panelni ishga tushirish (http://localhost:5174)    |
| `npm run build:admin`  | Admin panelni `dist-admin/` ga yigʻish                  |
| `npm run admin:create` | Admin hisobini yaratish (6-boʻlim)                      |
| `npm run icons`        | Logotipdan favicon va ilova ikonkalarini yaratish       |
| `npm run test:e2e`     | Playwright testlari (avval `build` va `build:admin`)    |
| `npm run db:push`      | Yangi migratsiyalarni Supabase bazasiga yuborish        |
| `npm run db:types`     | Bazadan TypeScript turlarini qayta yaratish             |

---

## 2. Vercel’ga bepul joylash (sayt doim onlayn boʻladi)

Vercel’ga joylagandan keyin sayt `https://studypath.vercel.app` kabi havolada doim ishlaydi — kompyuteringizda hech narsa ishga tushirib turish shart emas.

### 1-usul: GitHub orqali (tavsiya etiladi)

1. [github.com](https://github.com) da yangi repozitoriy yarating (masalan, `studypath`).
2. Loyihani GitHub’ga yuklang:
   ```bash
   git init
   git add .
   git commit -m "StudyPath"
   git branch -M main
   git remote add origin https://github.com/<foydalanuvchi-nomingiz>/studypath.git
   git push -u origin main
   ```
3. [vercel.com](https://vercel.com) saytiga GitHub akkauntingiz bilan kiring.
4. **Add New → Project** tugmasini bosing va `studypath` repozitoriysini tanlang (**Import**).
5. Vercel sozlamalarni oʻzi aniqlaydi (Framework: **Vite**, Build command: `npm run build`, Output: `dist`). Hech narsani oʻzgartirmasdan **Deploy** tugmasini bosing.
6. 1–2 daqiqadan soʻng sayt tayyor boʻladi. Manzilni **Settings → Domains** boʻlimida `studypath.vercel.app` ga oʻzgartirishingiz mumkin (agar bu nom band boʻlmasa).

Shundan keyin GitHub’ga har safar `git push` qilganingizda Vercel saytni avtomatik yangilaydi.

### 2-usul: Vercel CLI orqali

```bash
npm install -g vercel
vercel          # birinchi marta: savollarga javob bering
vercel --prod   # asosiy manzilga joylash
```

`vercel.json` fayli allaqachon tayyor: u sahifalar orasidagi oʻtishlar (`/university/mit` kabi havolalar) toʻgʻri ishlashini va Hipolabs katalogi uchun proksini taʼminlaydi.

---

## 3. Muhit oʻzgaruvchilari (`.env`)

`.env.example` faylidan nusxa olib, `.env` deb nomlang:

| Oʻzgaruvchi                     | Maʼnosi                                                                                     |
| ------------------------------- | ------------------------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | Supabase loyiha manzili (Supabase → Project Settings → API)                                 |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Supabase’ning **publishable** (ochiq) kaliti. U brauzerga beriladi, shuning uchun xavfsiz   |
| `VITE_HIPOLABS_URL`             | Jahon universitetlari katalogi manzili (standart: `/api/hipolabs` proksi)                    |

`.env` fayli git’ga tushmaydi (`.gitignore` da). **Hech qachon `service_role` yoki boshqa maxfiy kalitni saytga yoki repozitoriyga qoʻymang**: sayt faqat publishable kalit bilan ishlaydi, maʼlumotlarni esa bazadagi RLS qoidalari himoya qiladi.

Vercel’da bu oʻzgaruvchilar **Project → Settings → Environment Variables** boʻlimida (Production, Preview, Development) qoʻshiladi. CLI bilan:

```bash
vercel env add VITE_SUPABASE_URL production
vercel env add VITE_SUPABASE_PUBLISHABLE_KEY production
```

Oʻzgaruvchi qoʻshilgandan keyin saytni qayta joylang (`git push` yoki `vercel --prod`).

---

## 4. Loyiha tuzilmasi

```
src/
├── components/
│   ├── filters/   # Filtrlar paneli, saralash
│   ├── layout/    # Header, Footer, til va rejim tugmalari
│   ├── search/    # Qidiruv va avtomatik takliflar
│   ├── ui/        # Umumiy komponentlar: Button, Badge, Skeleton, Tabs...
│   └── university/ # Universitet kartasi va batafsil sahifa boʻlimlari
├── context/       # Hisob (AuthProvider), mavzu, saqlanganlar/solishtirish, xabarlar
├── hooks/         # TanStack Query hooklari, URL filtrlari va boshqalar
├── i18n/          # uz.json, ru.json, en.json tarjimalar
├── layouts/       # Sahifa karkasi
├── lib/           # Formatlash va yordamchi funksiyalar
├── pages/         # Sahifalar
├── services/      # Maʼlumotlarga kirish qatlami: hammasi Supabase’dan oʻqiladi
└── types/         # TypeScript turlari (database.ts Supabase’dan yaratiladi)

admin/             # Admin panel (alohida ilova, saytning komponentlari va tarjimalaridan foydalanadi)

supabase/
├── config.jsonc   # Auth sozlamalari (Site URL, parol uzunligi, tasdiqlashsiz kirish)
└── migrations/    # Jadvallar, RLS qoidalari va funksiyalar (SQL)
```

### Maʼlumotlar va ularning manbalari

Saytda bironta maʼlumot fayli yoʻq: universitetlar, yoʻnalishlar, ballar, talablar, kasblar va davlatlar **Supabase bazasidan** oʻqiladi (TanStack Query bilan keshlanadi). `npm run check:data` va ESLint qoidasi `src/` ga JSON yoki `data/` import qilinsa xato beradi; CI ham buni tekshiradi.

Har bir qatorda manba ustunlari bor: `source_name`, `source_url`, `fetched_at`, `verified`.

| Maʼlumot | Manba | Holati |
| --- | --- | --- |
| Oʻzbekistondagi 165 ta universitet va filial, 5 919 ta yoʻnalish, test fanlari, kvotalar, kontrakt narxi, 7 638 ta oʻtish bali (yillar boʻyicha) | [my.uzbmb.uz](https://my.uzbmb.uz/university/1) — Bilim va malakalarni baholash agentligi (DTM) | Rasmiy |
| AQShdagi 69 ta universitet: SAT/ACT oraligʻi, qabul foizi, oʻqish narxi, 10 863 ta dastur | [College Scorecard](https://collegescorecard.ed.gov) — AQSh Taʼlim vazirligi | Rasmiy |
| Xorijdagi 777 ta universitet (45 davlat): nomlar, shahar, tashkil etilgan yil, talabalar soni, sayt, fakultetlar | [Wikidata](https://www.wikidata.org) | Ochiq maʼlumot |
| Rasmiy logotiplar va kampus suratlari (muallif va litsenziya bilan) | [Wikimedia Commons](https://commons.wikimedia.org) | Ochiq maʼlumot |
| Wikidata’da yoʻq saytlar, global katalog | [Hipolabs](https://github.com/Hipo/university-domains-list) | Ochiq maʼlumot |
| Soʻm → dollar kursi | [cbu.uz](https://cbu.uz) — Markaziy bank | Rasmiy |
| 93 ta universitetning IELTS/TOEFL/SAT talablari, 26 ta dastur, 32 ta stipendiya | Qoʻlda yigʻilgan | **Tekshirilmagan** |
| Davlatlar boʻyicha odatiy talablar (910 ta universitetga umumiy yoʻl-yoʻriq) | Umumiy qoidalar | **Tekshirilmagan** |

- Rasmiy manbadan olinmagan har bir raqam saytda “Tekshirilmagan” deb belgilanadi. Maʼlumot boʻlmasa, raqam taxmin qilinmaydi: oʻrniga “Rasmiy saytdan tekshiring” va universitetning rasmiy havolasi koʻrsatiladi.
- Grant oʻtish ballari DTM saytida eʼlon qilinmaydi, shuning uchun koʻrsatilmaydi.
- DTM test tuzilmasi: 1-fan 30 × 3,1 = 93, 2-fan 30 × 2,1 = 63, majburiy blok 3 × 10 × 1,1 = 33, jami 189 (`src/lib/dtm.ts`).
- Admin panelda kiritilgan qiymatlar saytda birinchi koʻrsatiladi va avtomatik yangilanishda oʻzgarmaydi.

### Maʼlumotlar qanday yangilanadi

```
scripts/
├── fetch-uzbekistan.mjs  # my.uzbmb.uz: universitetlar, yoʻnalishlar, ballar
├── fetch-scorecard.mjs   # College Scorecard API (SCORECARD_API_KEY kerak)
├── fetch-wikidata.mjs    # Wikidata: xorijiy va oʻzbek universitetlari haqidagi faktlar
├── fetch-faculties.mjs   # Wikidata: fakultetlar → yoʻnalishlar
├── fetch-hipolabs.mjs    # Hipolabs katalogi
├── fetch-rates.mjs       # Markaziy bank kursi
├── fetch-media.mjs       # Logotip va suratlar → Supabase Storage (media)
├── sync-supabase.mjs     # Hammasini Supabase jadvallariga yozadi
└── update-data.mjs       # Yuqoridagilarning hammasini ketma-ket ishga tushiradi va sync_runs ga yozadi
```

- Skriptlar Supabase’ga **service role** kaliti bilan yozadi. Bu kalit faqat kompyuterdagi `.env.local` faylida (git’ga tushmaydi) va GitHub’da `SUPABASE_SERVICE_ROLE_KEY` secret sifatida turadi — saytda ham, repozitoriyda ham yoʻq.
- **GitHub Actions** (`.github/workflows/update-data.yml`) har oyning 1-sanasida va iyul–sentabr oylarida har kuni ishga tushadi. Har bir ishga tushish `sync_runs` jadvaliga yoziladi va admin panelda koʻrinadi.
- Admin paneldagi «Hozir yangilash» tugmasi soʻrov qoldiradi; `.github/workflows/sync-requests.yml` uni 10 daqiqa ichida topib, yangilashni boshlaydi.
- Biror manba ishlamasa, eski maʼlumot saqlanib qoladi, workflow esa xato bilan tugaydi (GitHub email yuboradi).
- Admin tahrirlagan yoki oʻchirgan universitetlarga avtomatik yangilash tegmaydi.

### Servislar

```ts
getUniversities(filters)    // filtrlangan, saralangan, sahifalangan roʻyxat (browse_universities)
getUniversityById(id)      // bitta universitet: talablar, dasturlar, stipendiyalar
searchByField(field)       // yoʻnalish nomi boʻyicha qidiruv (3 tilda)
searchByProfession(query)  // kasb boʻyicha qidiruv (3 tilda)
searchUniversityNames(q)   // universitetni nomi boʻyicha topish
```

Hammasi `Promise` qaytaradi va Supabase’dan oʻqiydi (`src/services/`).

---

## 5. Supabase: hisoblar va maʼlumotlar bazasi

### Hisob qanday ishlaydi

- Roʻyxatdan oʻtish: ism, elektron pochta va parol (kamida 8 belgi, harf va raqam). Keyin «Pochtangizni tekshiring» oynasi chiqadi: manzil, Spam papkasi haqida eslatma, «Xatni qayta yuborish» (60 soniyada bir marta), «Pochta manzilini oʻzgartirish» va kirish sahifasiga havola. Xatdagi havola `/auth/callback` sahifasini ochadi: pochta tasdiqlanadi, foydalanuvchi hisobga kiradi va bosh sahifaga oʻtadi. Muddati oʻtgan yoki ishlatilgan havolada tushunarli xabar va yangi xat soʻrash imkoni bor.
- Pochtasi tasdiqlanmagan hisob bilan kirishga urinilsa, sababi aytiladi va xatni qayta yuborish tugmasi chiqadi.
- Parolni tiklash: kirish sahifasida «Parolni unutdingizmi?» → `/forgot-password`. Javob har doim bir xil («Agar bu email roʻyxatdan oʻtgan boʻlsa, xat yuborildi»), shuning uchun qaysi pochta roʻyxatdan oʻtgani bilinmaydi. Xatdagi havola `/reset-password` ni ochadi: yangi parol (kuchlilik koʻrsatkichi bilan) ikki marta yoziladi, keyin foydalanuvchi hisobga kirgan boʻladi. Parol oʻzgargach «Parolingiz oʻzgartirildi» xabari pochtaga keladi.
- Soxta pochtalardan himoya: manzil formati saytda va bazada tekshiriladi; vaqtinchalik pochta domenlari (`blocked_email_domains` jadvali, admin panelda tahrirlanadi) bilan roʻyxatdan oʻtib boʻlmaydi. Bu tekshiruv Supabase Auth hook’i (`hook_before_user_created`) orqali ham ishlaydi, yaʼni saytni chetlab API orqali ham oʻtib boʻlmaydi. 48 soat ichida tasdiqlanmagan hisoblar har kuni soat 03:15 (UTC) da `pg_cron` orqali oʻchiriladi (`cleanup_unconfirmed_users()`), ularning barcha qatorlari ham birga oʻchadi.
- Kirish: elektron pochta va parol. Xatolar (notoʻgʻri parol, juda koʻp urinish, internet yoʻq) uch tilda tushunarli qilib koʻrsatiladi.
- Sessiya brauzerda saqlanadi: sahifa yangilansa yoki yangi oyna ochilsa ham foydalanuvchi hisobda qoladi. «Meni eslab qol» belgilanmasa, brauzer yopilganda sessiya oʻchadi. «Chiqish» sessiyani butunlay oʻchiradi.
- Hisobga kirmagan mehmon faqat `/welcome`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/auth/callback`, `/privacy` va `/terms` ni koʻradi. Boshqa har qanday sahifa (masalan `/university/mit`) `/login` ga yoʻnaltiradi, kirgandan keyin esa oʻsha sahifaga qaytaradi. Sessiya tekshirilguncha kichik yuklanish ekrani chiqadi.
- `/profile`: ismni oʻzgartirish, parolni almashtirish (avval joriy parol tekshiriladi), saqlangan universitetlar, solishtirish roʻyxati, saqlangan qidiruvlar, «Kira olamanmi?» tekshiruvlari, chiqish va hisobni oʻchirish.
- Tanlangan til va mavzu (kunduzgi/tungi) profilga saqlanadi va boshqa qurilmada kirganda ham tiklanadi.

Kod: `src/lib/supabase.ts` (yagona Supabase mijozi), `src/context/AuthProvider.tsx` (sessiya, `useAuth()`), `src/components/auth/RouteGuards.tsx` (sahifalarni himoyalash), `src/services/userData.ts` (bazaga soʻrovlar).

### Jadvallar

| Jadval             | Nima saqlanadi                                                   |
| ------------------ | ---------------------------------------------------------------- |
| `profiles`         | Ism, tanlangan til va mavzu. Roʻyxatdan oʻtganda oʻzi yaratiladi |
| `favorites`        | Saqlangan universitetlar                                         |
| `compare_items`    | Solishtirish roʻyxati (koʻpi bilan 3 ta)                         |
| `saved_searches`   | Saqlangan qidiruvlar (soʻz va filtrlar)                          |
| `admission_checks` | «Kira olamanmi?» sahifasidagi tekshiruvlar (fanlar va ball)      |
| `abroad_checks`    | «Xorijga» tekshiruvlari (baho, sertifikat, byudjet va natija)    |

Har bir jadvalda **RLS (Row Level Security)** yoqilgan: foydalanuvchi faqat oʻz qatorlarini oʻqiy, qoʻsha, oʻzgartira va oʻchira oladi. Universitetlar, dasturlar, talablar, davlatlar va kasblar jadvallarini hisobga kirgan har kim oʻqiydi, lekin faqat administratorlar (`admins` jadvali) oʻzgartira oladi. Rasm va logotiplar `media` Storage bucket’ida. Hisobni oʻchirish `delete_account()` funksiyasi orqali boʻladi: u faqat chaqirgan foydalanuvchining oʻzini oʻchiradi, uning barcha qatorlari ham birga oʻchadi.

### Migratsiyalar

Bazadagi hamma oʻzgarishlar `supabase/migrations/` papkasidagi SQL fayllarda. Supabase CLI loyihaga oʻrnatilgan (`npx supabase ...`).

```bash
npx supabase login                                     # bir marta: brauzerda tasdiqlang
npx supabase link --project-ref mzitjslrctmbizncywmi   # bir marta: loyihani ulash
npm run db:push                                        # yangi migratsiyalarni bazaga yuborish
npx supabase config push                               # supabase/config.jsonc dagi Auth sozlamalarini yuborish
npm run db:types                                       # src/types/database.ts ni yangilash
```

Yangi oʻzgarish kerak boʻlsa: `npx supabase migration new <nom>` bilan fayl yarating, SQL yozing va `npm run db:push` qiling.

Auth sozlamalari (`supabase/config.jsonc`): Site URL — `https://studypath-uz.vercel.app`, qayta yoʻnaltirish manzillari — `https://studypath-uz.vercel.app/**` va `http://localhost:5173/**`, parol kamida 8 belgi, elektron pochtani tasdiqlash **yoqilgan**, soatiga koʻpi bilan 30 ta xat. Xat shablonlari (tasdiqlash, parolni tiklash, pochtani almashtirish, kirish havolasi, «parol oʻzgartirildi») `supabase/templates/` da: avval oʻzbekcha, keyin ruscha va inglizcha. Xatlar Supabase’ga ulangan SMTP (Gmail) orqali yuboriladi.

### Supabase uxlab qolmasligi uchun

Bepul Supabase loyihasi bir hafta soʻrov boʻlmasa toʻxtab qoladi. `.github/workflows/keep-supabase-awake.yml` haftada ikki marta (dushanba va payshanba) bazaga kichik soʻrov yuboradi. U GitHub’dagi `SUPABASE_URL` va `SUPABASE_PUBLISHABLE_KEY` repozitoriy oʻzgaruvchilaridan (**Settings → Secrets and variables → Actions → Variables**) foydalanadi.

### Testlar

```bash
npm run build && npm run build:admin
npm run test:e2e
```

Testlar haqiqiy Supabase loyihasida vaqtinchalik hisoblar yaratadi va oxirida ularni oʻchiradi. Hisoblar server kaliti bilan yaratiladi (`.env.local` dagi `SUPABASE_SERVICE_ROLE_KEY`), xat yuboradigan soʻrovlarga esa test oʻzi javob beradi, shuning uchun testlar haqiqiy xat yubormaydi. Ular roʻyxatdan oʻtish, kirish, chiqish oynasi, himoyalangan sahifalar, nom boʻyicha qidiruv, yoʻnalish sahifalari, «Xorijga» tekshiruvi, yangi versiya xabari, barcha ekran oʻlchamlari, RLS, pochtani tasdiqlash va parolni tiklash sahifalari, vaqtinchalik pochtalarni bloklash va admin panelni (oddiy foydalanuvchi kira olmasligi, universitet qoʻshish saytda koʻrinishi, «Tasdiqlanmagan» belgisi) tekshiradi. Admin testlari uchun `.env.local` da `ADMIN_EMAIL` va `ADMIN_PASSWORD` boʻlishi kerak.

---

## 6. Admin panel

Admin panel — alohida ilova (`admin/`), alohida Vercel loyihasi: **https://studypath-admin.vercel.app**. Saytda unga hech qanday havola yoʻq.

Imkoniyatlari: statistika, universitetlar (3 tilda nom va tavsif, davlat va shahar, sayt, logotip va rasm yuklash, “tekshirilgan” belgisi), qabul talablari (imtihonlar, minimal ballar, fanlar, hujjatlar, muddatlar, narx, manba havolasi), dasturlar va yillar boʻyicha oʻtish ballari, davlatlar (bayroq bilan), yoʻnalishlar va kasblar, foydalanuvchilar roʻyxati (faqat koʻrish) va maʼlumot yangilash jurnali. Uch tilda, kunduzgi/tungi rejimda, telefondan ham ishlaydi.

**Kim kira oladi.** Faqat `admins` jadvalidagi hisoblar. Boshqa hisob bilan kirilsa, “Ruxsat yoʻq” chiqadi va hisobdan chiqariladi. Bazadagi RLS ham xuddi shu qoidani tekshiradi.

**Admin hisobini yaratish** (bir marta, parol kodga yozilmaydi):

```bash
ADMIN_EMAIL=... ADMIN_PASSWORD=... npm run admin:create
```

Skript hisobni yaratadi (yoki parolini yangilaydi) va uni `admins` jadvaliga qoʻshadi.

**Vercel’ga joylash.** Shu repozitoriydan ikkinchi Vercel loyihasi (`studypath-admin`) yaratiladi. Unda `STUDYPATH_APP=admin` oʻzgaruvchisi va saytdagi kabi `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` qoʻyiladi. `scripts/vercel-build.mjs` shu oʻzgaruvchiga qarab sayt yoki admin panelni yigʻadi.

---

## Texnologiyalar

React 19 · Vite · TypeScript · Tailwind CSS 4 · React Router · react-i18next · TanStack Query · framer-motion · lucide-react · Supabase · vite-plugin-pwa · sharp · Playwright · ESLint · Prettier
