// HTTPS front for a local HTTP server, so phones on the same Wi-Fi get a secure context (camera access).
// Uses the self-signed certificate in .certs/ (gitignored); the phone shows a warning once.
//
//   node .claude/tools/https-proxy.mjs <listen-host> <listen-port> <target-port>
//   node .claude/tools/https-proxy.mjs 10.188.35.252 3443 3124
//
// Create the certificate for your Wi-Fi address first:
//   openssl req -x509 -newkey rsa:2048 -nodes -keyout .certs/key.pem -out .certs/cert.pem -days 30 \
//     -subj "/CN=storyglow-dev" -addext "subjectAltName=IP:<wifi-ip>,DNS:localhost"
import { readFileSync } from "node:fs";
import { request } from "node:http";
import { createServer } from "node:https";

const [host = "0.0.0.0", port = "3443", target = "3124"] = process.argv.slice(2);
const certs = new URL("../../.certs/", import.meta.url);

createServer({ key: readFileSync(new URL("key.pem", certs)), cert: readFileSync(new URL("cert.pem", certs)) }, (req, res) => {
  const upstream = request(
    { host: "127.0.0.1", port: Number(target), path: req.url, method: req.method, headers: { ...req.headers, "x-forwarded-proto": "https" } },
    (r) => {
      res.writeHead(r.statusCode ?? 502, r.headers);
      r.pipe(res);
    },
  );
  upstream.on("error", (e) => {
    res.writeHead(502, { "content-type": "text/plain" });
    res.end(`Upstream http://127.0.0.1:${target} is not answering: ${e.message}`);
  });
  req.pipe(upstream);
}).listen(Number(port), host, () => console.log(`https://${host}:${port} -> http://127.0.0.1:${target}`));
