import { useEffect, useState } from 'react'
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Activity, Bell, CalendarDays, CheckCheck, ClipboardPlus, DoorOpen, HeartPulse, LayoutDashboard, Menu, Search, Settings, Stethoscope, Users, X } from 'lucide-react'
import useAuth from './context/useAuth.js'
import api from './services/api.js'
import './App.css'

const roleHome = { admin: 'Clinic overview', receptionist: 'Front desk', doctor: 'Clinical workspace', patient: 'Your care' }
const formatDate = (value, options) => new Date(value).toLocaleDateString('en', options)
const formatInputDate = (value) => new Date(value).toISOString().slice(0, 10)
const formatToday = (options) => new Intl.DateTimeFormat('en', options).format(new Date())
const isToday = (value) => new Date(value).toDateString() === new Date().toDateString()
const greeting = () => {
  const hour = new Date().getHours()
  return hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
}
const minimumDate = () => new Date().toLocaleDateString('en-CA')

function AuthPage({ register = false }) {
  const { login, registerAccount, user } = useAuth()
  const navigate = useNavigate()
  const [values, setValues] = useState({ name: '', email: '', password: '', phone: '', role: 'patient', specialization: '', qualification: '', experience: '0', consultationFee: '0', day: 'Monday', startTime: '09:00', endTime: '17:00' })
  const [selectedRole, setSelectedRole] = useState('patient')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => { if (user) navigate('/dashboard', { replace: true }) }, [user, navigate])

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      if (register) {
        if (values.role === 'doctor' && values.startTime >= values.endTime) throw new Error('End time must be later than start time.')
        const response = await registerAccount({ ...values, availability: values.role === 'doctor' ? [{ day: values.day, startTime: values.startTime, endTime: values.endTime }] : undefined })
        if (values.role === 'doctor') {
          setMessage(response.message)
          setValues({ name: '', email: '', password: '', phone: '', role: 'patient', specialization: '', qualification: '', experience: '0', consultationFee: '0', day: 'Monday', startTime: '09:00', endTime: '17:00' })
          return
        }
      }
      else await login({ email: values.email, password: values.password, role: selectedRole })
      navigate('/dashboard', { replace: true })
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Unable to connect. Check the API server and try again.')
    } finally { setBusy(false) }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="story-brand"><span className="brand-mark"><HeartPulse size={22} /></span><span>Northstar Clinic</span></div>
        <div className="story-copy"><p className="eyebrow">CARE, CONNECTED</p><h1>Better care starts with a clearer picture.</h1><p>One calm place to manage appointments, care teams, and the details that matter.</p></div>
        <div className="story-foot"><Activity size={17} /> Trusted care, thoughtfully coordinated</div>
        <div className="story-orbit orbit-one" /><div className="story-orbit orbit-two" />
      </section>
      <section className="auth-panel"><div className="auth-form-wrap">
        <p className="eyebrow">{register ? 'CREATE AN ACCOUNT' : 'WELCOME BACK'}</p><h2>{register ? 'Join your care team' : 'Sign in to your account'}</h2><p className="form-intro">{register ? 'Register as a patient or apply to join as a doctor.' : 'Enter your details to continue to your workspace.'}</p>
        <form onSubmit={submit} className="form-stack">
          {register && <label>Register as<select value={values.role} onChange={(event) => setValues({ ...values, role: event.target.value })}><option value="patient">Patient</option><option value="doctor">Doctor applicant</option></select></label>}
          {register && <label>Full name<input required autoComplete="name" value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} placeholder="e.g. Maya Chen" /></label>}
          <label>Email address<input required type="email" autoComplete="email" value={values.email} onChange={(event) => setValues({ ...values, email: event.target.value })} placeholder="you@example.com" /></label>
          {register && <label>Phone number <span className="optional">Optional</span><input type="tel" autoComplete="tel" value={values.phone} onChange={(event) => setValues({ ...values, phone: event.target.value })} placeholder="+1 555 000 0000" /></label>}
          {register && values.role === 'doctor' && <><label>Specialization<input required value={values.specialization} onChange={(event) => setValues({ ...values, specialization: event.target.value })} placeholder="e.g. Family medicine" /></label><label>Qualification<input required value={values.qualification} onChange={(event) => setValues({ ...values, qualification: event.target.value })} placeholder="e.g. MD" /></label><label>Experience in years<input type="number" min="0" value={values.experience} onChange={(event) => setValues({ ...values, experience: event.target.value })} /></label><label>Consultation fee<input type="number" min="0" step="0.01" value={values.consultationFee} onChange={(event) => setValues({ ...values, consultationFee: event.target.value })} /></label><label>Available day<select value={values.day} onChange={(event) => setValues({ ...values, day: event.target.value })}>{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => <option key={day}>{day}</option>)}</select></label><label>From<input required type="time" value={values.startTime} onChange={(event) => setValues({ ...values, startTime: event.target.value })} /></label><label>Until<input required type="time" value={values.endTime} onChange={(event) => setValues({ ...values, endTime: event.target.value })} /></label></>}
          {!register && <label>Sign in as<select value={selectedRole} onChange={(event) => setSelectedRole(event.target.value)}><option value="patient">Patient</option><option value="doctor">Doctor</option><option value="receptionist">Receptionist</option><option value="admin">Admin</option></select></label>}
          <label>Password<input required type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} value={values.password} onChange={(event) => setValues({ ...values, password: event.target.value })} placeholder={register ? 'At least 8 characters' : 'Enter your password'} /></label>
          {!register && selectedRole === 'doctor' && <p className="login-hint">Use the password provided by clinic administration. Admins can reset it from the Care team page.</p>}
          {error && <p className="form-alert" role="alert">{error}</p>}{message && <p className="notice notice-success" role="status">{message}</p>}
          <button className="button button-primary auth-submit" disabled={busy}>{busy ? 'Please wait…' : register ? values.role === 'doctor' ? 'Submit doctor application' : 'Create patient account' : 'Sign in'}<span aria-hidden="true">→</span></button>
        </form>
        <p className="auth-switch">{register ? 'Already have an account?' : 'New to Northstar?'} <NavLink to={register ? '/login' : '/register'}>{register ? 'Sign in' : 'Create an account'}</NavLink></p>
      </div><footer className="auth-legal">Secure access for patients and clinic staff</footer></section>
    </main>
  )
}

function RequireAuth({ children }) {
  const { user, ready } = useAuth()
  const location = useLocation()
  if (!ready) return <div className="screen-loader"><span className="spinner" />Restoring your session</div>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return children
}

const navItems = [
  { label: 'Overview', to: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'receptionist', 'doctor', 'patient'] },
  { label: 'Appointments', to: '/appointments', icon: CalendarDays, roles: ['admin', 'receptionist', 'doctor', 'patient'] },
  { label: 'Care team', to: '/doctors', icon: Stethoscope, roles: ['admin', 'receptionist', 'patient'] },
  { label: 'Patients', to: '/patients', icon: Users, roles: ['admin', 'receptionist'] },
  { label: 'Receptionists', to: '/staff', icon: Users, roles: ['admin'] },
  { label: 'Analytics', to: '/analytics', icon: Activity, roles: ['admin'] },
  { label: 'Notifications', to: '/notifications', icon: Bell, roles: ['admin', 'receptionist', 'doctor', 'patient'] },
  { label: 'Medical records', to: '/records', icon: ClipboardPlus, roles: ['admin', 'doctor', 'patient'] },
  { label: 'My profile', to: '/profile', icon: Activity, roles: ['admin', 'receptionist', 'doctor', 'patient'] },
  { label: 'Settings', to: '/settings', icon: Settings, roles: ['admin', 'receptionist', 'doctor', 'patient'] },
]

function AppShell() {
  const { user, logout } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const location = useLocation()
  const title = location.pathname === '/dashboard' ? roleHome[user.role] : navItems.find((item) => item.to === location.pathname)?.label || 'Workspace'

  return <div className="app-shell">
    {menuOpen && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
    <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
      <div className="sidebar-brand"><span className="brand-mark"><HeartPulse size={21} /></span><span>Northstar<span className="brand-sub">CLINIC MANAGEMENT</span></span><button className="icon-button sidebar-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={19} /></button></div>
      <div className="clinic-switch"><span className="clinic-avatar">N</span><span><strong>Northstar Clinic</strong><small>Central location</small></span><span className="switch-caret">⌄</span></div>
      <p className="nav-caption">WORKSPACE</p><nav className="side-nav" aria-label="Main navigation">
        {navItems.filter((item) => item.roles.includes(user.role)).map(({ label, to, icon: Icon }) => <NavLink key={to} to={to} onClick={() => setMenuOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><Icon size={18} strokeWidth={1.8} /><span>{label}</span>{label === 'Appointments' && <span className="nav-dot" />}</NavLink>)}
      </nav>
      <div className="sidebar-bottom"><div className="sidebar-note"><span className="note-icon"><Activity size={17} /></span><span><strong>Care in sync</strong><small>All systems operational</small></span><i /></div><button className="account-row" onClick={logout}><span className="user-avatar">{user.name?.slice(0, 1).toUpperCase()}</span><span className="account-name"><strong>{user.name}</strong><small>{user.role}</small></span><DoorOpen size={17} /></button></div>
    </aside>
    <div className="main-column">
      <header className="topbar"><button className="icon-button menu-toggle" aria-label="Open menu" onClick={() => setMenuOpen(true)}><Menu size={21} /></button><div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{title}</strong></div><div className="topbar-actions"><label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search workspace" aria-label="Search workspace" /></label><span className="topbar-divider" /><span className="topbar-date">{formatToday({ weekday: 'short', month: 'short', day: 'numeric' })}</span><button className="user-avatar top-avatar" title={user.name}>{user.name?.slice(0, 1).toUpperCase()}</button></div></header>
      <main className="page-content"><Routes><Route path="/dashboard" element={<Dashboard user={user} />} /><Route path="/appointments" element={<AppointmentWorkspace user={user} />} /><Route path="/doctors" element={<DoctorWorkspace user={user} />} /><Route path="/patients" element={['admin', 'receptionist'].includes(user.role) ? <PatientWorkspace /> : <Navigate to="/dashboard" replace />} /><Route path="/staff" element={user.role === 'admin' ? <ReceptionistWorkspace /> : <Navigate to="/dashboard" replace />} /><Route path="/analytics" element={user.role === 'admin' ? <AnalyticsWorkspace /> : <Navigate to="/dashboard" replace />} /><Route path="/notifications" element={<NotificationsWorkspace />} /><Route path="/settings" element={<SettingsWorkspace user={user} />} /><Route path="/records" element={<ConsultationWorkspace user={user} />} /><Route path="/profile" element={<ProfilePage user={user} />} /><Route path="*" element={<Navigate to="/dashboard" replace />} /></Routes></main>
      <footer className="page-footer"><span>Northstar Clinic</span><span>Care, clearly connected</span></footer>
    </div>
  </div>
}

function Dashboard({ user }) {
  const [state, setState] = useState({ loading: true, appointments: [], doctors: [], consultations: [], error: '' })
  useEffect(() => {
    let active = true
    Promise.allSettled([api.get('/appointments'), api.get('/doctors'), api.get('/consultations')]).then((results) => {
      if (!active) return
      setState({ loading: false, appointments: results[0].status === 'fulfilled' ? results[0].value.data : [], doctors: results[1].status === 'fulfilled' ? results[1].value.data : [], consultations: results[2].status === 'fulfilled' ? (results[2].value.data.consultations || results[2].value.data) : [], error: results.every((result) => result.status === 'rejected') ? 'Dashboard data could not be loaded. Please check your connection and permissions.' : '' })
    })
    return () => { active = false }
  }, [])
  const upcoming = state.appointments.filter((item) => ['pending', 'confirmed'].includes(item.status))
  const todayCount = state.appointments.filter((item) => isToday(item.appointmentDate)).length
  const metrics = user.role === 'patient' ? [{ label: 'Upcoming visits', value: upcoming.length, icon: CalendarDays, tone: 'mint' }, { label: 'Care team', value: state.doctors.length, icon: Stethoscope, tone: 'blue' }, { label: 'Health records', value: state.consultations.length, icon: ClipboardPlus, tone: 'peach' }] : [{ label: 'Appointments today', value: todayCount, icon: CalendarDays, tone: 'mint' }, { label: 'Waiting for review', value: state.appointments.filter((item) => item.status === 'pending').length, icon: Activity, tone: 'peach' }, { label: user.role === 'doctor' ? 'My patients' : 'Available clinicians', value: user.role === 'doctor' ? new Set(state.appointments.map((item) => item.patient?._id)).size : state.doctors.length, icon: Users, tone: 'blue' }]
  return <>
    <div className="welcome-row"><div><p className="eyebrow">{formatToday({ weekday: 'long', month: 'long', day: 'numeric' }).toUpperCase()}</p><h1>Good {greeting()}, {user.name?.split(' ')[0]}.</h1><p className="welcome-sub">Here’s the latest from your clinic workspace.</p></div><NavLink className="button button-primary" to="/appointments"><CalendarDays size={16} /> View appointments</NavLink></div>
    {state.error && <div className="notice notice-error" role="alert">{state.error}</div>}
    <section className="metric-grid" aria-label="Clinic summary">{metrics.map(({ label, value, icon: Icon, tone }) => <article className="metric" key={label}><div className={`metric-icon ${tone}`}><Icon size={19} /></div><p>{label}</p><strong>{state.loading ? <span className="metric-loading" /> : value}</strong><small>Updated just now</small></article>)}</section>
    <section className="content-grid"><div className="surface appointments-panel"><div className="section-heading"><div><p className="eyebrow">YOUR SCHEDULE</p><h2>Upcoming appointments</h2></div><NavLink to="/appointments" className="text-link">View all <span>→</span></NavLink></div><AppointmentList items={upcoming.slice(0, 5)} loading={state.loading} /></div><aside className="surface care-panel"><div className="section-heading"><div><p className="eyebrow">CARE TEAM</p><h2>{user.role === 'patient' ? 'Your clinicians' : 'Available doctors'}</h2></div><NavLink to="/doctors" className="round-link" aria-label="View care team">↗</NavLink></div>{state.loading ? <div className="loading-lines"><i /><i /><i /></div> : state.doctors.slice(0, 4).map((doctor, index) => <div className="doctor-row" key={doctor._id}><span className={`doctor-avatar doctor-${index % 4}`}>{doctor.user?.name?.slice(0, 1) || 'D'}</span><span className="doctor-info"><strong>Dr. {doctor.user?.name || 'Clinician'}</strong><small>{doctor.specialization}</small><small className="doctor-credentials">{doctor.qualification || 'Qualification not listed'} · {doctor.experience || 0} years · Fee {doctor.consultationFee ?? 0}</small><small className="doctor-hours">{doctor.availability?.length ? doctor.availability.map((slot) => `${slot.day?.slice(0, 3) || 'Day'} ${slot.startTime || '--:--'}–${slot.endTime || '--:--'}`).join(' · ') : 'Availability not listed'}</small></span><span className="availability-mark" title={doctor.isAvailable ? 'Available' : 'Unavailable'} /></div>)}{!state.loading && !state.doctors.length && <p className="empty-inline">No doctors are registered yet. Ask clinic administration to add a doctor profile.</p>}</aside></section>
  </>
}

function AppointmentList({ items, loading }) {
  if (loading) return <div className="loading-lines"><i /><i /><i /></div>
  if (!items.length) return <div className="empty-state"><span className="empty-icon"><CalendarDays size={22} /></span><strong>Nothing scheduled yet</strong><p>Upcoming visits will appear here.</p></div>
  return <div className="appointment-list">{items.map((item) => <article className="appointment-row" key={item._id}><div className="date-tile"><strong>{formatDate(item.appointmentDate, { day: '2-digit' })}</strong><span>{formatDate(item.appointmentDate, { month: 'short' })}</span></div><div className="appointment-main"><strong>{item.patient?.user?.name || item.doctor?.user?.name || 'Appointment'}</strong><span>{item.doctor?.specialization || item.reason || 'Clinic visit'}</span></div><span className="appointment-time">{item.timeSlot}</span><span className={`status-pill status-${item.status}`}>{item.status}</span></article>)}</div>
}

function AppointmentWorkspace({ user }) {
  const canBook = ['admin', 'receptionist', 'patient'].includes(user.role)
  const canSelectPatient = ['admin', 'receptionist'].includes(user.role)
  const [appointments, setAppointments] = useState([])
  const [doctors, setDoctors] = useState([])
  const [patients, setPatients] = useState([])
  const [scheduleDate, setScheduleDate] = useState('')
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [patientDetailLoading, setPatientDetailLoading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [form, setForm] = useState({ patientId: '', doctorId: '', appointmentDate: '', timeSlot: '', reason: '' })

  const refresh = async () => {
    const { data } = await api.get('/appointments', { params: scheduleDate ? { date: scheduleDate } : {} })
    setAppointments(data)
  }

  useEffect(() => {
    let active = true
    Promise.all([api.get('/appointments', { params: scheduleDate ? { date: scheduleDate } : {} }), api.get('/doctors'), ...(canSelectPatient ? [api.get('/patients')] : [])])
      .then((results) => {
        if (!active) return
        setAppointments(results[0].data)
        setDoctors(results[1].data.filter((doctor) => doctor.isAvailable && doctor.user?.isActive !== false))
        if (canSelectPatient) setPatients(results[2].data)
      })
      .catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load appointment data.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [canSelectPatient, scheduleDate])

  const book = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api.post('/appointments', form)
      setForm({ patientId: '', doctorId: '', appointmentDate: '', timeSlot: '', reason: '' })
      setShowForm(false)
      setMessage('Appointment request created.')
      await refresh()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to book this appointment.')
    } finally { setBusy(false) }
  }

  const updateStatus = async (appointmentId, status) => {
    setError('')
    setMessage('')
    try {
      await api.patch(`/appointments/${appointmentId}/status`, { status })
      await refresh()
      setMessage(`Appointment ${status}.`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update appointment.')
    }
  }

  const openPatient = async (patientId) => {
    setSelectedPatient(null)
    setPatientDetailLoading(true)
    setError('')
    try {
      const { data } = await api.get(`/patients/${patientId}`)
      setSelectedPatient(data)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load patient details.')
    } finally { setPatientDetailLoading(false) }
  }

  const actionsFor = (appointment) => {
    if (!['pending', 'confirmed'].includes(appointment.status)) return []
    if (user.role === 'patient') return [{ label: 'Cancel', status: 'cancelled' }]
    if (user.role === 'doctor' && appointment.status === 'confirmed') return [{ label: 'Complete', status: 'completed' }]
    if (['admin', 'receptionist'].includes(user.role)) return appointment.status === 'pending'
      ? [{ label: 'Confirm', status: 'confirmed' }, { label: 'Reject', status: 'rejected' }]
      : [{ label: 'Cancel', status: 'cancelled' }]
    return []
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">CLINIC WORKSPACE</p><h1>Appointments</h1><p className="welcome-sub">Review schedules and keep care moving.</p></div>{canBook && <button className="button button-primary" onClick={() => { setShowForm(!showForm); setError(''); setMessage('') }}><CalendarDays size={16} /> {showForm ? 'Close form' : 'Book appointment'}</button>}</div>
    {error && <div className="notice notice-error" role="alert">{error}</div>}{message && <div className="notice notice-success" role="status">{message}</div>}
    {patientDetailLoading && <div className="notice" role="status">Loading patient details…</div>}
    {selectedPatient && <section className="surface patient-detail"><div className="section-heading"><div><p className="eyebrow">AUTHORIZED PATIENT RECORD</p><h2>{selectedPatient.user?.name}</h2><p className="welcome-sub">{selectedPatient.user?.email} · {selectedPatient.user?.phone || 'No phone recorded'}</p></div><button className="action-button" onClick={() => setSelectedPatient(null)}>Close</button></div><div className="patient-detail-grid"><div><span>Date of birth</span><strong>{selectedPatient.dateOfBirth ? formatDate(selectedPatient.dateOfBirth) : 'Not recorded'}</strong></div><div><span>Gender</span><strong>{selectedPatient.gender || 'Not recorded'}</strong></div><div><span>Blood group</span><strong>{selectedPatient.bloodGroup || 'Not recorded'}</strong></div><div><span>Address</span><strong>{selectedPatient.address || 'Not recorded'}</strong></div><div><span>Allergies</span><strong>{selectedPatient.allergies?.length ? selectedPatient.allergies.join(', ') : 'None recorded'}</strong></div><div className="patient-history"><span>Medical history</span><p>{selectedPatient.medicalHistory || 'No history recorded.'}</p></div></div></section>}
    {showForm && <form className="surface booking-form" onSubmit={book}><div className="section-heading"><div><p className="eyebrow">NEW VISIT</p><h2>Appointment details</h2></div></div><div className="booking-fields">
      {canSelectPatient && <label>Patient<select required value={form.patientId} onChange={(event) => setForm({ ...form, patientId: event.target.value })}><option value="">Choose a patient</option>{patients.map((patient) => <option value={patient._id} key={patient._id}>{patient.user?.name} · {patient.user?.email}</option>)}</select></label>}
      <label>Doctor<select required value={form.doctorId} onChange={(event) => setForm({ ...form, doctorId: event.target.value })}><option value="">{loading ? 'Loading doctors…' : doctors.length ? 'Choose a doctor' : 'No doctors available'}</option>{doctors.map((doctor) => <option value={doctor._id} key={doctor._id}>Dr. {doctor.user?.name || 'Doctor'} · {doctor.specialization}</option>)}</select></label>
      <label>Date<input required type="date" min={minimumDate()} value={form.appointmentDate} onChange={(event) => setForm({ ...form, appointmentDate: event.target.value })} /></label>
      <label>Time<input required type="time" value={form.timeSlot} onChange={(event) => setForm({ ...form, timeSlot: event.target.value })} /></label>
      <label className="booking-reason">Reason for visit<input required maxLength={300} value={form.reason} onChange={(event) => setForm({ ...form, reason: event.target.value })} placeholder="Briefly describe the reason for this visit" /></label>
    </div>{!loading && doctors.length === 0 && <p className="notice notice-error" role="status">No doctors are registered yet. Ask clinic administration to add a doctor before booking.</p>}<div className="form-actions"><p>Available times are checked against the clinician’s schedule.</p><button className="button button-primary" disabled={busy || loading || doctors.length === 0}>{busy ? 'Booking…' : 'Submit appointment'}</button></div></form>}
    <div className="surface table-surface"><div className="table-toolbar"><strong>Appointment schedule <span className="result-count">{loading ? '…' : appointments.length}</span></strong><div className="schedule-toolbar"><label>Date<input type="date" value={scheduleDate} onChange={(event) => setScheduleDate(event.target.value)} aria-label="Filter appointments by date" /></label>{scheduleDate && <button className="action-button" onClick={() => setScheduleDate('')}>Clear</button>}<span className="table-live"><i /> Live records</span></div></div>{loading ? <div className="table-loading"><i /><i /><i /></div> : appointments.length ? <div className="table-scroll"><table className="appointment-table"><thead><tr><th>Patient</th><th>Clinician</th><th>Date & time</th><th>Reason</th><th>Status</th><th>Actions</th></tr></thead><tbody>{appointments.map((appointment) => <tr key={appointment._id}><td>{appointment.patient?.user?.name || '—'}</td><td>{appointment.doctor?.user?.name || '—'}<small>{appointment.doctor?.specialization}</small></td><td>{formatDate(appointment.appointmentDate)}<small>{appointment.timeSlot}</small></td><td className="reason-cell">{appointment.reason}</td><td><span className={`status-pill status-${appointment.status}`}>{appointment.status}</span></td><td><div className="row-actions">{appointment.patient?._id && user.role !== 'patient' && <button className="action-button" onClick={() => openPatient(appointment.patient._id)}>Patient details</button>}{actionsFor(appointment).map((action) => <button key={action.status} className={`action-button action-${action.status}`} onClick={() => updateStatus(appointment._id, action.status)}>{action.label}</button>)}</div></td></tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-icon"><CalendarDays size={22} /></span><strong>No appointments found</strong><p>{scheduleDate ? 'No appointments match this date.' : 'New appointments will appear here.'}</p></div>}</div>
  </>
}

function ReceptionistWorkspace() {
  const [staff, setStaff] = useState([])
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [editing, setEditing] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const refresh = async () => {
    const { data } = await api.get('/staff/receptionists')
    setStaff(data)
  }

  useEffect(() => {
    let active = true
    api.get('/staff/receptionists').then(({ data }) => { if (active) setStaff(data) }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load staff accounts.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const create = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      if (editing) {
        await api.put(`/staff/receptionists/${editing._id || editing.id}`, { name: form.name, phone: form.phone })
        await refresh()
        setMessage('Receptionist account updated.')
      } else {
        const { data } = await api.post('/staff/receptionists', form)
        setStaff((current) => [data.receptionist, ...current])
        setMessage('Receptionist account created.')
      }
      setEditing(null)
      setForm({ name: '', email: '', phone: '', password: '' })
      setShowForm(false)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create receptionist account.')
    } finally { setBusy(false) }
  }

  const edit = (person) => {
    setEditing(person)
    setForm({ name: person.name || '', email: person.email || '', phone: person.phone || '', password: '' })
    setShowForm(true)
    setError('')
    setMessage('')
  }

  const toggle = async (person) => {
    setError('')
    setMessage('')
    try {
      await api.patch(`/staff/receptionists/${person._id || person.id}/status`, { isActive: !person.isActive })
      await refresh()
      setMessage(`Account ${person.isActive ? 'deactivated' : 'activated'}.`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update account status.')
    }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">PEOPLE & ACCESS</p><h1>Receptionists</h1><p className="welcome-sub">Manage front desk accounts and clinic access.</p></div><button className="button button-primary" onClick={() => { setEditing(null); setForm({ name: '', email: '', phone: '', password: '' }); setShowForm(!showForm); setError('') }}>{showForm ? 'Close form' : 'Add receptionist'}</button></div>
    {error && <div className="notice notice-error" role="alert">{error}</div>}{message && <div className="notice notice-success" role="status">{message}</div>}
    {showForm && <form className="surface booking-form" onSubmit={create}><div className="section-heading"><div><p className="eyebrow">{editing ? 'EDIT ACCOUNT' : 'NEW ACCOUNT'}</p><h2>Receptionist details</h2></div></div><div className="booking-fields"><label>Full name<input required autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Email<input required type="email" autoComplete="email" value={form.email} disabled={Boolean(editing)} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>Phone<input type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label>{!editing && <label>Temporary password<input required type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} /></label>}</div><div className="form-actions"><p>{editing ? 'Update receptionist contact information.' : 'The receptionist can sign in with this email and temporary password.'}</p><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : editing ? 'Save changes' : 'Create account'}</button></div></form>}
    <div className="surface table-surface"><div className="table-toolbar"><strong>Staff accounts <span className="result-count">{loading ? '…' : staff.length}</span></strong><span className="table-live"><i /> Access controlled</span></div>{loading ? <div className="table-loading"><i /><i /><i /></div> : staff.length ? <div className="table-scroll"><table><thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Status</th><th>Added</th><th>Actions</th></tr></thead><tbody>{staff.map((person) => <tr key={person._id || person.id}><td>{person.name}</td><td>{person.email}</td><td>{person.phone || '—'}</td><td><span className={`status-pill status-${person.isActive ? 'available' : 'cancelled'}`}>{person.isActive ? 'Active' : 'Inactive'}</span></td><td>{person.createdAt ? formatDate(person.createdAt) : 'Just now'}</td><td><div className="row-actions"><button className="action-button" onClick={() => edit(person)}>Edit</button><button className={`action-button ${person.isActive ? 'action-cancelled' : ''}`} onClick={() => toggle(person)}>{person.isActive ? 'Deactivate' : 'Activate'}</button></div></td></tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-icon"><Users size={22} /></span><strong>No receptionist accounts</strong><p>Add a receptionist to grant front desk access.</p></div>}</div>
  </>
}

function AnalyticsWorkspace() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api.get('/analytics').then(({ data: result }) => { if (active) setData(result) }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load clinic analytics.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const totals = data?.totals || {}
  const maxActivity = Math.max(1, ...(data?.activityByDay || []).map((day) => day.count))
  const maxStatus = Math.max(1, ...(data?.appointmentsByStatus || []).map((item) => item.count))
  const metricItems = [
    { label: 'Patients', value: totals.patients, tone: 'mint' },
    { label: 'Active doctors', value: totals.doctors, tone: 'blue' },
    { label: 'Receptionists', value: totals.receptionists, tone: 'peach' },
    { label: 'Appointments today', value: totals.appointmentsToday, tone: 'mint' },
    { label: 'Pending appointments', value: totals.pendingAppointments, tone: 'peach' },
    { label: 'Consultations', value: totals.consultations, tone: 'blue' },
  ]

  return <><div className="page-heading"><div><p className="eyebrow">CLINIC PERFORMANCE</p><h1>Analytics</h1><p className="welcome-sub">Live operational measures from clinic records.</p></div><span className="table-live"><i /> Database totals</span></div>{error && <div className="notice notice-error" role="alert">{error}</div>}
    <section className="analytics-grid">{metricItems.map((item) => <article className="metric analytics-metric" key={item.label}><div className={`metric-icon ${item.tone}`}><Activity size={18} /></div><p>{item.label}</p><strong>{loading ? <span className="metric-loading" /> : item.value ?? 0}</strong></article>)}</section>
    <section className="analytics-panels"><article className="surface chart-panel"><div className="section-heading"><div><p className="eyebrow">LAST 7 DAYS</p><h2>Appointment activity</h2></div></div>{loading ? <div className="loading-lines"><i /><i /><i /></div> : data?.activityByDay?.length ? <div className="bar-chart">{data.activityByDay.map((day) => <div className="bar-row" key={day.date}><span>{day.label}<small>{formatDate(day.date, { month: 'short', day: 'numeric' })}</small></span><progress max={maxActivity} value={day.count} aria-label={`${day.label}: ${day.count} appointments`} /><strong>{day.count}</strong></div>)}</div> : <div className="empty-state"><strong>No appointment activity</strong><p>Appointment totals will appear after visits are booked.</p></div>}</article>
      <article className="surface chart-panel"><div className="section-heading"><div><p className="eyebrow">ALL APPOINTMENTS</p><h2>Status distribution</h2></div></div>{loading ? <div className="loading-lines"><i /><i /><i /></div> : data?.appointmentsByStatus?.length ? <div className="status-chart">{data.appointmentsByStatus.map((item) => <div className="status-row" key={item.status}><div><span>{item.status}</span><strong>{item.count}</strong></div><progress className={`progress-${item.status}`} max={maxStatus} value={item.count} aria-label={`${item.status}: ${item.count}`} /></div>)}</div> : <div className="empty-state"><strong>No appointments yet</strong><p>Status totals will appear here.</p></div>}</article></section>
  </>
}

function DoctorWorkspace({ user }) {
  const [doctors, setDoctors] = useState([])
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', specialization: '', qualification: '', experience: '0', consultationFee: '0', day: 'Monday', startTime: '09:00', endTime: '17:00' })
  const [editingDoctor, setEditingDoctor] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const canManage = user.role === 'admin'

  useEffect(() => {
    let active = true
    api.get('/doctors').then(({ data }) => { if (active) setDoctors(data) }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load clinicians.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const create = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    if (form.startTime >= form.endTime) {
      setError('End time must be later than start time.')
      setBusy(false)
      return
    }
    try {
      const payload = {
        name: form.name,
        phone: form.phone,
        specialization: form.specialization,
        qualification: form.qualification,
        experience: Number(form.experience),
        consultationFee: Number(form.consultationFee),
        availability: editingDoctor
          ? (editingDoctor.availability || []).some((slot) => slot.day === form.day)
            ? editingDoctor.availability.map((slot) => slot.day === form.day ? { ...slot, startTime: form.startTime, endTime: form.endTime } : slot)
            : [...(editingDoctor.availability || []), { day: form.day, startTime: form.startTime, endTime: form.endTime }]
          : [{ day: form.day, startTime: form.startTime, endTime: form.endTime }],
      }
          if (editingDoctor && form.password.trim()) payload.password = form.password
      const { data } = editingDoctor
        ? await api.put(`/doctors/${editingDoctor._id}`, payload)
        : await api.post('/doctors', { ...payload, email: form.email, password: form.password })
      setDoctors((current) => editingDoctor
        ? current.map((doctor) => doctor._id === editingDoctor._id ? data.doctor : doctor)
        : [data.doctor, ...current])
      const wasEditing = Boolean(editingDoctor)
      setEditingDoctor(null)
      setForm({ name: '', email: '', password: '', phone: '', specialization: '', qualification: '', experience: '0', consultationFee: '0', day: 'Monday', startTime: '09:00', endTime: '17:00' })
      setShowForm(false)
      setMessage(wasEditing ? 'Doctor profile updated.' : 'Doctor account and weekly availability created.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create doctor account.')
    } finally { setBusy(false) }
  }

  const edit = (doctor) => {
    const firstSlot = doctor.availability?.[0] || {}
    setEditingDoctor(doctor)
    setForm({ name: doctor.user?.name || '', email: doctor.user?.email || '', password: '', phone: doctor.user?.phone || '', specialization: doctor.specialization || '', qualification: doctor.qualification || '', experience: String(doctor.experience || 0), consultationFee: String(doctor.consultationFee || 0), day: firstSlot.day || 'Monday', startTime: firstSlot.startTime || '09:00', endTime: firstSlot.endTime || '17:00' })
    setShowForm(true)
    setError('')
    setMessage('')
  }

  const deactivate = async (doctor) => {
    setError('')
    setMessage('')
    try {
      await api.delete(`/doctors/${doctor._id}`)
      setDoctors((current) => current.filter((item) => item._id !== doctor._id))
      setMessage('Doctor access deactivated.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to deactivate doctor.')
    }
  }

  const approve = async (doctor) => {
    setError('')
    setMessage('')
    try {
      const { data } = await api.patch(`/doctors/${doctor._id}/approve`)
      setDoctors((current) => current.map((item) => item._id === doctor._id ? data.doctor : item))
      setMessage(`${doctor.user?.name || 'Doctor'} approved and can now sign in.`)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to approve doctor application.')
    }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">CLINIC DIRECTORY</p><h1>Care team</h1><p className="welcome-sub">Browse clinicians and their current availability.</p></div>{canManage && <button className="button button-primary" onClick={() => { setEditingDoctor(null); setForm({ name: '', email: '', password: '', phone: '', specialization: '', qualification: '', experience: '0', consultationFee: '0', day: 'Monday', startTime: '09:00', endTime: '17:00' }); setShowForm(!showForm); setError('') }}>{showForm && !editingDoctor ? 'Close form' : 'Add doctor'}</button>}</div>
    {error && <div className="notice notice-error" role="alert">{error}</div>}{message && <div className="notice notice-success" role="status">{message}</div>}
    {showForm && <form className="surface booking-form" onSubmit={create}><div className="section-heading"><div><p className="eyebrow">{editingDoctor ? 'EDIT CLINICIAN' : 'NEW CLINICIAN'}</p><h2>Doctor profile and availability</h2></div></div><div className="booking-fields"><label>Full name<input required autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Email<input required type="email" autoComplete="email" value={form.email} disabled={Boolean(editingDoctor)} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label><label>{editingDoctor ? 'Reset password (optional)' : 'Temporary password'}<input required={!editingDoctor} type="password" minLength={8} autoComplete="new-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />{editingDoctor && <span className="optional">Leave blank to keep the current password. Enter a new unique password to reset it.</span>}</label><label>Phone<input type="tel" autoComplete="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label>Specialization<input required value={form.specialization} onChange={(event) => setForm({ ...form, specialization: event.target.value })} placeholder="e.g. Family medicine" /></label><label>Qualification<input required value={form.qualification} onChange={(event) => setForm({ ...form, qualification: event.target.value })} placeholder="e.g. MD" /></label><label>Experience in years<input type="number" min="0" value={form.experience} onChange={(event) => setForm({ ...form, experience: event.target.value })} /></label><label>Consultation fee<input type="number" min="0" step="0.01" value={form.consultationFee} onChange={(event) => setForm({ ...form, consultationFee: event.target.value })} /></label><label>Available day<select value={form.day} onChange={(event) => setForm({ ...form, day: event.target.value })}>{['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => <option key={day}>{day}</option>)}</select></label><label>From<input type="time" required value={form.startTime} onChange={(event) => setForm({ ...form, startTime: event.target.value })} /></label><label>Until<input type="time" required value={form.endTime} onChange={(event) => setForm({ ...form, endTime: event.target.value })} /></label></div><div className="form-actions"><p>{editingDoctor ? 'Existing weekday availability is preserved.' : 'This initial schedule applies to one selected weekday.'}</p><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : editingDoctor ? 'Save changes' : 'Create doctor profile'}</button></div></form>}
    <div className="surface table-surface"><div className="table-toolbar"><strong>Clinicians <span className="result-count">{loading ? '…' : doctors.length}</span></strong><span className="table-live"><i /> Live directory</span></div>{loading ? <div className="table-loading"><i /><i /><i /></div> : doctors.length ? <div className="table-scroll"><table><thead><tr><th>Doctor</th><th>Specialization</th><th>Qualifications</th><th>Experience</th><th>Fee</th><th>Availability</th>{canManage && <><th>Application</th><th>Actions</th></>}</tr></thead><tbody>{doctors.map((doctor) => <tr key={doctor._id}><td>{doctor.user?.name}<small>{doctor.user?.email}</small></td><td>{doctor.specialization}</td><td>{doctor.qualification}</td><td>{doctor.experience || 0} years</td><td>{doctor.consultationFee || 0}</td><td>{doctor.availability?.map((slot) => `${slot.day} ${slot.startTime}–${slot.endTime}`).join(', ') || 'Not set'}</td>{canManage && <><td>{doctor.approvalStatus || 'approved'}</td><td><div className="row-actions">{doctor.approvalStatus === 'pending' && <button className="action-button action-confirmed" onClick={() => approve(doctor)}>Approve application</button>}<button className="action-button" onClick={() => edit(doctor)}>Edit</button><button className="action-button action-cancelled" onClick={() => deactivate(doctor)}>Deactivate</button></div></td></>}</tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-icon"><Stethoscope size={22} /></span><strong>No clinician profiles</strong><p>Clinician records from the API will appear here.</p></div>}</div>
  </>
}

function SettingsWorkspace({ user }) {
  const [form, setForm] = useState({ name: user.name || '', phone: '', appointments: true, consultations: true })
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let active = true
    api.get('/settings').then(({ data }) => {
      if (!active) return
      setForm({ name: data.profile.name || '', phone: data.profile.phone || '', appointments: data.preferences?.notifications?.appointments !== false, consultations: data.preferences?.notifications?.consultations !== false })
    }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load account settings.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api.put('/settings', { name: form.name, phone: form.phone, preferences: { notifications: { appointments: form.appointments, consultations: form.consultations } } })
      setMessage('Settings saved.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save settings.')
    } finally { setBusy(false) }
  }

  return <><div className="page-heading"><div><p className="eyebrow">ACCOUNT PREFERENCES</p><h1>Settings</h1><p className="welcome-sub">Manage your profile and in-app notification preferences.</p></div></div>{error && <div className="notice notice-error" role="alert">{error}</div>}{message && <div className="notice notice-success" role="status">{message}</div>}
    {loading ? <div className="screen-loader content-loader"><span className="spinner" />Loading settings</div> : <form className="surface booking-form settings-form" onSubmit={save}><div className="section-heading"><div><p className="eyebrow">ACCOUNT</p><h2>Profile information</h2></div><span className="status-pill status-confirmed">{user.role}</span></div><div className="booking-fields"><label>Full name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Email address<input disabled value={user.email} /></label><label>Phone<input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label></div><div className="section-heading profile-subheading"><div><p className="eyebrow">IN-APP ALERTS</p><h2>Notification preferences</h2></div></div><div className="preference-list"><label><span><strong>Appointments</strong><small>Requests, confirmations, cancellations, and status changes</small></span><input type="checkbox" checked={form.appointments} onChange={(event) => setForm({ ...form, appointments: event.target.checked })} /></label><label><span><strong>Consultations</strong><small>When a clinician adds a visit record or treatment plan</small></span><input type="checkbox" checked={form.consultations} onChange={(event) => setForm({ ...form, consultations: event.target.checked })} /></label></div><div className="form-actions"><p>Preferences are saved to your account.</p><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button></div></form>}
  </>
}

function NotificationsWorkspace() {
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const refresh = async () => {
    const { data } = await api.get('/notifications')
    setNotifications(data.notifications)
    setUnreadCount(data.unreadCount)
  }

  useEffect(() => {
    let active = true
    api.get('/notifications').then(({ data }) => {
      if (!active) return
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
    }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load notifications.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const markRead = async (notificationId) => {
    setError('')
    try {
      await api.patch(`/notifications/${notificationId}/read`)
      await refresh()
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update notification.')
    }
  }

  const markAllRead = async () => {
    setError('')
    try {
      await api.patch('/notifications/read-all')
      await refresh()
      setMessage('All notifications marked as read.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update notifications.')
    }
  }

  return <><div className="page-heading"><div><p className="eyebrow">YOUR UPDATES</p><h1>Notifications</h1><p className="welcome-sub">{unreadCount ? `${unreadCount} unread update${unreadCount === 1 ? '' : 's'}` : 'You’re all caught up.'}</p></div><button className="button button-primary" disabled={!unreadCount || loading} onClick={markAllRead}><CheckCheck size={16} /> Mark all read</button></div>{error && <div className="notice notice-error" role="alert">{error}</div>}{message && <div className="notice notice-success" role="status">{message}</div>}
    <div className="surface notification-list">{loading ? <div className="table-loading"><i /><i /><i /></div> : notifications.length ? notifications.map((item) => <article className={`notification-item ${item.readAt ? 'notification-read' : ''}`} key={item._id}><span className={`notification-icon notification-${item.type}`}>{item.type === 'consultation' ? <ClipboardPlus size={18} /> : <CalendarDays size={18} />}</span><div className="notification-copy"><div><strong>{item.title}</strong><span>{formatDate(item.createdAt, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</span></div><p>{item.message}</p></div>{!item.readAt && <button className="action-button" onClick={() => markRead(item._id)}>Mark read</button>}</article>) : <div className="empty-state"><span className="empty-icon"><Bell size={22} /></span><strong>No notifications</strong><p>Appointment and consultation updates will appear here.</p></div>}</div>
  </>
}

function ProfilePage({ user }) {
  const [form, setForm] = useState({ name: user.name || '', email: user.email || '', phone: '', dateOfBirth: '', gender: '', bloodGroup: '', address: '', emergencyName: '', emergencyPhone: '', emergencyRelationship: '', allergies: '', medicalHistory: '' })
  const [loading, setLoading] = useState(user.role === 'patient')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    if (user.role !== 'patient') return
    let active = true
    api.get('/patients/me').then(({ data }) => {
      if (!active) return
      setForm({ name: data.user?.name || user.name || '', email: data.user?.email || user.email || '', phone: data.user?.phone || '', dateOfBirth: data.dateOfBirth ? formatInputDate(data.dateOfBirth) : '', gender: data.gender || '', bloodGroup: data.bloodGroup || '', address: data.address || '', emergencyName: data.emergencyContact?.name || '', emergencyPhone: data.emergencyContact?.phone || '', emergencyRelationship: data.emergencyContact?.relationship || '', allergies: (data.allergies || []).join(', '), medicalHistory: data.medicalHistory || '' })
    }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load your patient profile.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [user])

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api.put('/patients/me', {
        name: form.name,
        phone: form.phone,
        dateOfBirth: form.dateOfBirth || undefined,
        gender: form.gender || undefined,
        bloodGroup: form.bloodGroup || undefined,
        address: form.address,
        emergencyContact: { name: form.emergencyName, phone: form.emergencyPhone, relationship: form.emergencyRelationship },
        allergies: form.allergies.split(',').map((item) => item.trim()).filter(Boolean),
        medicalHistory: form.medicalHistory,
      })
      setMessage('Your profile was updated.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save your profile.')
    } finally { setBusy(false) }
  }

  if (loading) return <div className="screen-loader content-loader"><span className="spinner" />Loading your profile</div>
  if (user.role !== 'patient') return <><div className="page-heading"><div><p className="eyebrow">ACCOUNT</p><h1>My profile</h1><p className="welcome-sub">Signed in as {user.role}.</p></div></div><div className="surface profile-summary"><span className="user-avatar profile-avatar">{user.name?.slice(0, 1).toUpperCase()}</span><div><h2>{user.name}</h2><p>{user.email}</p><span className="status-pill status-confirmed">{user.role}</span></div></div></>

  return <><div className="page-heading"><div><p className="eyebrow">PATIENT DETAILS</p><h1>My profile</h1><p className="welcome-sub">Keep your contact and health information current.</p></div></div>{error && <div className="notice notice-error" role="alert">{error}</div>}{message && <div className="notice notice-success" role="status">{message}</div>}
    <form className="surface booking-form profile-form" onSubmit={save}><div className="section-heading"><div><p className="eyebrow">PERSONAL INFORMATION</p><h2>Contact details</h2></div></div><div className="booking-fields"><label>Full name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Email address<input disabled value={form.email} /></label><label>Phone<input type="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label>Date of birth<input type="date" value={form.dateOfBirth} onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })} /></label><label>Gender<select value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}><option value="">Prefer not to say</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select></label><label>Blood group<select value={form.bloodGroup} onChange={(event) => setForm({ ...form, bloodGroup: event.target.value })}><option value="">Not provided</option>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => <option key={group}>{group}</option>)}</select></label><label className="booking-reason">Address<input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label></div>
      <div className="section-heading profile-subheading"><div><p className="eyebrow">HEALTH INFORMATION</p><h2>Medical context</h2></div></div><div className="booking-fields"><label className="booking-reason">Allergies <span className="optional">Separate multiple with commas</span><input value={form.allergies} onChange={(event) => setForm({ ...form, allergies: event.target.value })} /></label><label className="booking-reason">Medical history<textarea rows="4" value={form.medicalHistory} onChange={(event) => setForm({ ...form, medicalHistory: event.target.value })} /></label></div>
      <div className="section-heading profile-subheading"><div><p className="eyebrow">IN CASE OF EMERGENCY</p><h2>Emergency contact</h2></div></div><div className="booking-fields"><label>Name<input value={form.emergencyName} onChange={(event) => setForm({ ...form, emergencyName: event.target.value })} /></label><label>Phone<input type="tel" value={form.emergencyPhone} onChange={(event) => setForm({ ...form, emergencyPhone: event.target.value })} /></label><label>Relationship<input value={form.emergencyRelationship} onChange={(event) => setForm({ ...form, emergencyRelationship: event.target.value })} /></label></div>
      <div className="form-actions"><p>Your health information is visible only to authorized clinic staff.</p><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save profile'}</button></div>
    </form>
  </>
}

function PatientWorkspace() {
  const [patients, setPatients] = useState([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(null)
  const [showRegistration, setShowRegistration] = useState(false)
  const [registration, setRegistration] = useState({ name: '', email: '', phone: '', password: '' })
  const [form, setForm] = useState({ name: '', phone: '', dateOfBirth: '', gender: '', bloodGroup: '', address: '', allergies: '', medicalHistory: '' })
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const visiblePatients = patients.filter((patient) => `${patient.user?.name || ''} ${patient.user?.email || ''} ${patient.user?.phone || ''}`.toLowerCase().includes(query.toLowerCase()))

  useEffect(() => {
    let active = true
    api.get('/patients').then(({ data }) => { if (active) setPatients(data) }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load patient records.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const startEditing = (patient) => {
    setEditing(patient)
    setForm({ name: patient.user?.name || '', phone: patient.user?.phone || '', dateOfBirth: patient.dateOfBirth ? formatInputDate(patient.dateOfBirth) : '', gender: patient.gender || '', bloodGroup: patient.bloodGroup || '', address: patient.address || '', allergies: (patient.allergies || []).join(', '), medicalHistory: patient.medicalHistory || '' })
    setError('')
    setMessage('')
  }

  const save = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await api.put(`/patients/${editing._id}`, { name: form.name, phone: form.phone, dateOfBirth: form.dateOfBirth || undefined, gender: form.gender || undefined, bloodGroup: form.bloodGroup || undefined, address: form.address, allergies: form.allergies.split(',').map((item) => item.trim()).filter(Boolean), medicalHistory: form.medicalHistory })
      const { data } = await api.get('/patients')
      setPatients(data)
      setEditing(null)
      setMessage('Patient record updated.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update patient record.')
    } finally { setBusy(false) }
  }

  const registerPatient = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api.post('/auth/register', registration)
      const { data } = await api.get('/patients')
      setPatients(data)
      setRegistration({ name: '', email: '', phone: '', password: '' })
      setShowRegistration(false)
      setMessage('Patient account registered.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to register patient.')
    } finally { setBusy(false) }
  }

  const deactivate = async (patient) => {
    if (!window.confirm(`Deactivate ${patient.user?.name || 'this patient'} and remove the patient record?`)) return
    setError('')
    try {
      await api.delete(`/patients/${patient._id}`)
      setPatients((current) => current.filter((item) => item._id !== patient._id))
      setMessage('Patient account deactivated.')
      if (editing?._id === patient._id) setEditing(null)
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to deactivate patient.')
    }
  }

  return <><div className="page-heading"><div><p className="eyebrow">PATIENT DIRECTORY</p><h1>Patients</h1><p className="welcome-sub">Search, review, and update patient records.</p></div><button className="button button-primary" onClick={() => { setShowRegistration(!showRegistration); setError('') }}>{showRegistration ? 'Close form' : 'Register patient'}</button></div>{error && <div className="notice notice-error" role="alert">{error}</div>}{message && <div className="notice notice-success" role="status">{message}</div>}
    {showRegistration && <form className="surface booking-form" onSubmit={registerPatient}><div className="section-heading"><div><p className="eyebrow">NEW PATIENT</p><h2>Registration details</h2></div></div><div className="booking-fields"><label>Full name<input required autoComplete="name" value={registration.name} onChange={(event) => setRegistration({ ...registration, name: event.target.value })} /></label><label>Email<input required type="email" autoComplete="email" value={registration.email} onChange={(event) => setRegistration({ ...registration, email: event.target.value })} /></label><label>Phone<input type="tel" autoComplete="tel" value={registration.phone} onChange={(event) => setRegistration({ ...registration, phone: event.target.value })} /></label><label>Temporary password<input required type="password" minLength={8} autoComplete="new-password" value={registration.password} onChange={(event) => setRegistration({ ...registration, password: event.target.value })} /></label></div><div className="form-actions"><p>Share the temporary password with the patient using your clinic’s approved channel.</p><button className="button button-primary" disabled={busy}>{busy ? 'Registering…' : 'Create patient account'}</button></div></form>}
    {editing && <form className="surface booking-form" onSubmit={save}><div className="section-heading"><div><p className="eyebrow">PATIENT RECORD</p><h2>Update {editing.user?.name}</h2></div><button type="button" className="icon-button edit-close" onClick={() => setEditing(null)} aria-label="Close edit form"><X size={18} /></button></div><div className="booking-fields"><label>Full name<input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label><label>Phone<input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} /></label><label>Date of birth<input type="date" value={form.dateOfBirth} onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })} /></label><label>Gender<select value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}><option value="">Not provided</option><option value="female">Female</option><option value="male">Male</option><option value="other">Other</option><option value="prefer_not_to_say">Prefer not to say</option></select></label><label>Blood group<select value={form.bloodGroup} onChange={(event) => setForm({ ...form, bloodGroup: event.target.value })}><option value="">Not provided</option>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((group) => <option key={group}>{group}</option>)}</select></label><label>Address<input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></label><label className="booking-reason">Allergies <span className="optional">Comma-separated</span><input value={form.allergies} onChange={(event) => setForm({ ...form, allergies: event.target.value })} /></label><label className="booking-reason">Medical history<textarea rows="3" value={form.medicalHistory} onChange={(event) => setForm({ ...form, medicalHistory: event.target.value })} /></label></div><div className="form-actions"><p>Updates are saved to this patient’s clinic record.</p><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div></form>}
    <div className="surface table-surface"><div className="patient-toolbar"><strong>Patient records <span className="result-count">{loading ? '…' : visiblePatients.length}</span></strong><label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search patients" aria-label="Search patients" /></label></div>{loading ? <div className="table-loading"><i /><i /><i /></div> : visiblePatients.length ? <div className="table-scroll"><table><thead><tr><th>Patient</th><th>Email</th><th>Phone</th><th>Date of birth</th><th>Blood group</th><th>Registered</th><th>Actions</th></tr></thead><tbody>{visiblePatients.map((patient) => <tr key={patient._id}><td>{patient.user?.name || '—'}</td><td>{patient.user?.email || '—'}</td><td>{patient.user?.phone || '—'}</td><td>{patient.dateOfBirth ? new Date(patient.dateOfBirth).toLocaleDateString() : '—'}</td><td>{patient.bloodGroup || '—'}</td><td>{new Date(patient.createdAt).toLocaleDateString()}</td><td><div className="row-actions"><button className="action-button" onClick={() => startEditing(patient)}>Edit</button><button className="action-button action-cancelled" onClick={() => deactivate(patient)}>Deactivate</button></div></td></tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-icon"><Users size={22} /></span><strong>No patient records found</strong><p>{query ? 'Try a different search.' : 'Patient registrations will appear here.'}</p></div>}</div>
  </>
}

function ConsultationWorkspace({ user }) {
  const [appointments, setAppointments] = useState([])
  const [consultations, setConsultations] = useState([])
  const [selectedAppointment, setSelectedAppointment] = useState('')
  const [symptoms, setSymptoms] = useState('')
  const [diagnosis, setDiagnosis] = useState('')
  const [doctorNotes, setDoctorNotes] = useState('')
  const [followUpDate, setFollowUpDate] = useState('')
  const [prescriptions, setPrescriptions] = useState([{ medicine: '', dosage: '', frequency: '', duration: '', instructions: '' }])
  const [editingConsultation, setEditingConsultation] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const canWrite = user.role === 'doctor'

  const refresh = async () => {
    const [appointmentResult, consultationResult] = await Promise.all([api.get('/appointments'), api.get('/consultations')])
    setAppointments(appointmentResult.data)
    setConsultations(consultationResult.data.consultations || consultationResult.data)
  }

  useEffect(() => {
    let active = true
    Promise.all([api.get('/appointments'), api.get('/consultations')]).then(([appointmentResult, consultationResult]) => {
      if (!active) return
      setAppointments(appointmentResult.data)
      setConsultations(consultationResult.data.consultations || consultationResult.data)
    }).catch((requestError) => { if (active) setError(requestError.response?.data?.message || 'Unable to load medical records.') }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const existingAppointmentIds = new Set(consultations.map((item) => item.appointment?._id || item.appointment))
  const availableAppointments = appointments.filter((item) => ['confirmed', 'completed'].includes(item.status) && !existingAppointmentIds.has(item._id))

  const createConsultation = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api.post('/consultations', {
        appointmentId: selectedAppointment,
        symptoms,
        diagnosis,
        doctorNotes,
        followUpDate: followUpDate || undefined,
        prescription: prescriptions.filter((item) => item.medicine.trim()),
      })
      await refresh()
      setSelectedAppointment('')
      setSymptoms('')
      setDiagnosis('')
      setDoctorNotes('')
      setFollowUpDate('')
      setPrescriptions([{ medicine: '', dosage: '', frequency: '', duration: '', instructions: '' }])
      setShowForm(false)
      setMessage('Consultation and prescription saved to the patient record.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save consultation.')
    } finally { setBusy(false) }
  }

  const updatePrescription = (index, key, value) => setPrescriptions((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item))
  const updateEditedPrescription = (index, key, value) => setEditForm((current) => ({ ...current, prescription: current.prescription.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item) }))

  const startEditing = (item) => {
    setEditingConsultation(item._id)
    setEditForm({
      symptoms: item.symptoms || '',
      diagnosis: item.diagnosis || '',
      doctorNotes: item.doctorNotes || '',
      followUpDate: item.followUpDate ? formatInputDate(item.followUpDate) : '',
      prescription: (item.prescription || []).map((medicine) => ({
        medicine: medicine.medicine || '',
        dosage: medicine.dosage || '',
        frequency: medicine.frequency || '',
        duration: medicine.duration || '',
        instructions: medicine.instructions || '',
      })),
    })
    setError('')
  }

  const saveConsultation = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await api.put(`/consultations/${editingConsultation}`, { ...editForm, followUpDate: editForm.followUpDate || undefined })
      await refresh()
      setEditingConsultation(null)
      setEditForm(null)
      setMessage('Consultation and prescription updated.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update consultation.')
    } finally { setBusy(false) }
  }

  return <>
    <div className="page-heading"><div><p className="eyebrow">CLINICAL RECORDS</p><h1>{canWrite ? 'Consultations & prescriptions' : 'Medical records'}</h1><p className="welcome-sub">{canWrite ? 'Document visits and treatment plans for your patients.' : 'Consultation history and prescriptions from your care team.'}</p></div>{canWrite && <button className="button button-primary" disabled={!availableAppointments.length} onClick={() => { setShowForm(!showForm); setError('') }}><ClipboardPlus size={16} /> {showForm ? 'Close form' : 'New consultation'}</button>}</div>
    {error && <div className="notice notice-error" role="alert">{error}</div>}{message && <div className="notice notice-success" role="status">{message}</div>}
    {canWrite && showForm && <form className="surface booking-form" onSubmit={createConsultation}><div className="section-heading"><div><p className="eyebrow">NEW CLINICAL NOTE</p><h2>Visit documentation</h2></div></div><div className="booking-fields"><label className="booking-reason">Appointment<select required value={selectedAppointment} onChange={(event) => setSelectedAppointment(event.target.value)}><option value="">Select an assigned visit</option>{availableAppointments.map((item) => <option value={item._id} key={item._id}>{item.patient?.user?.name} · {formatDate(item.appointmentDate)} at {item.timeSlot}</option>)}</select></label><label>Symptoms<textarea rows="3" required value={symptoms} onChange={(event) => setSymptoms(event.target.value)} /></label><label>Diagnosis<textarea rows="3" required value={diagnosis} onChange={(event) => setDiagnosis(event.target.value)} /></label><label>Follow-up date<input type="date" min={minimumDate()} value={followUpDate} onChange={(event) => setFollowUpDate(event.target.value)} /></label><label className="booking-reason">Clinical notes<textarea rows="3" value={doctorNotes} onChange={(event) => setDoctorNotes(event.target.value)} /></label></div>
      <div className="prescription-heading"><div><p className="eyebrow">TREATMENT PLAN</p><h3>Prescription</h3></div><button type="button" className="action-button" onClick={() => setPrescriptions((current) => [...current, { medicine: '', dosage: '', frequency: '', duration: '', instructions: '' }])}>Add medicine</button></div>
      <div className="prescription-list">{prescriptions.map((item, index) => <div className="prescription-entry" key={index}><label>Medicine<input required value={item.medicine} onChange={(event) => updatePrescription(index, 'medicine', event.target.value)} /></label><label>Dosage<input value={item.dosage} onChange={(event) => updatePrescription(index, 'dosage', event.target.value)} /></label><label>Frequency<input value={item.frequency} onChange={(event) => updatePrescription(index, 'frequency', event.target.value)} /></label><label>Duration<input value={item.duration} onChange={(event) => updatePrescription(index, 'duration', event.target.value)} /></label><label className="instructions-field">Instructions<input value={item.instructions} onChange={(event) => updatePrescription(index, 'instructions', event.target.value)} /></label>{prescriptions.length > 1 && <button type="button" className="action-button action-cancelled" onClick={() => setPrescriptions((current) => current.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>}</div>)}</div>
      <div className="form-actions"><p>Saving a consultation marks the appointment complete.</p><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save consultation'}</button></div>
    </form>}
    {canWrite && editForm && <form className="surface booking-form" onSubmit={saveConsultation}><div className="section-heading"><div><p className="eyebrow">UPDATE CLINICAL NOTE</p><h2>Edit consultation</h2></div><button type="button" className="action-button" onClick={() => { setEditingConsultation(null); setEditForm(null) }}>Discard</button></div><div className="booking-fields"><label>Symptoms<textarea rows="3" required value={editForm.symptoms} onChange={(event) => setEditForm({ ...editForm, symptoms: event.target.value })} /></label><label>Diagnosis<textarea rows="3" required value={editForm.diagnosis} onChange={(event) => setEditForm({ ...editForm, diagnosis: event.target.value })} /></label><label>Follow-up date<input type="date" value={editForm.followUpDate} onChange={(event) => setEditForm({ ...editForm, followUpDate: event.target.value })} /></label><label className="booking-reason">Clinical notes<textarea rows="3" value={editForm.doctorNotes} onChange={(event) => setEditForm({ ...editForm, doctorNotes: event.target.value })} /></label></div><div className="prescription-heading"><div><p className="eyebrow">TREATMENT PLAN</p><h3>Prescription</h3></div><button type="button" className="action-button" onClick={() => setEditForm((current) => ({ ...current, prescription: [...current.prescription, { medicine: '', dosage: '', frequency: '', duration: '', instructions: '' }] }))}>Add medicine</button></div><div className="prescription-list">{editForm.prescription.map((medicine, index) => <div className="prescription-entry" key={`${editingConsultation}-${index}`}><label>Medicine<input required value={medicine.medicine} onChange={(event) => updateEditedPrescription(index, 'medicine', event.target.value)} /></label><label>Dosage<input value={medicine.dosage} onChange={(event) => updateEditedPrescription(index, 'dosage', event.target.value)} /></label><label>Frequency<input value={medicine.frequency} onChange={(event) => updateEditedPrescription(index, 'frequency', event.target.value)} /></label><label>Duration<input value={medicine.duration} onChange={(event) => updateEditedPrescription(index, 'duration', event.target.value)} /></label><label className="instructions-field">Instructions<input value={medicine.instructions} onChange={(event) => updateEditedPrescription(index, 'instructions', event.target.value)} /></label>{editForm.prescription.length > 1 && <button type="button" className="action-button action-cancelled" onClick={() => setEditForm((current) => ({ ...current, prescription: current.prescription.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button>}</div>)}</div><div className="form-actions"><p>Updates are saved to the patient’s medical record.</p><button className="button button-primary" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button></div></form>}
    <div className="surface table-surface"><div className="table-toolbar"><strong>Consultation history <span className="result-count">{loading ? '…' : consultations.length}</span></strong><span className="table-live"><i /> Protected records</span></div>{loading ? <div className="table-loading"><i /><i /><i /></div> : consultations.length ? <div className="table-scroll"><table><thead><tr><th>Patient</th><th>Clinician</th><th>Diagnosis</th><th>Visit date</th><th>Follow-up</th><th>Prescription</th>{canWrite && <th>Action</th>}</tr></thead><tbody>{consultations.map((item) => <tr key={item._id}><td>{item.patient?.user?.name || '—'}</td><td>{item.doctor?.user?.name || '—'}</td><td>{item.diagnosis}</td><td>{item.appointment?.appointmentDate ? formatDate(item.appointment.appointmentDate) : formatDate(item.createdAt)}</td><td>{item.followUpDate ? formatDate(item.followUpDate) : '—'}</td><td><details className="prescription-details"><summary>{item.prescription?.length || 0} items</summary>{item.prescription?.map((medicine, index) => <p key={`${item._id}-${index}`}><strong>{medicine.medicine}</strong>{medicine.dosage && ` · ${medicine.dosage}`}{medicine.frequency && ` · ${medicine.frequency}`}{medicine.duration && ` · ${medicine.duration}`}{medicine.instructions && <small>{medicine.instructions}</small>}</p>)}</details></td>{canWrite && <td><button className="action-button" onClick={() => startEditing(item)}>Edit</button></td>}</tr>)}</tbody></table></div> : <div className="empty-state"><span className="empty-icon"><ClipboardPlus size={22} /></span><strong>No consultation records</strong><p>Completed visit notes and prescriptions will appear here.</p></div>}</div>
  </>
}

export default function App() {
  const { user } = useAuth()
  return <Routes><Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage />} /><Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <AuthPage register />} /><Route path="/*" element={<RequireAuth><AppShell /></RequireAuth>} /></Routes>
}
