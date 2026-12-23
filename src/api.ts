export const euro = (value: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value);
export const date = (value: string) => new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

export async function request<T>(path: string, body?: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, body === undefined ? undefined : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new Error('Die Verbindung ist fehlgeschlagen. Läuft der AgenticCheck-Server?');
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) throw new Error(data?.error || 'Die Antwort konnte nicht gelesen werden. Bitte versuchen Sie es erneut.');
  return data as T;
}
export const errorText = (error: unknown) => error instanceof Error ? error.message : 'Ein unerwarteter Fehler ist aufgetreten.';
