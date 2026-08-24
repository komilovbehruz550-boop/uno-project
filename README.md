# UNO Telegram Bot — NestJS + Telegraf 🎴 (uz / ru / en)

Python/aiogram versiyasining to'liq NestJS (TypeScript) qayta yozilgani.
Bir xil funksiyalar: guruhda lobbi, shaxsiy chatda kartalar, 3 til, va
qo'shimcha — **majburiy kanal obunasi + reklama** funksiyasi.

---

## 1. Bot Token olish

1. Telegram'da [@BotFather](https://t.me/BotFather) ga yozing → `/newbot`
2. Tokenni saqlab qo'ying: `123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ`
3. `/mybots` → botingiz → **Bot Settings** → **Group Privacy** → **Turn off**
   (bot guruhdagi buyruqlarni ko'rishi uchun shart)

## 2. O'rnatish

```bash
cd unobot-nest
npm install
```

## 3. Sozlash

```bash
cp .env.example .env
```

`.env` faylini oching:

```env
BOT_TOKEN=123456789:ABCdefGhIJKlmNoPQRsTUVwxyZ

# Majburiy obuna / reklama (ixtiyoriy)
ADS_ENABLED=true
ADS_CHANNEL_USERNAME=@your_channel
```

> **Muhim:** `ADS_ENABLED=true` qilsangiz, botni o'zingiz kanalga
> **admin** qilib qo'yishingiz kerak — aks holda Telegram API obunani
> tekshirishga ruxsat bermaydi (bunday holatda bot xato chiqarmaydi,
> shunchaki hammaga ruxsat beradi — "fail-open").

## 4. Ishga tushirish

**Development (avtomatik qayta yuklanish bilan):**
```bash
npm run start:watch
```

**Production:**
```bash
npm run build
npm start
```

## 5. O'yin dvigatelini sinash

O'yin logikasi (`src/game/`) Telegramdan butunlay mustaqil — yuzlab
tasodifiy o'yinlarni simulyatsiya qilib tekshirish mumkin:

```bash
npm run test:game
```

---

## Botdan foydalanish

1. Botni guruhga qo'shing
2. Har bir o'yinchi botga shaxsiy `/start` bosishi kerak (aks holda kartalar
   yuborilmaydi — Telegram cheklovi)
3. Guruhda `/newgame` (yoki qisqasi `/game`) → o'yinchilar "➕ Qo'shilish"
   bosadi (2-10 kishi). Lobbi xabari har bir qo'shilishda **jonli**
   yangilanib, hozirgi o'yinchilar sonini va ismlarini ko'rsatib turadi.
4. Host "▶️ Boshlash" bosadi (bu tugmani faqat host va faqat **bir marta**
   bosa oladi — o'yin boshlangach lobbi tugmasi o'yin ekraniga aylanadi)
   - Agar `ADS_ENABLED=true` bo'lsa, host avval kanalga obuna bo'lishi so'raladi
5. Kartalar shaxsiy chatda, tugmalar orqali o'ynaladi
6. **O'yin boshlangandan keyin ham** o'sha "➕ Qo'shilish" tugmasi ishlab
   turadi — botga oldin shaxsiy `/start` bosgan har qanday kishi bosishi
   bilan darhol o'yinga qo'shilib, 7 ta karta oladi. Agar hali botga
   yozmagan bo'lsa, unga botni ochish uchun tugma beriladi.

### Buyruqlar
| Buyruq | Tavsif |
|---|---|
| `/newgame`, `/game` | Guruhda yangi o'yin ochish |
| `/rating` | G'oliblar reytingi — kim nechta o'yinda yutgani |
| `/lang` | Tilni o'zgartirish |
| `/cancel` | Joriy o'yinni bekor qilish (faqat host) |
| `/help` | Yordam |
| `/stats` | Bot statistikasi — foydalanuvchilar/obuna soni (faqat admin) |

### Reyting
Har bir o'yin tugaganda g'olibning yutuq soni +1 ga oshadi, va o'sha
o'yinda qatnashgan hamma uchun o'ynalgan o'yinlar soni +1 ga oshadi.
`/rating` — top 10 o'yinchini yutuqlar bo'yicha ko'rsatadi (istalgan chatda
ishlaydi). Hozircha bu individual reyting; jamoaviy (2v2) rejim bazaviy
o'yin dvigateliga (`src/game/uno-game.ts`) qo'shimcha o'zgartirish talab
qiladi — kerak bo'lsa alohida so'rov sifatida qo'shib beraman.

### Reklama (kodsiz)
Reklama/majburiy obuna funksiyasi allaqachon **kodga tegmasdan**
sozlanadi — faqat `.env` faylida:
```env
ADS_ENABLED=true
ADS_CHANNEL_USERNAME=@your_channel
```
Kanalni o'zgartirish yoki o'chirish uchun shu ikki qatorni tahrirlab,
botni qayta ishga tushirish kifoya.

---

## Loyiha tuzilishi

```
unobot-nest/
├── src/
│   ├── main.ts                  # Kirish nuqtasi
│   ├── app.module.ts
│   ├── game/
│   │   ├── models.ts             # Karta + koloda
│   │   ├── uno-game.ts           # Oyin dvigateli (Telegramga bogliq emas)
│   │   ├── game-manager.service.ts
│   │   ├── game.module.ts
│   │   └── test-game.ts          # Avtomatik stress-test
│   ├── i18n/
│   │   └── locales.ts            # 3 tildagi matnlar
│   ├── storage/
│   │   ├── storage.service.ts    # Til va foydalanuvchi holati (xotirada)
│   │   └── storage.module.ts
│   ├── ads/
│   │   ├── ads.service.ts        # Kanal obunasini tekshirish
│   │   └── ads.module.ts
│   └── bot/
│       ├── bot.update.ts         # Barcha Telegram handlerlar
│       ├── keyboards.ts          # Inline tugmalar
│       └── bot.module.ts
├── package.json
├── tsconfig.json
└── .env.example
```

## Muhim eslatmalar

- **Xotira**: hozircha til sozlamalari va faol o'yinlar dastur xotirasida
  (`StorageService`, `GameManagerService`). Botni qayta ishga tushirsangiz
  ular yo'qoladi. Kerak bo'lsa, `StorageService`ni Redis/PostgreSQL bilan
  almashtirish mumkin — servis interfeysi bir xil qoladi.
- **Majburiy obuna**: `ADS_ENABLED=true` bo'lsa, **har bir foydalanuvchi**
  botdan foydalanishdan oldin (o'yin ochish, qo'shilish, karta tashlash va
  h.k.) kanalga obuna bo'lganini tasdiqlashi kerak. Obuna bo'lmagan bo'lsa,
  "📢 Kanalga obuna bo'lish" va "✅ Tekshirish" tugmalari chiqadi; tekshirish
  muvaffaqiyatli o'tgach, foydalanuvchi bosgan buyruq/tugmani **qayta
  bosishi** kerak bo'ladi (bu ataylab sodda va ishonchli qilib qilingan —
  murakkab "davom ettirish" holati xato chiqarish xavfini oshiradi).
- **Reklama xabari**: `ADS_ENABLED=true` bo'lsa, guruhga o'yin
  boshlanganda va tugaganda kanalingiz havolasi bilan xabar chiqadi.
- **/stats buyrug'i**: faqat `.env`dagi `ADMIN_IDS` ro'yxatidagi
  foydalanuvchilarga ishlaydi. Ko'rsatadi: jami foydalanuvchilar soni,
  obuna bo'lgani tasdiqlangan foydalanuvchilar soni, va faol o'yinlar soni.
  O'z Telegram ID'ingizni bilish uchun [@userinfobot](https://t.me/userinfobot)
  ga yozing.
