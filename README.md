# RealEstatePlatform

Full-stack real estate platform built as a portfolio project.

## Overview

The project presents a property listing workflow with a Java/Spring Boot backend and an Angular frontend.  
It is focused on showing practical full-stack development, API design, responsive UI work, and testable application structure.

## Features

- Browse property listings
- View property details with image gallery and lightbox
- Create, edit, reorder, and delete property listings
- Responsive UI for desktop and mobile
- REST API with validation and error handling
- Backend unit and controller tests

## Tech Stack

- Java 21
- Spring Boot
- Spring Security
- Spring Web
- Spring Data JPA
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

## Testing

```powershell
cd backend
.\mvnw.cmd test
```

```powershell
cd frontend
npm run build
```
