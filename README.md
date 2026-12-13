# LocalBoost AI

AI-powered social media assistant for small businesses (cafés, salons, barbershops, gyms, restaurants, local shops).

**Akış:** İşletme bilgileri (Business brief) → Haftalık strateji → Görsel + açıklama metni üretimi (Content studio) → Takvim ve sahibin onayı (Calendar) → n8n ile "taslak hazır" bildirimi → Hesap analizi ve öneriler (Insights) → Gelecek haftanın planı.

> Uygulama **asla otomatik paylaşım yapmaz**. İşletme sahibi her taslağı inceler, onaylar ve kendi hesabında manuel olarak paylaşır.

Barındırma: **Netlify** (ücretsiz plan) – site + Netlify Functions (API). Adres: `https://<site-adi>.netlify.app`

---

## Proje yapısı

```
localboost-ai/
├── netlify.toml               ← Netlify ayarları (publish = app, functions = netlify/functions)
├── app/                       ← Web sitesi
│   ├── index.html
│   ├── css/styles.css
│   ├── js/app.js              ← Sayfalar ve yönlendirme
│   ├── js/generator.js        ← Demo modu içerik üretici (API de aynı dosyayı kullanır)
│   ├── js/api.js              ← /api çağrıları (API yoksa tarayıcıda demo moduna geçer)
│   ├── js/store.js            ← Veriler (tarayıcının localStorage'ında)
│   ├── js/visual.js           ← Marka renkleriyle gönderi görseli (SVG/PNG)
│   └── assets/favicon.svg
├── netlify/functions/         ← API (Netlify Functions)
│   ├── strategy.mjs           POST /api/strategy  → haftalık strateji
│   ├── generate.mjs           POST /api/generate  → başlık, açıklama, hashtag
│   ├── notify.mjs             POST /api/notify    → n8n webhook (Workflow B)
│   └── health.mjs             GET  /api/health    → bağlantı durumu
├── lib/ai.js, lib/http.js     ← OpenAI uyumlu AI çağrısı (Gemini, OpenAI…), giriş kontrolü
