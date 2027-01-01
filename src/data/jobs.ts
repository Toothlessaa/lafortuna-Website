export const categories = ['Agriculture & Farming', 'Carpentry & Construction', 'Electrical Services', 'Plumbing', 'Automotive Repair', 'Housekeeping', 'Cooking & Catering', 'Computer & IT Services', 'Teaching & Tutoring', 'Beauty & Personal Care', 'Driving & Transportation', 'Other Services'];
export const jobTypes = ['Full-time', 'Part-time', 'Seasonal', 'Contract', 'Freelance'];
export const decisions = ['Pending', 'Shortlisted', 'Accepted', 'Rejected'] as const;
export type Application = { name: string; message: string; contact: string; status: typeof decisions[number] };
type Post = {
  id: number; mine: boolean; name: string; title: string; category: string; location: string;
  rate: number; unit: string; description: string; contact: string; skills: string; posted: string;
};
export type Job = Post & {
  kind: 'job'; employment: string; maximum: number; workers: number; deadline: string;
  filled: boolean; applicants: Application[];
};
export type Worker = Post & {
  kind: 'worker'; years: number; available: boolean; photos: string[]; portrait?: string;
};
export type BoardPost = Job | Worker;
export type Board = { posts: BoardPost[]; saved: number[]; applications: Partial<Record<number, Application>> };

export function dateKey(days = 0) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
}

export const isOpen = (job: Job) => !job.filled && job.deadline >= dateKey();

export function createBoard(): Board {
  const jobs: Job[] = [
    { title: 'Farm Worker', name: 'Ramos Family Farm', category: categories[0], rate: 500, unit: 'day', employment: 'Seasonal', skills: 'Harvesting and sorting vegetables', description: 'Help pick and pack tomatoes from 6 am to 2 pm. Lunch provided.', workers: 4 },
    { title: 'Carpenter', name: 'Joel Santos', category: categories[1], rate: 800, unit: 'day', employment: 'Contract', skills: 'Woodworking and measuring', description: 'Build shelves and repair two wooden doors. Bring your own hand tools.', workers: 1 },
    { title: 'House Cleaner', name: 'Mila Lim', category: categories[5], rate: 400, unit: 'day', employment: 'Part-time', skills: 'Cleaning and laundry', description: 'Clean a small home every Monday and Thursday. Supplies provided.', workers: 1 },
    { title: 'Store Assistant', name: 'Fortuna General Store', category: categories[11], rate: 12000, unit: 'month', employment: 'Full-time', skills: 'Cash handling and customer service', description: 'Help customers, restock shelves and record daily sales.', workers: 1 },
    { title: 'Motorcycle Mechanic', name: 'Reyes Repair Shop', category: categories[4], rate: 650, unit: 'day', employment: 'Full-time', skills: 'Engine diagnostics and maintenance', description: 'Service motorcycles and assist with repairs from Monday to Friday.', workers: 2 },
    { title: 'Private Tutor', name: '', category: categories[8], rate: 250, unit: 'hour', employment: 'Freelance', skills: 'Elementary math and reading', description: 'Tutor a Grade 4 student twice a week after school.', workers: 1 },
  ].map<Job>((row, i) => ({ ...row, kind: 'job', id: i + 1, location: `Purok ${i % 4 + 1}`, contact: `employer${i + 1}@example.com`, mine: !row.name,
    maximum: row.rate, posted: dateKey(-i), deadline: dateKey(14 - i), filled: false, applicants: [] }));
  jobs[5].applicants = [
    { name: 'Rose Flores', contact: 'rose@example.com', message: 'I tutor primary pupils and can start this Friday.', status: 'Pending' },
    { name: 'Luis Tan', contact: 'luis@example.com', message: 'I teach math and reading on weekday afternoons.', status: 'Shortlisted' },
  ];
  const workers: Worker[] = [
    { name: 'Mario Garcia', title: 'Residential electrician', category: categories[2], skills: 'Wiring, lights and outlets', years: 8, rate: 750, unit: 'day', description: 'Available for home repairs and new installations on weekdays.', portrait: '1500648767791-00dcc994a43e' },
    { name: 'Liza Dela Cruz', title: 'Event cook', category: categories[6], skills: 'Buffets and packed lunches', years: 6, rate: 150, unit: 'person', description: 'I prepare meals for family celebrations and meetings. Please book three days ahead.', portrait: '1534528741775-53994a69daeb' },
    { name: 'Leo Lopez', title: 'Plumber', category: categories[3], skills: 'Pipe repairs and installation', years: 4, rate: 450, unit: 'visit', description: 'I repair leaking pipes and install faucets. Materials billed separately.', portrait: '1506794778202-cad84cf45f1d' },
    { name: '', title: 'Computer technician', category: categories[7], skills: 'Laptop setup and maintenance', years: 3, rate: 300, unit: 'visit', description: 'Weekend house calls for laptop setup and cleaning.', portrait: '' },
  ].map<Worker>((row, i) => ({ ...row, kind: 'worker', id: 20 + i, location: `Purok ${i + 1}`, mine: !row.name, posted: dateKey(-i),
    contact: `worker${i}@example.com`, photos: [], available: i !== 2, portrait: row.portrait && `https://images.unsplash.com/photo-${row.portrait}?w=160&h=160&fit=crop` }));
  return { posts: [...jobs, ...workers], saved: [2], applications: {
    4: { name: 'Ana Cruz', contact: 'ana@example.com', message: 'I have two years of retail experience.', status: 'Shortlisted' },
  } };
}
