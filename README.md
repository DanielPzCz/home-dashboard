# DServer · Dashboard de mi servidor casero

Dashboard web que muestra, en tiempo real, si los servicios de mi servidor casero están en línea, cuánto tardan en responder, su disponibilidad de las últimas 24 horas y el estado de sus contenedores Docker. También avisa cuando cambia la IP pública del servidor.

| Vista privada (Tailscale)            | Vista pública                               |
| ------------------------------------ | ------------------------------------------- |
| ![Vista privada](docs/dashboard.png) | ![Vista pública](docs/public_dashboard.png) |

> 🔗 Demo: `https://status.danielpzcz.com`

## El problema

En una laptop vieja con Debian 13 tengo NewsExplorer y Around the U.S. (APIs de Node con PM2, publicadas con Cloudflare Tunnel) y Nextcloud, Navidrome y AdGuard Home en Docker.

Cuando estaba haciendo mi CV revisé que todo funcionara y encontré que NewsExplorer no estaba procesando los inicios de sesión. El problema era que mi IP pública había cambiado: MongoDB Atlas rechazaba la conexión del servidor porque la nueva IP no estaba en su lista de acceso. La solución inmediata fue agregarla otra vez a mano, pero no me había enterado hasta que lo revisé yo mismo.

Este dashboard resuelve eso: revisa todos los servicios cada minuto y me avisa cuando cambia la IP pública.

## Alcance

**Incluye**

- Chequeo HTTP de cada servicio cada 60 s (estado, código, tiempo de respuesta)
- Disponibilidad y tiempo promedio de 24 h, con barra de historial por hora
- Estado de cada contenedor (running, exited…) leído de Docker en solo lectura, para los servicios que corren en Docker
- Detección de cambios de IP pública con aviso para actualizar MongoDB Atlas
- Modo público que oculta servicios privados, URLs internas, contenedores e IP

**No Incluye**

- No incluye notificaciones, usuarios ni acciones sobre los contenedores. Es de solo lectura

## Stack

| ---- Parte---- | Tecnología                                                                                                        |
| -------------- | ----------------------------------------------------------------------------------------------------------------- |
| API ---------- | Node.js 22, Express 5, Mongoose                                                                                   |
| Base de datos- | MongoDB 4.4 (con índice TTL de 30 días)                                                                           |
| Front-end----- | React 19 + Vite                                                                                                   |
| Docker-------- | dockerode + docker-socket-proxy                                                                                   |
| Pruebas------- | Jest + Supertest (24 pruebas)                                                                                     |
| Despliegue---- | Docker Compose en el servidor; la vista pública sale por Cloudflare Tunnel (`cloudflared` como servicio del host) |

## Arquitectura

```
Internet ──> Cloudflare Tunnel ──> dashboard-public (:3011, solo lectura)
                                          │
Tailscale ──────────────────────> dashboard (:3010, hace los chequeos)
                                          │
                     ┌────────────────────┼─────────────────────┐
                     ▼                    ▼                     ▼
                 MongoDB          docker-socket-proxy     Servicios (HTTP)
            (historial, IPs)     (solo GET /containers)   NewsExplorer, Around,
                                                          Nextcloud, Navidrome, AdGuard
```

- `server/src/services/monitor.js` revisa todos los servicios en paralelo y guarda cada resultado.
- `server/src/services/ipWatcher.js` consulta la IP pública cada 10 min y guarda solo los cambios.
- `server/src/services/uptime.js` tiene los cálculos (porcentaje, promedio, cubetas por hora) como funciones puras.
- `server/src/routes/api.js` expone `GET /api/status`, `GET /api/services/:id/history?hours=24` y `GET /api/ip`.

## Decisiones técnicas

1. **Docker en solo lectura con un proxy.** Montar `/var/run/docker.sock` en un contenedor web le da control total del host, aunque se monte como `:ro`. Por eso el dashboard habla con `docker-socket-proxy`, que solo permite leer la lista de contenedores.
2. **Modo público.** La versión que se publica en internet no muestra la IP, las URLs internas ni los servicios familiares (Nextcloud).
3. **MongoDB con TTL.** Un chequeo por minuto por servicio son ~7,000 documentos al día. Un índice TTL borra los de más de 30 días sin cron jobs.
4. **Store inyectable.** Las rutas reciben el acceso a datos como parámetro, así las pruebas usan un store en memoria y no necesitan MongoDB.
5. **2xx y 3xx = en línea.** Nextcloud responde con redirección al login, y eso no es una caída.

## Desafíos y cómo los resolví

**Lo más difícil:** al principio, el troubleshooting cuando algo no funcionaba: averiguar qué servicio era el que fallaba. Aunque es casi el mismo concepto, conectarme a mi servidor me resultó más directo que a una máquina en Vultr. Ahora tengo una idea bastante clara de los sospechosos de siempre cuando algo no funciona.

Problemas concretos de este proyecto:

- **`fetch failed` sin detalle.** Node envuelve el error real en `err.cause`; leer `cause.code` da mensajes útiles como `ECONNREFUSED`.
- **Rondas encimadas.** Si un servicio tarda 5 s en dar timeout, el siguiente intervalo podía empezar antes; una bandera `running` lo evita.
- **Contenedores en otras redes.** Nextcloud y Navidrome viven en redes Docker distintas (`stack_ncnet` y `navidrome_default`); el dashboard se une a las dos para alcanzarlos por nombre (`http://nextcloud`).
- **AdGuard usa la red del host** y solo escucha en la IP de la LAN (`192.168.28.30:80`), así que el dashboard lo revisa por esa IP y no por nombre.
- **Puertos ocupados.** NewsExplorer y Around ya usan 3001 y 3000 en el host (PM2), así que el dashboard se publica en 3010 y 3011, solo en `127.0.0.1`.
- **MongoDB no arrancaba en el servidor.** El contenedor se reiniciaba con código 132: MongoDB 5.0+ exige una CPU con instrucciones AVX y la de mi laptop no las tiene (`grep -w avx /proc/cpuinfo` no devuelve nada). Lo resolví usando `mongo:4.4`, la última versión sin AVX, que además es la mínima que soporta el driver actual de mongoose. Si actualizo mongoose en el futuro, tengo que revisar que siga soportando 4.4.
- **Servicios fuera de Docker.** NewsExplorer y Around corren con PM2, no en contenedores; el dashboard los revisa por su URL pública y no muestra estado de contenedor para ellos.
- **Una vista pública sin exponer datos privados.** Dos contenedores de la misma imagen: uno privado que hace los chequeos y otro en modo público (`PUBLIC_MODE=true`, `MONITOR_ENABLED=false`) que solo lee de MongoDB.

## Lo que aprendí

- **Una imagen que funciona para otros puede fallar en tu hardware.** `mongo:8` funciona en casi cualquier máquina, pero no en una CPU sin AVX. Conocer los límites del hardware es importante antes de elegir versiones.
- **Dentro de un contenedor, `localhost` es el propio contenedor.** Los servicios se encuentran por nombre a través de las redes de Docker (`http://nextcloud`), y lo que corre en el host se alcanza por su IP. Poder comunicarme con cada servicio es el núcleo de este proyecto.

## Cómo correrlo

### En el servidor (Docker)

```bash
cp .env.example .env
cp server/.env.example server/.env
cp server/services.example.json server/services.json
docker compose up -d --build
docker compose logs -f dashboard
```

- Vista privada: `http://localhost:3010`. Desde otros dispositivos, por Tailscale:
  `tailscale serve --bg --https=8443 http://localhost:3010` y abre `https://<servidor>.<tailnet>.ts.net:8443`.
- Vista pública: `http://localhost:3011`. Se publica agregando un hostname al túnel de `cloudflared` que apunte a `http://localhost:3011`.

### En desarrollo

```bash
cd server && npm install && npm run dev
cd client && npm install && npm run dev
cd server && npm test
```

## Mi rol

Proyecto personal: diseño, back-end, front-end, pruebas y despliegue en mi propio servidor.
