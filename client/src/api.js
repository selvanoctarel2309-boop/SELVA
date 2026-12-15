async function request(url, method = 'GET', body) {
  const res = await fetch(url, {
    method, headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Cannot reach the server.');
  return data;
}
export const api = (path = '', method, body) => request('/api/articles' + path, method, body);
export const materialsApi = (path = '', method, body) => request('/api/materials' + path, method, body);
export const importPlanning = body => request('/api/import/planning', 'POST', body);
