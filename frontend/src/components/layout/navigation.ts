import { Beaker, HelpCircle, Lightbulb, LayoutGrid, Settings, Sparkles, Users, type LucideIcon } from "lucide-react";

export interface NavEntry {
  to: string;
  label: string;
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

export const mainNav: NavEntry[] = [
  { to: "/workspace", label: "Workspace", icon: LayoutGrid, title: "Workspace", subtitle: "Product concepts, research coverage and next actions." },
  { to: "/ideas", label: "Product ideas", icon: Lightbulb, title: "Product ideas", subtitle: "Create and manage alternative-protein product ideas." },
  { to: "/studio", label: "Product studio", icon: Beaker, title: "Product studio", subtitle: "Configure and compare up to three concepts." },
  { to: "/insights", label: "AI insights", icon: Sparkles, title: "AI insights", subtitle: "Estimated choice shares and what drives them." },
  { to: "/research", label: "Consumer research", icon: Users, title: "Consumer research", subtitle: "Import survey responses and check data quality." },
];

export const otherNav: NavEntry[] = [
  { to: "/settings", label: "Settings", icon: Settings, title: "Settings", subtitle: "Workspace preferences." },
  { to: "/help", label: "Help", icon: HelpCircle, title: "Help", subtitle: "How ProteinIQ works and its limits." },
];
