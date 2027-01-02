# Designspråk: Klarna × Linear

Appen är ett arbetsverktyg som används hela dagen. Därför är **Linear stommen** och **Klarna kryddan**.

| Från Linear (stomme) | Från Klarna (krydda) |
|---|---|
| Tät layout, 13 px bastext, Inter | Rosa accent `#FFB3C7` som yta |
| Platta kort med 1 px linje, inga skuggor | Pill-formade knappar, etiketter och sökfält |
| Semibold rubriker med tight tracking | Varm off-white bakgrund `#F7F6F3` |
| En accent, dämpade statusfärger | Vänliga tomma lägen med nästa steg |

## Regler

1. **Rosa är aldrig text på ljus botten.** Kontrasten är 1,7:1. Text på rosa är `--on-accent` (10,7:1). Rosa som textfärg är `--accent-ink` (7,2:1).
2. **Rosa betyder "din handling" eller "här är du".** Primärknapp, aktiv meny, aktuellt steg, fokus. Aldrig status.
3. **Status är en färgad punkt, inte en färgad yta** (`--info`, `--warn`, `--success`, `--violet`). Bara det som är försenat får färgad bakgrund (`--danger`). Är allt färgat syns inget som är bråttom.
4. **Inga nya hex-värden i komponenter.** Allt går via `src/theme/tokens.css`.
5. **Versal begynnelsebokstav, aldrig VERSALER.** Ingen överrubrik som upprepar menyn. Överrubrik används bara när den säger något nytt, som ärendets nummer.
6. **Fet stil är för rubriker och etiketter.** Det användaren skriver i ett fält är normalt.
7. **Ikoner ska skilja saker åt.** Samma ikon på varje rad i en lista säger inget och tas bort.
8. **Ton:** vänlig men saklig. Klarnas skämtsamma ton passar inte i elevhälsoärenden.

## Översikten

Översikten svarar på **vad som behöver göras**, inte på vad som finns.

1. **Datumlistan är sidan.** Allt med datum visas, tidigast först. Försenat, idag och den närmaste veckan visas alltid i sin helhet.
2. **Ordningen är datum, sedan prioritet.** Hög prioritet går aldrig före ett tidigare datum.
3. **Allt går att göra klart på raden** med Klar eller Starta.
4. **Ett ärendes försening försvinner inte utan spår.** Datumbytet hamnar i ärendets anteckningar.
5. **Saknar datum** fångar det som listan inte kan visa. Allt som pågår finns på ett av de två ställena.
6. **Alla elever** visas med närmaste datum. Elever rangordnas aldrig efter hur det går.
7. **Ingen dokumentation här.** Det som hör hemma i Prorenata får inget fält i DASH.

## AI-stöd och Skollagen

1. **Inget skickas utan ett tryck på Skicka.** Det som följer med från ett ärende visas i klartext före.
2. **Paragrafer i svaret går att öppna.** En paragraf som inte finns i lagen märks ut i rött.
3. **Lagtexten visas ordagrant**, med datum för när den hämtades och när den ändras.

## Liquid Glass

Glas är ett eget lager för **navigation, dialoger och notiser** som svävar ovanpå innehållet. Det följer Apples egen regel: "Don't use Liquid Glass in the content layer" ([HIG, Materials](https://developer.apple.com/design/human-interface-guidelines/materials)).

| Glas | Alltid täckande |
|---|---|
| Sidomeny, toppfält, flikrad (mobil), dialog, notis | Kort, tabeller, elevtext, formulärfält |

1. **Aldrig glas på glas.** Aktiv meny och primärknapp har bara färg och ljuskant, ingen egen oskärpa.
2. **Text på glas är `--text` eller `--text-2`**, aldrig `--text-3`. Bakgrunden varierar när innehållet rullar.
3. **Ljusbrytningen är en bonus.** Bara Chromium på dator ritar den. Safari, Firefox och pekskärmar får frostat glas, så inget får bygga på att linsen syns.
4. **Respektera systemet.** `prefers-reduced-transparency` och `prefers-contrast: more` ger täckande ytor.

5. **Ingen ljusbrytning runt formulär.** Dialoger har frostat glas utan lins (`refract={false}`).

Nytt glaselement: sätt klassen `glass`, lägg `<GlassLayer />` som första barn och ge elementet `position`, `z-index` och vid behov `--glass-radius`.

## Rörelse

Dialog och notis kommer in på 240 ms med `--ease-out`. Knappar svarar när de trycks ned. Listor och sidbyten animeras inte, eftersom de används hela dagen. Med `prefers-reduced-motion` blir allt en kort toning.

## Mobil

Under 760 px ersätts sidomenyn av en flikrad längst ned (`src/components/MobileNav.tsx`). Hjälpen nås från toppfältet. Formulärfält har 16 px text, annars zoomar iOS in sidan.

## Namn och logga

Appen heter **DASH**. Loggan är fyra rutor, som på en dashboard, som formar ett D. Den fjärde rutan har appens rosa accent. Filen är `src/logo.svg`. Samma fil används i menyn och som flikikon.

## Filer

- `src/theme/tokens.css` – alla designtokens (färg, typografi, radier, djup, rörelse)
- `src/styles.css` – layout, använder bara tokens
- `src/theme/theme.css` – de medvetna formbesluten (pills, täthet, tomma lägen)
- `src/theme/overview.css` – översikten
- `src/theme/glass.css` – glasmaterialet och var det används
- `src/glass/` – ljusbrytningen (linskarta och SVG-filter)

Skärmbilder på översikten ligger i `oversikt/`, och på övriga sidor i `stramare/`. Skärmbilder på glaset ligger i `glas/`. Skärmbilder före och efter ligger i `fore/` och `efter/`.

Formulär på mobil och låga skärmar har tätare glas (`--glass-tint-solid`), eftersom oskärpan kan utebli när en lång dialog rullar.
