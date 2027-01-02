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

DASH visar vad som ska göras och i vilken ordning. Själva dokumentationen (kartläggning, åtgärdsprogram, mål, utvärdering) görs i Prorenata och kopieras inte hit. Systemen är inte ihopkopplade.

- Översikt med allt som har ett datum, i datumordning. Samma datum: hög prioritet först. Det som saknar datum visas för sig.
- Alla elever på översikten, den med närmast datum först.
- "Klar" på varje rad: sätt nästa datum eller avsluta.
- Ärenden med status, prioritet, datum, nästa steg och egna minnesanteckningar.
- Stödinsatser för elev, grupp eller organisation: vem, start och när de ska utvärderas.
- AI-stöd: chatt med Claude (`claude-opus-5-6`) som får reglerna om stöd i skollagen med sig. Inne i Claude används det inloggade kontot, annars en egen nyckel som bara finns i webbläsaren. Ett ärende följer bara med om man väljer det, utan elevens benämning, ärendenummer och anteckningar. Chatten sparas inte.
- Skollagen: sökning i hela lagtexten, med beslutade ändringar. Uppdatera texten med `npm run skollag`.
- Månadskalender med veckonummer, och egna påminnelser. Inte kopplad till någon extern kalender.
- Sökning över elever, ärenden och insatser (Ctrl K eller ⌘K).
- Allt sparas automatiskt i webbläsaren. Ändringar på ett ärende går att ångra.
- Säkerhetskopia som kan sparas och läsas in. Filen är inte krypterad.
- Fritextfält stoppar personnummer. Namn går inte att känna igen automatiskt.
- Mål, mätningar och utvärderingar från tidigare versioner finns kvar som läsbara "Tidigare uppgifter". Aktiva måldatum blir påminnelser.

## Viktigt om data och säkerhet

Detta är en prototyp – inte ett godkänt elevadministrativt system. Data sparas i webbläsarens `localStorage` och är **inte krypterad eller lämplig för riktiga elevuppgifter**. Använd endast fiktiva eller helt avidentifierade uppgifter. Lägg aldrig elevuppgifter, personnummer, diagnoser eller känslig dokumentation i denna version.

Innan verklig verksamhetsanvändning krävs bland annat beslut från huvudman/IT och dataskydd, risk- och konsekvensbedömning vid behov, autentisering, rollbaserad behörighet, säker serverbaserad lagring, loggning, gallring och godkänd AI-leverantör/integration.

## Struktur

- `src/domain/` – datamodell, datumlogik, påminnelser, lagring och tester (ingen React här, så logiken kan flyttas till en backend)
- `src/views/` – sidor: översikt, kalender, elever, elev, ärenden, ärende, stödinsatser, insats, AI-stöd, Skollagen, hjälp
- `src/ai/` – anslutningen till Claude och chattens tillstånd
- `scripts/hamta-skollag.mjs` – hämtar lagtexten från riksdagens öppna data till `src/domain/skollag.json`
- `src/components/` – återanvändbara delar: meny, modal, märken
- `src/App.tsx` – state och vilken sida som visas
- `src/routing.ts`, `src/useRoute.ts` – adresser, bakåtknapp och rullningsläge
- `src/styles.css` – visuell design (typsnitt ligger lokalt via @fontsource, inga anrop till Google Fonts)

## Vidareutveckling

Nästa rimliga steg är:
1. Införa inloggning och organisations-/teamstruktur.
2. Byta lokal lagring mot godkänd backend.
3. Lägga till versionshanterade mallar och export.
4. Använd AI-stödet för riktiga elever först när personuppgifts- och leverantörsfrågor är godkända.
