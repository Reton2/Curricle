.PHONY: build build-all build-linux build-darwin build-windows run validate test lint mocks swagger web-install web-start web-format web-lint web-typecheck web-test web-build web-check api-gen pre-commit clean install

APP_NAME=curricle
BIN_DIR=bin
CMD=./cmd/curricle

build:
	go build -o $(BIN_DIR)/$(APP_NAME) $(CMD)

build-all: build-linux build-darwin build-windows

build-linux:
	GOOS=linux GOARCH=amd64 go build -o $(BIN_DIR)/$(APP_NAME)-linux-amd64 $(CMD)
	GOOS=linux GOARCH=arm64 go build -o $(BIN_DIR)/$(APP_NAME)-linux-arm64 $(CMD)

build-darwin:
	GOOS=darwin GOARCH=amd64 go build -o $(BIN_DIR)/$(APP_NAME)-darwin-amd64 $(CMD)
	GOOS=darwin GOARCH=arm64 go build -o $(BIN_DIR)/$(APP_NAME)-darwin-arm64 $(CMD)

build-windows:
	GOOS=windows GOARCH=amd64 go build -o $(BIN_DIR)/$(APP_NAME)-windows-amd64.exe $(CMD)
	GOOS=windows GOARCH=arm64 go build -o $(BIN_DIR)/$(APP_NAME)-windows-arm64.exe $(CMD)

run:
	go run $(CMD) serve

validate:
	go run $(CMD) validate $(DIR)

test:
	go test -v ./...

lint:
	golangci-lint run

mocks:
	mockery

swagger:
	go run github.com/swaggo/swag/v2/cmd/swag@v2.0.0-rc6 init -g server.go -d rest,pkg/dtos -o rest/docs --v3.1 --parseDependency --parseInternal

api-gen:
	cd web && npx --yes ng-openapi-gen@^1.1.1 --input ../rest/docs/swagger.json --output src/app/core/api/generated

web-install:
	cd web && npm ci --no-audit --no-fund

web-start:
	cd web && npm start

web-format:
	cd web && npm run format:check

web-lint:
	cd web && npm run lint

web-typecheck:
	cd web && npm run typecheck

web-test:
	cd web && npm test

web-build:
	cd web && npm run build

web-check: web-format web-lint web-typecheck web-test web-build

pre-commit: lint test web-check

clean:
	rm -rf $(BIN_DIR) web/dist web/.angular
	go clean

install: build
	mv $(BIN_DIR)/$(APP_NAME) /usr/local/bin/
