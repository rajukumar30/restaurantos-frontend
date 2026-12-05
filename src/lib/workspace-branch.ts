export function initialWorkspaceBranch(branches: {id: string}[]) {
  const requested = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("branch");
  return branches.find(branch => branch.id === requested)?.id ?? branches[0]?.id ?? "";
}
