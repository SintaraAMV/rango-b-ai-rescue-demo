# OrderDesk modern stack — synthetic demo

Separate, read-only variant of the existing OrderDesk. Original Express/SQLite implementation is unchanged. Next.js App Router + strict TypeScript, server-rendered table and filter, REST GET endpoint, validated data and explicit error handling. Supabase adapter uses the public/publishable key with a dedicated synthetic-only table, RLS and read-only grants. No credentials in Git.

## Run
Node 22+, from modern/: npm install; npm run dev.
For production-style tests: npm run build; npm start -- --hostname 127.0.0.1 --port 3101; npm run test:smoke (separate shell).
Default fixture mode requires no external account. For Supabase, use a dedicated local CLI stack or authorized test project, apply the migration, set ORDERDESK_BACKEND=supabase, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY. Never use real client data with this public-read demo policy. The API does not accept mutations. Missing configuration or query failure returns 503 rather than fake fixture data.

## Evidence scope
CI must succeed before claiming a tested implementation. Local Supabase integration (if CI succeeds) does not establish hosted deployment, Auth/Storage/Realtime, or production tenant isolation. MongoDB and MySQL adapters are implemented; their practical validation requires passing the real database integration jobs. No paid hosting or credentials required for this phase.

## MongoDB and MySQL
Choose ORDERDESK_BACKEND=mongodb or mysql. MongoDB uses MONGODB_URI (database orderdesk_demo). MySQL uses MYSQL_HOST, MYSQL_PORT, MYSQL_USER, MYSQL_PASSWORD (database orderdesk_demo). Use read-only accounts; credentials remain server-side. Both adapters support bounded, ordered reads and validated filtering; MySQL uses bound parameters. CI creates disposable database instances, seeds synthetic records and verifies that the reader cannot insert. The seed script is restricted to loopback and explicit disposable CI opt-in. Its fixed passwords are disposable test values only. No external accounts or subscriptions required. These are scoped read-only integrations, not proof of production migration, backups, clustering or advanced database administration.

MySQL 8.4 uses caching_sha2_password. CI copies the server RSA public key directly from its disposable Docker container and pins it through MYSQL_SERVER_PUBLIC_KEY_FILE. Remote MySQL requires MYSQL_CA_FILE with a trusted CA and TLS identity verification. Never enable untrusted public-key retrieval or disable certificate checks to bypass an authentication error. The CI key protects the login exchange; it is not a substitute for TLS for production data.
