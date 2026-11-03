# Gmail SMTP setup

Use a dedicated Gmail account for application mail when possible. This backend
uses Gmail's SMTP server with a Google App Password; a normal Gmail password is
not supported or safe for this purpose.

1. Sign in to the sending Google account and open **Google Account → Security**.
2. Enable **2-Step Verification**. Google only offers App Passwords to eligible
   accounts after this is enabled.
3. In **App passwords**, create one for this backend and copy the generated
   16-character value. Do not commit or share it.
4. Configure the backend environment:

   ```env
   APP_PUBLIC_URL=https://app.example.com
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_SECURE=false
   SMTP_USER=application-mail@example.com
   SMTP_PASS=your-google-app-password
   EMAIL_FROM=application-mail@example.com
   EMAIL_JOB_ENCRYPTION_KEY=base64-of-32-random-bytes
   ```

   Port 587 uses STARTTLS (`SMTP_SECURE=false` plus `requireTLS=true` in the
   transporter). For production, `APP_PUBLIC_URL` must be the real HTTPS frontend
   URL, never `localhost`.

5. Restart every backend/worker process after changing its environment. Workers
   need the same SMTP and encryption values as the API process.
6. In development only, set `SMTP_TEST_RECIPIENT` and run:

   ```bash
   npm run email:test
   ```

   This verifies the SMTP connection and asks Gmail to accept one diagnostic
   message. It does not provide a public HTTP endpoint.
7. Check the recipient's spam folder. For failures, inspect safe server logs and
   Gmail account security notifications; never log SMTP passwords, token values,
   reset URLs, or job payloads.

## Certificate-chain errors

`SELF_SIGNED_CERT_IN_CHAIN` means a corporate proxy, antivirus product, or local
network TLS inspection service is presenting its own certificate for Gmail. Do
not set `NODE_TLS_REJECT_UNAUTHORIZED=0` and do not configure Nodemailer with
`rejectUnauthorized: false`; both disable certificate validation and can expose
SMTP credentials.

Export the inspecting product's trusted root CA as a PEM file and configure its
absolute path as `SMTP_TLS_CA_PATH`, then restart the backend. Alternatively,
where your Node installation supports it and the CA is installed in the Windows
trust store, start Node with `NODE_USE_SYSTEM_CA=1` in the shell that starts the
server. Ask the network/IT administrator for the correct CA if you do not manage
that proxy or antivirus.

## Deployment

Install dependencies with `npm install`, configure all variables in the API and
worker deployment environments, and deploy against a MongoDB replica set for the
existing authentication transactions. Jobs are stored in MongoDB, claimed
atomically by a worker, and retried up to five times. A successful reset or
verification token is still single-use regardless of delivery retries.
