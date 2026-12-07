import React, { useEffect, useState } from 'react';
import {
  ShieldCheck,
  QrCode,
  Flame,
  ClipboardCheck,
  FileCheck2,
  Layers,
  ListChecks,
  CheckCircle2,
  RefreshCw,
  Cpu,
  Lock,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  FlaskConical,
  Scissors,
  Building2,
} from 'lucide-react';

interface HeroSlide {
  id: string;
  label: string;
  eyebrow: string;
  caption: string;
  badge: string;
  meta: string;
  image: string;
  imagePosition?: string;
  alt: string;
  icon: React.ElementType;
}

const HERO_SLIDES: HeroSlide[] = [
  {
    id: 'overview',
    label: 'Refractory LIMS',
    eyebrow: 'Refractory Testing Laboratory',
    caption: 'Traceable Refractory Sample Inspection & Furnace Testing',
    badge: 'ISO/IEC 17025',
    meta: 'Procedure R-01 • Sample Custody',
    image: '/images/hero-poster.jpg',
    imagePosition: 'object-center',
    alt: 'Laboratory technician inspecting a barcoded refractory brick in front of a furnace',
    icon: FlaskConical,
  },
  {
    id: 'prep',
    label: 'Specimen Prep',
    eyebrow: 'Procedure R-01 Intake',
    caption: 'Precision Core Drilling & QR Specimen Custody',
    badge: '13-Test Scope',
    meta: 'Core Cutting & QR Labels',
    image: '/images/equipment/sample-cutting-saw.jpg',
    imagePosition: 'object-[75%_center]',
    alt: 'Refractory core drilling and cutting machines',
    icon: Scissors,
  },
  {
    id: 'thermal',
    label: 'Thermal Lab',
    eyebrow: 'High-Temperature Bay',
    caption: 'Automated PLC (1500°C), RUL & Creep Execution',
    badge: '4 Lab Divisions',
    meta: '1500°C PLC • Creep & RUL',
    image: '/images/equipment/furnace-line-2.jpg',
    imagePosition: 'object-center',
    alt: 'High-temperature refractory testing furnaces',
    icon: Flame,
  },
  {
    id: 'hall',
    label: 'Multi-Lab Hall',
    eyebrow: 'Consolidated CRC Facility',
    caption: 'Integrated Furnace Bays & Counter-Sample Retention',
    badge: 'SHA-256 CRC',
    meta: 'Multi-Lab Routing & Archive',
    image: '/images/equipment/furnace-line-1.jpg',
    imagePosition: 'object-center',
    alt: 'Danieli Corus refractory testing hall with furnaces and sample racks',
    icon: Building2,
  },
];

const LAB_HIGHLIGHTS = [
  { value: '4 Divisions', label: 'Multi-Lab Architecture', sub: 'Physical • Chemical • Mechanical • Thermal' },
  { value: '13 Tests', label: 'Procedure R-01 Scope', sub: 'Predefined quality-based test checklists' },
  { value: '15 Assets', label: 'Calibration Lockout', sub: 'Auto-blocks expired instruments on bench' },
  { value: '3-Outcome', label: 'Certified CRC Sign-Off', sub: 'Approved • Deviation • Not Approved' },
];

interface LifecycleStage {
  id: string;
  step: string;
  shortTitle: string;
  cardSummary: string;
  title: string;
  subtitle: string;
  image: string;
  imagePosition?: string;
  imageAlt: string;
  imageCaption: string;
  points: string[];
  tags: string[];
  icon: React.ElementType;
}

const LIFECYCLE_STAGES: LifecycleStage[] = [
  {
    id: 'intake',
    step: '01',
    shortTitle: 'Intake & QR Custody',
    cardSummary: 'Lot registration, printable QR labels & predefined R-01 test checklist.',
    title: 'Sample Registration, QR Labeling & R-01 Checklist',
    subtitle:
      'Every refractory sample receives a permanent digital ID, printable QR barcode label, and predefined Procedure R-01 test checklist.',
    image: '/images/equipment/sample-cutting-saw.jpg',
    imagePosition: 'object-[75%_center]',
    imageAlt: 'Refractory core drilling and specimen cutting station',
    imageCaption: 'Specimen Preparation & Core Cutting',
    points: [
      'Unique Sample ID and CRC lab code with instant printable QR tracking labels',
      'Predefined 13-test selection mapped automatically by refractory quality',
      'Digital receipt inspection, brick count logging, and counter-sample retention',
    ],
    tags: ['Procedure R-01', 'QR Custody', 'Specimen Prep'],
    icon: QrCode,
  },
  {
    id: 'testing',
    step: '02',
    shortTitle: 'Multi-Lab Testing',
    cardSummary: 'Specimen routing across 4 divisions with automated ISO calculations.',
    title: 'Multi-Lab Routing & Automated ISO Calculations',
    subtitle:
      'Specimens dispatch seamlessly across Physical, Chemical, Mechanical, and Thermal bays with deterministic formula calculation.',
    image: '/images/equipment/furnace-line-2.jpg',
    imagePosition: 'object-center',
    imageAlt: 'High-temperature refractory testing furnaces',
    imageCaption: 'High-Temperature Thermal & PLC Furnace Bay',
    points: [
      'Built-in AP (%), BD (kg/m³), CCS (MPa), PLC (%), and WD-XRF oxide calculations',
      'Calibration due-date lockout enforced automatically across all 15 instruments',
      'Structured integration pathway for XRF, digital weighing balances, and CCS presses',
    ],
    tags: ['ISO 5017 • 10059-1 • 2478', '15 Instruments', 'Auto-Calc'],
    icon: Flame,
  },
  {
    id: 'qa',
    step: '03',
    shortTitle: 'QA Spec Review',
    cardSummary: 'DC tolerance checks & four-eyes 3-outcome engineering sign-off.',
    title: 'Tolerance Verification & 3-Outcome Approval',
    subtitle:
      'Four-eyes quality review evaluates verified readings directly against Danieli Corus material tolerances prior to release.',
    image: '/images/equipment/counter-sample-storage.jpg',
    imagePosition: 'object-center',
    imageAlt: 'Danieli Corus refractory sample inspection and retention bay',
    imageCaption: 'Quality Assurance & Specification Verification',
    points: [
      'Automated pass/fail checks against DC Specification limits (BD, AP, CCS, PLC & oxides)',
      'Structured 3-outcome sign-off: Approved, Deviation Acceptable, or Not Approved',
      'Strict role separation between Technician entry, QA review, and Approver release',
    ],
    tags: ['ISO 12677 XRF', '3-Outcome Sign-Off', 'Four-Eyes QA'],
    icon: ClipboardCheck,
  },
  {
    id: 'crc',
    step: '04',
    shortTitle: 'CRC Report & Retest',
    cardSummary: 'Consolidated SHA-256 sealed CRC PDFs & linked retest continuity.',
    title: 'Consolidated CRC Certificates & Linked Retests',
    subtitle:
      'Per-lab results merge automatically into one official CRC PDF certificate per sample, with complete linked retest continuity.',
    image: '/images/equipment/furnace-line-1.jpg',
    imagePosition: 'object-center',
    imageAlt: 'Refractory testing hall and organized sample storage',
    imageCaption: 'Unified CRC Reporting & Sample Archive',
    points: [
      'Exact CRC certificate layout with material metadata, chemical mini-table, and approval ticks',
      'Immutable SHA-256 verification seal and ISO/IEC 17025 audit history on every release',
      'Linked retest workflow (-RT1) tied to the original sample while preserving prior reports',
    ],
    tags: ['Consolidated CRC PDF', 'SHA-256 Seal', 'Linked Retest'],
    icon: FileCheck2,
  },
];

interface CapabilityItem {
  id: string;
  icon: React.ElementType;
  title: string;
  shortDesc: string;
  detail: string;
  metricLabel: string;
  metricValue: string;
  image: string;
  imagePosition?: string;
  imageAlt: string;
  imageLabel: string;
}

const PLATFORM_CAPABILITIES: CapabilityItem[] = [
  {
    id: 'multilab',
    icon: Layers,
    title: 'Multi-Lab Routing & Consolidated Reports',
    shortDesc: 'Independent lab queues merged into one final CRC certificate.',
    detail:
      'Samples dispatch automatically across Physical, Chemical, Mechanical, and Thermal divisions — each running its own instruments and merging results into one unified Sample Report.',
    metricLabel: 'Testing Architecture',
    metricValue: '4 Specialized Labs',
    image: '/images/equipment/furnace-line-1.jpg',
    imagePosition: 'object-center',
    imageAlt: 'Multi-lab refractory testing facility',
    imageLabel: 'Multi-Lab Testing Hall',
  },
  {
    id: 'checklist',
    icon: ListChecks,
    title: 'Predefined 13-Test Procedure R-01 Selection',
    shortDesc: 'Mandatory test sets mapped automatically by material quality.',
    detail:
      'Eliminates manual test-selection errors by mapping each refractory grade to its standard R-01 test suite while still supporting authorized additional tests.',
    metricLabel: 'Digital Scope',
    metricValue: '13 R-01 Test Types',
    image: '/images/equipment/sample-cutting-saw.jpg',
    imagePosition: 'object-[75%_center]',
    imageAlt: 'Refractory specimen preparation rigs',
    imageLabel: 'R-01 Specimen Preparation',
  },
  {
    id: 'approval',
    icon: CheckCircle2,
    title: 'Spec-Based Pass/Fail & 3-Outcome Approval',
    shortDesc: 'Instant evaluation against Danieli Corus tolerances.',
    detail:
      'Compares entered and auto-calculated readings directly against DC Specification limits to drive fast, auditable Approved, Deviation Acceptable, or Not Approved decisions.',
    metricLabel: 'Quality Sign-Off',
    metricValue: '3-Outcome Matrix',
    image: '/images/equipment/furnace-line-2.jpg',
    imagePosition: 'object-center',
    imageAlt: 'High-temperature testing furnaces',
    imageLabel: 'High-Temperature Verification',
  },
  {
    id: 'retest',
    icon: RefreshCw,
    title: 'Documented Linked Retest Traceability',
    shortDesc: 'Full re-check continuity without losing historical reports.',
    detail:
      'Post-report re-checks generate linked retest records tied directly to the parent sample while keeping earlier certificates permanently archived for audit.',
    metricLabel: 'Archive Integrity',
    metricValue: '100% Linked History',
    image: '/images/equipment/counter-sample-storage.jpg',
    imagePosition: 'object-center',
    imageAlt: 'Counter-sample storage racks',
    imageLabel: 'Counter-Sample Retention Bay',
  },
  {
    id: 'instruments',
    icon: Cpu,
    title: 'Shop-Floor QR & Direct Instrument Readiness',
    shortDesc: 'Built for mobile QR confirmation and hardware adapters.',
    detail:
      'Ready for camera-based QR scanning on the shop floor alongside structured integration adapters for WD-XRF spectrometers, digital weighing balances, and CCS presses.',
    metricLabel: 'Instrument Fleet',
    metricValue: '15 Tracked Assets',
    image: '/images/hero-poster.jpg',
    imagePosition: 'object-center',
    imageAlt: 'Barcoded refractory brick inspection in laboratory',
    imageLabel: 'QR Custody & Instrument Bench',
  },
];

export const IndustrialHome: React.FC = () => {
  const [activeHeroIdx, setActiveHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [activeCapIndex, setActiveCapIndex] = useState(0);

  useEffect(() => {
    if (heroPaused) return;
    const timer = window.setInterval(() => {
      setActiveHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [heroPaused]);

  const activeHero = HERO_SLIDES[activeHeroIdx];
  const activeStage = LIFECYCLE_STAGES[activeStageIndex];
  const activeCap = PLATFORM_CAPABILITIES[activeCapIndex];
  const stageProgressPct = ((activeStageIndex + 1) / LIFECYCLE_STAGES.length) * 100;

  return (
    <div id="overview" className="w-full bg-[#F8FAFC] font-sans">
      {/* 1. Panoramic Full-Bleed Overlapping Hero Banner (Seamless Frosted Fade into Real Lab Photography) */}
      <section className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 pt-6 sm:pt-8 pb-6 space-y-5">
        <div
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => setHeroPaused(false)}
          className="group relative rounded-2xl overflow-hidden border border-slate-200 bg-[#0B0F17] shadow-lg min-h-[420px] sm:min-h-[460px] flex items-center"
        >
          {/* Full-Width Dynamic Laboratory Photograph */}
          <img
            key={activeHero.image}
            src={activeHero.image}
            alt={activeHero.alt}
            className={`absolute inset-0 w-full h-full object-cover ${activeHero.imagePosition || 'object-center'} contrast-[1.08] saturate-[1.08] animate-subtle-fade group-hover:scale-[1.02] transition-transform duration-700 ease-out`}
          />

          {/* Crisp Left-to-Right Fade (Clear High-Contrast Photo on Right, Sharp Readability on Left) */}
          <div
            className="hidden lg:block absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(94deg, rgba(255, 250, 247, 0.98) 0%, rgba(255, 248, 244, 0.93) 38%, rgba(255, 248, 244, 0.22) 56%, rgba(11, 15, 23, 0.05) 72%, rgba(11, 15, 23, 0.28) 100%)',
            }}
          />

          {/* Mobile & Tablet Readability Overlay */}
          <div
            className="lg:hidden absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(255, 250, 247, 0.96) 0%, rgba(255, 248, 244, 0.92) 65%, rgba(17, 24, 39, 0.55) 100%)',
            }}
          />

          {/* Top-Right Subtle Slide Controls */}
          <div className="absolute top-4 right-4 z-20 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setActiveHeroIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
                setHeroPaused(true);
              }}
              aria-label="Previous laboratory view"
              className="w-8 h-8 rounded-lg bg-slate-900/55 hover:bg-[#D75D36] backdrop-blur-sm border border-white/20 text-white flex items-center justify-center transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
                setHeroPaused(true);
              }}
              aria-label="Next laboratory view"
              className="w-8 h-8 rounded-lg bg-slate-900/55 hover:bg-[#D75D36] backdrop-blur-sm border border-white/20 text-white flex items-center justify-center transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Left Content Overlapping the Panoramic Image */}
          <div className="relative z-10 w-full p-6 sm:p-10 lg:p-12">
            <div className="max-w-xl space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF0E8]/95 border border-[#F6C8B8] text-[11px] font-semibold uppercase tracking-wider text-[#B84522] shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D75D36]" />
                <span>Danieli Corus India • Refractory Testing Laboratory</span>
              </div>

              <div className="space-y-3">
                <h1 className="text-3xl sm:text-[38px] lg:text-[42px] font-extrabold text-[#111827] leading-[1.12] tracking-[-0.025em]">
                  Refractory Testing Lab LIMS
                </h1>
                <div className="w-14 h-1 bg-[#D75D36] rounded-full" />
              </div>

              <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed max-w-lg">
                A centralized digital platform to manage refractory sample lifecycle, testing, and quality decisions — from vendor collection to final approval.
              </p>

              {/* Interactive 2x2 Frosted View Switcher Cards */}
              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between gap-2 max-w-lg">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B84522]">
                    Interactive Laboratory Views
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    0{activeHeroIdx + 1} / 0{HERO_SLIDES.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-lg">
                  {HERO_SLIDES.map((slide, idx) => {
                    const Icon = slide.icon;
                    const isActive = idx === activeHeroIdx;
                    return (
                      <button
                        key={slide.id}
                        type="button"
                        onClick={() => {
                          setActiveHeroIdx(idx);
                          setHeroPaused(true);
                        }}
                        onMouseEnter={() => {
                          setActiveHeroIdx(idx);
                          setHeroPaused(true);
                        }}
                        className={`group/card text-left rounded-xl border p-2.5 backdrop-blur-md transition-all duration-200 flex items-center gap-3 ${
                          isActive
                            ? 'bg-white/95 border-[#D75D36] shadow-md'
                            : 'bg-white/75 border-white/80 hover:bg-white/95 hover:border-[#F2B5A0]'
                        }`}
                      >
                        <span
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                            isActive
                              ? 'bg-[#D75D36] border-[#D75D36] text-white'
                              : 'bg-[#FFF4F0] border-[#FBD8CC] text-[#D75D36] group-hover/card:bg-[#D75D36] group-hover/card:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-xs font-bold leading-tight truncate ${
                              isActive ? 'text-[#9A3412]' : 'text-slate-900'
                            }`}
                          >
                            {slide.label}
                          </p>
                          <p className="text-[11px] text-slate-600 mt-0.5 truncate">
                            {slide.meta}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom-Right Floating Frosted Context Pill (Desktop) */}
          <div className="hidden lg:flex absolute bottom-5 right-5 z-20 flex-col items-end gap-2.5">
            <div
              key={activeHero.caption}
              className="rounded-xl bg-slate-950/65 backdrop-blur-md border border-white/15 px-4 py-2.5 text-right text-white shadow-lg animate-subtle-fade max-w-xs"
            >
              <div className="flex items-center justify-end gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#F59E82]">
                  {activeHero.eyebrow}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#D75D36] text-[10px] font-semibold text-white whitespace-nowrap shrink-0">
                  {activeHero.badge}
                </span>
              </div>
              <p className="text-xs font-semibold text-white mt-1 leading-snug">
                {activeHero.caption}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setActiveHeroIdx(idx);
                    setHeroPaused(true);
                  }}
                  aria-label={`View ${s.label}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeHeroIdx ? 'w-8 bg-[#D75D36]' : 'w-2 bg-white/60 hover:bg-white'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* 2. Clean Floating White + Orange Operational Metrics Bar */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm px-6 py-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-0 lg:divide-x lg:divide-slate-200">
            {LAB_HIGHLIGHTS.map((item) => (
              <div
                key={item.label}
                className="lg:px-6 first:lg:pl-0 last:lg:pr-0"
              >
                <p className="text-lg sm:text-xl font-bold text-[#D75D36] tracking-tight">
                  {item.value}
                </p>
                <p className="text-xs font-semibold text-slate-900 mt-0.5">{item.label}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{item.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Interactive 4-Stage Sample Lifecycle Explorer */}
      <section id="workflow" className="bg-[#F8FAFC] py-10 sm:py-14 border-b border-slate-200">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D75D36]">
                Interactive Process Explorer
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
                End-to-End Digital Sample Lifecycle
              </h2>
              <div className="accent-rule mt-2.5" />
            </div>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md">
              Hover or click any stage to trace how Procedure R-01 runs digitally from sample receipt to certified CRC release.
            </p>
          </div>

          {/* Interactive 4-Stage Cards + Progress Line */}
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {LIFECYCLE_STAGES.map((stage, idx) => {
                const Icon = stage.icon;
                const isActive = idx === activeStageIndex;
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveStageIndex(idx)}
                    onMouseEnter={() => setActiveStageIndex(idx)}
                    className={`group text-left rounded-xl border p-5 transition-all duration-200 flex flex-col justify-between gap-3 ${
                      isActive
                        ? 'bg-[#FFF5F0] border-[#D75D36] shadow-md -translate-y-0.5'
                        : 'bg-white border-slate-200 hover:border-[#F2B5A0] hover:bg-[#FFF9F6] hover:-translate-y-0.5 hover:shadow-sm'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors ${
                            isActive
                              ? 'bg-[#D75D36] border-[#D75D36] text-white'
                              : 'bg-[#FFF4F0] border-[#FBD8CC] text-[#D75D36] group-hover:bg-[#D75D36] group-hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                        </span>
                        <span
                          className={`text-[11px] font-bold tracking-wider ${
                            isActive ? 'text-[#B84522]' : 'text-slate-400 group-hover:text-[#D75D36]'
                          }`}
                        >
                          STAGE {stage.step}
                        </span>
                      </div>

                      <div>
                        <p
                          className={`text-sm font-bold transition-colors ${
                            isActive ? 'text-[#9A3412]' : 'text-slate-900'
                          }`}
                        >
                          {stage.shortTitle}
                        </p>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                          {stage.cardSummary}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`pt-2.5 border-t flex items-center justify-between text-[11px] font-semibold ${
                        isActive ? 'border-[#F6C8B8]' : 'border-slate-100'
                      }`}
                    >
                      <span className={isActive ? 'text-[#B84522]' : 'text-slate-400 group-hover:text-[#D75D36]'}>
                        {isActive ? 'Active Stage' : 'Explore Stage'}
                      </span>
                      <ArrowUpRight
                        className={`w-3.5 h-3.5 transition-transform ${
                          isActive
                            ? 'text-[#D75D36] translate-x-0.5 -translate-y-0.5'
                            : 'text-slate-300 group-hover:text-[#D75D36] group-hover:translate-x-0.5 group-hover:-translate-y-0.5'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#D75D36] rounded-full transition-all duration-300 ease-out"
                style={{ width: `${stageProgressPct}%` }}
              />
            </div>
          </div>

          {/* Interactive Stage Detail Panel */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
              <div className="lg:col-span-5 relative min-h-[240px] sm:min-h-[290px] bg-slate-900 overflow-hidden group">
                <img
                  key={activeStage.image}
                  src={activeStage.image}
                  alt={activeStage.imageAlt}
                  className={`w-full h-full object-cover ${activeStage.imagePosition || 'object-center'} animate-subtle-fade group-hover:scale-105 transition-transform duration-500 ease-out`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent" />
                <div className="absolute top-3.5 left-3.5">
                  <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#D75D36] text-white text-[11px] font-semibold shadow-sm">
                    Stage {activeStage.step} of 04
                  </span>
                </div>
                <div className="absolute bottom-3.5 left-4 right-4 text-white">
                  <p className="text-[11px] font-medium text-[#F59E82]">Refractory Testing Facility</p>
                  <p className="text-xs sm:text-sm font-semibold text-white mt-0.5">
                    {activeStage.imageCaption}
                  </p>
                </div>
              </div>

              <div
                key={activeStage.id}
                className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-5 animate-subtle-fade"
              >
                <div className="space-y-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D75D36]">
                    {activeStage.shortTitle}
                  </span>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                    {activeStage.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{activeStage.subtitle}</p>

                  <ul className="pt-1.5 space-y-2.5">
                    {activeStage.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-[#D75D36] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5">
                    {activeStage.tags.map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-0.5 rounded-full bg-[#FFF4F0] border border-[#FBD8CC] text-[11px] font-semibold text-[#B84522]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setActiveStageIndex(
                          (prev) => (prev - 1 + LIFECYCLE_STAGES.length) % LIFECYCLE_STAGES.length
                        )
                      }
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:border-[#D75D36] hover:text-[#D75D36] transition-colors"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveStageIndex((prev) => (prev + 1) % LIFECYCLE_STAGES.length)
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#D75D36] hover:bg-[#BE4D29] text-xs font-semibold text-white transition-colors shadow-sm"
                    >
                      Next Stage
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Interactive Key Capabilities & Balanced Facility Preview */}
      <section id="capabilities" className="bg-white py-12 sm:py-16">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#D75D36]">
                Key Platform Capabilities
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mt-0.5">
                Engineered for Audit-Ready Laboratory Operations
              </h2>
              <div className="accent-rule mt-2.5" />
            </div>
            <p className="text-xs sm:text-sm text-slate-500 max-w-md">
              Hover or select any capability to preview how each module streamlines laboratory workflows.
            </p>
          </div>

          {/* Geometrically Balanced Two-Column Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-8 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-2.5">
              {PLATFORM_CAPABILITIES.map((cap, idx) => {
                const Icon = cap.icon;
                const isSelected = idx === activeCapIndex;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => setActiveCapIndex(idx)}
                    onMouseEnter={() => setActiveCapIndex(idx)}
                    className={`w-full flex-1 text-left px-4 py-3.5 rounded-xl border transition-all duration-200 flex items-center gap-3.5 ${
                      isSelected
                        ? 'bg-[#FFF5F0] border-[#D75D36] shadow-sm'
                        : 'bg-white border-slate-200 hover:border-[#F2B5A0] hover:bg-[#FFF9F6]'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        isSelected
                          ? 'bg-[#D75D36] border-[#D75D36] text-white'
                          : 'bg-[#FFF4F0] border-[#FBD8CC] text-[#D75D36]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3
                          className={`text-sm font-semibold transition-colors ${
                            isSelected ? 'text-[#9A3412]' : 'text-slate-900'
                          }`}
                        >
                          {cap.title}
                        </h3>
                        <ArrowUpRight
                          className={`w-4 h-4 shrink-0 transition-transform ${
                            isSelected ? 'text-[#D75D36] translate-x-0.5 -translate-y-0.5' : 'text-slate-300'
                          }`}
                        />
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {cap.shortDesc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-6 flex">
              <div className="w-full rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden flex flex-col">
                <div className="relative aspect-[16/9] bg-slate-900 overflow-hidden shrink-0">
                  <img
                    key={activeCap.image}
                    src={activeCap.image}
                    alt={activeCap.imageAlt}
                    className={`w-full h-full object-cover ${activeCap.imagePosition || 'object-center'} animate-subtle-fade`}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
                  <div className="absolute bottom-3.5 left-4 right-4 flex items-end justify-between gap-4 text-white">
                    <div>
                      <p className="text-[11px] font-medium text-[#F59E82]">{activeCap.metricLabel}</p>
                      <p className="text-base font-bold text-white">{activeCap.metricValue}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#D75D36] text-[11px] font-semibold text-white shadow-sm">
                      {activeCap.imageLabel}
                    </span>
                  </div>
                </div>

                <div
                  key={activeCap.id}
                  className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4 animate-subtle-fade"
                >
                  <div className="space-y-2">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                      {activeCap.title}
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{activeCap.detail}</p>
                  </div>

                  <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-[#D75D36]" />
                      Role-Based Access Control
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#D75D36]" />
                      ISO/IEC 17025 Audit Logging
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
