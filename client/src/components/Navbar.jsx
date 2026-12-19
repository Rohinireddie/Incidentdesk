import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <span className="brand">Incident<b>Desk</b></span>
        <nav>
          <NavLink to="/" end>Dashboard</NavLink>
          <NavLink to="/incidents">Incidents</NavLink>
          <NavLink to="/incidents/new">New incident</NavLink>
        </nav>
        <div className="navbar-user">
          <span className="muted">{user?.name}</span>
          <button className="btn btn-ghost" onClick={() => { logout(); navigate('/login'); }}>Log out</button>
        </div>
      </div>
    </header>
  );
}
