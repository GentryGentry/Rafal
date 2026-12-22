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
3. **Status har egna färger** (`--info`, `--warn`, `--danger`, `--success`, `--violet`). De är dämpade och klarar WCAG AA.
4. **Inga nya hex-värden i komponenter.** Allt går via `src/theme/tokens.css`.
5. **Ton:** vänlig men saklig. Klarnas skämtsamma ton passar inte i elevhälsoärenden.

## Filer

- `src/theme/tokens.css` – alla designtokens (färg, typografi, radier, djup, rörelse)
- `src/styles.css` – layout, använder bara tokens
- `src/theme/theme.css` – de medvetna formbesluten (pills, täthet, tomma lägen)

Skärmbilder före och efter ligger i `fore/` och `efter/`.
