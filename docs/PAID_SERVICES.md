# Pullu Xidmətlər (Paid Services) — Audit & Roadmap

> Admin panel-dəki xarici xidmətlərin tam auditi: nə işləyir, nə hardcoded-dır, nə təkmilləşdirmə tələb edir.

**Son yenilənmə**: Mart 2026

---

## Xidmət Xəritəsi

```
┌─────────────────────────────────────────────────────────────┐
│                    Xarici Xidmətlər                          │
├──────────┬──────────┬──────────┬──────────┬─────────────────┤
│ Ödəniş   │   SMS    │  E-poçt  │Moderasiya│   Monitorinq    │
│          │          │          │          │                 │
│ Kapital  │ Twilio   │ SendGrid │ OpenAI   │ Sentry          │
│ Bank     │ AWS SNS  │ AWS SES  │Sighteng. │                 │
│          │ Azercell │          │ NSFW.js  │                 │
│          │          │          │ bad-words │                 │
└──────────┴──────────┴──────────┴──────────┴─────────────────┘
```

---

## 1. Xidmət-by-Xidmət Audit

### 1.1 Kapital Bank (Ödəniş)

| Sahə | Dəyər |
|------|-------|
| **Status** | Tam implementasiya olunub |
| **Qiymət** | ~1.5-2.5% MDR (merchant discount rate) hər əməliyyatdan |
| **Billing** | Əməliyyat başına |
| **Env vars** | `PAYMENT_PROVIDER=kapitalbank`, `KAPITALBANK_BASE_URL`, `KAPITALBANK_USERNAME`, `KAPITALBANK_PASSWORD` |
| **Kod** | `apps/api/src/payments/providers/kapitalbank.provider.ts` |
| **Dashboard** | https://e-commerce.kapitalbank.az |

**Nə işləyir:**
- Hosted Payment Page (HPP) redirect
- Ödəniş yaratma, status yoxlama, refund, reversal
- Pessimistic locking bütün maliyyə əməliyyatlarında
- Mock provider dev üçün

**Nə hardcoded-dır:**
- MDR faizi (`~1.5-2.5%`) — admin dashboard-da göstərilir amma dəqiq rəqəm bank müqaviləsindən asılıdır
- Dashboard URL

**Tövsiyələr:**
- [ ] Dəqiq MDR faizini bank müqaviləsindən əldə edib config-ə əlavə edin
- [ ] Müqavilə başlanğıc/bitmə tarixini əlavə edin

---

### 1.2 Twilio (SMS — Əsas)

| Sahə | Dəyər |
|------|-------|
| **Status** | Tam implementasiya olunub |
| **Qiymət** | ~$0.0075/SMS (Azərbaycana) |
| **Billing** | Balansdan çıxılır (prepaid) |
| **Env vars** | `SMS_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` |
| **Kod** | `apps/api/src/auth/otp.service.ts` |
| **Dashboard** | https://console.twilio.com |

**Nə işləyir:**
- OTP SMS göndərmə
- Hesab balansı və status health check
- Alternativlər: AWS SNS, Azercell, Log (dev)

**Nə hardcoded-dır:**
- SMS qiyməti (`~$0.0075`) — bu Azərbaycan üçün təxmini rəqəmdir, Twilio Console-dan dəqiq qiymət alınmalıdır
- Health check-də balans oxunur amma dashboard-da göstərilmir

**Tövsiyələr:**
- [ ] Twilio balansını dashboard-da real vaxtda göstərin (artıq API-dən gəlir, UI-da göstərmək lazımdır)
- [ ] Aşağı balans xəbərdarlığı əlavə edin (məs. < $5 olduqda admin-ə notification)
- [ ] SMS göndərmə statistikasını əlavə edin (gündəlik/aylıq göndərilən SMS sayı)

---

### 1.3 AWS SNS (SMS — Alternativ)

| Sahə | Dəyər |
|------|-------|
| **Status** | Implementasiya olunub, alternativ provider |
| **Qiymət** | ~$0.00645/SMS |
| **Billing** | Aylıq AWS hesabı |
| **Env vars** | `SMS_PROVIDER=sns`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` |
| **Dashboard** | https://console.aws.amazon.com/sns/ |

**Nə hardcoded-dır:**
- SMS qiyməti — regiondan asılıdır

**Tövsiyələr:**
- [ ] Əgər Twilio əsas provider-dirsə, SNS-i yalnız fallback kimi saxlayın
- [ ] Və ya Azercell lokal provideri daha ucuzdur — prioritet ola bilər

---

### 1.4 Azercell SMS (Lokal — Placeholder)

| Sahə | Dəyər |
|------|-------|
| **Status** | PLACEHOLDER — implementasiya tamamlanmayıb |
| **Env vars** | `SMS_PROVIDER=azercell`, `AZERCELL_API_URL`, `AZERCELL_API_KEY`, `AZERCELL_SENDER` |

**Problem:** Kod yazılıb amma Azercell-in faktiki API formatı implementasiya olunmayıb.

**Tövsiyələr:**
- [ ] Azercell və ya Bakcell ilə SMS müqaviləsi bağlayın — lokal provayder Twilio-dan əhəmiyyətli dərəcədə ucuzdur
- [ ] API inteqrasiyasını tamamlayın
- [ ] Dashboard-a Azercell provider əlavə edin (hal-hazırda göstərilmir)

---

### 1.5 SendGrid (E-poçt — Əsas)

| Sahə | Dəyər |
|------|-------|
| **Status** | Tam implementasiya olunub |
| **Qiymət** | Pulsuz: 100 e-poçt/gün, Essentials: $14.95/ay (100K e-poçt) |
| **Billing** | Aylıq |
| **Env vars** | `EMAIL_PROVIDER=sendgrid`, `SENDGRID_API_KEY`, `FROM_EMAIL` |
| **Kod** | `apps/api/src/notifications/notification.service.ts` (23 e-poçt metodu, 1300+ sətir) |
| **Dashboard** | https://app.sendgrid.com |

**Nə işləyir:**
- 23 fərqli e-poçt tipi (qeydiyyat, OTP, ödəniş, promosyon, elan və s.)
- Account type və reputation health check

**Nə hardcoded-dır:**
- Pulsuz limitlər (100/gün) — dəqiq rəqəmdir amma plan dəyişə bilər
- Aylıq xərc — plan seçimindən asılıdır

**Tövsiyələr:**
- [ ] Gündəlik göndərilən e-poçt sayını izləyin — pulsuz limitə yaxınlaşanda xəbərdarlıq
- [ ] Production-da Essentials planına keçidin vacibliyini qiymətləndirin (100/gün çox azdır)
- [ ] Domain authentication (SPF, DKIM, DMARC) statusunu dashboard-da göstərin

---

### 1.6 AWS SES (E-poçt — Alternativ)

| Sahə | Dəyər |
|------|-------|
| **Status** | Implementasiya olunub, alternativ provider |
| **Qiymət** | $0.10/1000 e-poçt |
| **Billing** | Aylıq AWS hesabı |
| **Env vars** | `EMAIL_PROVIDER=ses`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` |
| **Dashboard** | https://console.aws.amazon.com/ses/ |

**Nə işləyir:**
- SES quota (24 saatlıq göndərmə limiti) health check
- Send rate monitoring

**Tövsiyələr:**
- [ ] SES sandbox-dan çıxmaq üçün AWS-dən production access tələb edin (əgər SES istifadə edəcəksinizsə)
- [ ] Yüksək həcmli e-poçt üçün SES daha sərfəlidir — gündə 1000+ e-poçt göndərirsinizsə SES-ə keçid məsləhətdir

---

### 1.7 OpenAI (Mətn Moderasiyası)

| Sahə | Dəyər |
|------|-------|
| **Status** | Tam implementasiya olunub |
| **Qiymət** | **$0 — Tamamilə pulsuz, limitsiz** |
| **Billing** | Yoxdur |
| **Env vars** | `OPENAI_API_KEY` |
| **Kod** | `apps/api/src/listings/services/text-moderation.service.ts` |
| **Dashboard** | https://platform.openai.com/usage |

**Nə işləyir:**
- Elan başlıq və təsvirlərinin moderasiyası
- 5 kateqoriya: hate, harassment, self-harm, sexual, violence
- Fail-open: xidmət işləmirsə, məzmun icazə verilir

**VACIB:** OpenAI Moderation API tamamilə pulsuz və limitsizdir. Bu yalnız **mətn** üçündür — şəkil və video üçün istifadə olunmur.

**Nə hardcoded-dır:**
- "Limitsiz" — bu OpenAI-ın rəsmi siyasətidir, dəyişə bilər amma hal-hazırda doğrudur

**Tövsiyələr:**
- [ ] Moderasiya statistikası əlavə edin (reject edilən elanların sayı, ən çox tetiklenen kateqoriya)
- [ ] OpenAI-ın rate limit-lərini izləyin (pulsuz olsa da, saniyədə max sorğu limiti ola bilər)

---

### 1.8 Sightengine (Şəkil + Video Moderasiyası)

| Sahə | Dəyər |
|------|-------|
| **Status** | Tam implementasiya olunub |
| **Qiymət** | **Freemium**: 500 sorğu/ay pulsuz, sonra $0.0009/sorğu |
| **Billing** | Aylıq |
| **Env vars** | `SIGHTENGINE_USER`, `SIGHTENGINE_SECRET` |
| **Kod** | `apps/api/src/listings/services/cloud-image-moderation.service.ts` |
| **Dashboard** | https://dashboard.sightengine.com |

**Nə işləyir:**
- Şəkil moderasiyası: nudity, weapons, drugs, alcohol, offensive gestures, gore
- Video moderasiyası: frame-by-frame analiz
- 3 paralel sorğu limiti
- Fallback: NSFW.js (lokal, pulsuz, limitsiz)

**Nə hardcoded-dır:**
- Pulsuz limit (500/ay) — Sightengine dəyişə bilər
- Ödənişli qiymət ($0.0009) — plan dəyişikliyi ilə dəyişə bilər

**Tövsiyələr:**
- [ ] **Aylıq sorğu sayını izləyin** — 500 limitə yaxınlaşanda admin-ə xəbərdarlıq göndərin
- [ ] NSFW.js fallback-ın düzgün işlədiyini mütəmadi test edin
- [ ] Əgər aylıq 500-dən çox şəkil moderasiya edirsinizsə, ödənişli plana keçid planlaşdırın ($0.0009/sorğu çox ucuzdur)

---

### 1.9 NSFW.js (Lokal Şəkil/Video Fallback)

| Sahə | Dəyər |
|------|-------|
| **Status** | Implementasiya olunub, Sightengine fallback-ı kimi |
| **Qiymət** | **$0 — Tamamilə pulsuz, limitsiz** |
| **Billing** | Yoxdur |
| **Kod** | `apps/api/src/listings/services/nsfw-detection.service.ts` |

**Nə işləyir:**
- TensorFlow.js əsaslı lokal NSFW aşkarlama
- Sightengine konfiqurasiya olunmayıbsa və ya əlçatan deyilsə avtomatik istifadə olunur
- Video üçün: ffmpeg ilə frame çıxarma + hər frame-i analiz

**Dashboard-da göstərilmir** — bu daxili lokal xidmətdir, xarici API deyil.

---

### 1.10 bad-words (Profanity Detection)

| Sahə | Dəyər |
|------|-------|
| **Status** | Implementasiya olunub |
| **Qiymət** | **$0 — Tamamilə pulsuz** |
| **Kod** | `apps/api/src/listings/services/profanity-detection.service.ts` |

**Dashboard-da göstərilmir** — NPM paketi, xarici API deyil.

---

### 1.11 Sentry (Xəta Monitorinqi)

| Sahə | Dəyər |
|------|-------|
| **Status** | Tam implementasiya olunub |
| **Qiymət** | **$0 — Developer plan pulsuz** |
| **Billing** | Aylıq |
| **Env vars** | `SENTRY_DSN` |
| **Dashboard** | https://sentry.io/organizations/ |

**Limitlər:** 5K xəta/ay, 10K tranzaksiya/ay (developer plan)

**Tövsiyələr:**
- [ ] Production traffic artdıqca Team planına ($26/ay) keçid lazım ola bilər
- [ ] Performance monitoring aktiv edin (əgər hələ aktivləşdirilməyibsə)

---

## 2. Xülasə Cədvəli

| Xidmət | Tip | Qiymət Modeli | Aylıq Xərc (təxmini) | Status |
|--------|-----|---------------|----------------------|--------|
| Kapital Bank | Ödəniş | Əməliyyat başına % | Əməliyyat həcmindən asılı | Tam hazır |
| Twilio | SMS | Prepaid balans | ~$5-20 (istifadəyə görə) | Tam hazır |
| AWS SNS | SMS (alternativ) | Pay as you go | - | Hazır, alternativ |
| Azercell | SMS (lokal) | Müqavilə | - | **PLACEHOLDER** |
| SendGrid | E-poçt | Freemium | $0 (pulsuz) / $14.95 | Tam hazır |
| AWS SES | E-poçt (alternativ) | Pay as you go | - | Hazır, alternativ |
| OpenAI | Mətn moderasiya | **Pulsuz** | $0 | Tam hazır |
| Sightengine | Şəkil/video mod. | Freemium | $0 (500 pulsuz) | Tam hazır |
| NSFW.js | Fallback moderasiya | **Pulsuz** | $0 | Tam hazır |
| bad-words | Profanity | **Pulsuz** | $0 | Tam hazır |
| Sentry | Monitorinq | **Pulsuz** | $0 | Tam hazır |

---

## 3. Nə Hardcoded-dır, Nə Dəyişməlidir

### Tamamilə Hardcoded (yalnız dashboardda göstərilən stringlər)
Bu dəyərlər `paid-services-admin.service.ts`-dəki `SERVICE_CONFIGS` obyektindədir:

| Sahə | Hardcoded? | Risk |
|------|-----------|------|
| Xidmət adları, URL-lər | Bəli | Aşağı — nadir dəyişir |
| Qiymət rəqəmləri | Bəli | **Orta** — provayderlər qiymət dəyişə bilər |
| Pulsuz limitlər | Bəli | **Orta** — Sightengine 500/ay dəyişə bilər |
| Plan adları | Bəli | Aşağı — plan dəyişdirdikdə yeniləmək lazımdır |
| Billing dövrü | Bəli | Aşağı |

### Dinamik (API-dən real vaxtda gəlir)
| Sahə | Mənbə |
|------|-------|
| Online/Offline status | Health check (hər 30 san cache) |
| Twilio balansı | Twilio API |
| SES kvotası (24h göndərmə) | AWS SES API |
| SendGrid account type, reputation | SendGrid API |
| Sentry client status | @sentry/node |
| Aktiv provider hansıdır | Env var oxunur (`SMS_PROVIDER`, `EMAIL_PROVIDER`) |

### Əskildir — Real Data Əvəz Etməli
| Sahə | Problem | Həll |
|------|---------|------|
| Kapital Bank MDR % | Təxmini rəqəm | Bank müqaviləsindən dəqiq rəqəm |
| Twilio SMS qiyməti | Regiona görə dəyişir | Twilio Console-dan dəqiq qiymət |
| Sightengine istifadə sayı | Göstərilmir | API-dən aylıq istifadə statistikası çəkmək |

---

## 4. Tövsiyələr — Prioritetə Görə

### Yüksək Prioritet (Production-dan əvvəl)

1. **SendGrid pulsuz limitini qiymətləndirin**
   - 100 e-poçt/gün production üçün çox azdır
   - Hər yeni istifadəçi qeydiyyatı, OTP, ödəniş təsdiqləməsi e-poçt göndərir
   - Essentials planına ($14.95/ay) keçid lazım ola bilər

2. **Sightengine 500/ay limitini izləyin**
   - Hər elan 5-10 şəkil ehtiva edirsə, ayda ~50-100 elan = 500 limit
   - Limit keçdikdə NSFW.js fallback işləyir amma dəqiqlik aşağıdır
   - Ödənişli plan çox ucuzdur: $0.0009/sorğu ≈ 10,000 şəkil = $9

3. **Azercell SMS inteqrasiyasını tamamlayın**
   - Lokal SMS provayderi Twilio-dan 3-5x ucuzdur
   - Placeholder kod var amma faktiki API implementasiya olunmayıb

### Orta Prioritet (Launch-dan sonra ilk ay)

4. **Xidmət istifadə statistikasını dashboard-a əlavə edin**
   - Aylıq göndərilən SMS sayı
   - Aylıq göndərilən e-poçt sayı
   - Aylıq moderasiya sorğusu sayı
   - Ödəniş əməliyyatlarının sayı və həcmi

5. **Aşağı balans/limit xəbərdarlıqları**
   - Twilio balansı < $5 olduqda admin-ə e-poçt
   - Sightengine aylıq limit 80%-ə çatdıqda xəbərdarlıq
   - SendGrid gündəlik limit 80%-ə çatdıqda xəbərdarlıq

6. **Müqavilə tarixlərini əlavə edin**
   - Kapital Bank müqavilə başlanğıcı/bitməsi
   - API key expiry tarixləri (Twilio, SendGrid, OpenAI, Sightengine)

### Aşağı Prioritet (Gələcək təkmilləşdirmələr)

7. **Xərc hesabatı**
   - Aylıq xərc dashboard-ı: hər xidmətə nə qədər ödənilir
   - Trend qrafiki: aylıq xərclər necə dəyişir

8. **Sightengine istifadə kvotasını API-dən çəkin**
   - Dashboard API-si var: `GET /1.0/usage.json`
   - Real vaxtda 500-dən neçəsinin istifadə olunduğunu göstərin

9. **Fallback avtomatik keçid**
   - Əgər Twilio down olsa, avtomatik SNS-ə keçid
   - Əgər SendGrid down olsa, avtomatik SES-ə keçid
   - Hal-hazırda yalnız bir provider aktiv ola bilir

---

## 5. Kod Faylları

| Fayl | Məqsəd |
|------|--------|
| `apps/api/src/admin/services/paid-services-admin.service.ts` | Health check + static config |
| `apps/api/src/admin/controllers/paid-services-admin.controller.ts` | Admin API endpoint |
| `apps/admin/src/modules/paid-services/views/PaidServicesView.tsx` | Admin panel UI |
| `apps/api/src/payments/providers/kapitalbank.provider.ts` | Kapital Bank inteqrasiyası |
| `apps/api/src/auth/otp.service.ts` | SMS provider seçimi (Twilio/SNS/Azercell) |
| `apps/api/src/notifications/notification.service.ts` | E-poçt provider seçimi (SendGrid/SES) |
| `apps/api/src/listings/services/text-moderation.service.ts` | OpenAI mətn moderasiyası |
| `apps/api/src/listings/services/cloud-image-moderation.service.ts` | Sightengine şəkil+video |
| `apps/api/src/listings/services/free-moderation.service.ts` | Moderasiya orkestratoru |
| `apps/api/src/listings/services/enhanced-video-moderation.service.ts` | Video frame analizi |
| `packages/shared/src/i18n/translations/az.ts` | Azərbaycan dili (`paidServices.*`) |
| `packages/shared/src/i18n/translations/en.ts` | İngilis dili |
| `packages/shared/src/i18n/translations/ru.ts` | Rus dili |

---

## 6. Env Var Referans

### Production Minimum

```bash
# Ödəniş (məcburi)
PAYMENT_PROVIDER=kapitalbank
KAPITALBANK_BASE_URL=https://txpg.kapitalbank.az/api
KAPITALBANK_USERNAME=xxx
KAPITALBANK_PASSWORD=xxx

# SMS (birini seçin)
SMS_PROVIDER=twilio          # və ya: sns, azercell, log
TWILIO_ACCOUNT_SID=xxx
TWILIO_AUTH_TOKEN=xxx
TWILIO_PHONE_NUMBER=+994xxx

# E-poçt (birini seçin)
EMAIL_PROVIDER=sendgrid      # və ya: ses, log
SENDGRID_API_KEY=SG.xxx
FROM_EMAIL=noreply@apartments.az

# Moderasiya (hamısı tövsiyə olunur)
OPENAI_API_KEY=sk-xxx        # Pulsuz — mətn moderasiyası
SIGHTENGINE_USER=xxx         # Freemium — şəkil/video moderasiyası
SIGHTENGINE_SECRET=xxx

# Monitorinq
SENTRY_DSN=https://xxx@sentry.io/xxx
```

### Development

```bash
PAYMENT_PROVIDER=mock
SMS_PROVIDER=log
EMAIL_PROVIDER=log
# OpenAI, Sightengine, Sentry — opsional dev-də
```
