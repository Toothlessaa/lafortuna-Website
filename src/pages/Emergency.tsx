import EmergencyContactCard from '../components/EmergencyContactCard';
import SectionHeader from '../components/SectionHeader';
import { emergencyContacts } from '../data';

export default function Emergency() {
  return (
    <section className="container-page py-8 sm:py-12">
      <SectionHeader eyebrow="Hotline Number" title="La Fortuna Emergency Contacts" description="Official hotline numbers for barangay, health, social welfare, police, fire, and disaster response concerns." />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">{emergencyContacts.map((contact) => <EmergencyContactCard key={contact.name} {...contact} />)}</div>
    </section>
  );
}
