import type { VisualBlock } from "./site-content";

export interface EditorPageEntry {
  route: string;
  label: string;
  group: "Public Website" | "Student Portal" | "Authentication";
}

export const EDITOR_PAGES_REGISTRY: EditorPageEntry[] = [
  { route: "/", label: "Homepage", group: "Public Website" },
  { route: "/about/", label: "About Us", group: "Public Website" },
  { route: "/courses/", label: "Courses Catalogue", group: "Public Website" },
  { route: "/courses/ai-tools-for-commerce-business/", label: "Course Detail Page", group: "Public Website" },
  { route: "/career-combos/", label: "Career Programmes", group: "Public Website" },
  { route: "/placement-assistance/", label: "Placement Assistance", group: "Public Website" },
  { route: "/academic-partnerships/", label: "Academic Partnerships", group: "Public Website" },
  { route: "/hire-from-vlearnin/", label: "Hire From VLearnin", group: "Public Website" },
  { route: "/contact/", label: "Contact Page", group: "Public Website" },
  { route: "/verify-certificate/sample/", label: "Certificate Verification", group: "Public Website" },
  { route: "/student/login/", label: "Student Login", group: "Authentication" },
  { route: "/student/register/", label: "Student Registration", group: "Authentication" },
  { route: "/student/forgot-password/", label: "Forgot Password", group: "Authentication" },
  { route: "/admin/login/", label: "Admin Login", group: "Authentication" },
  { route: "/student/dashboard/", label: "Student Dashboard", group: "Student Portal" },
  { route: "/student/courses/", label: "Student My Courses", group: "Student Portal" },
  { route: "/student/enquiries/", label: "Student Enquiries", group: "Student Portal" },
  { route: "/student/enrolments/", label: "Student Enrolments", group: "Student Portal" },
  { route: "/student/profile/", label: "Student Profile", group: "Student Portal" },
  { route: "/student/certificates/", label: "Student Certificates", group: "Student Portal" },
];

export const COMPONENT_LIBRARY: Array<{
  type: string;
  label: string;
  category: "Basic" | "Media" | "Marketing" | "Layout";
  defaultBlock: () => VisualBlock;
}> = [
  {
    type: "heading",
    label: "Heading",
    category: "Basic",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "heading",
      content: { text: "New Section Heading", tag: "h2" },
      style: { color: "#10264A", fontSize: "32px", fontWeight: "700", textAlign: "left", padding: "16px 0" },
      animation: "fade-in",
    }),
  },
  {
    type: "text",
    label: "Paragraph Text",
    category: "Basic",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "text",
      content: { text: "Add compelling educational details, mentor highlights, or programme benefits here." },
      style: { color: "#526477", fontSize: "16px", lineHeight: "1.6", padding: "8px 0" },
      animation: "fade-in",
    }),
  },
  {
    type: "button",
    label: "Button CTA",
    category: "Basic",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "button",
      content: { label: "Explore Programmes", href: "/courses/" },
      style: { backgroundColor: "#17324D", color: "#FFFFFF", borderRadius: "10px", padding: "12px 24px", fontSize: "14px", fontWeight: "600" },
      animation: "slide-up",
    }),
  },
  {
    type: "image",
    label: "Image Block",
    category: "Media",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "image",
      content: { src: "/images/hero-1.jpg", alt: "VLearnin Campus" },
      style: { borderRadius: "16px", width: "100%", height: "320px", objectFit: "cover" },
      animation: "scale",
    }),
  },
  {
    type: "video",
    label: "Video Player",
    category: "Media",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "video",
      content: { src: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4" },
      style: { borderRadius: "16px", width: "100%" },
      animation: "fade-in",
    }),
  },
  {
    type: "hero",
    label: "Hero Banner",
    category: "Marketing",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "hero",
      content: {
        badge: "VLEARNIN ACADEMY",
        heading: "Build Industry-Ready Skills in Bengaluru",
        description: "Practical, mentor-led certification tracks designed for measurable career growth.",
        ctaLabel: "Enroll Now",
        ctaHref: "/courses/",
      },
      style: { backgroundColor: "#10264A", color: "#FFFFFF", borderRadius: "18px", padding: "48px 36px" },
      animation: "slide-up",
    }),
  },
  {
    type: "discount-banner",
    label: "Discount Banner",
    category: "Marketing",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "discount-banner",
      content: { code: "VLEARNIN20", title: "Limited-Time 20% Scholarship Offer", ctaLabel: "Apply Offer", ctaHref: "/courses/" },
      style: { backgroundColor: "#C49A59", color: "#10264A", borderRadius: "14px", padding: "20px 28px" },
      animation: "slide-down",
    }),
  },
  {
    type: "feature-card",
    label: "Feature / Content Card",
    category: "Marketing",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "feature-card",
      content: {
        title: "Mentor-Guided Capstone Projects",
        description: "Work on live business datasets and build a verified portfolio.",
        image: "/images/course-ai-commerce.jpg",
        ctaLabel: "Learn More",
        ctaHref: "/courses/",
      },
      style: { backgroundColor: "#FFFFFF", color: "#10264A", borderRadius: "16px", padding: "24px", border: "1px solid #E1E6EC" },
      animation: "fade-in",
    }),
  },
  {
    type: "testimonial",
    label: "Testimonial Card",
    category: "Marketing",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "testimonial",
      content: {
        quote: "VLearnin's practical Power BI & AI labs helped me transition directly into a Business Analyst role.",
        author: "Aarav Sharma",
        role: "Business Analyst · Bengaluru",
      },
      style: { backgroundColor: "#FAF9F6", color: "#10264A", borderRadius: "16px", padding: "24px", border: "1px solid #E1E6EC" },
      animation: "fade-in",
    }),
  },
  {
    type: "stats",
    label: "Statistics Row",
    category: "Marketing",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "stats",
      content: {
        items: [
          { value: "94%", label: "Capstone Completion" },
          { value: "120+", label: "Hiring Partners" },
          { value: "4.9/5", label: "Student Rating" },
        ],
      },
      style: { backgroundColor: "#F1F6FB", color: "#10264A", borderRadius: "16px", padding: "28px" },
      animation: "slide-up",
    }),
  },
  {
    type: "faq",
    label: "FAQ Accordion",
    category: "Marketing",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "faq",
      content: {
        question: "How do I receive my verified VLearnin certificate?",
        answer: "Complete all video lessons and pass the readiness assessment to generate your QR-verified certificate immediately.",
      },
      style: { backgroundColor: "#FFFFFF", color: "#10264A", borderRadius: "12px", padding: "20px", border: "1px solid #E1E6EC" },
    }),
  },
  {
    type: "divider",
    label: "Divider",
    category: "Layout",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "divider",
      content: {},
      style: { borderTop: "1px solid #E1E6EC", margin: "24px 0" },
    }),
  },
  {
    type: "spacer",
    label: "Spacer",
    category: "Layout",
    defaultBlock: () => ({
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: "spacer",
      content: { height: "48px" },
      style: { height: "48px" },
    }),
  },
];
