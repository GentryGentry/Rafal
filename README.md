# DASH 1.1

En personlig prototyp för specialpedagogiskt arbete, byggd med React, TypeScript och Vite. Arkitekturen är avsedd att kunna utvecklas mot teamstöd senare.

## Kom igång

Kräver Node.js 20 eller senare.

```bash
npm install
npm run dev
```

Öppna adressen som Vite visar, vanligtvis http://localhost:5173.

Tester och typkontroll:

```bash
npm test
npm run typecheck
```

Produktionsbygge:

```bash
npm run build
npm run preview
```

## Funktioner

- Översikt med det som är försenat eller infaller inom 14 dagar. Ärenden och insatser går att följa upp direkt på raden.
- Pågående ärenden utan datum, eller som legat orörda i 30 dagar, lyfts under Riskerar att glömmas.
- Varje sida och ärende har en egen adress, så bakåtknappen och omladdning fungerar.
- Fritextfält stoppar personnummer. Namn går inte att känna igen automatiskt.
- Varje ärende har ett planerat uppföljnings-/utvärderingsdatum.
- Skapa, söka, filtrera och sortera ärenden.
- Ärendepanel med process, anteckningar, nästa steg och stödfrågor.
- Ändra ärendestatus och prioritet.
- Arbetsområden för kartläggning, stödinsatser, handledning, elevhälsa, läs/skriv och matematik.
- Elevprofiler med nuläge, styrkor, mål och mättillfällen, och en graf över utvecklingen mot målet.
- Stödinsatser för elev, grupp eller organisation: planera, logga varje tillfälle, utvärdera och besluta om nästa steg.
- Översikten påminner om ärenden, insatser, mål och egna påminnelser.
- Månadskalender med veckonummer som samlar allt som har ett datum. Den är inte kopplad till någon extern kalender.
- Lokal lagring i webbläsaren med versionerat format och migrering från 1.0 och 1.1. Data som inte går att läsa kopieras till `sph-data-backup` innan den ersätts.
- Sökning över elever, ärenden och insatser (Ctrl K eller ⌘K).
- Hjälpsida med säkerhetskopia som kan sparas och läsas in. Filen är inte krypterad.
- Fiktiva exempeldata som kan återställas eller tas bort.
- Materialbank, skolutveckling och dokument visas inte förrän de har innehåll.

## Viktigt om data och säkerhet

Detta är en prototyp – inte ett godkänt elevadministrativt system. Data sparas i webbläsarens `localStorage` och är **inte krypterad eller lämplig för riktiga elevuppgifter**. Använd endast fiktiva eller helt avidentifierade uppgifter. Lägg aldrig elevuppgifter, personnummer, diagnoser eller känslig dokumentation i denna version.

Innan verklig verksamhetsanvändning krävs bland annat beslut från huvudman/IT och dataskydd, risk- och konsekvensbedömning vid behov, autentisering, rollbaserad behörighet, säker serverbaserad lagring, loggning, gallring och godkänd AI-leverantör/integration.

## Struktur

- `src/domain/` – datamodell, datumlogik, påminnelser, lagring och tester (ingen React här, så logiken kan flyttas till en backend)
- `src/views/` – sidor: översikt, kalender, elever, elevprofil, stödinsatser, insatsdetalj, ärenden, ärendedetalj, arbetsområde
- `src/components/` – återanvändbara delar: meny, modal, märken
- `src/App.tsx` – state och vilken sida som visas
- `src/routing.ts`, `src/useRoute.ts` – adresser, bakåtknapp och rullningsläge
- `src/styles.css` – visuell design (typsnitt ligger lokalt via @fontsource, inga anrop till Google Fonts)

## Vidareutveckling

Nästa rimliga steg är:
1. Införa inloggning och organisations-/teamstruktur.
2. Byta lokal lagring mot godkänd backend.
3. Lägga till versionshanterade mallar och export.
4. Koppla AI först när personuppgifts- och leverantörsfrågor är godkända.
