// Unit and integration tests run against TEST_DATABASE_URL with instant mock streams.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://counterpoint:counterpoint@localhost:5432/counterpoint_test";
process.env.BETTER_AUTH_SECRET ??= "test-secret-test-secret-test-secret-123";
process.env.AI_MODE = "mock";
process.env.MOCK_STREAM_DELAY_MS = "0";
