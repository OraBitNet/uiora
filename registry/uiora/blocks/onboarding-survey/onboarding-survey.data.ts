export type OnboardingSurveyIcon =
  | "code"
  | "pen"
  | "map"
  | "megaphone"
  | "user"
  | "users"
  | "building"
  | "landmark"
  | "folder"
  | "user-plus"
  | "upload"
  | "compass";

export interface OnboardingSurveyOption {
  value: string;
  label: string;
  description?: string;
  icon?: OnboardingSurveyIcon;
}

export interface OnboardingSurveyQuestion {
  id: string;
  title: string;
  description?: string;
  label?: string;
  options: OnboardingSurveyOption[];
}

export const onboardingSurveySampleQuestions: OnboardingSurveyQuestion[] = [
  {
    id: "role",
    title: "What's your role?",
    description: "We'll set up views and defaults for how you work.",
    label: "Role",
    options: [
      { value: "engineering", label: "Engineering", description: "Ship features and review code", icon: "code" },
      { value: "design", label: "Design", description: "Specs, reviews and handoff", icon: "pen" },
      { value: "product", label: "Product", description: "Roadmaps and planning", icon: "map" },
      { value: "marketing", label: "Marketing", description: "Launches and campaigns", icon: "megaphone" },
    ],
  },
  {
    id: "team",
    title: "How big is your team?",
    description: "We'll suggest the right plan and invite flow.",
    label: "Team size",
    options: [
      { value: "solo", label: "Just me", description: "A workspace of one", icon: "user" },
      { value: "small", label: "2–10 people", description: "A small team", icon: "users" },
      { value: "growing", label: "11–50 people", description: "A growing company", icon: "building" },
      { value: "large", label: "51+ people", description: "An established org", icon: "landmark" },
    ],
  },
  {
    id: "goal",
    title: "What do you want to do first?",
    description: "We'll put the right starting point in front of you.",
    label: "First action",
    options: [
      { value: "project", label: "Start a project", description: "Begin with a blank canvas", icon: "folder" },
      { value: "invite", label: "Invite teammates", description: "Bring your team along", icon: "user-plus" },
      { value: "import", label: "Import your work", description: "Move data from another tool", icon: "upload" },
      { value: "explore", label: "Look around first", description: "Explore at your own pace", icon: "compass" },
    ],
  },
];

export const onboardingSurveySampleAnswers: Record<string, string> = {
  role: "engineering",
  team: "small",
  goal: "project",
};

export const onboardingSurveyGenericSteps = [
  "Setting up your workspace",
  "Saving your preferences",
  "Preparing your first view",
];
