require('dotenv').config();
const express = require('express');
const cors = require('cors');
const session = require('express-session');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 5174;
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
const ADMIN_USER = process.env.ADMIN_USER || '36339372';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || '36339372';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

app.use(cors({ origin: CLIENT_URL, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || 'blog-personal-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: 1000 * 60 * 60 * 8,
  },
}));

function requireAdmin(req, res, next) {
  if (!req.session?.isAdmin) {
    return res.status(401).json({ error: 'Debes iniciar sesión como administrador.' });
  }
  next();
}

function normalizePost(row) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    content: row.content,
    imageUrl: row.image_url || '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (error) {
    res.status(500).json({ status: 'error', error: error.message });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASSWORD) {
    req.session.isAdmin = true;
    req.session.username = username;
    return res.json({ message: 'Login correcto', user: { username } });
  }
  return res.status(401).json({ error: 'Usuario o contraseña incorrectos.' });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.clearCookie('connect.sid');
    res.json({ message: 'Sesión cerrada' });
  });
});

app.get('/api/auth/me', (req, res) => {
  res.json({ isAdmin: Boolean(req.session?.isAdmin), username: req.session?.username || null });
});

app.get('/api/posts', async (_req, res) => {
  try {
    const result = await pool.query('SELECT * FROM posts ORDER BY created_at DESC, id DESC');
    res.json(result.rows.map(normalizePost));
  } catch (error) {
    res.status(500).json({ error: 'No se pudieron obtener los posts.' });
  }
});

app.get('/api/posts/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM posts WHERE id = $1', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Post no encontrado.' });
    res.json(normalizePost(result.rows[0]));
  } catch (error) {
    res.status(500).json({ error: 'No se pudo obtener el post.' });
  }
});

app.post('/api/posts', requireAdmin, async (req, res) => {
  const { title, category, content, imageUrl } = req.body;
  if (!title?.trim() || !content?.trim()) {
    return res.status(400).json({ error: 'El título y el contenido son obligatorios.' });
  }
  try {
    const result = await pool.query(
      `INSERT INTO posts (title, category, content, image_url)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [title.trim(), category?.trim() || 'Dato personal', content.trim(), imageUrl?.trim() || null]
    );
    res.status(201).json(normalizePost(result.rows[0]));
  } catch (error) {
    res.status(500).json({ error: 'No se pudo crear el post.' });
  }
});

app.put('/api/posts/:id', requireAdmin, async (req, res) => {
  const { title, category, content, imageUrl } = req.body;
  if (!title?.trim() || !content?.trim()) {
    return res.status(400).json({ error: 'El título y el contenido son obligatorios.' });
  }
  try {
    const result = await pool.query(
      `UPDATE posts
       SET title = $1, category = $2, content = $3, image_url = $4
       WHERE id = $5
       RETURNING *`,
      [title.trim(), category?.trim() || 'Dato personal', content.trim(), imageUrl?.trim() || null, req.params.id]
    );
    if (result.rowCount === 0) return res.status(404).json({ error: 'Post no encontrado.' });
    res.json(normalizePost(result.rows[0]));
  } catch (error) {
    res.status(500).json({ error: 'No se pudo actualizar el post.' });
  }
});

app.delete('/api/posts/:id', requireAdmin, async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM posts WHERE id = $1 RETURNING id', [req.params.id]);
    if (result.rowCount === 0) return res.status(404).json({ error: 'Post no encontrado.' });
    res.json({ message: 'Post eliminado correctamente.' });
  } catch (error) {
    res.status(500).json({ error: 'No se pudo eliminar el post.' });
  }
});

app.listen(PORT, () => {
  console.log(`Servidor Blog Personal corriendo en http://localhost:${PORT}`);
});
