export function resolveLocalName(
  hosts: string,
  host: string,
  dns: Readonly<Record<string, string>>,
) {
  for (const line of hosts.split("\n")) {
    const [address, ...names] = line.split("#")[0].trim().split(/\s+/);
    if (
      /^([0-9]{1,3}\.){3}[0-9]{1,3}$/.test(address) &&
      address.split(".").every((part) => Number(part) <= 255) &&
      names.includes(host)
    )
      return address;
  }
  return Object.hasOwn(dns, host) ? dns[host] : undefined;
}
