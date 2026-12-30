"use client";

import { useParams } from "next/navigation";
import { ManagementShell, type ManagementSection } from "../../../components/management-shell";
import { ManagementWorkspace } from "../../../components/management-workspace";

const sections: ManagementSection[] = ["students", "faculty", "courses", "marks", "lessons", "assignments", "examinations"];

export default function ManagementPage() {
  const params = useParams<{ section?: string[] }>();
  const requestedSection = params.section?.[0] ?? "students";
  const section = sections.find(item => item === requestedSection);
  return <ManagementShell section={section ?? ""}>
    {section && <ManagementWorkspace section={section}/>}
  </ManagementShell>;
}
