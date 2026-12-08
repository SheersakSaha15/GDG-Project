/**
 * Application form schema derived from GDGC VIT Bhopal Core Team & Lead Google Forms.
 * Keeps form fields, types, options, and applicability in one place for ApplyPage and review views.
 */

export const APPLICATION_TYPES = [
  {
    id: "team_member",
    label: "Team Member",
    description: "Core Team Member application across GDGC teams.",
  },
  {
    id: "lead_co_lead",
    label: "Team Lead & Co-Lead",
    description: "Leadership application for Team Lead or Team Co-Lead roles.",
  },
];

export const TEAM_OPTIONS = [
  "Web Development Team",
  "Cloud Computing Team",
  "Artificial Intelligence and Machine Learning Team",
  "Cyber Security Team",
  "Women Techmakers",
  "Event Management Team",
  "Social Media & PR Team",
  "Design & Content Team",
  "Videography & Photography Team",
];

export const APPLICATION_FIELDS = [
  {
    id: "fullName",
    label: "Full Name",
    type: "text",
    required: true,
    storage: "answers",
    appliesTo: ["team_member", "lead_co_lead"],
    placeholder: "Enter your full name",
  },
  {
    id: "registrationNumber",
    label: "Registration Number",
    type: "text",
    required: true,
    storage: "answers",
    appliesTo: ["team_member", "lead_co_lead"],
    placeholder: "e.g. 25BCE10267",
  },
  {
    id: "collegeEmail",
    label: "College Email ID",
    type: "email",
    required: true,
    storage: "answers",
    appliesTo: ["team_member", "lead_co_lead"],
    placeholder: "name.year@vitbhopal.ac.in",
  },
  {
    id: "currentYear",
    label: "Current Year",
    type: "radio",
    required: true,
    storage: "answers",
    appliesTo: ["team_member", "lead_co_lead"],
    options: [
      "1st Year (26 Batch)",
      "2nd Year (25 Batch)",
      "3rd Year (24 Batch)",
    ],
    optionsByType: {
      team_member: [
        "1st Year (26 Batch)",
        "2nd Year (25 Batch)",
        "3rd Year (24 Batch)",
      ],
      lead_co_lead: ["2nd Year (25 Batch)", "3rd Year (24 Batch)"],
    },
    allowOther: true,
  },
  {
    id: "linkedinUrl",
    label: "LinkedIn Profile Link",
    type: "url",
    required: true,
    storage: "links",
    appliesTo: ["team_member", "lead_co_lead"],
    placeholder: "https://www.linkedin.com/in/...",
  },
  {
    id: "isEcaMember",
    label: "Are you an ECA member of the GDGC Club?",
    type: "radio",
    required: true,
    storage: "answers",
    appliesTo: ["team_member", "lead_co_lead"],
    options: ["Yes", "No"],
  },
  {
    id: "team",
    label: "Team You Are Applying For",
    type: "select",
    required: true,
    storage: "position",
    appliesTo: ["team_member", "lead_co_lead"],
    options: TEAM_OPTIONS,
  },
  {
    id: "leadPosition",
    label: "Position You Are Applying For",
    type: "radio",
    required: true,
    storage: "answers",
    appliesTo: ["lead_co_lead"],
    options: ["Team Lead", "Team Co-Lead"],
  },
  {
    id: "suitability",
    label: "Why do you think you are suitable for this role?",
    type: "textarea",
    required: true,
    storage: "answers",
    appliesTo: ["team_member", "lead_co_lead"],
  },
  {
    id: "previousExperience",
    label: "Previous Experience",
    type: "textarea",
    required: true,
    storage: "answers",
    appliesTo: ["team_member", "lead_co_lead"],
  },
  {
    id: "contribution",
    label: "What do you hope to contribute to the team in this role?",
    type: "textarea",
    required: true,
    storage: "answers",
    appliesTo: ["team_member", "lead_co_lead"],
  },
  {
    id: "delegation",
    label:
      "How would you delegate work among team members? What factors would you consider?",
    type: "textarea",
    required: true,
    storage: "answers",
    appliesTo: ["lead_co_lead"],
  },
  {
    id: "resumeUrl",
    label: "Resume Drive Link",
    helperText: "Make sure the access is public.",
    type: "url",
    required: true,
    storage: "links",
    appliesTo: ["team_member", "lead_co_lead"],
    placeholder: "https://drive.google.com/...",
  },
  {
    id: "githubUrl",
    label: "GitHub Link",
    type: "url",
    required: true,
    storage: "links",
    appliesTo: ["team_member", "lead_co_lead"],
    placeholder: "https://github.com/...",
  },
  {
    id: "portfolioUrl",
    label: "Portfolio Link",
    helperText: "Optional",
    type: "url",
    required: false,
    storage: "links",
    appliesTo: ["team_member", "lead_co_lead"],
    placeholder: "https://...",
  },
];

/**
 * Returns the ordered fields applicable to a given application type,
 * with any type-specific option lists resolved.
 *
 * @param {"team_member" | "lead_co_lead"} applicationType
 */
export function getFieldsForApplicationType(applicationType) {
  return APPLICATION_FIELDS.filter((field) =>
    field.appliesTo.includes(applicationType)
  ).map((field) => ({
    ...field,
    options: field.optionsByType?.[applicationType] ?? field.options,
  }));
}

/**
 * Infers the application type key (`team_member` or `lead_co_lead`) from a stored application.
 */
export function inferApplicationType(app) {
  if (app?.applicationType) return app.applicationType;
  if (app?.id?.endsWith("_lead_co_lead")) return "lead_co_lead";
  return "team_member";
}

/**
 * Returns the applicant's role position label (`Team Member`, `Team Lead`, or `Team Co-Lead`).
 */
export function getApplicantPositionLabel(app) {
  if (app?.answers?.leadPosition) return app.answers.leadPosition;
  const type = inferApplicationType(app);
  if (type === "team_member") return "Team Member";
  if (type === "lead_co_lead") return "Team Lead / Co-Lead";
  return "—";
}
