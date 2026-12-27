# Security

## Reporting

Please report problems privately through the repository's **Security** tab
(Report a vulnerability). Do not open a public issue for them.

## What is protected

**Locked notes** are end-to-end encrypted:

- The note text and its images are encrypted on your device with AES-GCM and a random 256-bit key.
- That key is wrapped with your passphrase (PBKDF2-SHA256, 600,000 iterations). The passphrase is never sent to the server.
- The database and device storage hold only ciphertext. AI apps connected over MCP cannot read locked notes.

## What is not protected

- Note **titles**, folders and dates, including those of locked notes.
- Unlocked notes. The server and connected AI apps can read them.
- Exported backups. They are readable text, so keep them somewhere safe.
- The **4-digit PIN** is a screen lock, not encryption. After a device has been given the passphrase, the PIN is what opens locked notes on it.
- A note that was readable before you locked it may remain in D1 Time Travel history until that expires.
- A compromised device, browser or server. The server delivers the app's code, so you have to trust whoever hosts it.

A forgotten passphrase cannot be recovered. Settings, Reset encryption deletes the encrypted notes and starts again.
