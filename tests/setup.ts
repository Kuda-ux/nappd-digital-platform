// Load environment before any module that reads process.env is imported.
try {
  process.loadEnvFile(".env.local");
} catch {
  // env vars may already be set in CI
}
