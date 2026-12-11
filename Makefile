# YOCTO ACADEMY — development & test runner
#
#   make install    one-time setup (deps + Playwright chromium)
#   make dev        vite dev server with HMR
#   make build      type-check + production build into dist/
#   make preview    serve the production build locally
#   make test       the full suite (data integrity + e2e, headless)
#   make test-data  data-integrity specs only (no browser interactions)
#   make test-e2e   browser specs only
#   make test-ui    Playwright UI mode (interactive, watch mode)
#   make report     open the last HTML report
#   make clean      remove build/test artifacts

NPM  ?= npm
PORT ?= 4173

.PHONY: help install dev build preview typecheck test test-data test-e2e test-headed test-ui report clean distclean

help:
	@sed -n '3,14p' Makefile | sed 's/^# \{0,1\}//'

install:
	$(NPM) ci
	npx playwright install chromium

dev:
	$(NPM) run dev

build:
	$(NPM) run build

preview: build
	$(NPM) run preview -- --host 127.0.0.1 --port $(PORT)

typecheck:
	npx tsc --noEmit

test: build
	npx playwright test

test-data:
	npx playwright test tests/data.integrity.spec.ts

test-e2e: build
	npx playwright test tests/e2e

test-headed: build
	npx playwright test --headed

test-ui:
	npx playwright test --ui

report:
	npx playwright show-report

clean:
	rm -rf dist test-results playwright-report

distclean: clean
	rm -rf node_modules