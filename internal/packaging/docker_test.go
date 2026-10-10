package packaging

import (
	"os"
	"path/filepath"
	"regexp"
	"runtime"
	"strings"
	"testing"

	"github.com/stretchr/testify/require"
)

func repoRoot(t *testing.T) string {
	t.Helper()
	_, file, _, ok := runtime.Caller(0)
	require.True(t, ok)
	return filepath.Clean(filepath.Join(filepath.Dir(file), "..", ".."))
}

func readRepoFile(t *testing.T, name string) string {
	t.Helper()
	body, err := os.ReadFile(filepath.Join(repoRoot(t), name))
	require.NoError(t, err)
	return string(body)
}

func stageAfter(t *testing.T, dockerfile, marker string) string {
	t.Helper()
	idx := strings.Index(dockerfile, marker)
	require.NotEqual(t, -1, idx, "missing stage %s", marker)
	rest := dockerfile[idx:]
	if next := strings.Index(rest[len(marker):], "\nFROM "); next >= 0 {
		return rest[:len(marker)+next]
	}
	return rest
}

func TestDockerfileCompilesOnBuildPlatform(t *testing.T) {
	dockerfile := readRepoFile(t, "Dockerfile")

	require.Regexp(t, `(?m)^FROM --platform=\$BUILDPLATFORM node:`, dockerfile)
	require.Regexp(t, `(?m)^FROM --platform=\$BUILDPLATFORM golang:`, dockerfile)

	runtime := stageAfter(t, dockerfile, "FROM alpine:")
	require.NotContains(t, runtime, "BUILDPLATFORM")
}

func TestDockerfileGoImageMatchesModule(t *testing.T) {
	gomod := readRepoFile(t, "go.mod")
	match := regexp.MustCompile(`(?m)^go (\d+\.\d+)\.`).FindStringSubmatch(gomod)
	require.Len(t, match, 2)

	dockerfile := readRepoFile(t, "Dockerfile")
	require.Contains(t, dockerfile, "golang:"+match[1]+"-alpine")
}

func TestDockerfileCrossCompilesWithTargetArch(t *testing.T) {
	backend := stageAfter(t, readRepoFile(t, "Dockerfile"), "AS backend")
	require.Contains(t, backend, "ARG TARGETOS")
	require.Contains(t, backend, "ARG TARGETARCH")
	require.Contains(t, backend, "GOOS=${TARGETOS}")
	require.Contains(t, backend, "GOARCH=${TARGETARCH}")
}

func TestMakefileEnsuresBuildxBuilder(t *testing.T) {
	makefile := readRepoFile(t, "Makefile")

	require.Contains(t, makefile, "BUILDX_BUILDER ?=")
	require.Regexp(t, `(?m)^docker-buildx-ensure:`, makefile)
	require.Contains(t, makefile, "docker buildx inspect $(BUILDX_BUILDER)")
	require.Contains(t, makefile, "docker buildx create --name $(BUILDX_BUILDER)")
	require.Contains(t, makefile, "--driver docker-container")
	require.Contains(t, makefile, "--builder $(BUILDX_BUILDER)")

	require.Regexp(t, `(?m)^docker-build-cross: docker-buildx-ensure\b`, makefile)
	require.Regexp(t, `(?m)^docker-build-cross-push: docker-buildx-ensure\b`, makefile)
	require.Regexp(t, `(?m)^docker-build-linux-amd64: docker-buildx-ensure\b`, makefile)
	require.Regexp(t, `(?m)^docker-build-linux-arm64: docker-buildx-ensure\b`, makefile)
}

func TestDockerComposeReadsEnv(t *testing.T) {
	compose := readRepoFile(t, "docker-compose.yml")

	require.Contains(t, compose, "build: .")
	require.Contains(t, compose, "${DB_DSN:?")
	require.Contains(t, compose, "${JWT_SECRET:?")
	require.Contains(t, compose, "${MYSQL_ROOT_PASSWORD:?")
	require.Contains(t, compose, "${MYSQL_PASSWORD:?")
	require.Contains(t, compose, "TZ: Asia/Shanghai")
	require.Contains(t, compose, "condition: service_healthy")
	for _, secret := range []string{"rss_pass", "rootpass", "change-me"} {
		require.NotContains(t, compose, secret)
	}

	readme := readRepoFile(t, "README.md")
	require.Contains(t, readme, "cp .env.example .env")
	require.Contains(t, readme, "docker compose up -d")
}

func TestEnvExampleCoversYAMLOnlyFields(t *testing.T) {
	envExample := readRepoFile(t, ".env.example")
	readme := readRepoFile(t, "README.md")
	keys := []string{
		"JWT_EXPIRE_HOURS=",
		"SUPER_ADMIN_USERNAME=",
		"AI_BACKFILL_ENABLED=",
		"AI_BACKFILL_INTERVAL_MINUTES=",
		"AI_BACKFILL_CLASSIFY_BATCH=",
		"AI_BACKFILL_TRANSLATE_BATCH=",
		"AI_BACKFILL_DELAY_MS=",
	}
	for _, key := range keys {
		require.Contains(t, envExample, key)
		require.Contains(t, readme, strings.TrimSuffix(key, "="))
	}
	for _, name := range []string{"docker-compose.yml", "docker-compose.example.yml"} {
		compose := readRepoFile(t, name)
		for _, key := range keys {
			require.Contains(t, compose, "${"+strings.TrimSuffix(key, "="))
		}
	}
}

func TestDockerComposeExampleUsesEnv(t *testing.T) {
	compose := readRepoFile(t, "docker-compose.example.yml")
	envExample := readRepoFile(t, ".env.example")

	require.Contains(t, compose, "rss-reader:")
	require.Contains(t, compose, "mysql:")
	require.Contains(t, compose, "${RSS_READER_IMAGE:-rss-reader:latest}")
	require.Contains(t, compose, "${DB_DSN:?")
	require.Contains(t, compose, "${JWT_SECRET:?")
	require.Contains(t, compose, "${MYSQL_ROOT_PASSWORD:?")
	require.Contains(t, compose, "${MYSQL_PASSWORD:?")
	require.Contains(t, compose, "TZ: Asia/Shanghai")
	require.Contains(t, compose, "condition: service_healthy")
	require.Contains(t, compose, "--default-time-zone=+08:00")
	for _, secret := range []string{"rss_pass", "rootpass", "change-me"} {
		require.NotContains(t, compose, secret)
		require.NotContains(t, envExample, secret)
	}

	for _, key := range []string{
		"DB_DSN=",
		"JWT_SECRET=",
		"MYSQL_ROOT_PASSWORD=",
		"MYSQL_PASSWORD=",
		"RSS_READER_IMAGE=",
	} {
		require.Contains(t, envExample, key)
	}

	require.Contains(t, readRepoFile(t, "README.md"), "docker-compose.example.yml")
}

func TestReadmeDocumentsDockerPackaging(t *testing.T) {
	readme := readRepoFile(t, "README.md")
	for _, cmd := range []string{
		"make docker-build",
		"make docker-build-cross",
		"make docker-build-linux-amd64",
		"make docker-build-linux-arm64",
		"make docker-build-cross-push",
	} {
		require.Contains(t, readme, cmd, "README 应说明 %s", cmd)
	}
}
