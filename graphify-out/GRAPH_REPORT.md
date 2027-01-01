# Graph Report - lafortuna-Website  (2026-12-30)

## Corpus Check
- 254 files · ~145,702 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 4, .example 2, .toml 2)

## Summary
- 1846 nodes · 4070 edges · 140 communities (110 shown, 30 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Application Routing
- Mobile Dependencies
- Shared React Controls
- Population Analytics
- Database Schema
- Mobile Account Recovery
- Document Request Forms
- Certificate Field Suggestions
- Agriculture Data Types
- Homepage and Welcome
- Supabase V2 Design
- Phone Authentication
- Document Issuance Rules
- Request Tracking Dashboard
- Website Dependencies
- Community Data Migration
- Mobile Content Creation
- Public Content Data
- Revenue and Officials
- Ordinance Browser
- Expo Android Settings
- Supabase Project Access
- Population Statistics SQL
- Admin Overview
- Mobile Community Screens
- Certificate Generation
- Certificate Creation Fields
- Public Section Headers
- Payment and Issuance
- Mobile Announcements
- Mobile Dashboard
- Mobile Login
- Web TypeScript Settings
- Database Migration Scripts
- Service Catalog
- Household Search
- Mobile Theme
- Mobile Menu
- Development Dependencies
- Staff Navigation
- Request Submission Protection
- Mobile Achievements
- Mobile Route Layouts
- Staff Notification Functions
- Certificate HTML Templates
- Agriculture Assistant
- Agriculture Alerts
- Request Tables
- Mobile Push Notifications
- Announcement Images
- Website Navigation
- Tourism Destinations
- Announcement Management
- Agriculture Programs
- Request Event Recording
- Mobile Request Details
- Admin Sidebar
- Camera Capture
- Official Records
- Farmer Records
- Farm Records
- Staff and Certificate Settings
- Node TypeScript Settings
- Officials Hierarchy
- Admin Idle Timer
- Generated Certificate Files
- Ordinance Assistant
- Download Management
- Planting Calendar
- Pest Reports
- OpenSpec Workflow
- Mobile OTP Verification
- Phone Validation
- Web Entry Point
- Tourism Page Design
- Achievement Management
- Agriculture Administration
- Product Management
- Crop Information
- Disease Database
- Project Management
- Story Management
- Planting Records
- Mobile Request List
- Web Build Scripts
- Purok Compliance Plan
- Certificate Templates
- Mobile Build Scripts
- Mobile TypeScript Settings
- Certificate Signatories
- Staff Audit Tables
- Cash Collection Queue
- Device Token Storage
- Frontend Design Review
- Date Formatting
- Message Management
- Vite Tooling
- Community Arts Branding
- Template Cards
- PDF Generation
- Medicine Management
- Household Spreadsheet Export
- Official Portrait
- Checkbox Events
- Drug Prevention Poster
- Barangay Seal Artwork
- Mountain Viewpoint
- Hillside Cabins
- Farmland Background
- Barangay Watermark
- Bagong Pilipinas Emblem
- Impasugong Seal
- La Fortuna Seal
- Public Seal Watermark
- Confirmation Events
- TypeScript Project References
- Purok Request Checks
- Entrance Fee Receipts
- Icon Construction Grid
- Android Foreground
- Monochrome Chevron
- Mobile Favicon
- Mobile App Icon
- Splash Screen Grid
- Mobile Shield Logo
- Service Worker Assets
- OTP Change Events
- Button Press Events
- Greenhouse Flowers
- Flower Harvest
- GCash Placeholder
- Vercel Routes

## God Nodes (most connected - your core abstractions)
1. `LoadingSpinner()` - 82 edges
2. `AdminPageShell()` - 76 edges
3. `App()` - 62 edges
4. `ConfirmDialog()` - 56 edges
5. `supabase` - 55 edges
6. `useRealtime()` - 51 edges
7. `CertificateWizard()` - 34 edges
8. `react-native` - 33 edges
9. `expo-router` - 29 edges
10. `SectionHeader()` - 29 edges

## Surprising Connections (you probably didn't know these)
- `V2 delivery checklist: local tests and import preparation complete` --conceptually_related_to--> `La Fortuna V2 setup and migration guide`  [INFERRED]
  openspec/changes/design-supabase-v2/tasks.md → docs/supabase-v2.md
- `Cash & Revenue: secretary and treasurer cash entry and GCash/LANDBANK review` --conceptually_related_to--> `Office verification and secretary walk-in intake`  [AMBIGUOUS]
  docs/supabase-v2.md → openspec/changes/design-supabase-v2/specs/document-processing/spec.md
- `Isolated Supabase V2 baseline proposal` --rationale_for--> `Guarded migration runner (lf_meta.migrations)`  [INFERRED]
  openspec/changes/design-supabase-v2/proposal.md → docs/supabase-v2.md
- `staff-accounts Edge Function` --implements--> `Live staff authorization`  [INFERRED]
  docs/supabase-v2.md → openspec/changes/design-supabase-v2/specs/staff-access/spec.md
- `Pending hosted deployment, reconciliation, Auth, Storage and backup verification` --conceptually_related_to--> `Allowlisted V1 import (scripts/legacy.mjs)`  [INFERRED]
  openspec/changes/design-supabase-v2/tasks.md → docs/supabase-v2.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **Treasurer issues clearance only once all attendance penalties are paid** — _opencode_plans_purok_compliance_plan_purok_attendance, _opencode_plans_purok_compliance_plan_treasurer, _opencode_plans_purok_compliance_plan_purok_clearances [EXTRACTED 1.00]
- **Request lock serializes cash collection, issuance and status changes** — openspec_changes_design_supabase_v2_design_document_requests, openspec_changes_design_supabase_v2_design_cash_payments, openspec_changes_design_supabase_v2_design_generated_certificates, openspec_changes_design_supabase_v2_design_request_events [EXTRACTED 1.00]
- **Destination selection synchronizes the active card, map marker and spot details** — public_assets_e_barangay_la_fortuna_map_guide, public_assets_e_barangay_la_fortuna_roty_peaks, public_assets_e_barangay_la_fortuna_location_map [INFERRED 0.85]
- **White pictograms cut into colored initials represent the three disciplines** — public_assets_mai_music, public_assets_mai_arts, public_assets_mai_impasugong_sports [EXTRACTED 1.00]

## Communities (140 total, 30 thin omitted)

### Community 0 - "Application Routing"
Cohesion: 0.06
Nodes (59): About, Achievements, AdminAchievements, AdminAgriculture, AdminAgricultureAlerts, AdminAgricultureDashboard, AdminAgricultureFarmers, AdminAgricultureFarms (+51 more)

### Community 1 - "Mobile Dependencies"
Cohesion: 0.05
Nodes (60): dependencies, expo@~57.0.7, expo-constants@~57.0.6, expo-device@~57.0.1, expo-linear-gradient@~57.0.1, expo-linking@~57.0.3, @expo/metro-runtime@^57.0.6, expo-notifications@~57.0.8 (+52 more)

### Community 2 - "Shared React Controls"
Cohesion: 0.14
Nodes (28): AdminPageShell(), AdminPageShellProps, ConfirmDialog(), LoadingSpinnerProps, agricultureImagesBucket, supabase, useRealtime(), allCategories (+20 more)

### Community 3 - "Population Analytics"
Cohesion: 0.05
Nodes (35): AgeGroupCard(), AgeGroupCardProps, COLORS, EmploymentChart(), EmploymentChartProps, GenderChart(), GenderChartProps, accents (+27 more)

### Community 4 - "Database Schema"
Cohesion: 0.08
Nodes (38): issue, lf_private.audit(), lf_private.remove_devices(), lf_private.staff(), log_change, public.achievements, public.admin_users, public.agricultural_alerts (+30 more)

### Community 5 - "Mobile Account Recovery"
Cohesion: 0.16
Nodes (25): styles, styles, styles, AuthHeaderProps, styles, AuthInputProps, styles, styles (+17 more)

### Community 6 - "Document Request Forms"
Cohesion: 0.08
Nodes (28): DocumentRequestForm(), clearProof(), handleProofChange(), handleTypeChange(), reset(), Field(), PaymentDetails(), PaymentField() (+20 more)

### Community 7 - "Certificate Field Suggestions"
Cohesion: 0.10
Nodes (20): AddressAutocomplete(), handleKeyDown(), select(), Props, CertificateFormFields(), handleBatchChange(), handleChange(), removeActivity() (+12 more)

### Community 8 - "Agriculture Data Types"
Cohesion: 0.07
Nodes (30): HeroIconName, iconPaths, severityOptions, DashboardData, statusColors, STATUSES, AgDocument, AgriculturalAlert (+22 more)

### Community 9 - "Homepage and Welcome"
Cohesion: 0.08
Nodes (26): CaptainWelcome(), containerVariants, contentVariants, photoVariants, Props, helpDeskActions, HeroSection(), quickActions (+18 more)

### Community 10 - "Supabase V2 Design"
Cohesion: 0.07
Nodes (19): Cash & Revenue: secretary and treasurer cash entry and GCash/LANDBANK review, db:test embedded PostgreSQL with synthetic Auth and Storage, Local ordinance assistant with optional Netlify Gemini function, La Fortuna V2 setup and migration guide, staff-accounts Edge Function, Supabase Auth confirmed staff identities and role assignments, /src/main.tsx, e-Barangay document request web entry point (+11 more)

### Community 11 - "Phone Authentication"
Cohesion: 0.13
Nodes (23): onSubmit(), delay(), generateMockCode(), login(), mockLogin(), mockSendPasswordResetCode(), saveRememberPreference(), saveToken() (+15 more)

### Community 12 - "Document Issuance Rules"
Cohesion: 0.17
Nodes (20): public.collect_cash(), issue, lf_private.check_issuance(), lf_private.issue(), lf_private.serials, public.certificate_signatories, public.certificate_types, public.generated_certificates (+12 more)

### Community 13 - "Request Tracking Dashboard"
Cohesion: 0.11
Nodes (23): PaymentBadgeProps, paymentClasses, paymentLabels, Props, RequestBadgeProps, requestClasses, StatusBadge(), StatusTimeline() (+15 more)

### Community 14 - "Website Dependencies"
Cohesion: 0.10
Nodes (26): dependencies, docxtemplater@^3.69.3, framer-motion@^12.42.2, html2pdf.js@^0.14.0, pizzip@^3.2.0, react@latest, react-dom@latest, react-leaflet@^5.0.0 (+18 more)

### Community 15 - "Community Data Migration"
Cohesion: 0.09
Nodes (26): public.achievements, public.agricultural_alerts, public.agricultural_documents, public.agricultural_posts, public.agricultural_products, public.agriculture_counts(), public.announcements, public.barangay_stats (+18 more)

### Community 16 - "Mobile Content Creation"
Cohesion: 0.10
Nodes (16): CATEGORIES, CATEGORY_META, styles, AnnouncementFormScreen(), styles, expo-image-picker@~57.0.5, achievementPhotosBucket, announcementImagesBucket (+8 more)

### Community 17 - "Public Content Data"
Cohesion: 0.13
Nodes (21): ACHIEVEMENT_CATEGORIES, barangayProjects, fallbackAchievements, fallbackAgriculturalPosts, fallbackMedicines, getStockLevel(), homeQuickLinks, innovationPrograms (+13 more)

### Community 18 - "Revenue and Officials"
Cohesion: 0.09
Nodes (16): LoadingSpinner(), SkeletonCard(), SkeletonLine(), AdminBarangayStats(), AdminReleased(), Due, money, Receipt (+8 more)

### Community 19 - "Ordinance Browser"
Cohesion: 0.14
Nodes (18): OrdinanceCard(), Props, fallbackOrdinances, CalendarIcon(), CheckIcon(), ClockIcon(), FlagIcon(), LocationIcon() (+10 more)

### Community 20 - "Expo Android Settings"
Cohesion: 0.08
Nodes (24): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, package, projectId, expo (+16 more)

### Community 21 - "Supabase Project Access"
Cohesion: 0.09
Nodes (19): achievementPhotosBucket, agricultureDocumentsBucket, announcementImagesBucket, officialPhotosBucket, pestReportPhotosBucket, projectImagesBucket, staffStorage, supabaseAnonKey (+11 more)

### Community 22 - "Population Statistics SQL"
Cohesion: 0.13
Nodes (6): public.get_distinct_sitios(), public.get_population_by_purok(), public.get_population_stats(), public.search_households_with_residents(), public.search_residents(), public.get_dashboard_stats()

### Community 23 - "Admin Overview"
Cohesion: 0.15
Nodes (22): AdminOverview(), AppRelease, BadgeIcon(), BugIcon(), cardAccents, ClipboardIcon(), DocumentIcon(), DownloadIcon() (+14 more)

### Community 24 - "Mobile Community Screens"
Cohesion: 0.17
Nodes (15): AVATAR_COLORS, MessagesListScreen(), styles, AgeGroup, GenderCount, HouseholdsTab(), OverviewTab(), PopulationScreen() (+7 more)

### Community 25 - "Certificate Generation"
Cohesion: 0.16
Nodes (13): CertificateFormData, docxToBlob(), formatBusinessActivities(), generateDocx(), loadTemplateDocx(), uploadGeneratedFile(), formatDateToISODate(), CertificateWizard() (+5 more)

### Community 26 - "Certificate Creation Fields"
Cohesion: 0.13
Nodes (14): CertificatePreview(), Props, CertificateStepWizard(), Props, steps, Props, SignatorySelector(), CERTIFICATE_FIELD_CONFIGS (+6 more)

### Community 27 - "Public Section Headers"
Cohesion: 0.16
Nodes (15): EmergencyContactCard(), EmergencyContactCardProps, SectionHeader(), SectionHeaderProps, aboutGoalItems, aboutTimelineItems, contactFaqs, emergencyContacts (+7 more)

### Community 28 - "Payment and Issuance"
Cohesion: 0.14
Nodes (17): active_receipt, cash_dates, lf_meta.migrations, lf_private.check_issuance(), lf_private.issue(), lf_private.serials, public.cash_payments, public.cash_queue() (+9 more)

### Community 29 - "Mobile Announcements"
Cohesion: 0.15
Nodes (12): AnnouncementsListScreen(), DeleteConfirmModal(), styles, Report, RevenueScreen(), AppHeader(), EmptyStateProps, HeaderProps (+4 more)

### Community 30 - "Mobile Dashboard"
Cohesion: 0.16
Nodes (16): Counts, DashboardScreen(), DashboardStats, iconToneColor(), markToneStyle(), MENU_ITEMS, MenuItem, OfflineBanner() (+8 more)

### Community 31 - "Mobile Login"
Cohesion: 0.19
Nodes (15): ForgotPasswordScreen(), LoginScreen(), onSubmit(), styles, WelcomeScreen(), @react-native-community/netinfo@12.0.1, AuthInput(), PasswordInput() (+7 more)

### Community 32 - "Web TypeScript Settings"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, allowSyntheticDefaultImports, esModuleInterop, forceConsistentCasingInFileNames, isolatedModules, jsx, lib (+10 more)

### Community 33 - "Database Migration Scripts"
Cohesion: 0.20
Nodes (9): pg, connection(), dir, main(), migrate(), migrations(), archive, direct (+1 more)

### Community 34 - "Service Catalog"
Cohesion: 0.15
Nodes (14): Icon(), IconProps, ServiceCard(), appointmentSlots, serviceFeatureCards, serviceProcessSteps, services, fetchDocumentTypes() (+6 more)

### Community 35 - "Household Search"
Cohesion: 0.16
Nodes (11): public.search_households_with_residents(), public.search_residents(), public.resident_name_suggestions(), public.get_distinct_sitios(), public.get_population_by_purok(), public.get_population_stats(), public.households, public.resident_name_suggestions() (+3 more)

### Community 36 - "Mobile Theme"
Cohesion: 0.17
Nodes (13): BOTTOM_BAR_HEIGHT, BottomTabBar(), glassBlurStyle, styles, TabDef, TabItem(), TABS, Props (+5 more)

### Community 37 - "Mobile Menu"
Cohesion: 0.17
Nodes (13): DrawerItem(), HamburgerMenu(), closeDrawer(), handleSignOut(), navigate(), LinkDef, LINKS, overlayBlurStyle (+5 more)

### Community 38 - "Development Dependencies"
Cohesion: 0.12
Nodes (16): devDependencies, autoprefixer@latest, @electric-sql/pglite@0.6.4, pg@8.23.1, postcss@latest, tailwindcss@^3.4.17, @types/leaflet@^1.9.21, @types/react@latest (+8 more)

### Community 39 - "Staff Navigation"
Cohesion: 0.16
Nodes (12): react-router-dom, logout(), NotificationBell(), ring(), usePendingRequests(), refresh(), homes, RequireRole() (+4 more)

### Community 40 - "Request Submission Protection"
Cohesion: 0.17
Nodes (9): public.submit_request(), lf_private.limits, lf_private.protect(), lf_private.tracking, limit_expiry, public.document_fees, public.document_types, public.submit_request() (+1 more)

### Community 41 - "Mobile Achievements"
Cohesion: 0.16
Nodes (9): AchievementsListScreen(), CATEGORIES, CATEGORY_COLORS, CATEGORY_META, DeleteConfirmModal(), styles, AchievementFormScreen(), SkeletonAchievementCard() (+1 more)

### Community 43 - "Staff Notification Functions"
Cohesion: 0.15
Nodes (9): cachedAccessToken, getAccessToken(), pemToBytes(), RequestRecord, ServiceAccount, toBase64Url(), allowed, auth (+1 more)

### Community 44 - "Certificate HTML Templates"
Cohesion: 0.30
Nodes (11): escapeHtml(), formatCertDate(), getBusinessClearanceStyles(), getIndigencyStyles(), getPreviewStyles(), ordinalUpper(), renderBarangayClearanceHtml(), renderBusinessClearanceHtml() (+3 more)

### Community 45 - "Agriculture Assistant"
Cohesion: 0.16
Nodes (10): AgricultureBot(), handleSend(), Message, suggestions, agricultureQA, BotEntry, findBestAnswer(), Agriculture() (+2 more)

### Community 46 - "Agriculture Alerts"
Cohesion: 0.18
Nodes (11): AgricultureAlerts(), load(), remove(), save(), ALERT_TYPES, AlertCard(), AlertFormModal(), AlertStats() (+3 more)

### Community 47 - "Request Tables"
Cohesion: 0.27
Nodes (14): event_history, lf_private.limits, lf_private.record_event(), lf_private.tracking, limit_expiry, public.document_fees, public.document_requests, public.document_types (+6 more)

### Community 48 - "Mobile Push Notifications"
Cohesion: 0.31
Nodes (11): AUTH_ROUTES, RootLayout(), LoadingScreen(), isRemembered(), getNotifications(), pendingLocal, registerForPushNotifications(), rememberPending() (+3 more)

### Community 49 - "Announcement Images"
Cohesion: 0.24
Nodes (8): AnnouncementCard(), Props, ImageOrientation, ImageOrientationState, useImageOrientation(), Announcements(), ModalContent(), Announcement

### Community 50 - "Website Navigation"
Cohesion: 0.23
Nodes (8): DesktopNavLink(), Navbar(), NavDropdown(), navGroups, getCurrentMode(), ThemeMode, ThemeToggle(), syncMode()

### Community 51 - "Tourism Destinations"
Cohesion: 0.21
Nodes (11): tourismGalleryItems, tourismGuides, touristSpots, DetailItem(), MapFocus(), SelectedSpotDetails(), spotIcon, Tourism() (+3 more)

### Community 52 - "Announcement Management"
Cohesion: 0.18
Nodes (7): AdminAnnouncements(), deleteAnnouncement(), loadAnnouncements(), saveAnnouncement(), AnnouncementCard(), AnnouncementFormModal(), AnnouncementStats()

### Community 53 - "Agriculture Programs"
Cohesion: 0.22
Nodes (9): AgriculturePrograms(), load(), remove(), save(), PROGRAM_STATUSES, ProgramCard(), ProgramFormModal(), ProgramStats() (+1 more)

### Community 54 - "Request Event Recording"
Cohesion: 0.15
Nodes (12): public.certificate_template_versions, public.certificate_templates, public.distribution_beneficiaries, public.farms, public.planting_seasons, public.success_stories, event_history, lf_private.record_event() (+4 more)

### Community 55 - "Mobile Request Details"
Cohesion: 0.20
Nodes (9): actions, RequestDetailScreen(), AdminUser, ContactMessage, DocumentRequest, DocumentTypeRecord, Household, RequestStatus (+1 more)

### Community 56 - "Admin Sidebar"
Cohesion: 0.21
Nodes (8): AdminSidebar(), AdminSidebarProps, agriLinks, I, NavLinkItem(), SectionLabel(), SubNavLink(), AdminRole

### Community 57 - "Camera Capture"
Cohesion: 0.23
Nodes (8): CameraCapture(), capture(), confirm(), retake(), startCamera(), stopCamera(), CameraCaptureProps, Mode

### Community 58 - "Official Records"
Cohesion: 0.20
Nodes (7): AdminOfficials(), deleteOfficial(), loadOfficials(), saveOfficial(), OfficialCard(), OfficialFormModal(), OfficialStats()

### Community 59 - "Farmer Records"
Cohesion: 0.21
Nodes (8): AgricultureFarmers(), load(), remove(), save(), FarmerCard(), FarmerFormModal(), FarmerStats(), PrivateId()

### Community 60 - "Farm Records"
Cohesion: 0.20
Nodes (7): AgricultureFarms(), load(), remove(), save(), FarmCard(), FarmFormModal(), FarmStats()

### Community 61 - "Staff and Certificate Settings"
Cohesion: 0.24
Nodes (11): Account, Assignment, CertificateSettings(), labels, Role, roles, StaffAccounts(), changeRole() (+3 more)

### Community 62 - "Node TypeScript Settings"
Cohesion: 0.17
Nodes (11): compilerOptions, allowSyntheticDefaultImports, lib, module, moduleResolution, noEmit, skipLibCheck, strict (+3 more)

### Community 63 - "Officials Hierarchy"
Cohesion: 0.27
Nodes (9): OfficialCard(), OfficialCardProps, captainKeywords, councilKeywords, HierarchyLabel(), matchesPosition(), OfficialsHierarchy(), OfficialsHierarchyProps (+1 more)

### Community 64 - "Admin Idle Timer"
Cohesion: 0.36
Nodes (10): verify(), isIdle(), SuperAdminIdle(), activity(), check(), lastActivity(), recordActivity(), setRememberMe() (+2 more)

### Community 65 - "Generated Certificate Files"
Cohesion: 0.27
Nodes (11): getGeneratedFileUrl(), printHtml(), CertificateDetail(), handleRevoke(), loadCert(), openFile(), GeneratedCertificates(), handleRevoke() (+3 more)

### Community 66 - "Ordinance Assistant"
Cohesion: 0.31
Nodes (8): askOrdinanceAssistant(), isGeminiConfigured(), BotEntry, findOrdinanceAnswer(), ordinanceQA, Assistant(), Message, suggestedQuestions

### Community 67 - "Download Management"
Cohesion: 0.22
Nodes (8): AdminDownloads(), load(), remove(), save(), DocCard(), DocFormModal(), DocStats(), formatFileSize()

### Community 68 - "Planting Calendar"
Cohesion: 0.22
Nodes (8): AdminPlantingCalendar(), load(), remove(), save(), CalendarCard(), CalendarFormModal(), CalendarStats(), monthLabel()

### Community 69 - "Pest Reports"
Cohesion: 0.20
Nodes (7): AgriculturePestReports(), load(), updateStatus(), SEVERITY_STYLES, STATUS_STEPS, STATUS_STYLES, PestReport

### Community 70 - "OpenSpec Workflow"
Cohesion: 0.24
Nodes (10): /opsx-apply: implement pending tasks and record progress, /opsx-archive: check completion and assess delta sync, /opsx-explore: investigate requirements without implementation, /opsx-propose: scaffold change and generate required artifacts, /opsx-sync: merge delta requirements into main specs, openspec-apply-change: schema-driven task loop using contextFiles, openspec-archive-change: confirmed warnings and date-prefixed archive, openspec-explore: grounded discovery and optional decision capture (+2 more)

### Community 71 - "Mobile OTP Verification"
Cohesion: 0.24
Nodes (8): VerifyOtpScreen(), handleResend(), handleVerify(), AuthHeader(), OtpInput(), mockVerifyOtp(), resendOtp(), verifyOtp()

### Community 72 - "Phone Validation"
Cohesion: 0.22
Nodes (8): zod@^4.4.3, forgotPasswordSchema, ForgotPasswordSchema, identifierSchema, otpSchema, OtpSchema, isPhilippineMobile(), zod

### Community 73 - "Web Entry Point"
Cohesion: 0.22
Nodes (6): leaflet@^1.9.4, leaflet, initializeAnalytics(), measurementId, Window, savedThemeMode

### Community 74 - "Tourism Page Design"
Cohesion: 0.22
Nodes (8): Community First photo carousel: Peaceful Community selected (04/04), with Mt. Kitanglad Scenic View, Bukidnon Highlands and Nature Trails, Flower 2 flower garden and photo stop, Interactive location map with zoom controls, a single marker and Leaflet / OpenStreetMap attribution, Mt. Kitanglad mountain view, Civic navigation: resident and admin login, services, emergency, contact and prominent Request Document action, Roty Peaks: selected peak viewpoint and outdoor trail area, recommended for early morning visits, Barangay La Fortuna official website: night-mode tourism page, Visitor guidance cards: best time to visit, what to explore and visitor etiquette

### Community 75 - "Achievement Management"
Cohesion: 0.22
Nodes (6): AchievementCard(), AchievementFormModal(), AchievementStats(), AdminAchievements(), load(), save()

### Community 76 - "Agriculture Administration"
Cohesion: 0.24
Nodes (7): AdminAgriculture(), load(), remove(), save(), AgricultureCard(), AgricultureFormModal(), AgricultureStats()

### Community 77 - "Product Management"
Cohesion: 0.24
Nodes (7): AdminAgriProducts(), load(), remove(), save(), ProductCard(), ProductFormModal(), ProductStats()

### Community 78 - "Crop Information"
Cohesion: 0.24
Nodes (7): AdminCropInfo(), load(), remove(), save(), CropInfoCard(), CropInfoFormModal(), CropInfoStats()

### Community 79 - "Disease Database"
Cohesion: 0.24
Nodes (7): AdminDiseaseDB(), load(), remove(), save(), DiseaseCard(), DiseaseFormModal(), DiseaseStats()

### Community 80 - "Project Management"
Cohesion: 0.24
Nodes (7): AdminProjects(), load(), remove(), save(), ProjectCard(), ProjectFormModal(), ProjectStats()

### Community 81 - "Story Management"
Cohesion: 0.24
Nodes (7): AdminStories(), load(), remove(), save(), StoryCard(), StoryFormModal(), StoryStats()

### Community 82 - "Planting Records"
Cohesion: 0.24
Nodes (7): AgriculturePlanting(), load(), remove(), save(), PlantingCard(), PlantingFormModal(), PlantingStats()

### Community 83 - "Mobile Request List"
Cohesion: 0.31
Nodes (7): RequestsListScreen(), ScrollableTabRow(), ScrollableTabs(), STATUS_COLORS, STATUSES, styles, SkeletonListCard()

### Community 84 - "Web Build Scripts"
Cohesion: 0.22
Nodes (9): scripts, build, db:import, db:plan, db:push, db:staff, db:test, dev (+1 more)

### Community 85 - "Purok Compliance Plan"
Cohesion: 0.29
Nodes (8): CheckCompliance: public name and purok lookup, GCash proof upload and clearance status, DocumentRequestForm: automated purok compliance check, purok_activities: meetings, pahina and penalty amounts, purok_attendance: unique member-activity record with payment proof and verification, purok_clearances: member clearance validity and status, Purok leader: attendance within assigned purok, purok_members: member registry, Treasurer: verify payments and issue clearances across puroks

### Community 86 - "Certificate Templates"
Cohesion: 0.43
Nodes (8): getDefaultFields(), handleSelectTemplate(), handleSelectType(), CertificateTemplates(), handleReplaceVersion(), handleUploadTemplate(), loadData(), toggleActive()

### Community 87 - "Mobile Build Scripts"
Cohesion: 0.29
Nodes (7): scripts, android, build:apk, build:apk:local, ios, start, web

### Community 88 - "Mobile TypeScript Settings"
Cohesion: 0.29
Nodes (6): compilerOptions, paths, strict, extends, include, expo/tsconfig.base

### Community 89 - "Certificate Signatories"
Cohesion: 0.38
Nodes (4): CertificateSignatories(), handleDelete(), handleSave(), loadData()

### Community 90 - "Staff Audit Tables"
Cohesion: 0.48
Nodes (5): lf_private.audit(), lf_private.staff(), log_change, public.admin_users, public.audit_events

### Community 91 - "Cash Collection Queue"
Cohesion: 0.52
Nodes (6): active_receipt, cash_dates, log_change, public.cash_payments, public.cash_queue(), public.cash_report()

### Community 92 - "Device Token Storage"
Cohesion: 0.38
Nodes (4): lf_private.remove_devices(), public.push_tokens, remove_devices, lf_private.staff()

### Community 94 - "Date Formatting"
Cohesion: 0.47
Nodes (5): getFormattedDate(), getMonthName(), getOrdinal(), MONTHS, ORDINALS

### Community 96 - "Vite Tooling"
Cohesion: 0.40
Nodes (4): vite@latest, @vitejs/plugin-react@latest, vite, @vitejs/plugin-react

### Community 97 - "Community Arts Branding"
Cohesion: 0.40
Nodes (5): Arts: palette and brush in the yellow A, Impasugong Sports: runner in the teal I, Music: singer, microphone and musical note in the pink M, From passion to Champion!, MAI — Music. Arts. & Impasugong Sports

### Community 98 - "Template Cards"
Cohesion: 0.40
Nodes (3): Props, TemplateCard(), TemplateCardData

### Community 99 - "PDF Generation"
Cohesion: 0.60
Nodes (3): generatePdfBlob(), generatePdfFromElement(), waitForImages()

### Community 100 - "Medicine Management"
Cohesion: 0.50
Nodes (3): AdminMedicines(), loadMedicines(), save()

### Community 101 - "Household Spreadsheet Export"
Cohesion: 0.50
Nodes (4): xlsx@^0.18.5, xlsx, handleExportHousehold(), handleExportHouseholds()

### Community 102 - "Official Portrait"
Cohesion: 0.50
Nodes (4): Bose Lou “Loloy” (cropped caption), HKJ — Health, Knowledge, Jobs (thumbs-up emblem), ONE La Fortuna, Arms-crossed portrait in a white polo against gold sun rays

### Community 104 - "Drug Prevention Poster"
Cohesion: 0.67
Nodes (3): Poster claims drug addiction ruins mental, psychological and physical health, Philippine National Police contacts: ImpasugongMPS (Facebook), ImpasugongPCR (Twitter), 09171696533, Say No to Drugs: red headline over a black-and-white NO DRUGS stencil

### Community 105 - "Barangay Seal Artwork"
Cohesion: 0.67
Nodes (3): Central road between cultivated fields and cattle leading toward a mountain, Barangay La Fortuna, Impasugong, Bukidnon, Blue circular seal of Barangay La Fortuna

### Community 106 - "Mountain Viewpoint"
Cohesion: 0.67
Nodes (3): Red-hooded figure facing the sea of clouds, Red-and-white lattice tower and antenna masts, Mountain viewpoint above a cloud layer and distant ridges

### Community 107 - "Hillside Cabins"
Cohesion: 0.67
Nodes (3): Two A-frame cabins with front decks among banana plants, Hillside panorama overlooking a misty valley and layered mountain ridges, USWAG Philippines — TV Show & Media Production watermark

### Community 108 - "Farmland Background"
Cohesion: 0.67
Nodes (3): Dark green negative space framed by dots, circles and waves, Green and gold mountain valley panorama, Terraced farmland and a hut beneath a low sun

### Community 109 - "Barangay Watermark"
Cohesion: 0.67
Nodes (3): Agricultural landscape with planted fields and cattle, Barangay La Fortuna, Impasugong, Bukidnon, Pale blue circular barangay seal with mountain, birds and a central road

### Community 110 - "Bagong Pilipinas Emblem"
Cohesion: 0.67
Nodes (3): Bagong Pilipinas, Bagong Pilipinas emblem and blue wordmark, Philippine flag motif: three stars and a golden sun above interwoven red and blue bands

### Community 111 - "Impasugong Seal"
Cohesion: 0.67
Nodes (3): Impasugong, Bukidnon, Brown jar silhouette in a blue frame on yellow, Green circular Impasugong seal

### Community 112 - "La Fortuna Seal"
Cohesion: 0.67
Nodes (3): Mountain, cultivated plots and livestock flanking a central road, Barangay La Fortuna, Impasugong, Bukidnon, Blue circular La Fortuna barangay seal

### Community 113 - "Public Seal Watermark"
Cohesion: 0.67
Nodes (3): Road between fields, crops and cattle leading toward a mountain, Barangay La Fortuna, Impasugong, Bukidnon, Pale cyan and blue circular barangay seal

## Ambiguous Edges - Review These
- `Cash & Revenue: secretary and treasurer cash entry and GCash/LANDBANK review` → `Office verification and secretary walk-in intake`  [AMBIGUOUS]
  docs/supabase-v2.md · relation: conceptually_related_to
- `Arms-crossed portrait in a white polo against gold sun rays` → `Bose Lou “Loloy” (cropped caption)`  [AMBIGUOUS]
  public/assets/officials/captain.jpg · relation: references

## Knowledge Gaps
- **69 isolated node(s):** `expo/tsconfig.base`, `MDN: prefers-reduced-motion`, `/opsx-sync: merge delta requirements into main specs`, `Purok leader: attendance within assigned purok`, `Treasurer: verify payments and issue clearances across puroks` (+64 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 645 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **30 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react-router-dom` connect `Staff Navigation` to `Application Routing`, `Shared React Controls`, `Document Request Forms`, `Agriculture Data Types`, `Homepage and Welcome`, `Request Tracking Dashboard`, `Website Dependencies`, `Public Content Data`, `Ordinance Browser`, `Certificate Creation Fields`, `Service Catalog`, `Website Navigation`, `Agriculture Programs`, `Admin Sidebar`, `Web Entry Point`?**
  _High betweenness centrality (0.063) - this node is a cross-community bridge._
- **What connects `expo/tsconfig.base`, `MDN: prefers-reduced-motion`, `/opsx-sync: merge delta requirements into main specs` to the rest of the system?**
  _69 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Application Routing` be split into smaller, more focused modules?**
  _Cohesion score 0.06345848757271286 - nodes in this community are weakly interconnected._
- **Why does `LoadingSpinner()` connect `Revenue and Officials` to `Application Routing`, `Shared React Controls`, `Document Request Forms`, `Agriculture Data Types`, `Request Tracking Dashboard`, `Supabase Project Access`, `Admin Overview`, `Certificate Generation`, `Certificate Creation Fields`, `Service Catalog`, `Staff Navigation`, `Agriculture Assistant`, `Agriculture Alerts`, `Announcement Images`, `Announcement Management`, `Agriculture Programs`, `Official Records`, `Farmer Records`, `Farm Records`, `Generated Certificate Files`, `Download Management`, `Planting Calendar`, `Pest Reports`, `Achievement Management`, `Agriculture Administration`, `Product Management`, `Crop Information`, `Disease Database`, `Project Management`, `Story Management`, `Planting Records`, `Certificate Templates`, `Certificate Signatories`, `Message Management`, `Medicine Management`?**
  _High betweenness centrality (0.037) - this node is a cross-community bridge._
- **Should `Mobile Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.046994535519125684 - nodes in this community are weakly interconnected._

### Low-confidence Hints
_AMBIGUOUS edges — the extractor was unsure. Verify before acting on these._

- **What is the exact relationship between `Cash & Revenue: secretary and treasurer cash entry and GCash/LANDBANK review` and `Office verification and secretary walk-in intake`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Arms-crossed portrait in a white polo against gold sun rays` and `Bose Lou “Loloy” (cropped caption)`?**
  _Edge tagged AMBIGUOUS (relation: references) - confidence is low._
## Extraction notes
Agent token usage was unavailable; zero counters are placeholders. Eight code files yielded no symbols. Diagnostics flagged 4 dangling endpoints and 258 collapsed edges sharing endpoints. All 15 SQL files contributed nodes using an isolated tree-sitter-sql installation.
