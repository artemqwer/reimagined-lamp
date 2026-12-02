import type { ReactNode } from "react";

export default function WorkspaceHeading({
  title,
  description,
  actions,
  scope = "Workspace",
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  scope?: string;
}) {
  return (
    <header className="workspace-page-heading">
      <div className="min-w-0">
        <p className="workspace-overline">{scope}</p>
        <h1 className="workspace-title">{title}</h1>
        {description && <p className="workspace-page-description">{description}</p>}
      </div>
      {actions && <div className="workspace-page-actions">{actions}</div>}
    </header>
  );
}
