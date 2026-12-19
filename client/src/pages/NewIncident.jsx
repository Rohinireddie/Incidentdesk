import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import IncidentForm from '../components/IncidentForm.jsx';

export default function NewIncident() {
  const navigate = useNavigate();
  const [users, setUsers] = useState([]);

  useEffect(() => { api.users().then((d) => setUsers(d.users)).catch(() => {}); }, []);

  return (
    <>
      <h1>Report an incident</h1>
      <div className="card">
        <IncidentForm
          users={users}
          submitLabel="Create incident"
          onCancel={() => navigate('/incidents')}
          onSubmit={async (body) => {
            const { incident } = await api.createIncident(body);
            navigate(`/incidents/${incident.id}`);
          }}
        />
      </div>
    </>
  );
}
