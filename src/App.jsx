import { useState, useEffect } from 'react'
import { supabase } from './lib/supabase'
import './App.css'

function App() {
  const [session, setSession] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [tasks, setTasks] = useState([])
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('tasks')

  // Estados para Autenticación
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nombre, setNombre] = useState('')
  const [edad, setEdad] = useState('')
  const [isRegistering, setIsRegistering] = useState(false)

  // Estados para actualizar perfil
  const [editNombre, setEditNombre] = useState('')
  const [editEdad, setEditEdad] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
      if (session) fetchProfile(session.user.id)
      else setUserProfile(null)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) fetchTasks()
  }, [session])

  const fetchProfile = async (userId) => {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).single()
    if (data) {
      setUserProfile(data)
      setEditNombre(data.nombre)
      setEditEdad(data.edad)
    }
  }

  const fetchTasks = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', session.user.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      setTasks(data || [])
    } catch (error) {
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleAuthSubmit = async (e) => {
    e.preventDefault()
    if (isRegistering) {
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) { alert(error.message); return; }
      if (data.user) {
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([{ id: data.user.id, email, nombre, edad: parseInt(edad) }])
        if (profileError) alert(profileError.message)
        else alert('¡Registro de usuario exitoso!')
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) alert(error.message)
    }
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ nombre: editNombre, edad: parseInt(editEdad) })
        .eq('id', session.user.id)
      if (error) throw error
      alert('¡Perfil actualizado con éxito!')
      fetchProfile(session.user.id)
    } catch (error) {
      alert(error.message)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setSession(null)
    setUserProfile(null)
    setTasks([])
  }

  const createTask = async (e) => {
    e.preventDefault()
    if (!newTaskTitle.trim()) return
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('tasks')
        .insert([{ title: newTaskTitle.trim(), user_id: session.user.id }])
        .select()
        .single()
      if (error) throw error
      setTasks([data, ...tasks])
      setNewTaskTitle('')
    } catch (error) {
      alert(error.message)
    } finally {
      setLoading(false)
    }
  }

  const toggleTask = async (task) => {
    try {
      const { data, error } = await supabase
        .from('tasks')
        .update({ completed: !task.completed })
        .eq('id', task.id)
        .select()
        .single()
      if (error) throw error
      setTasks(tasks.map((t) => (t.id === task.id ? data : t)))
    } catch (error) {
      alert(error.message)
    }
  }

  const deleteTask = async (taskId) => {
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', taskId)
      if (error) throw error
      setTasks(tasks.filter((t) => t.id !== taskId))
    } catch (error) {
      alert(error.message)
    }
  }

  // Estilos Dark Mode Modernos y Estéticos
  const styles = {
    bodyBg: { minHeight: '100vh', background: '#0f172a', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px', fontFamily: 'Inter, system-ui, sans-serif' },
    card: { width: '100%', maxWidth: '520px', background: '#1e293b', borderRadius: '16px', boxShadow: '0 10px 30px rgba(0, 0, 0, 0.4)', padding: '30px', color: '#f8fafc', border: '1px solid #334155' },
    header: { textAlign: 'center', borderBottom: '1px solid #334155', paddingBottom: '20px', marginBottom: '20px' },
    title: { margin: '0 0 8px 0', fontSize: '24px', fontWeight: '700', color: '#f8fafc', letterSpacing: '-0.5px' },
    subtitle: { margin: '0 0 15px 0', fontSize: '13px', color: '#94a3b8' },
    navBar: { display: 'flex', gap: '10px', marginBottom: '24px', background: '#0f172a', padding: '6px', borderRadius: '10px', border: '1px solid #334155' },
    navButton: (active) => ({ flex: 1, padding: '10px', border: 'none', background: active ? '#6366f1' : 'transparent', color: active ? '#ffffff' : '#94a3b8', fontWeight: '600', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s ease', fontSize: '14px' }),
    input: { width: '100%', padding: '12px 14px', marginBottom: '14px', borderRadius: '8px', border: '1px solid #475569', background: '#0f172a', color: '#f8fafc', fontSize: '14px', boxSizing: 'border-box', outline: 'none' },
    primaryBtn: { width: '100%', padding: '12px', background: '#6366f1', color: '#ffffff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', fontSize: '15px', transition: 'background 0.2s' },
    logoutBtn: { padding: '8px 16px', background: '#ef4444', color: '#ffffff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' },
    taskItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 16px', background: '#0f172a', border: '1px solid #334155', borderRadius: '10px', marginBottom: '10px' }
  }

  // VISTA 1: Autenticación Oscura y Centrada
  if (!session) {
    return (
      <div style={styles.bodyBg}>
        <div style={styles.card}>
          <h2 style={{ textAlign: 'center', color: '#f8fafc', marginBottom: '24px', fontSize: '22px' }}>
            {isRegistering ? 'Crear Cuenta Nueva' : 'Iniciar Sesión'}
          </h2>
          <form onSubmit={handleAuthSubmit}>
            {isRegistering && (
              <>
                <label style={{ fontSize: '13px', fontWeight: '600', color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>Nombre Completo</label>
                <input type="text" placeholder="Tu nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} required style={styles.input} />

                <label style={{ fontSize: '13px', fontWeight: '600', color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>Edad</label>
                <input type="number" placeholder="Tu edad" value={edad} onChange={(e) => setEdad(e.target.value)} required style={styles.input} />
              </>
            )}

            <label style={{ fontSize: '13px', fontWeight: '600', color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>Correo Electrónico</label>
            <input type="email" placeholder="correo@ejemplo.com" value={email} onChange={(e) => setEmail(e.target.value)} required style={styles.input} />

            <label style={{ fontSize: '13px', fontWeight: '600', color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>Contraseña</label>
            <input type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required style={styles.input} />

            <button type="submit" style={styles.primaryBtn}>{isRegistering ? 'Registrarse' : 'Ingresar'}</button>
          </form>

          <p style={{ marginTop: '20px', textAlign: 'center', fontSize: '14px', color: '#94a3b8' }}>
            {isRegistering ? '¿Ya tienes una cuenta?' : '¿No tienes cuenta?'} {' '}
            <span onClick={() => setIsRegistering(!isRegistering)} style={{ color: '#818cf8', cursor: 'pointer', fontWeight: '600' }}>
              {isRegistering ? 'Inicia sesión' : 'Regístrate aquí'}
            </span>
          </p>
        </div>
      </div>
    )
  }

  // VISTA 2: Dashboard Oscuro, Centrado y Estético
  return (
    <div style={styles.bodyBg}>
      <div style={styles.card}>
        {/* Cabecera Centrada */}
        <div style={styles.header}>
          <h2 style={styles.title}>Panel de Control</h2>
          <p style={styles.subtitle}>Conectado como: <span style={{ color: '#818cf8' }}>{userProfile?.nombre || session.user.email}</span></p>
          <button onClick={handleLogout} style={styles.logoutBtn}>Cerrar Sesión</button>
        </div>

        {/* Barra de Pestañas Centrada */}
        <div style={styles.navBar}>
          <button style={styles.navButton(activeTab === 'tasks')} onClick={() => setActiveTab('tasks')}>
            📋 Tareas
          </button>
          <button style={styles.navButton(activeTab === 'profile')} onClick={() => setActiveTab('profile')}>
            👤 Perfil
          </button>
        </div>

        {/* PESTAÑA: TAREAS */}
        {activeTab === 'tasks' && (
          <div>
            <form onSubmit={createTask} style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
              <input 
                type="text" 
                placeholder="¿Qué tarea necesitas registrar hoy?" 
                value={newTaskTitle} 
                onChange={(e) => setNewTaskTitle(e.target.value)}
                style={{ ...styles.input, marginBottom: 0, flex: 1 }}
              />
              <button type="submit" disabled={loading} style={{ ...styles.primaryBtn, width: 'auto', padding: '0 20px', background: '#10b981' }}>
                Agregar
              </button>
            </form>

            {loading && <p style={{ textAlign: 'center', color: '#94a3b8' }}>Cargando tareas...</p>}

            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {tasks.length === 0 && !loading && (
                <p style={{ textAlign: 'center', color: '#94a3b8', padding: '20px' }}>No hay tareas registradas aún.</p>
              )}
              {tasks.map((task) => (
                <li key={task.id} style={styles.taskItem}>
                  <span style={{ textDecoration: task.completed ? 'line-through' : 'none', color: task.completed ? '#64748b' : '#f8fafc', flex: 1 }}>
                    {task.title}
                  </span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => toggleTask(task)} 
                      style={{ padding: '6px 12px', background: task.completed ? '#475569' : '#f59e0b', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
                    >
                      {task.completed ? 'Pendiente' : 'Completar'}
                    </button>
                    <button 
                      onClick={() => deleteTask(task.id)} 
                      style={{ padding: '6px 12px', background: '#ef4444', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '12px', fontWeight: '600' }}
                    >
                      Eliminar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* PESTAÑA: PERFIL */}
        {activeTab === 'profile' && (
          <div style={{ background: '#0f172a', padding: '20px', borderRadius: '10px', border: '1px solid #334155' }}>
            <h3 style={{ marginTop: 0, color: '#f8fafc', textAlign: 'center', fontSize: '18px', marginBottom: '15px' }}>Datos Personales</h3>
            
            <form onSubmit={handleUpdateProfile}>
              <label style={{ fontSize: '13px', fontWeight: '600', color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>Nombre Completo</label>
              <input type="text" value={editNombre} onChange={(e) => setEditNombre(e.target.value)} required style={styles.input} />

              <label style={{ fontSize: '13px', fontWeight: '600', color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>Edad</label>
              <input type="number" value={editEdad} onChange={(e) => setEditEdad(e.target.value)} required style={styles.input} />

              <label style={{ fontSize: '13px', fontWeight: '600', color: '#cbd5e1', display: 'block', marginBottom: '6px' }}>Correo Electrónico (No editable)</label>
              <input type="email" value={session.user.email} disabled style={{ ...styles.input, background: '#1e293b', color: '#64748b', cursor: 'not-allowed' }} />

              <button type="submit" style={{ ...styles.primaryBtn, background: '#3b82f6', marginTop: '10px' }}>
                Actualizar Datos
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}

export default App
