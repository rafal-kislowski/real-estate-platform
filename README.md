# RealEstatePlatform

Full-stack real estate platform built as a portfolio project.

## Overview

The project presents a property listing workflow with a Java/Spring Boot backend and an Angular frontend.  
It is focused on showing practical full-stack development, API design, responsive UI work, and testable application structure.

## Features

- Browse property listings
- View property details with image gallery and lightbox
- Register and sign in with secure JWT cookies
- Role-based access for `USER`, `AGENT`, and `ADMIN`
- Agents can create, edit, and delete only their own listings
- Administrators can manage all listings and broader platform administration
- Create, edit, reorder, and delete property listings
- Responsive UI for desktop and mobile
- REST API with validation, CSRF protection, and error handling
- Backend unit and controller tests

## Tech Stack

- Java 21
- Spring Boot
- Spring Security
- Spring Web
- Spring Data JPA
- Selenium WebDriver
- Angular
- TypeScript
- SCSS
- MySQL
- Docker Compose

## Project Structure

- `backend/` Spring Boot REST API
- `frontend/` Angular application
- `docker-compose.yml` local MySQL setup

## Run Locally

### 1. Start MySQL

```powershell
docker compose up -d
```

### 2. Run backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### 3. Run frontend

```powershell
cd frontend
npm install
npm run start
```

The frontend runs on `http://localhost:4200` and the backend API on `http://localhost:8080`.

## Authentication Notes

The application uses JWT-based authentication with `HttpOnly` cookies, CSRF protection, and role-based access control.

## Testing

### Frontend unit tests

```powershell
cd frontend
npm test -- --watch=false --browsers=ChromeHeadless
```

Current frontend unit coverage:

- app shell smoke tests in `frontend/src/app/app.component.spec.ts`
- application bootstrap
- title rendering
- router setup with the current standalone app configuration

### Backend unit and MVC tests

```powershell
cd backend
.\mvnw.cmd test
```

Current backend automated coverage:

- `PropertyServiceTest`
  - property listing queries
  - default sorting behavior
  - owner-scoped portfolio results
  - property retrieval
  - diacritic-aware location suggestions
  - create, update, and delete flows
- `PropertyControllerTest`
  - property list endpoint
  - pagination and filter forwarding
  - location suggestions endpoint
  - validation and not-found responses
- `BackendApplicationTests`
  - Spring Boot context startup

### Selenium E2E

The repository also includes Selenium end-to-end tests for the current authentication and property-management flows.

Before running them:

- start MySQL
- run the backend on `http://localhost:8080`
- run the frontend on `http://localhost:4200`
- keep the backend in the `dev` profile so the predictable bootstrap admin account is available

Run the suite with:

```powershell
cd backend
.\mvnw.cmd verify -Pselenium-e2e
```

The Selenium suite is designed to clean up any user and property records it creates, so repeated runs do not leave test data behind in the local database.
If your backend/API/database use non-default local addresses or credentials, you can override them with JVM properties such as `-Dselenium.api-base-url=...`, `-Dselenium.db-url=...`, `-Dselenium.db-username=...`, and `-Dselenium.db-password=...`.

The Selenium suite currently covers:

- admin sign in and sign out
- user registration with role-limited navigation
- seeded property edit, search, detail view, and delete flow

## Current Test Coverage Summary

The repository currently has working automated coverage across three layers:

- frontend unit tests
- backend unit / MVC tests
- Selenium end-to-end flows

The strongest coverage is around the property domain and the main authentication entry flows.
