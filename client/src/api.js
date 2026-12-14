export async function api(path = '', method = 'GET', body) {
  const res = await fetch('/api/articles' + path, {
    method, headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Cannot reach the server.');
  return data;
}
