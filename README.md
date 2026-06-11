# Blog Personal UTN - CRUD con PostgreSQL

Proyecto convertido a un **Blog Personal** con:

- Datos personales del alumno.
- Imagen personal del alumno.
- Página principal con posts actualizables.
- CRUD completo de posts: crear, ver, editar y eliminar.
- Login de administrador.
- Conexión real a PostgreSQL.
- Frontend responsive para celular, tablet y escritorio.

## Credenciales de administrador

- Usuario: `36339372`
- Contraseña: `36339372`

## Estructura

```text
client/   Frontend React + Vite
server/   Backend Node.js + Express + PostgreSQL
```

## 1. Crear base de datos PostgreSQL

En PostgreSQL ejecuta:

```sql
CREATE DATABASE blog_personal;
CREATE USER blogadmin WITH PASSWORD '36339372';
GRANT ALL PRIVILEGES ON DATABASE blog_personal TO blogadmin;
```

Si usas PostgreSQL 15 o superior y tienes problemas de permisos sobre el schema public, entra a la DB y ejecuta:

```sql
\c blog_personal
GRANT ALL ON SCHEMA public TO blogadmin;
ALTER SCHEMA public OWNER TO blogadmin;
```

## 2. Configurar backend

```bash
cd server
cp .env.example .env
npm install
npm run init-db
npm run dev
```

El backend corre en:

```text
http://localhost:5174
```

## 3. Configurar frontend

En otra terminal:

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

El frontend corre en:

```text
http://localhost:5173
```

## 4. Proxmox / Linux LXC

Instalar dependencias:

```bash
apt update
apt install -y curl git unzip postgresql postgresql-contrib
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt install -y nodejs
```

Crear DB local:

```bash
sudo -u postgres psql
```

Luego ejecutar los SQL del punto 1.

## 5. Producción simple con PM2

```bash
npm install -g pm2
cd server
pm2 start npm --name blog-api -- start
pm2 save
```

Para el frontend puedes compilar:

```bash
cd client
npm run build
npm run preview -- --host 0.0.0.0
```

## Variables importantes

Backend `server/.env`:

```env
PORT=5174
CLIENT_URL=http://localhost:5173
DATABASE_URL=postgresql://blogadmin:36339372@localhost:5432/blog_personal
SESSION_SECRET=cambiar_este_secreto_en_produccion
ADMIN_USER=36339372
ADMIN_PASSWORD=36339372
```

Frontend `client/.env`:

```env
VITE_API_URL=http://localhost:5174
```
