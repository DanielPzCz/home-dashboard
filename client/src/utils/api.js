async function getJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Error ${res.status}`);
  return res.json();
}

export const getStatus = () => getJson('/api/status');
export const getHistory = (id, hours = 24) => getJson(`/api/services/${id}/history?hours=${hours}`);
export const getIp = () => getJson('/api/ip');
