import * as net from "node:net";

export async function isPortFree(port: number, host = "127.0.0.1"): Promise<boolean> {
  return await new Promise<boolean>((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.once("listening", () => {
      server.close(() => resolve(true));
    });
    server.listen(port, host);
  });
}

export async function assertPortsFree(ports: number[], host = "127.0.0.1"): Promise<void> {
  const busy: number[] = [];
  for (const port of ports) {
    if (!(await isPortFree(port, host))) busy.push(port);
  }
  if (busy.length) throw new Error(`Ports are already in use: ${busy.join(", ")}`);
}
