#!/usr/bin/env node
// Local OAuth bootstrap: obtains a OneDrive refresh token via the auth-code flow.
// Usage: CLIENT_ID=... CLIENT_SECRET=... [TENANT=common] node scripts/get-refresh-token.mjs
import http from "node:http";

const CLIENT_ID = process.env.CLIENT_ID || process.argv[2];
const CLIENT_SECRET = process.env.CLIENT_SECRET || process.argv[3];
const TENANT = process.env.TENANT || "common";
const PORT = 53682;
const REDIRECT = `http://localhost:${PORT}/callback`;
const SCOPE = "offline_access Files.Read.All";

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error("Usage: CLIENT_ID=... CLIENT_SECRET=... node scripts/get-refresh-token.mjs");
  process.exit(1);
}

const authUrl =
  `https://login.microsoftonline.com/${TENANT}/oauth2/v2.0/authorize?` +
  new URLSearchParams({
    client_id: CLIENT_ID,
    response_type: "code",
    redirect_uri: REDIRECT,
    response_mode: "query",
    scope: SCOPE,
  });

console.log("\n1) Make sure your Azure app has this redirect URI (Web platform):\n   " + REDIRECT);
console.log("\n2) Open this URL in your browser and sign in:\n\n" + authUrl + "\n");

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (url.pathname !== "/callback") {
    res.writeHead(404);
    res.end();
    return;
  }
  const code = url.searchParams.get("code");
  if (!code) {
    res.writeHead(400);
    res.end("Missing authorization code");
    return;
  }
  try {
    const tokenRes = await fetch(`https://login.microsoftonline.com/${TENANT}/oauth2/v2.0/token`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: CLIENT_ID,
        client_secret: CLIENT_SECRET,
        code,
        redirect_uri: REDIRECT,
        grant_type: "authorization_code",
        scope: SCOPE,
      }),
    });
    const data = await tokenRes.json();
    if (!data.refresh_token) throw new Error(JSON.stringify(data));
    res.writeHead(200, { "content-type": "text/plain" });
    res.end("Success! Return to your terminal — you can close this tab.");
    console.log("\n✅ REFRESH_TOKEN:\n\n" + data.refresh_token + "\n");
    console.log("Store it as a secret:  npx wrangler secret put REFRESH_TOKEN\n");
  } catch (e) {
    res.writeHead(500);
    res.end("Token exchange failed: " + e.message);
    console.error("Token exchange failed:", e);
  } finally {
    server.close();
  }
});

server.listen(PORT, () => console.log(`Waiting for the OAuth redirect on ${REDIRECT} ...`));
