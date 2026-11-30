let sessionPromise;

export async function apiRequest(path, options = {}) {
  if (!sessionPromise) {
    sessionPromise = fetch("/api/session", { credentials:"same-origin" })
      .then(async response => {
        if (!response.ok) throw new Error("Não foi possível iniciar a sessão.");
        return response.json();
      })
      .catch(error => { sessionPromise = null; throw error; });
  }
  await sessionPromise;
  const response = await fetch(`/api/${path.replace(/^\//,"")}`, {
    credentials:"same-origin",
    ...options,
    headers:{ "content-type":"application/json", ...(options.headers || {}) }
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Falha ao acessar o banco de dados.");
  return result;
}
