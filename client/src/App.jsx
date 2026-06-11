import { useEffect, useMemo, useState } from 'react';
import Axios from 'axios';
import Swal from 'sweetalert2';
import './App.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5174';
const emptyForm = { title: '', category: 'Dato personal', content: '', imageUrl: '' };

function App() {
  const [posts, setPosts] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [login, setLogin] = useState({ username: '', password: '' });
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [loading, setLoading] = useState(true);

  const api = useMemo(() => Axios.create({ baseURL: API_URL, withCredentials: true }), []);

  useEffect(() => {
    checkSession();
    loadPosts();
  }, []);

  const handleApiError = (error, fallback = 'Ocurrió un error inesperado.') => {
    const message = error?.response?.data?.error || fallback;
    Swal.fire({ icon: 'error', title: 'Atención', text: message });
  };

  const checkSession = async () => {
    try {
      const response = await api.get('/api/auth/me');
      setIsAdmin(Boolean(response.data.isAdmin));
    } catch {
      setIsAdmin(false);
    }
  };

  const loadPosts = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/posts');
      setPosts(response.data);
    } catch (error) {
      handleApiError(error, 'No se pudieron cargar los posts. Verifica que el backend y PostgreSQL estén funcionando.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (event) => {
    event.preventDefault();
    try {
      await api.post('/api/auth/login', login);
      setIsAdmin(true);
      setLogin({ username: '', password: '' });
      Swal.fire({ icon: 'success', title: 'Bienvenido', text: 'Ingresaste como administrador.', timer: 1800, showConfirmButton: false });
    } catch (error) {
      handleApiError(error, 'Usuario o contraseña incorrectos.');
    }
  };

  const handleLogout = async () => {
    await api.post('/api/auth/logout');
    setIsAdmin(false);
    setShowForm(false);
    setEditingId(null);
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(false);
  };

  const openCreateForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditForm = (post) => {
    setForm({
      title: post.title,
      category: post.category,
      content: post.content,
      imageUrl: post.imageUrl || '',
    });
    setEditingId(post.id);
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const savePost = async (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.content.trim()) {
      Swal.fire('Campos requeridos', 'El título y el contenido son obligatorios.', 'warning');
      return;
    }

    try {
      if (editingId) {
        await api.put(`/api/posts/${editingId}`, form);
        Swal.fire({ icon: 'success', title: 'Post actualizado', timer: 1400, showConfirmButton: false });
      } else {
        await api.post('/api/posts', form);
        Swal.fire({ icon: 'success', title: 'Post creado', timer: 1400, showConfirmButton: false });
      }
      resetForm();
      loadPosts();
    } catch (error) {
      handleApiError(error, 'No se pudo guardar el post.');
    }
  };

  const deletePost = async (post) => {
    const result = await Swal.fire({
      title: '¿Eliminar post?',
      html: `Se eliminará <strong>${post.title}</strong>. Esta acción no se puede deshacer.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sí, eliminar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#dc2626',
    });

    if (!result.isConfirmed) return;
    try {
      await api.delete(`/api/posts/${post.id}`);
      Swal.fire({ icon: 'success', title: 'Eliminado', timer: 1300, showConfirmButton: false });
      loadPosts();
    } catch (error) {
      handleApiError(error, 'No se pudo eliminar el post.');
    }
  };

  return (
    <main className="page-shell">
      <header className="hero-section">
        <nav className="topbar">
          <div>
            <p className="eyebrow">Trabajo Práctico Final</p>
            <h1>Blog Personal</h1>
          </div>
          <div className="topbar-actions">
            {isAdmin ? (
              <>
                <span className="admin-pill">Admin activo</span>
                <button className="btn btn-light" onClick={handleLogout}>Cerrar sesión</button>
              </>
            ) : null}
          </div>
        </nav>

        <section className="profile-card">
          <div className="avatar-frame">
            <img src="/profile.svg" alt="Imagen personal del alumno" />
          </div>
          <div className="profile-content">
            <p className="eyebrow">Datos personales</p>
            <h2>Franco Herrera</h2>
            <p>
              Alumno de Ingeniería en Sistemas de Información. Este servicio de blog permite publicar datos personales,
              experiencias académicas y actualizaciones desde una página principal conectada a PostgreSQL.
            </p>
            <div className="profile-grid">
              <span>DNI/Admin: <strong>36339372</strong></span>
              <span>Proyecto: <strong>Blog Personal CRUD</strong></span>
              <span>Base de datos: <strong>PostgreSQL</strong></span>
            </div>
          </div>
        </section>
      </header>

      <section className="content-layout">
        <aside className="admin-panel">
          <h3>Administración</h3>
          {!isAdmin ? (
            <form onSubmit={handleLogin} className="login-form">
              <label>Usuario</label>
              <input value={login.username} onChange={(e) => setLogin({ ...login, username: e.target.value })} placeholder="36339372" />
              <label>Contraseña</label>
              <input type="password" value={login.password} onChange={(e) => setLogin({ ...login, password: e.target.value })} placeholder="36339372" />
              <button className="btn btn-primary" type="submit">Ingresar como admin</button>
              <p className="hint">Los visitantes sólo pueden visualizar los posts.</p>
            </form>
          ) : (
            <div className="admin-actions">
              <button className="btn btn-success full" onClick={openCreateForm}>➕ Agregar nuevo post</button>
              <p className="hint">Como administrador puedes crear, ver, editar y eliminar publicaciones.</p>
            </div>
          )}
        </aside>

        <section className="posts-area">
          {isAdmin && showForm ? (
            <form className="post-form" onSubmit={savePost}>
              <div className="form-heading">
                <h3>{editingId ? 'Editar post' : 'Agregar nuevo post'}</h3>
                <button type="button" className="icon-close" onClick={resetForm}>Salir</button>
              </div>
              <label>Título</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Ej: Mi experiencia en UTN" />
              <label>Categoría</label>
              <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Dato personal" />
              <label>URL de imagen opcional</label>
              <input value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." />
              <label>Contenido</label>
              <textarea rows="6" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Escribe el contenido del post" />
              <div className="form-actions">
                <button className="btn btn-success" type="submit">Guardar</button>
                <button className="btn btn-outline" type="button" onClick={resetForm}>Salir</button>
              </div>
            </form>
          ) : null}

          <div className="section-title">
            <p className="eyebrow">Página principal actualizable</p>
            <h2>Posts del blog</h2>
          </div>

          {loading ? <p className="state-box">Cargando posts...</p> : null}
          {!loading && posts.length === 0 ? <p className="state-box">Todavía no hay posts publicados.</p> : null}

          <div className="posts-grid">
            {posts.map((post) => (
              <article className="post-card" key={post.id}>
                {post.imageUrl ? <img className="post-image" src={post.imageUrl} alt={post.title} /> : null}
                <div className="post-body">
                  <span className="category">{post.category}</span>
                  <h3>{post.title}</h3>
                  <p>{post.content}</p>
                  <small>{new Date(post.createdAt).toLocaleDateString('es-AR')}</small>
                  <div className="crud-actions">
                    <button className="circle-btn view" onClick={() => setSelectedPost(post)} title="Ver post">👁</button>
                    {isAdmin ? (
                      <>
                        <button className="circle-btn edit" onClick={() => openEditForm(post)} title="Editar post">✏️</button>
                        <button className="circle-btn delete" onClick={() => deletePost(post)} title="Eliminar post">✖</button>
                      </>
                    ) : null}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      </section>

      {selectedPost ? (
        <div className="modal-backdrop" onClick={() => setSelectedPost(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <button className="modal-close" onClick={() => setSelectedPost(null)}>×</button>
            <span className="category">{selectedPost.category}</span>
            <h2>{selectedPost.title}</h2>
            {selectedPost.imageUrl ? <img src={selectedPost.imageUrl} alt={selectedPost.title} /> : null}
            <p>{selectedPost.content}</p>
            <button className="btn btn-primary" onClick={() => setSelectedPost(null)}>Salir</button>
          </div>
        </div>
      ) : null}
    </main>
  );
}

export default App;
