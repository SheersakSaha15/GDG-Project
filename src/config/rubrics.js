/**
 * Shared rubric document keys and display labels.
 * Defined in one place so RubricsPage, scores service, and ScoringPanel always agree.
 */
export const RUBRIC_KEYS = {
  TEAM_LEAD: "team_lead",
  CO_LEAD: "co_lead",
  TEAM_MEMBER: "team_member",
};

export const RUBRIC_LABELS = {
  [RUBRIC_KEYS.TEAM_LEAD]: "Team Lead",
  [RUBRIC_KEYS.CO_LEAD]: "Co-Lead",
  [RUBRIC_KEYS.TEAM_MEMBER]: "Team Member",
};
