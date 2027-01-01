import { lazy, Suspense, useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Footer from './components/Footer';
import LoadingSpinner from './components/LoadingSpinner';
import MobileQuickActions from './components/MobileQuickActions';
import Navbar from './components/Navbar';
import { ResidentDemoProvider } from './components/ResidentDemo';
import StaffAccess, { RequireRole } from './components/StaffAccess';
import { trackPageView } from './lib/analytics';

const Home = lazy(() => import('./pages/Home'));
const ResidentPortal = lazy(() => import('./pages/ResidentPortal'));
const About = lazy(() => import('./pages/About'));
const Officials = lazy(() => import('./pages/Officials'));
const Announcements = lazy(() => import('./pages/Announcements'));
const Services = lazy(() => import('./pages/Services'));
const Tourism = lazy(() => import('./pages/Tourism'));
const Projects = lazy(() => import('./pages/Projects'));
const RequestDocument = lazy(() => import('./pages/RequestDocument'));
const TrackRequest = lazy(() => import('./pages/TrackRequest'));
const Emergency = lazy(() => import('./pages/Emergency'));
const Contact = lazy(() => import('./pages/Contact'));
const Achievements = lazy(() => import('./pages/Achievements'));
const Agriculture = lazy(() => import('./pages/Agriculture'));
const Assistant = lazy(() => import('./pages/Assistant'));
const Medicines = lazy(() => import('./pages/Medicines'));
const Ordinances = lazy(() => import('./pages/Ordinances'));
const OrdinanceDetails = lazy(() => import('./pages/OrdinanceDetails'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const AdminOverview = lazy(() => import('./pages/AdminOverview'));
const AdminAchievements = lazy(() => import('./pages/AdminAchievements'));
const AdminOrdinances = lazy(() => import('./pages/AdminOrdinances'));
const AdminMedicines = lazy(() => import('./pages/AdminMedicines'));
const AdminRevenue = lazy(() => import('./pages/AdminRevenue'));
const AdminReleased = lazy(() => import('./pages/AdminReleased'));
const AdminAnnouncements = lazy(() => import('./pages/AdminAnnouncements'));
const AdminOfficials = lazy(() => import('./pages/AdminOfficials'));
const AdminMessages = lazy(() => import('./pages/AdminMessages'));
const AdminDocumentTypes = lazy(() => import('./pages/AdminDocumentTypes'));
const AdminProjects = lazy(() => import('./pages/AdminProjects'));
const AdminAgriculture = lazy(() => import('./pages/AdminAgriculture'));
const AdminAgricultureDashboard = lazy(() => import('./pages/AgricultureDashboard'));
const AdminAgricultureFarmers = lazy(() => import('./pages/AgricultureFarmers'));
const AdminAgricultureFarms = lazy(() => import('./pages/AgricultureFarms'));
const AdminAgriculturePlanting = lazy(() => import('./pages/AgriculturePlanting'));
const AdminAgriculturePestReports = lazy(() => import('./pages/AgriculturePestReports'));
const AdminCropInfo = lazy(() => import('./pages/AdminCropInfo'));
const AdminDiseaseDB = lazy(() => import('./pages/AdminDiseaseDB'));
const AdminPlantingCalendar = lazy(() => import('./pages/AdminPlantingCalendar'));
const AdminAgriculturePrograms = lazy(() => import('./pages/AgriculturePrograms'));
const AdminAgricultureAlerts = lazy(() => import('./pages/AgricultureAlerts'));
const AdminStories = lazy(() => import('./pages/AdminStories'));
const AdminDownloads = lazy(() => import('./pages/AdminDownloads'));
const AgricultureBeneficiaries = lazy(() => import('./pages/AgricultureBeneficiaries'));
const AdminAgriProducts = lazy(() => import('./pages/AdminAgriProducts'));
const AdminPopulation = lazy(() => import('./pages/AdminPopulation'));
const AdminBarangayStats = lazy(() => import('./pages/AdminBarangayStats'));
const CertificateCreate = lazy(() => import('./pages/CertificateCreate'));
const CertificateTemplates = lazy(() => import('./pages/CertificateTemplates'));
const GeneratedCertificates = lazy(() => import('./pages/GeneratedCertificates'));
const CertificateSignatories = lazy(() => import('./pages/CertificateSignatories'));
const CertificateSettings = lazy(() => import('./pages/CertificateSettings'));
const CertificateDetail = lazy(() => import('./pages/CertificateDetail'));

export default function App() {
  const location = useLocation();
  const isPortal = /^\/(admin|user)(\/|$)/.test(location.pathname);

  useEffect(() => {
    trackPageView(`${location.pathname}${location.search}${location.hash}`);
  }, [location.hash, location.pathname, location.search]);

  return (
    <ResidentDemoProvider><div className="flex min-h-screen flex-col">
      {!isPortal && <Navbar />}
      <main id="main-content" className="flex-1">
        <Suspense fallback={<LoadingSpinner />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/user/*" element={<ResidentPortal />} />
            <Route path="/marketplace" element={<ResidentPortal />} />
            <Route path="/jobs" element={<ResidentPortal />} />
            <Route path="/book-appointment" element={<ResidentPortal />} />
            <Route path="/lost-found/:reportId?" element={<ResidentPortal />} />
            <Route path="/about" element={<About />} />
            <Route path="/officials" element={<Officials />} />
            <Route path="/announcements" element={<Announcements />} />
            <Route path="/services" element={<Services />} />
            <Route path="/tourism" element={<Tourism />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/request-document" element={<RequestDocument />} />
            <Route path="/track-request" element={<TrackRequest />} />
            <Route path="/emergency" element={<Emergency />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/achievements" element={<Achievements />} />
            <Route path="/agriculture" element={<Agriculture />} />
            <Route path="/ordinances" element={<Ordinances />} />
            <Route path="/ordinances/:id" element={<OrdinanceDetails />} />
            <Route path="/assistant" element={<Assistant />} />
            <Route path="/medicines" element={<Medicines />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route element={<StaffAccess />}>
            <Route path="/admin/overview" element={<AdminOverview />} />
            <Route element={<RequireRole role="super_admin" />}>
              <Route path="/admin" element={<AdminOverview />} />
              <Route path="/admin/fees" element={<AdminDocumentTypes />} />
              <Route path="/admin/document-types" element={<AdminDocumentTypes />} />
              <Route path="/admin/certificates/templates" element={<CertificateTemplates />} />
              <Route path="/admin/certificates/signatories" element={<CertificateSignatories />} />
              <Route path="/admin/certificates/settings" element={<CertificateSettings />} />
            </Route>
            <Route element={<RequireRole role="secretary" />}>
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/population" element={<AdminPopulation />} />
            <Route path="/admin/released" element={<AdminReleased />} />
            <Route path="/admin/certificates/create" element={<CertificateCreate />} />
            <Route path="/admin/certificates/generated" element={<GeneratedCertificates />} />
            <Route path="/admin/certificates/:id" element={<CertificateDetail />} />
            </Route>
            <Route element={<RequireRole role={['treasurer', 'secretary']} />}>
              <Route path="/admin/revenue" element={<AdminRevenue />} />
            </Route>
            <Route element={<RequireRole role="medicines_admin" />}>
              <Route path="/admin/medicines" element={<AdminMedicines />} />
            </Route>
            <Route element={<RequireRole role="content_manager" />}>
            <Route path="/admin/achievements" element={<AdminAchievements />} />
            <Route path="/admin/ordinances" element={<AdminOrdinances />} />
            <Route path="/admin/announcements" element={<AdminAnnouncements />} />
            <Route path="/admin/barangay-stats" element={<AdminBarangayStats />} />
            <Route path="/admin/officials" element={<AdminOfficials />} />
            <Route path="/admin/messages" element={<AdminMessages />} />
            <Route path="/admin/projects" element={<AdminProjects />} />
            </Route>
            <Route element={<RequireRole role="agriculture_admin" />}>
            <Route path="/admin/agriculture" element={<AdminAgricultureDashboard />} />
            <Route path="/admin/agriculture/dashboard" element={<AdminAgricultureDashboard />} />
            <Route path="/admin/agriculture/guides" element={<AdminAgriculture />} />
            <Route path="/admin/agriculture/farmers" element={<AdminAgricultureFarmers />} />
            <Route path="/admin/agriculture/farms" element={<AdminAgricultureFarms />} />
            <Route path="/admin/agriculture/planting" element={<AdminAgriculturePlanting />} />
            <Route path="/admin/agriculture/pest-reports" element={<AdminAgriculturePestReports />} />
            <Route path="/admin/agriculture/crop-info" element={<AdminCropInfo />} />
            <Route path="/admin/agriculture/diseases" element={<AdminDiseaseDB />} />
            <Route path="/admin/agriculture/calendar" element={<AdminPlantingCalendar />} />
            <Route path="/admin/agriculture/programs" element={<AdminAgriculturePrograms />} />
            <Route path="/admin/agriculture/alerts" element={<AdminAgricultureAlerts />} />
            <Route path="/admin/agriculture/stories" element={<AdminStories />} />
            <Route path="/admin/agriculture/downloads" element={<AdminDownloads />} />
            <Route path="/admin/agriculture/beneficiaries/:programId" element={<AgricultureBeneficiaries />} />
            <Route path="/admin/agriculture/products" element={<AdminAgriProducts />} />
            </Route>
            </Route>
            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </main>
      {!isPortal && <Footer />}
      {!isPortal && <MobileQuickActions />}
    </div></ResidentDemoProvider>
  );
}
