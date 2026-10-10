# 编译阶段固定在构建机架构（BUILDPLATFORM），只把 Go 二进制交叉编译到目标平台。
# 多平台打包见 Makefile：docker-build-cross、docker-build-cross-push。

# Stage 1: 构建前端
FROM --platform=$BUILDPLATFORM node:20-alpine AS frontend
WORKDIR /web
COPY web/package*.json ./
RUN npm ci
COPY web/ ./
RUN npm run build

# Stage 2: 在本机架构交叉编译 Go 二进制
FROM --platform=$BUILDPLATFORM golang:1.25-alpine AS backend
ARG TARGETOS
ARG TARGETARCH
WORKDIR /app
COPY go.mod go.sum ./
RUN go mod download
COPY . .
COPY --from=frontend /web/dist ./cmd/server/static
RUN CGO_ENABLED=0 GOOS=${TARGETOS} GOARCH=${TARGETARCH} go build -o rss-reader ./cmd/server

# Stage 3: 运行镜像跟随目标平台
FROM alpine:latest
RUN apk --no-cache add ca-certificates tzdata
ENV TZ=Asia/Shanghai
COPY --from=backend /app/rss-reader /rss-reader
COPY config.example.yaml /config.yaml
WORKDIR /
EXPOSE 8080
ENTRYPOINT ["/rss-reader"]
