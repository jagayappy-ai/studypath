# StudyPath

StudyPath — Oʻzbekistonlik oʻquvchilar uchun universitet tanlash va unga kirishga tayyorlanish sayti. Sayt xorijiy va Oʻzbekiston universitetlarining talablarini, hujjatlarini, muddatlarini, narxlarini, stipendiyalarini hamda bosqichma-bosqich tayyorgarlik rejasini koʻrsatadi.

Sayt uch tilda ishlaydi: **oʻzbekcha (lotin, asosiy til)**, **ruscha** va **inglizcha**. Kunduzgi va tungi rejimlari bor.

Saytdagi maʼlumotlar **haqiqiy manbalardan** olinadi va **oʻzi yangilanadi** (pastdagi “Maʼlumotlar” boʻlimiga qarang). Sayt telefonga ilova sifatida oʻrnatiladi (PWA) va 320 px dan katta ekranlargacha toʻgʻri ishlaydi.

> Hozircha backend va login yoʻq. Maʼlumotlar `src/services` orqali beriladi, shuning uchun keyinchalik ularni haqiqiy API bilan oson almashtirish mumkin.

---

## 1. Kompyuterda ishga tushirish

Kerakli dastur: **Node.js 20 yoki undan yangi** ([nodejs.org](https://nodejs.org) dan yuklab oling).

```bash
npm install      # kutubxonalarni oʻrnatish (faqat birinchi marta)
npm run dev      # saytni ishga tushirish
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
| `npm run data:update`  | Barcha manbalardan maʼlumotlarni qayta yuklash          |
| `npm run data:build`   | Yuklangan maʼlumotlardan sayt fayllarini yigʻish        |
| `npm run icons`        | Logotipdan favicon va ilova ikonkalarini yaratish       |
| `npm run test:e2e`     | Playwright testlari (7 xil ekran, kunduzgi/tungi rejim) |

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

| Oʻzgaruvchi          | Maʼnosi                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`  | Kelajakdagi backend manzili. Boʻsh boʻlsa, sayt `src/data` dagi maʼlumotlardan foydalanadi |
| `VITE_HIPOLABS_URL`  | Jahon universitetlari katalogi manzili (standart: `/api/hipolabs` proksi)                  |

Vercel’da bu oʻzgaruvchilar **Project → Settings → Environment Variables** boʻlimida qoʻshiladi.

---

## 4. Loyiha tuzilmasi

```
src/
├── auth/          # Kelajakdagi login/parol tizimi uchun (hozircha boʻsh)
├── components/
│   ├── filters/   # Filtrlar paneli, saralash
│   ├── layout/    # Header, Footer, til va rejim tugmalari
│   ├── search/    # Qidiruv va avtomatik takliflar
│   ├── ui/        # Umumiy komponentlar: Button, Badge, Skeleton, Tabs...
│   └── university/ # Universitet kartasi va batafsil sahifa boʻlimlari
├── context/       # Mavzu (tema), saqlanganlar/solishtirish, xabarlar
├── data/          # Kasblar, qoʻlda yigʻilgan maʼlumotlar va generated/ (avtomatik)
├── hooks/         # TanStack Query hooklari, URL filtrlari va boshqalar
├── i18n/          # uz.json, ru.json, en.json tarjimalar
├── layouts/       # Sahifa karkasi
├── lib/           # Formatlash va yordamchi funksiyalar
├── pages/         # Sahifalar
├── services/      # Maʼlumotlarga kirish qatlami (API client shu yerda)
└── types/         # TypeScript turlari
```

### Maʼlumotlar va ularning manbalari

| Maʼlumot | Manba | Holati |
| --- | --- | --- |
| Oʻzbekistondagi 165 ta universitet va filial, 5 900+ yoʻnalish, test fanlari, kvotalar, kontrakt narxi, kontrakt oʻtish ballari (yillar boʻyicha) | [my.uzbmb.uz](https://my.uzbmb.uz/university/1) — Bilim va malakalarni baholash agentligi | Rasmiy, tekshirilgan |
| Xorijdagi 777 ta universitet (45 davlat): nomlar, shahar, tashkil etilgan yil, talabalar soni, sayt | [Wikidata](https://www.wikidata.org) | Tekshirilgan |
| Rasmiy logotiplar va kampus suratlari (muallif va litsenziya bilan) | [Wikimedia Commons](https://commons.wikimedia.org) | Tekshirilgan |
| Soʻm → dollar kursi | [cbu.uz](https://cbu.uz) — Markaziy bank | Rasmiy |
| Xorijiy universitetlarning fakultetlari va yoʻnalishlari (597 ta universitet) | [Wikidata](https://www.wikidata.org) — fakultet, maktab va kafedralar | Tekshirilgan (yoʻnalishga bogʻlash bizniki) |
| Wikidata’da yoʻq saytlar, global katalog | [Hipolabs](https://github.com/Hipo/university-domains-list) | Ochiq maʼlumot |
| Xalqaro filiallar roʻyxati (Westminster, Inha, Turin, MDIS, Amity, Webster va b.) | Qoʻlda, rasmiy saytlar tekshirilgan (`scripts/manual/uz-branches.json`) | Qoʻlda |
| Oʻz imtihoni bor universitetlar va xorij davlatlarining odatiy kirish talablari (IELTS/TOEFL/Duolingo, SAT, GRE, imtihonlar, muddatlar) | Qoʻlda (`src/data/admissionRules.ts`) | **Taxminiy** |
| QS reytingi, IELTS/SAT talablari, xorijdagi oʻqish narxi, muddatlar, stipendiyalar (32 ta universitet) | Qoʻlda yigʻilgan (`src/data/foreignUniversities.ts`) | **Taxminiy** |

- Fakulteti Wikidata’da yoʻq universitetlarning yoʻnalishlari nomidan taxmin qilinadi va saytda “taxminiy” deb belgilanadi.
- DTM test tuzilmasi: 1-fan 30 × 3,1 = 93, 2-fan 30 × 2,1 = 63, majburiy blok 3 × 10 × 1,1 = 33, jami 189 (`src/lib/dtm.ts`).
- Grant oʻtish ballari manbada eʼlon qilinmaydi, shuning uchun saytda koʻrsatilmaydi (taxmin qilib yozilmaydi).
- Har bir raqam yonida manba va yangilangan sana yoki “taxminiy” belgisi koʻrsatiladi.
- **114 ta kasb** oʻzbek, rus va ingliz tilidagi sinonimlari bilan (`src/data/professions.ts`): *kiberxavfsizlik*, *кибербезопасность*, *dasturchi*, *shifokor*, *AI engineer* va h.k.

### Maʼlumotlar qanday yangilanadi

```
scripts/
├── fetch-uzbekistan.mjs  # my.uzbmb.uz: universitetlar, yoʻnalishlar, ballar
├── fetch-wikidata.mjs    # Wikidata: xorijiy va oʻzbek universitetlari haqidagi faktlar
├── fetch-faculties.mjs   # Wikidata: xorijiy universitetlar fakultetlari → yoʻnalishlar
├── fetch-hipolabs.mjs    # Hipolabs katalogi
├── fetch-rates.mjs       # Markaziy bank kursi
├── fetch-media.mjs       # Logotip va suratlar → public/logos, public/photos (WebP)
├── build-data.mjs        # Hammasini birlashtirib src/data/generated ga yozadi
└── update-data.mjs       # Yuqoridagilarning hammasini ketma-ket ishga tushiradi
```

- Yuklangan xom maʼlumotlar `data/sources/` da, sayt oʻqiydigan fayllar `src/data/generated/` va `public/data/` da saqlanadi.
- **GitHub Actions** (`.github/workflows/update-data.yml`) har oyning 1-sanasida va qabul mavsumida (iyul–sentabr) har kuni ishga tushadi. Oʻzgarish boʻlsa, commit qilib push qiladi va Vercel saytni avtomatik yangilaydi.
- Biror manba ishlamasa yoki sahifa tuzilishi oʻzgarsa, **eski maʼlumot saqlanib qoladi** (hech qachon oʻchirilmaydi), workflow esa qizil (xato) boʻlib tugaydi — GitHub sizga email yuboradi.
- Oʻtgan yillar ballari saqlanib boradi: portal faqat oxirgi yillarni koʻrsatsa ham, tarix oʻsib boradi.
- Qoʻlda ishga tushirish: GitHub’da **Actions → Update data → Run workflow**.

### Servislar (keyinchalik backend bilan almashtirish uchun)

```ts
getUniversities(filters)    // filtrlangan, saralangan, sahifalangan roʻyxat
getUniversityById(id)      // bitta universitet
searchByField(field)       // yoʻnalish nomi boʻyicha qidiruv (3 tilda)
searchByProfession(query)  // kasb boʻyicha qidiruv (3 tilda)
```

Hammasi `Promise` qaytaradi. `VITE_API_BASE_URL` berilsa, ular `src/services/apiClient.ts` orqali backend’ga soʻrov yuboradi.

---

## 5. Kirish, roʻyxatdan oʻtish va backend

- Sahifalar: `/login`, `/register`, `/forgot-password`, `/reset-password`, `/profile` (faqat kirgan foydalanuvchi uchun).
- Hamma soʻrovlar `src/services/authService.ts` orqali oʻtadi. Access token faqat xotirada saqlanadi, refresh token — backend qoʻyadigan httpOnly cookie’da. 401 kelsa, bir marta yangilashga urinadi, boʻlmasa hisobdan chiqaradi.
- `VITE_API_BASE_URL` boʻsh boʻlsa, sinov rejimi ishlaydi: hisoblar brauzer xotirasida (sinov hisobi: `demo@studypath.uz` / `Demo2026`).
- Backend’ni ulash uchun faqat `VITE_API_BASE_URL` ni `.env` va Vercel sozlamalarida berish kifoya. Backend qanday javob berishi kerakligi: **[docs/API.md](docs/API.md)**.
- Saqlanganlar va solishtirish roʻyxati mehmonlar uchun localStorage’da, kirgandan keyin hisob bilan sinxronlanadi.

---

## Texnologiyalar

React 19 · Vite · TypeScript · Tailwind CSS 4 · React Router · react-i18next · TanStack Query · framer-motion · lucide-react · vite-plugin-pwa · sharp · Playwright · ESLint · Prettier
