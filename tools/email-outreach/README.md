# email-outreach

Agent d'emails per a freelance. L'única font és **LinkedIn**: només publicacions
(`linkedin.com/posts/...` o `/feed/update/...`) que conten un email per enviar el CV.

## Criteris

Entra una publicació si:

- És un post de LinkedIn amb data `activity`/`ugcPost` de **com a màxim 7 dies**.
- Conté un **email real** (no `info@` genèric sense instrucció, no adreces inventades).
- Encaixa amb el perfil: React, React Native, Next.js, Node.js, TypeScript, JavaScript,
  full-stack, frontend, backend, software engineer/developer, Python, etc.
- No ha de tindre cap senyal presencial: es descarta qualsevol oferta amb `hybrid`, `híbrido`,
  `onsite`, `on-site`, `presencial`, oficina o dies presencials. Si no ho diu, s'assumeix remota.
- Es descarta el stack aliè: Java (no JavaScript), C#, .NET, Angular, Vue, PHP, Ruby,
  Flutter, Kotlin, Swift, Go, Rust, etc.
- No és un intern, pràctica, curs, conferència, esdeveniment, CV o oferta tancada.
- Si menciona moneda, només accepta **$**, **€**, **£/GBP** o **CHF** (fora ₹, ¥, ₽, INR, etc.).
- La ubicació ha de ser compatible (Espanya/UE/UK/USA/Canadà/Suïssa/worldwide).

Resultat:

- Només s'incorporen a la DB les ofertes que compleixen **tot** el filtre: 100% remotes, stack
  compatible, email publicat i instrucció de CV. S'accepten freelance/contract i full-time; la resta es descarta.

## Horari

- **Divendres a les 12:00** — cerca els posts de LinkedIn dels últims 7 dies i envia els pendents (màxim 30/dia) amb el CV adjunt via Resend.
- Si l'ordinador no està despert a les 12:00, `daily.sh` reintenta cada 15 minuts fins a les 15:00 (només divendres).
- El cron necessita l'ordinador encés.

## Ordres

```bash
npm run migrate          # schema + plantilles
npm run outreach:seed    # importa agències i recruiters inicials al panell
npm run outreach:followup -- --at 2026-11-10T07:00:00.000Z  # programa seguiments
npm run outreach:collect # només cerca
npm run outreach:dry     # cerca i prepara, no envia
npm run outreach         # cerca + envia
node tools/email-outreach/agent.js --no-collect  # només envia pendents
```

## Cerca

Cal `SERPER_API_KEY` (2.500 consultes gratis) i/o `TAVILY_API_KEY` (1.000/mes gratis).
El pla gratuït de Serper limita a 10 resultats per consulta; amb crèdits es pot pujar
`SERPER_NUM=100`. Tavily s'usa per a la passada de 24 h i com a reserva, però es pot
desactivar amb `TAVILY_ENABLED=0` per no gastar crèdit.

Pots afegir consultes pròpies amb `OUTREACH_SEARCH_QUERIES` (separades per `|`);
sempre han de començar per `site:linkedin.com/posts`.

## Proteccions

- Índex únic a `lower(contact_email)`: mai dos leads amb el mateix email.
- Supressió per adreça i per domini (també el domini de l'email); s'ha de respectar
  sempre, abans de crear el lead i abans d'enviar.
- Historial `sent_emails`: una adreça que ja ha rebut un CV no es torna a usar mai,
  encara que el lead s'esborre.
- Qualsevol error d'enviament associat al destinatari, i qualsevol `email.bounced`,
  `email.failed`, `email.complained` o `email.suppressed` del webhook de Resend,
  s'afegeix automàticament a la llista de supressió.
- URL única, `ON CONFLICT DO NOTHING`, cooldown de 30 dies per domini.
- Només s'incorporen els `pending` que compleixen TOT el filtre; la resta es descarta sense cua de revisió.
- Els leads esborrats queden dismissats (URL i email) i no tornen.
- Email només si apareix publicat al post; no es dedueixen adreces.

## Baixes i webhook

- L'enllaç de baixa és `https://miguelgisbert.dev/api/unsubscribe?token=...` i
  suporta `GET` i `POST` (one-click RFC 8058).
- Configura el webhook de Resend a
  `https://miguelgisbert.dev/api/resend/webhook` amb els events
  `email.bounced`, `email.failed`, `email.complained` i `email.suppressed`.
- Copia el secret del webhook a `RESEND_WEBHOOK_SECRET` (comença per `whsec_`).
- `PUBLIC_SITE_URL` permet canviar la URL base dels enllaços en desenvolupament.


## Panell de contactes

- `/admin/outreach` — llistat d’agències i recruiters, estat, seguiment i respostes.
- `/admin/outreach/[id]` — fitxa per registrar resposta, proper seguiment i enviar el correu.
- Els enviaments comproven sempre `suppression` (adreça i domini) i `sent_emails`.
- Divendres: cerca de LinkedIn dels últims 7 dies i enviament dels leads.
- De dilluns a dijous: afegir agències/recruiters manualment al panell i fer outbound.
