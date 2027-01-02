/** Kopierar text. Det äldre sättet behövs när appen visas inbäddad och webbläsaren spärrar det nya. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const field = document.createElement('textarea')
    field.value = text
    field.style.position = 'fixed'
    field.style.opacity = '0'
    // Inuti en öppen dialog, annars flyttar den tillbaka fokus.
    ;(document.querySelector('[role=dialog]') ?? document.body).append(field)
    field.select()
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      field.remove()
    }
  }
}
