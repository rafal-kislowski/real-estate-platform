# RealEstatePlatform

Monorepo for a real estate platform project built as a learning portfolio.

## Current State

- `backend/` Spring Boot application with basic security configuration and simple REST endpoints
- `frontend/` Angular application with a starter UI
- `docker-compose.yml` with local MySQL

## Technologies Used Now

- Java 21
- Spring Boot
- Spring Security
- Spring Web
- Maven
- Angular
- TypeScript
- Docker
- Docker Compose
- MySQL

## Project Structure

```text
RealEstatePlatform/
|-- backend/
|-- frontend/
|-- docker-compose.yml
|-- README.md
`-- .gitignore
```

## Running Locally

### Backend

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

### Frontend

```powershell
cd frontend
npm install
npm run start
```

### MySQL

```powershell
docker compose up -d
```
