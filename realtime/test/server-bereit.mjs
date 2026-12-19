import { createConnection } from "node:net";

// Nur den TCP-Port prüfen. Eine Anmeldung würde Sitzungen und Statistiken verändern.
export function serverBereit(srv, port, frist = 15000) {
  return new Promise((resolve, reject) => {
    let socket, erneut;
    const timeout = setTimeout(() => fertig(new Error(`Spielserver auf Port ${port} nach ${frist} ms nicht bereit`)), frist);
    const beendet = (code, signal) => fertig(new Error(`Spielserver auf Port ${port} vorzeitig beendet (${signal ?? code})`));
    function fertig(fehler) {
      clearTimeout(timeout);
      clearTimeout(erneut);
      srv.off("exit", beendet);
      srv.off("error", fertig);
      socket?.removeAllListeners("connect");
      socket?.removeAllListeners("error");
      socket?.destroy();
      if (fehler) {
        if (srv.exitCode === null && srv.signalCode === null) srv.kill();
        reject(fehler);
      } else resolve();
    }
    function versuchen() {
      socket = createConnection({ host: "127.0.0.1", port });
      socket.once("connect", () => fertig());
      socket.once("error", (e) => {
        socket.destroy();
        if (e.code !== "ECONNREFUSED") return fertig(e);
        erneut = setTimeout(versuchen, 50);
      });
    }
    if (srv.exitCode !== null || srv.signalCode !== null) return beendet(srv.exitCode, srv.signalCode);
    srv.once("exit", beendet);
    srv.once("error", fertig);
    versuchen();
  });
}
