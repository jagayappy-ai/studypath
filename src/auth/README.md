# auth

Bu papka kelajakdagi login/parol tizimi uchun ajratilgan. Hozircha boʻsh.

Rejalashtirilgan tuzilma:

- `AuthProvider.tsx` — foydalanuvchi holati (context)
- `authService.ts` — `login`, `register`, `logout`, `refresh` (`src/services/apiClient.ts` orqali)
- `useAuth.ts` — komponentlar uchun hook
- `ProtectedRoute.tsx` — faqat kirgan foydalanuvchilar uchun sahifalar

Token `setTokenGetter()` (apiClient) orqali barcha soʻrovlarga avtomatik qoʻshiladi.
