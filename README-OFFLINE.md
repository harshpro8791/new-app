# Habits — offline APK (no server)

Everything runs inside the phone. Passes are checked offline with a digital signature.

## Ek baar setup (GitHub)
Repo -> Settings -> Secrets and variables -> Actions
- **Secret** `ADMIN_PASSWORD` : 12+ characters, lamba aur random (ye tumhara admin password hai)
- **Secret ya Variable** `ADMIN_ID` : admin ka login ID (jaise `boss.admin`)
- *(optional)* **Variable** `SUPPORT_LABEL` : jaise `Telegram @yourhandle`

Phir Actions -> "Build Android APK" -> Run workflow -> artifact `habits-apk` download karo.

> Same ADMIN_ID + ADMIN_PASSWORD se dobara build karoge to purane diye hue passes chalte rahenge.
> Password ya ID badla to purane saare user passes band ho jayenge (naye banane padenge).

## Use kaise karein
1. APK install karo, **ADMIN_ID + ADMIN_PASSWORD** se login karo.
2. You tab -> **Create passes** -> admin password se unlock -> time chuno (5 hours, 1/2/3 days, Lifetime, Custom) -> Generate.
3. **Copy message for buyer** dabao aur buyer ko bhejo (ID + lamba password).
4. Buyer wahi APK me ID + password paste karke login karta hai. Time khatam hote hi app lock.
5. Renew: usi ID ka naya password generate karo, buyer naya password daale.

## Limits (sach me jaan lo)
- Pass beech me band nahi ho sakta (offline), sirf apne time par khatam hota hai.
- Time pass banate hi shuru hota hai. Phone ki date peeche karne par app block ho jata hai, par app data clear karne se ye guard reset ho sakta hai.
- Ek hi ID+password kai phones me chal sakta hai (device lock offline possible nahi).
- Koi expert APK ko patch karke lock hata sakta hai. Ye "crack-proof" nahi, "aasani se crack na ho" level ka lock hai.
- Data sirf us phone me rehta hai. Backup (You tab) leke rakho.
- Notifications (APK me, app band ho tab bhi): roz 4 random quotes (subah 9 se raat 9 ke beech) aur pass khatam hone se pehle reminders (2 din, 1 din, aaj, 3 ghante, 1 ghanta pehle, aur khatam hone par).
  Phone me notification permission allow karni padti hai (You tab ka toggle ya app ka "Enable" button).
  Quotes agle 14 din ke liye schedule hote hain, isliye app kam se kam 2 hafte me ek baar khol lena. Har baar app kholne par naya batch ban jata hai.
  Kuch phones (Xiaomi/Oppo/Vivo) battery saver se notification rok dete hain, wahan app ko "no restrictions" par rakhna padta hai.
