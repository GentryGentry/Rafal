# Specialpedagogisk Hub 1.0

En personlig prototyp för specialpedagogiskt arbete, byggd med React, TypeScript och Vite. Arkitekturen är avsedd att kunna utvecklas mot teamstöd senare.

## Kom igång

Kräver Node.js 20 eller senare.

```bash
npm install
npm run dev
```

Öppna adressen som Vite visar, vanligtvis http://localhost:5173.

Produktionsbygge:

```bash
npm run build
npm run preview
```

## Funktioner i 1.0

- Dashboard med ärendeöversikt, uppföljningar och kommande aktiviteter.
- Skapa, söka och filtrera ärenden.
- Ärendepanel med process, anteckningar, nästa steg och stödfrågor.
- Ändra ärendestatus och prioritet.
- Arbetsområden för kartläggning, stödinsatser, handledning, elevhälsa, läs/skriv, matematik och skolutveckling.
- Lokal lagring i webbläsaren för prototypdata.
- Fiktiva exempeldata som kan återställas.

## Viktigt om data och säkerhet

Detta är en prototyp – inte ett godkänt elevadministrativt system. Data sparas i webbläsarens `localStorage` och är **inte krypterad eller lämplig för riktiga elevuppgifter**. Använd endast fiktiva eller helt avidentifierade uppgifter. Lägg aldrig elevuppgifter, personnummer, diagnoser eller känslig dokumentation i denna version.

Innan verklig verksamhetsanvändning krävs bland annat beslut från huvudman/IT och dataskydd, risk- och konsekvensbedömning vid behov, autentisering, rollbaserad behörighet, säker serverbaserad lagring, loggning, gallring och godkänd AI-leverantör/integration.

## Struktur

- `src/App.tsx` – vyer och arbetsflöden
- `src/styles.css` – visuell design
- `src/main.tsx` – appens startpunkt

## Vidareutveckling

Nästa rimliga steg är:
1. Separera ärenden, uppgifter, möten och dokument som datamodeller.
2. Införa inloggning och organisations-/teamstruktur.
3. Byta lokal lagring mot godkänd backend.
4. Lägga till versionshanterade mallar och export.
5. Koppla AI först när personuppgifts- och leverantörsfrågor är godkända.
