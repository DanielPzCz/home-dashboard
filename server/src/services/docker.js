const Docker = require('dockerode');

// Lee el estado de los contenedores. Si Docker no está configurado o no responde,
// devuelve null para que el dashboard siga funcionando solo con los chequeos HTTP.
function createDockerClient({ host, port }) {
  if (!host) return { listContainers: async () => null };
  const docker = new Docker({ host, port, protocol: 'http' });
  return {
    async listContainers() {
      try {
        const list = await docker.listContainers({ all: true });
        return list.map((c) => ({
          name: (c.Names[0] || '').replace(/^\//, ''),
          image: c.Image,
          state: c.State, // running, exited, restarting...
          status: c.Status, // "Up 3 days (healthy)"
        }));
      } catch (err) {
        console.warn('[docker] no se pudo leer el estado:', err.message);
        return null;
      }
    },
  };
}

module.exports = { createDockerClient };
