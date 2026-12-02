export function manageHref(project: { code: string; manageTokenHint: string }): string {
  if (!project.manageTokenHint) return '';
  return `/manage/${project.code}?k=${encodeURIComponent(project.manageTokenHint)}`;
}
