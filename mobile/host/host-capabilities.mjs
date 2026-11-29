export function hostCapabilities(agentReady, phoneAvailable, hermes = false, workspaceAvailable = false) {
  const capabilities = new Set(agentReady
    ? hermes ? ["kronoscode"] : ["kronoscode", "browser", "sandbox", "terminal", "files", "apps"]
    : []);
  if (workspaceAvailable) {
    for (const name of ["workspace", "browser", "terminal", "files", "apps", "sandbox"]) capabilities.add(name);
  }
  if (phoneAvailable) capabilities.add("phone-control");
  return [...capabilities];
}
