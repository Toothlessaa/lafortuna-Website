import { createContext, useContext, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createAppointments } from '../data/appointments';
import { createBoard } from '../data/jobs';
import { createReports } from '../data/lostFound';
import { sampleListings } from '../data/marketplace';

const resident = { name: 'Ana Cruz', email: 'ana@example.com', location: 'Purok 2' };

// The public pages and resident tools share one in-memory demo session.
function useDemoState() {
  const [signedIn, setSignedIn] = useState(false);
  const [profile, setProfile] = useState(resident);
  const [items, setItems] = useState(sampleListings);
  const [saved, setSaved] = useState<number[]>([1, 4]);
  const [hideSold, setHideSold] = useState(false);
  const [board, setBoard] = useState(createBoard);
  const [appointments, setAppointments] = useState(createAppointments);
  const [reports, setReports] = useState(createReports);

  function signOut() {
    setSignedIn(false);
    setProfile(resident);
    setItems(sampleListings);
    setSaved([1, 4]);
    setHideSold(false);
    setBoard(createBoard());
    setAppointments(createAppointments());
    setReports(createReports());
  }
  return { signedIn, setSignedIn, signOut, profile, setProfile, items, setItems, saved, setSaved,
    hideSold, setHideSold, board, setBoard, appointments, setAppointments, reports, setReports };
}

const DemoContext = createContext<ReturnType<typeof useDemoState> | null>(null);

export function ResidentDemoProvider({ children }: { children: ReactNode }) {
  const demo = useDemoState();
  return <DemoContext.Provider value={demo}>{children}</DemoContext.Provider>;
}

export function useResidentDemo() {
  const demo = useContext(DemoContext);
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  if (!demo) throw new Error('Missing resident demo provider');
  const requireResident = (resume?: unknown) => {
    if (demo.signedIn) return true;
    navigate('/user/login', { state: { returnTo: pathname + search, resume } });
    return false;
  };
  return { ...demo, requireResident };
}
