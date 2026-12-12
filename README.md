# 🚢 Maritime Safety & Compliance System

A full-stack maritime operations and SOLAS compliance management platform built with **React** and **Spring Boot**. It enables fleet administrators to manage vessel maintenance tasks and safety drills, crew officers to log activities and attendance, and automatically tracks fleet-wide and vessel-specific compliance with exportable RFC-compliant CSV audit reports.

📁 **Repository:** [github.com/kharwarankit777/maritime-compliance-system](https://github.com/kharwarankit777/maritime-compliance-system)

---

## 📸 Screenshots

### Login Page
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/b274ca78-cd59-4b62-a46d-213c63b4c22e" />

### Compliance Dashboard
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/0ba95c72-fc04-4622-bc1b-4fc14d150e38" />
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/caaec89e-8b1f-44d7-ac7e-d6dc9012039d" />

### Maintenance Module
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/5df99237-57f9-4b6e-9ff2-2eae2383aabe" />

### Drill Module
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/2927294d-7b82-49c9-b775-77cd6c21c393" />

### Admin Management
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/c1bf95a1-4421-45cb-ad90-bd1938234544" />

### Crew Operations Workspace
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/2ed6bb6e-9d8b-4a49-bcab-75c199e86b07" />

---

## ✨ Features

- 🔐 **Stateless JWT Authentication** with BCrypt password hashing and embedded `role` claims
- 👥 **Role-Based Access Control (RBAC)** — Method-level `@PreAuthorize` enforcement (`ADMIN` vs `CREW`) and protected React routes
- 🛡️ **Object-Level Authorization (IDOR Prevention)** — Service-layer ownership checks ensuring crew officers can only update maintenance tasks assigned to them and mark attendance for drills scheduled on their assigned vessel
- 🔧 **Maintenance Task Management** — Create, assign, start, and complete tasks with due dates, crew inspection notes, and status filtering (`PENDING`, `IN_PROGRESS`, `COMPLETED`)
- 🚨 **SOLAS Safety Drill Management** — Schedule vessel-wide drills with exact `LocalDateTime` timestamps (`FIRE_SAFETY`, `MAN_OVERBOARD`, `ABANDON_SHIP`, `MEDICAL_EMERGENCY`), automatic crew roster pre-population, and duplicate submission prevention
- 📊 **Fleet & Vessel Compliance Dashboard** — Real-time fleet readiness % and per-ship compliance breakdown with interactive Recharts visualizations
- 📥 **RFC-Compliant CSV Audit Report Export** — One-click downloadable compliance audit reports with proper quote/comma escaping
- ⚠️ **Overdue & Missed Detection** — Automatically flags overdue maintenance tasks and missed safety drills based on real-time timestamps
- ⚓ **Crew Operations Workspace** — Dedicated crew portal featuring assigned vessel banner, live readiness counters, task status filter tabs, and upcoming drill alerts
- 🧪 **Automated Unit Testing** — Service-layer unit test coverage using JUnit 5 and Mockito verifying IDOR guards and compliance logic

---

## 🏗️ Architecture

```text
┌───────────────────────────────────────────────────────────────────┐
│                          React Frontend                           │
│   AuthContext → ProtectedRoute → Pages → Axios JWT Interceptors   │
└─────────────────────────────────┬─────────────────────────────────┘
                                  │ HTTP + JWT Bearer Token
┌─────────────────────────────────▼─────────────────────────────────┐
│                   Spring Boot Backend (Port 8080)                 │
│     Controller (@Valid) → Service (IDOR Guards) → Repository      │
│                                                                   │
│  JwtFilter → SecurityConfig (@EnableMethodSecurity) → MySQL DB    │
└───────────────────────────────────────────────────────────────────┘
```

**Separation of concerns:**
- **Controller layer** — handles HTTP requests, role checks, returns DTOs
- **Service layer** — all business logic (compliance calculation, overdue detection)
- **Repository layer** — Spring Data JPA interfaces, no SQL written manually
- **Security layer** — stateless JWT filter, no sessions

**Compliance Calculation Logic:**
```
Maintenance Compliance % = (Completed Tasks / Total Tasks) × 100
Drill Compliance %       = (Attended Drills / Total Drill Records) × 100
Overall Compliance %     = Average of both
Overdue Task             = dueDate < today AND status != COMPLETED
Missed Drill             = scheduledDate < now AND attended = false
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, React Router, Axios, Context API, Recharts |
| Backend | Spring Boot 3.2, Spring Security, Hibernate/JPA |
| Auth | JWT (jjwt 0.11.5), BCrypt |
| Database | MySQL (maritime_db) |
| Deployment | Vercel (frontend) |

---

## 📁 Project Structure

```
maritime-compliance-system/
├── src/
│   ├── main/java/com/maritime/
│   │   ├── controller/        # REST API endpoints (Auth, User, Ship, Maintenance, Drill, Compliance)
│   │   ├── service/           # Business logic, IDOR guards & RFC CSV report generation
│   │   ├── model/             # JPA entities (User, Ship, MaintenanceTask, SafetyDrill, DrillAttendance)
│   │   ├── repository/        # Spring Data JPA repositories
│   │   ├── dto/               # Validated Request/Response DTOs
│   │   ├── exception/         # GlobalExceptionHandler (@RestControllerAdvice)
│   │   ├── security/          # JwtFilter, JwtUtil & SecurityConfig
│   │   └── enums/             # Role, TaskStatus, DrillType
│   ├── main/resources/        # application.properties (environment-variable driven)
│   ├── test/java/com/maritime/service/
│   │   ├── MaintenanceServiceTest.java
│   │   └── DrillServiceTest.java
│   └── (React frontend files in src/)
│       ├── pages/             # Login, Dashboard, MaintenancePage, DrillPage, AdminManagement, CrewDashboard
│       ├── components/        # Navbar, ProtectedRoute
│       ├── context/           # AuthContext
│       └── api/               # Axios instance with JWT interceptors
└── pom.xml
```

---

## 🗄️ Database Schema

```
users             → id, name, email, password, role (ADMIN/CREW), ship_id
ships             → id, name, registration_number
maintenance_tasks → id, title, description, ship_id, assigned_to_id, created_by_id, status, due_date, completed_at, notes
safety_drills     → id, title, drill_type, ship_id, scheduled_date, created_by_id
drill_attendance  → id, drill_id, user_id, attended, submitted_at
```

---

## 📡 API Endpoints

### Auth & Users
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login, returns JWT |
| GET | `/api/users/me` | Get current user profile and assigned ship |
| GET | `/api/users/crew` | Get all crew members and their assigned ships |

### Ships
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/ships` | ADMIN | Register a new ship |
| GET | `/api/ships` | ANY | Get all ships |

### Maintenance
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/maintenance/tasks` | ADMIN | Create task |
| GET | `/api/maintenance/tasks` | ADMIN | Get all tasks |
| GET | `/api/maintenance/tasks/my` | CREW | Get my assigned tasks |
| GET | `/api/maintenance/tasks/ship/{id}` | ANY | Tasks by ship |
| PUT | `/api/maintenance/tasks/{id}` | ADMIN, CREW | Update task status/notes (ownership checked) |
| DELETE | `/api/maintenance/tasks/{id}` | ADMIN | Delete task |
| GET | `/api/maintenance/tasks/overdue` | ANY | Get overdue tasks |

### Safety Drills
| Method | Endpoint | Role | Description |
|---|---|---|---|
| POST | `/api/drills` | ADMIN | Schedule a drill |
| GET | `/api/drills` | ANY | Get all drills |
| GET | `/api/drills/upcoming` | ANY | Get upcoming drills for crew's ship |
| GET | `/api/drills/ship/{id}` | ANY | Drills by ship |
| POST | `/api/drills/{id}/attend` | CREW | Mark attendance (vessel-verified) |
| GET | `/api/drills/{id}/attendance` | ADMIN | Get drill attendance roster |
| DELETE | `/api/drills/{id}` | ADMIN | Delete drill |

### Compliance
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/compliance/dashboard` | Full fleet compliance metrics |
| GET | `/api/compliance/ship/{shipId}` | Ship-specific compliance metrics |
| GET | `/api/compliance/report/export` | Export compliance audit report (CSV) |

---

## ⚙️ Setup Instructions

### Prerequisites
- Java 21
- Maven 3.8+
- MySQL 8+
- Node.js 18+

### Backend Setup

1. Create the MySQL database:
```sql
CREATE DATABASE maritime_db;
```

2. Set environment variables (PowerShell example):
```powershell
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
$env:JWT_SECRET="a-long-random-secret-at-least-32-characters"
$env:ADMIN_EMAIL="admin@example.com"
$env:ADMIN_PASSWORD="choose-a-strong-password"
```
Linux/macOS: use `export DB_PASSWORD=...` instead.

3. Make sure `src/main/resources/application.properties` reads them:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/maritime_db?useSSL=false&serverTimezone=UTC&allowPublicKeyRetrieval=true
spring.datasource.username=${DB_USERNAME:root}
spring.datasource.password=${DB_PASSWORD}
spring.jpa.hibernate.ddl-auto=update
server.port=8080
jwt.secret=${JWT_SECRET}
jwt.expiration=86400000
app.admin.email=${ADMIN_EMAIL:}
app.admin.password=${ADMIN_PASSWORD:}
```

4. Run the backend:
```bash
mvn spring-boot:run
```
Backend starts at `http://localhost:8080`.
On first start (when no ADMIN exists), the app creates the first ADMIN from `ADMIN_EMAIL` and `ADMIN_PASSWORD`.

5. Run the tests:
```bash
mvn clean test
```

### Frontend Setup

1. Install dependencies:
```bash
npm install
```
2. Start the React app:
```bash
npm start
```
Frontend runs at `http://localhost:3000`.

---

## 🔑 First Login & User Management

Public self-registration is disabled for security.

1. Log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you configured.
2. Open **Users & Ships** and add ships.
3. Create CREW users from the same page (each CREW user is assigned to a ship).

Only an authenticated ADMIN can call `POST /api/auth/register`.

---

## 🧪 Test Credentials (Demo)

You can register via `/api/auth/register` with role `ADMIN` or `CREW`.

Example payload:
```json
{
  "name": "Admin User",
  "email": "admin@maritime.com",
  "password": "password123",
  "role": "ADMIN",
  "shipId": 1
}
```

---

## 🏛️ Architecture Decisions

**Why Spring Boot?**
Mature ecosystem for building secure REST APIs. Spring Security + JWT gives out-of-the-box stateless auth, and JPA/Hibernate removes boilerplate DB code.

**Why Service-Layer IDOR Checks alongside Role Guards?**
URL-level RBAC ensures only authenticated roles access protected endpoints, while service-layer ownership validation (assignedTo.id == currentUser.id and drill.ship.id == currentUser.ship.id) prevents horizontal privilege escalation across vessels and crew officers.

**Why JWT over sessions?**
Stateless authentication scales horizontally — no session store needed. Token carries role info so each request is self-contained.

**Why React Context API over Redux?**
Auth state is simple (user + token). Redux would be over-engineering for this scope. Context + localStorage gives clean global state without added complexity.

**Why MySQL?**
Relational data with clear foreign key relationships (Ship → Tasks, Drill → Attendance). Joins and compliance aggregation queries are natural in SQL.

**Compliance as a service:**
`ComplianceService` is fully decoupled — it reads from `MaintenanceTaskRepository` and `DrillAttendanceRepository` independently. This means compliance logic can be extended (per-ship, per-crew, date-ranged) without touching controllers.

---

## 👤 Author

**Ankit Kharwar**  
[GitHub](https://github.com/kharwarankit777)
