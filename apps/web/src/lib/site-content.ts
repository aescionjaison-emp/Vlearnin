import {
  BRAND,
  OFFICIAL_CATEGORIES,
  OFFICIAL_COMBOS,
  OFFICIAL_COURSES,
  OfficialCategorySeed,
  OfficialComboSeed,
  OfficialCourseSeed,
} from "@vlearnin/shared";
import { doc, getDoc, getFirestore, setDoc } from "firebase/firestore";
import { firebaseApp } from "./firebase";
import { CATEGORY_IMAGE_MAP, COMBO_IMAGE_MAP, COURSE_IMAGE_MAP } from "./api";

export interface HeroBannerContent {
  id: string;
  theme: "jain-blue" | "light-split" | "deep-navy" | "studio-light";
  badge: string;
  headlineWhite: string;
  headlineAccent: string;
  description: string;
  features?: string[];
  image: string;
  video?: string;
  imageAlt: string;
  primaryCta: { label: string; href: string };
  secondaryCta?:
    | { label: string; action: "demo" | "brochure" }
    | { label: string; href: string };
}

export interface CustomSectionContent {
  id: string;
  eyebrow: string;
  heading: string;
  description: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  video?: string;
  theme: "light" | "blue";
}

export interface VisualBlock {
  id: string;
  type: string;
  content: Record<string, any>;
  style: Record<string, string>;
  animation?: string;
  hiddenOn?: string[];
}

export interface GlobalStylesConfig {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  backgroundColor: string;
  headingFont: string;
  bodyFont: string;
  borderRadius: string;
  sectionPadding: string;
}

export interface SiteContent {
  brand: {
    name: string;
    legalName: string;
    tagline: string;
    email: string;
    phoneDisplay: string;
    phoneHref: string;
    whatsappNumber: string;
    address: string;
    shortLocation: string;
    weekdaysTiming: string;
    sundayTiming: string;
    placementDisclaimer: string;
  };
  header: {
    topLocationLabel: string;
    verifyLabel: string;
    partnershipsLabel: string;
    hireLabel: string;
    ctaLabel: string;
    navLinks: { label: string; href: string; hasMega?: boolean }[];
  };
  heroBanners: HeroBannerContent[];
  quickAccess: {
    items: { label: string; href: string }[];
    demoLabel: string;
  };
  brandIntro: {
    eyebrow: string;
    heading: string;
    subTagline: string;
    description: string;
    image: string;
    imageAlt: string;
    ctaLabel: string;
    secondaryLinkLabel: string;
    pillars: { step: string; title: string; desc: string }[];
    highlights: { value: number; padZero: boolean; label: string; sub: string }[];
  };
  domainsSection: {
    eyebrow: string;
    heading: string;
    description: string;
  };
  discoverySection: {
    eyebrow: string;
    heading: string;
    exploreAllLabel: string;
  };
  combosSection: {
    eyebrow: string;
    heading: string;
    description: string;
    exploreAllLabel: string;
  };
  advantagesSection: {
    eyebrow: string;
    heading: string;
    image: string;
    imageAlt: string;
    items: { num: string; title: string; description: string }[];
  };
  placementSection: {
    eyebrow: string;
    heading: string;
    ctaLabel: string;
    stages: { step: string; title: string; desc: string }[];
  };
  academicSection: {
    eyebrow: string;
    heading: string;
    description: string;
    bullets: string[];
    primaryCtaLabel: string;
    secondaryCtaLabel: string;
    image: string;
    imageAlt: string;
  };
  campusSection: {
    eyebrow: string;
    heading: string;
    description: string;
    visitLabel: string;
    demoLabel: string;
    gallery: { src: string; video?: string; title: string; alt: string }[];
  };
  finalCtaSection: {
    heading: string;
    description: string;
    demoLabel: string;
    contactLabel: string;
  };
  footer: {
    description: string;
    demoButtonLabel: string;
    programmesHeading: string;
    quickLinksHeading: string;
    contactHeading: string;
    copyrightSuffix: string;
  };
  categories: OfficialCategorySeed[];
  courses: OfficialCourseSeed[];
  combos: OfficialComboSeed[];
  customSections: CustomSectionContent[];
  globalStyles?: GlobalStylesConfig;
  elementStyles?: Record<string, Record<string, string>>;
  elementOverrides?: Record<
    string,
    {
      text?: string;
      href?: string;
      src?: string;
      alt?: string;
      style?: Record<string, string>;
      hidden?: boolean;
    }
  >;
  customBlocks?: Record<string, VisualBlock[]>;
  hiddenPaths?: string[];
}

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brand: {
    name: BRAND.name,
    legalName: BRAND.legalName,
    tagline: BRAND.tagline,
    email: BRAND.email,
    phoneDisplay: BRAND.phoneDisplay,
    phoneHref: BRAND.phoneHref,
    whatsappNumber: BRAND.whatsappNumber,
    address: BRAND.address,
    shortLocation: BRAND.shortLocation,
    weekdaysTiming: BRAND.timings.weekdays,
    sundayTiming: BRAND.timings.sunday,
    placementDisclaimer: BRAND.placementDisclaimer,
  },
  header: {
    topLocationLabel: BRAND.shortLocation,
    verifyLabel: "Verify Certificate",
    partnershipsLabel: "College Partnerships",
    hireLabel: "Hire From VLearnin",
    ctaLabel: "Book Free Demo",
    navLinks: [
      { label: "About Us", href: "/about" },
      { label: "Programmes", href: "/courses", hasMega: true },
      { label: "Career Combos", href: "/career-combos" },
      { label: "Placement Assistance", href: "/placement-assistance" },
      { label: "Academic Partnerships", href: "/academic-partnerships" },
      { label: "Contact", href: "/contact" },
    ],
  },
  heroBanners: [
    {
      id: "brand-campaign",
      theme: "jain-blue",
      badge: "THE V-WAY TO LEARN, BUILD & LEAD.",
      headlineWhite: "Future-Ready Skills Through",
      headlineAccent: "Practical Education",
      description:
        "30-hour hands-on certifications in AI, Business Intelligence, Corporate Finance, and Digital Media.",
      image: "/images/hero-1.jpg",
      imageAlt: "Confident Indian learners in an instructor-led practical training session at VLearnin",
      primaryCta: { label: "Explore Programmes", href: "/courses" },
      secondaryCta: { label: "Book Free Demo", action: "demo" },
    },
    {
      id: "ai-bi",
      theme: "light-split",
      badge: "AI & BUSINESS INTELLIGENCE",
      headlineWhite: "Learn AI. Master Data.",
      headlineAccent: "Lead Business.",
      description:
        "Practical 30-hour training in AI automation, Power Query, DAX modeling, and Power BI dashboards.",
      features: [
        "AI Tools for Commerce & Business",
        "Data Visualization Using Power BI",
      ],
      image: "/images/hero-2.jpg",
      imageAlt: "Students analyzing business intelligence dashboards and AI tools in a bright computer lab",
      primaryCta: { label: "Explore AI & Analytics", href: "/courses?category=ai-business-intelligence" },
      secondaryCta: { label: "Book Free Demo", action: "demo" },
    },
    {
      id: "corporate-finance",
      theme: "deep-navy",
      badge: "CORPORATE FINANCE & CAPITAL MARKETS",
      headlineWhite: "Build Financial",
      headlineAccent: "Expertise.",
      description:
        "Build 3-statement Excel forecasts, DCF valuations, M&A models, and pitchbooks on live cases.",
      features: ["Financial Modelling", "Investment Banking"],
      image: "/images/hero-3.jpg",
      imageAlt: "Corporate finance training classroom featuring financial models and mentor guidance",
      primaryCta: { label: "Explore Finance", href: "/courses?category=corporate-finance-capital-markets" },
      secondaryCta: { label: "View Career Combos", href: "/career-combos" },
    },
    {
      id: "digital-media",
      theme: "studio-light",
      badge: "DIGITAL MARKETING & CREATIVE MEDIA",
      headlineWhite: "Create. Connect.",
      headlineAccent: "Grow Digital.",
      description:
        "Run performance ad campaigns, build content systems, and edit high-retention Reels and YouTube videos.",
      features: [
        "Digital Marketing",
        "Social Media Marketing",
        "Video Editing & Reels Production",
      ],
      image: "/images/hero-4.jpg",
      imageAlt: "Modern creative media studio with video editing workstation and digital production",
      primaryCta: { label: "Explore Digital & Media", href: "/courses?category=digital-marketing-creative-media" },
      secondaryCta: { label: "Download Brochure", action: "brochure" },
    },
  ],
  quickAccess: {
    items: [
      { label: "Programmes", href: "/courses" },
      { label: "Career Combos", href: "/career-combos" },
      { label: "Placement Assistance", href: "/placement-assistance" },
      { label: "Academic Partnerships", href: "/academic-partnerships" },
      { label: "Verify Certificate", href: "/verify-certificate" },
    ],
    demoLabel: "Book Free Demo",
  },
  brandIntro: {
    eyebrow: "WELCOME TO VLearnin",
    heading: "Learn With Purpose. Build With Confidence. Lead With Skill.",
    subTagline: "The V-Way to Learn, Build & Lead.",
    description:
      "VLearnin turns classroom knowledge into workplace skill through 30-hour practical certifications and guided mentorship.",
    image: "/images/about-campus.jpg",
    imageAlt: "Practical instructor-led mentorship at VLearnin Academy",
    ctaLabel: "About VLearnin",
    secondaryLinkLabel: "Our Methodology",
    pillars: [
      {
        step: "01",
        title: "LEARN",
        desc: "Master core industry tools and concepts.",
      },
      {
        step: "02",
        title: "BUILD",
        desc: "Work on live projects and real business cases.",
      },
      {
        step: "03",
        title: "LEAD",
        desc: "Step into roles with confidence and a verified portfolio.",
      },
    ],
    highlights: [
      { value: 7, padZero: true, label: "Certifications", sub: "30-Hour Practical Tracks" },
      { value: 3, padZero: true, label: "Core Domains", sub: "AI/BI, Finance & Digital Media" },
      { value: 30, padZero: false, label: "Hours Per Track", sub: "5 Modules × 6 Hours" },
      { value: 4, padZero: true, label: "Career Combos", sub: "45–90 Hour Dual-Skill" },
    ],
  },
  domainsSection: {
    eyebrow: "LEARNING DOMAINS",
    heading: "Industry-Aligned Certification Programmes",
    description:
      "Hands-on tracks built around real tools, live datasets, and practical capstones.",
  },
  discoverySection: {
    eyebrow: "PROGRAMME DISCOVERY",
    heading: "Discover Programmes That Shape Your Future",
    exploreAllLabel: "Explore All Programmes",
  },
  combosSection: {
    eyebrow: "DUAL-SKILL TRACKS",
    heading: "Career Accelerator Combos",
    description:
      "Pair two certifications into a 45–90 hour career track with integrated capstones.",
    exploreAllLabel: "View All Career Combos",
  },
  advantagesSection: {
    eyebrow: "THE VLearnin ADVANTAGE",
    heading: "Why Learners Choose The V-Way",
    image: "/images/hero-1.jpg",
    imageAlt: "Small-batch practical mentorship at VLearnin",
    items: [
      {
        num: "01",
        title: "100% Practical Learning",
        description:
          "Live datasets, financial models, AI workflows, and evaluated capstone projects.",
      },
      {
        num: "02",
        title: "Small-Batch Mentorship",
        description:
          "Personal guidance, doubt clearing, and 1-on-1 portfolio reviews.",
      },
      {
        num: "03",
        title: "QR-Verified Credentials",
        description:
          "Certificates verifiable online by employers and universities.",
      },
      {
        num: "04",
        title: "Flexible Batches",
        description:
          "Weekday, evening, and weekend batches at Rajajinagar or on campus.",
      },
    ],
  },
  placementSection: {
    eyebrow: "PLACEMENT ASSISTANCE",
    heading: "From Classroom to Corporate",
    ctaLabel: "Explore Career Support",
    stages: [
      {
        step: "Step 01",
        title: "Capstone Portfolio",
        desc: "Graduate with real Power BI dashboards, valuation models, AI workflows, or campaigns.",
      },
      {
        step: "Step 02",
        title: "Resume & LinkedIn",
        desc: "ATS resume and LinkedIn optimization tailored to your target role.",
      },
      {
        step: "Step 03",
        title: "Mock Interviews",
        desc: "Technical and HR interview practice with mentor feedback.",
      },
      {
        step: "Step 04",
        title: "Hiring Network",
        desc: "Access curated internship and full-time openings from verified employers.",
      },
    ],
  },
  academicSection: {
    eyebrow: "COLLEGE COLLABORATIONS",
    heading: "Partnering with Colleges & Institutions",
    description:
      "We partner with colleges across Karnataka to deliver 30-hour value-added certifications for B.Com, BBA, BCA, and MBA students.",
    bullets: [
      "30-hour value-added certifications",
      "On-campus practical training",
      "Workshops & seminars",
      "Capstone assessments",
      "Curriculum-aligned delivery",
      "Career readiness portfolios",
    ],
    primaryCtaLabel: "Explore Academic Partnerships",
    secondaryCtaLabel: "Request Proposal",
    image: "/images/academic-partnership.jpg",
    imageAlt: "Illustrative college seminar and faculty workshop",
  },
  campusSection: {
    eyebrow: "LEARNING ENVIRONMENT",
    heading: "Experience Practical Learning at VLearnin",
    description: "Classrooms, analytics labs, creative studios, and mentor spaces.",
    visitLabel: "Visit Rajajinagar Center",
    demoLabel: "Book Free Demo",
    gallery: [
      {
        src: "/images/hero-1.jpg",
        title: "Instructor-Led Practical Sessions",
        alt: "Instructor guiding students during practical session",
      },
      {
        src: "/images/hero-2.jpg",
        title: "Computer-Based Analytics Labs",
        alt: "Students working on Power BI and AI dashboards",
      },
      {
        src: "/images/hero-3.jpg",
        title: "Financial Modelling Mentorship",
        alt: "Mentor reviewing financial models with learners",
      },
      {
        src: "/images/hero-4.jpg",
        title: "Creative Studio & Editing Workstations",
        alt: "Video editing and digital production studio",
      },
      {
        src: "/images/domain-creative.jpg",
        title: "Collaborative Capstone Development",
        alt: "Learners collaborating on campaign capstone project",
      },
    ],
  },
  finalCtaSection: {
    heading: "Your Next Career Chapter Begins Here.",
    description:
      "Explore practical certifications and find the right learning path for your goals.",
    demoLabel: "Book a Free Demo",
    contactLabel: "Talk to Our Team",
  },
  footer: {
    description:
      "Practical 30-hour certifications in AI, Business Intelligence, Corporate Finance, and Digital Media with placement assistance.",
    demoButtonLabel: "Book Free Demo Class",
    programmesHeading: "Programmes",
    quickLinksHeading: "Quick Links",
    contactHeading: "Contact Us",
    copyrightSuffix: "All rights reserved.",
  },
  categories: OFFICIAL_CATEGORIES.map((c) => ({
    ...c,
    image: CATEGORY_IMAGE_MAP[c.slug] || "/images/hero-1.jpg",
  })),
  courses: OFFICIAL_COURSES.map((c) => ({
    ...c,
    image: COURSE_IMAGE_MAP[c.slug] || "/images/hero-1.jpg",
  })),
  combos: OFFICIAL_COMBOS.map((c) => ({
    ...c,
    image: COMBO_IMAGE_MAP[c.slug] || "/images/hero-1.jpg",
  })),
  customSections: [],
  globalStyles: {
    primaryColor: "#10264A",
    secondaryColor: "#2463A6",
    accentColor: "#C49A59",
    backgroundColor: "#FAF9F6",
    headingFont: "Manrope",
    bodyFont: "DM Sans",
    borderRadius: "15px",
    sectionPadding: "64px",
  },
  elementStyles: {},
  elementOverrides: {},
  customBlocks: {},
  hiddenPaths: [],
};

const STORAGE_KEY = "vlearnin_site_content_v1";
export const SITE_DRAFT_KEY = "vlearnin_site_content_draft_v1";
export const SITE_VERSIONS_KEY = "vlearnin_site_versions_v1";
const FIRESTORE_COLLECTION = "site_content";
const FIRESTORE_DOC = "published";

export function mergeSiteContent(
  base: SiteContent,
  override?: Partial<SiteContent> | null,
): SiteContent {
  if (!override || typeof override !== "object") return base;
  return {
    ...base,
    ...override,
    brand: { ...base.brand, ...(override.brand || {}) },
    header: { ...base.header, ...(override.header || {}) },
    quickAccess: { ...base.quickAccess, ...(override.quickAccess || {}) },
    brandIntro: { ...base.brandIntro, ...(override.brandIntro || {}) },
    domainsSection: { ...base.domainsSection, ...(override.domainsSection || {}) },
    discoverySection: { ...base.discoverySection, ...(override.discoverySection || {}) },
    combosSection: { ...base.combosSection, ...(override.combosSection || {}) },
    advantagesSection: { ...base.advantagesSection, ...(override.advantagesSection || {}) },
    placementSection: { ...base.placementSection, ...(override.placementSection || {}) },
    academicSection: { ...base.academicSection, ...(override.academicSection || {}) },
    campusSection: { ...base.campusSection, ...(override.campusSection || {}) },
    finalCtaSection: { ...base.finalCtaSection, ...(override.finalCtaSection || {}) },
    footer: { ...base.footer, ...(override.footer || {}) },
    heroBanners: Array.isArray(override.heroBanners) ? override.heroBanners : base.heroBanners,
    categories: Array.isArray(override.categories) ? override.categories : base.categories,
    courses: Array.isArray(override.courses) ? override.courses : base.courses,
    combos: Array.isArray(override.combos) ? override.combos : base.combos,
    customSections: Array.isArray(override.customSections) ? override.customSections : base.customSections,
    globalStyles: { ...(base.globalStyles || {}), ...(override.globalStyles || {}) } as GlobalStylesConfig,
    elementStyles: { ...(base.elementStyles || {}), ...(override.elementStyles || {}) },
    elementOverrides: { ...(base.elementOverrides || {}), ...(override.elementOverrides || {}) },
    customBlocks: { ...(base.customBlocks || {}), ...(override.customBlocks || {}) },
    hiddenPaths: Array.isArray(override.hiddenPaths) ? override.hiddenPaths : (base.hiddenPaths || []),
  };
}

export function loadDraftSiteContent(): SiteContent {
  if (typeof window === "undefined") return DEFAULT_SITE_CONTENT;
  try {
    const raw = window.localStorage.getItem(SITE_DRAFT_KEY);
    if (!raw) return loadLocalSiteContent();
    return mergeSiteContent(DEFAULT_SITE_CONTENT, JSON.parse(raw));
  } catch {
    return loadLocalSiteContent();
  }
}

export function saveDraftSiteContent(content: SiteContent): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SITE_DRAFT_KEY, JSON.stringify(content));
    window.dispatchEvent(new CustomEvent("vlearnin:draft-updated"));
  } catch {
    // ignore
  }
}

export function saveLocalSiteContent(content: SiteContent): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(content));
    window.localStorage.setItem(SITE_DRAFT_KEY, JSON.stringify(content));
    window.dispatchEvent(new CustomEvent("vlearnin:content-updated"));
  } catch {
    // ignore
  }
}

export function loadSiteVersions(): Array<{ id: string; label: string; createdAt: string; content: SiteContent }> {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SITE_VERSIONS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function publishSiteContentWithVersion(
  content: SiteContent,
  label?: string,
): Promise<{ remoteSynced: boolean }> {
  saveDraftSiteContent(content);
  if (typeof window !== "undefined") {
    const prev = loadSiteVersions();
    const next = [
      {
        id: `ver-${Date.now()}`,
        label: label || `Published ${new Date().toLocaleTimeString()}`,
        createdAt: new Date().toISOString(),
        content,
      },
      ...prev,
    ].slice(0, 20);
    window.localStorage.setItem(SITE_VERSIONS_KEY, JSON.stringify(next));
  }
  return persistSiteContent(content);
}

export function loadLocalSiteContent(): SiteContent {
  if (typeof window === "undefined") return DEFAULT_SITE_CONTENT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_CONTENT;
    const parsed = JSON.parse(raw) as Partial<SiteContent>;
    return mergeSiteContent(DEFAULT_SITE_CONTENT, parsed);
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

export async function loadRemoteSiteContent(): Promise<SiteContent | null> {
  if (typeof window === "undefined") return null;
  try {
    const db = getFirestore(firebaseApp);
    const snap = await getDoc(doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC));
    if (!snap.exists()) return null;
    const data = snap.data() as Partial<SiteContent> & { updatedAt?: string };
    const localRaw = window.localStorage.getItem(STORAGE_KEY);
    if (localRaw) {
      const localParsed = JSON.parse(localRaw) as Partial<SiteContent> & { updatedAt?: string };
      if (
        localParsed.updatedAt &&
        (!data.updatedAt || new Date(localParsed.updatedAt).getTime() > new Date(data.updatedAt).getTime())
      ) {
        return mergeSiteContent(DEFAULT_SITE_CONTENT, localParsed);
      }
    }
    const merged = mergeSiteContent(DEFAULT_SITE_CONTENT, data);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    return merged;
  } catch {
    return null;
  }
}

export async function persistSiteContent(content: SiteContent): Promise<{ remoteSynced: boolean }> {
  const stamped = { ...content, updatedAt: new Date().toISOString() };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
    window.dispatchEvent(new CustomEvent("vlearnin:content-updated"));
  }
  try {
    const db = getFirestore(firebaseApp);
    await setDoc(doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC), stamped);
    return { remoteSynced: true };
  } catch {
    return { remoteSynced: false };
  }
}

export async function resetPersistedSiteContent(): Promise<SiteContent> {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent("vlearnin:content-updated"));
  }
  try {
    const db = getFirestore(firebaseApp);
    await setDoc(doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC), {
      ...DEFAULT_SITE_CONTENT,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // ignore if Firestore not initialized
  }
  return DEFAULT_SITE_CONTENT;
}

export function setValueByPath<T extends object>(obj: T, path: string, value: unknown): T {
  const parts = path.split(".");
  const clone = structuredClone(obj) as Record<string, any>;
  let curr: Record<string, any> = clone;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (curr[key] === undefined || curr[key] === null) {
      curr[key] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    }
    curr = curr[key];
  }
  curr[parts[parts.length - 1]] = value;
  return clone as T;
}

export function getValueByPath(obj: unknown, path: string): unknown {
  const parts = path.split(".");
  let curr: any = obj;
  for (const key of parts) {
    if (curr === undefined || curr === null) return undefined;
    curr = curr[key];
  }
  return curr;
}
