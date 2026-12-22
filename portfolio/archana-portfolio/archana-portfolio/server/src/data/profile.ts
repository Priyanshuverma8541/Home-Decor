// Single source of truth: verified resume facts only. Edit here, then `npm run seed`.
export const profile = {
  name: "Archana Singh",
  headline: "Construction Engineer · Quantity Surveyor · BIM Modeller",
  summary: "Civil engineer with hands-on experience in project management, quantity surveying, site execution and Autodesk Revit BIM modelling across real estate, township infrastructure and industrial EPC work. Seeking a Construction Engineer, Planning Engineer or Quantity Surveyor role.",
  targetRoles: ["Construction Engineer", "Planning Engineer", "Quantity Surveyor"],
  location: "Kolkata, West Bengal, India",
  photoUrl: "", // Cloudinary public id or URL, only once Archana approves a photo
  resumeUrl: "", // URL of the approved resume PDF
  contact: { email: "archusingh1244@gmail.com", linkedin: "https://linkedin.com/in/archana-singh-40a2b7270", phone: "" },
  publish: { email: false, linkedin: false, phone: false }, // flip after Archana approves
};
export const education = [
  { degree: "B.Tech, Civil Engineering", institution: "Haldia Institute of Technology", location: "West Bengal", start: 2023, end: 2026, score: "79.36%", showScore: false },
  { degree: "Diploma, Civil Engineering", institution: "Iswar Chandra Vidyasagar Polytechnic, Jhargram", location: "West Bengal", start: 2020, end: 2023, score: "80.10%", showScore: false },
];
export const experience = [
  { order: 1, kind: "job", role: "Graduate Engineer Trainee, Project Management", company: "McNally Bharat Engineering Company Limited", location: "Kolkata", start: "Feb 2026", end: "Present", bullets: [
    "Monitor daily site progress and coordinate with cross-functional teams on EPC and industrial infrastructure projects.",
    "Prepare quantity estimates for cement, brickwork, plaster and reinforcement from structural and architectural drawings.",
    "Maintain Excel-based progress reports for senior management across active site packages.",
    "Track contract-wise payments (paid and pending) for vendors and subcontractors.",
    "Follow up on site documents and coordinate with procurement and planning for Purchase Order processing.",
    "Track pending drawings, site instructions, approvals and quality clearances.",
    "Prepare Bar Bending Schedules and material quantity sheets to reduce wastage."] },
  { order: 2, kind: "internship", role: "Revit BIM Intern", company: "Trisita Engineering LLP", location: "Kolkata", start: "Jul 2025", end: "Aug 2025", bullets: [
    "Completed 90 hours of Autodesk Revit training covering architectural and structural workflows.",
    "Converted 2D architectural and structural drawings into coordinated 3D BIM models.",
    "Built 3D architectural models, custom Revit families and rendered views for residential and commercial layouts."] },
  { order: 3, kind: "internship", role: "Civil Engineering Intern", company: "Indian Oil Corporation Limited (IOCL), Haldia Refinery", location: "Haldia", start: "Jun 2025", end: "Jul 2025", bullets: [
    "Gained exposure to HSE protocols, workflow management and quality control on an active industrial site.",
    "Assisted in supervising concreting: mix placement, curing, slump tests and quality inspections."] },
  { order: 4, kind: "leadership", role: "Class Representative & Placement Coordinator", company: "Civil Engineering Dept., Haldia Institute of Technology", location: "Haldia", start: "2023", end: "2026", bullets: [
    "Liaison between faculty, administration and students for academic planning, events and placements."] },
];
export const skills = [
  { name: "Bar Bending Schedule", category: "Quantity Surveying", kind: "domain", buildingPart: "rebar", detail: "BBS and reinforcement estimation from structural drawings." },
  { name: "BOQ & Material Take-Off", category: "Quantity Surveying", kind: "domain", buildingPart: "slab", detail: "BOQ preparation and MTO for concrete, steel, brickwork and plaster." },
  { name: "Contract & Vendor Billing", category: "Commercial", kind: "domain", buildingPart: "core", detail: "Contract payment tracking, PO processing and subcontractor coordination." },
  { name: "Site Execution & Progress Monitoring", category: "Project Management", kind: "domain", buildingPart: "column", detail: "Daily progress monitoring and cross-functional coordination." },
  { name: "QA/QC & HSE", category: "Quality", kind: "domain", buildingPart: "cube", detail: "Concreting supervision, slump tests, curing checks and safety compliance." },
  { name: "Autodesk Revit", category: "BIM", kind: "software", buildingPart: "wire", detail: "Architecture and structure modelling, families, clash detection." },
  { name: "AutoCAD", category: "Drafting", kind: "software", buildingPart: "wire", detail: "2D/3D drafting and construction drawing interpretation." },
  { name: "Advanced MS Excel", category: "Reporting", kind: "software", buildingPart: "slab", detail: "Estimation, reporting and data tracking." },
];
// Resume lists no named projects. These are role-based case studies, flagged illustrative until real assets are supplied.
export const projects = [
  { order: 1, slug: "epc-quantity-and-bbs", title: "Quantity & BBS workflow, EPC industrial facilities", discipline: "Quantity Surveying", tools: ["Excel", "AutoCAD drawings"], description: "Quantity estimates and bar bending schedules for heavy structural facilities at McNally Bharat.", responsibilities: ["Estimate cement, brickwork, plaster and reinforcement", "Prepare BBS and material quantity sheets"], outcomes: [], illustrative: true },
  { order: 2, slug: "revit-residential-commercial", title: "Revit models, residential & commercial layouts", discipline: "BIM", tools: ["Autodesk Revit", "AutoCAD"], description: "2D-to-3D conversion with custom families and rendered views during the Trisita internship.", responsibilities: ["Model architecture and structure", "Create custom families", "Produce rendered views"], outcomes: [], illustrative: true },
  { order: 3, slug: "iocl-concreting-qc", title: "Concreting quality control, IOCL Haldia", discipline: "Site Execution / QA-QC", tools: [], description: "Assisted supervision of concrete placement, curing and slump testing on an active refinery site.", responsibilities: ["Assist concreting supervision", "Slump tests and inspections", "Follow HSE protocols"], outcomes: [], illustrative: true },
];
