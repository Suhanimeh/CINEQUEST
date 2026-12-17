# CineQuest — Film Research and Discovery Lab

CineQuest is a full-stack film discovery and research application built with **Node.js, Express, MongoDB Atlas, and Mongoose**. It extends a movie catalogue with account authentication, user-owned research dossiers, an interactive filming-location map, and a data analytics dashboard.

**Course project:** Humber Polytechnic — ITE5315 Web Programming & Framework 1  
**Deployment:** https://cinequest-f075.onrender.com  
**API health check:** https://cinequest-f075.onrender.com/api/health

---

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Live Application](#live-application)
- [Project Structure](#project-structure)
- [Local Setup](#local-setup)
- [Environment Variables](#environment-variables)
- [Database and Data Setup](#database-and-data-setup)
- [API Reference](#api-reference)
- [Authentication](#authentication)
- [Postman Testing](#postman-testing)
- [Deployment Configuration](#deployment-configuration)
- [Security](#security)
- [Bonus Features](#bonus-features)
- [Project Evidence and Deliverables](#project-evidence-and-deliverables)

## Project Overview

CineQuest provides a shared movie catalogue and tools for exploring films in more depth. Users can browse movie information, create personal research dossiers, explore real-world filming locations, and view statistics derived from the movie database.

The application uses MongoDB Atlas for persistent storage. Its Express REST API supports movie CRUD operations, JWT authentication, user-specific dossier access, geospatial location queries, and MongoDB aggregation pipelines.

## Features

### Movie Library and Management
- Browse movie records stored in MongoDB Atlas.
- Retrieve an individual movie using its numeric dataset ID.
- Create, update, and delete movie records through the REST API.
- Filter and paginate movie list results.

### User Authentication
- Register a user account and securely hash passwords.
- Log in and receive a JSON Web Token (JWT).
- Use Bearer-token authentication for protected API endpoints.
- Retrieve the currently authenticated user's account details.
- Log out and clear the authentication cookie.

### Research Dossiers
- Create personal film research dossiers.
- Store a dossier title, description, optional movie reference, research questions, and observations.
- List, retrieve, update, and delete dossiers.
- Restrict dossier access to the authenticated owner.

### Global Cinema Explorer — Geospatial Feature
- Display filming locations on an interactive Leaflet map.
- Store location coordinates as GeoJSON `Point` data.
- Use a MongoDB `2dsphere` index for geospatial searching.
- Search for filming locations near a supplied longitude and latitude.

### Film Intelligence — MongoDB Aggregation Feature
- Display summary statistics about the movie collection.
- Analyze genre distribution and movie releases by year.
- Provide analytics data through MongoDB aggregation endpoints.
- Visualize results in the application dashboard.

## Technology Stack

| Area | Technologies |
|---|---|
| Runtime | Node.js |
| Backend | Express 5 |
| Database | MongoDB Atlas |
| ODM | Mongoose |
| Authentication | JSON Web Token (`jsonwebtoken`) |
| Password security | `bcryptjs` |
| Views | EJS |
| Interactive map | Leaflet |
| Charts | Chart.js |
| Security middleware | Helmet, `express-rate-limit`, `cookie-parser` |
| API testing | Postman |
| Version control | Git and GitHub |

## Live Application

| Resource | URL |
|---|---|
| CineQuest application | https://cinequest-f075.onrender.com |
| API health check | https://cinequest-f075.onrender.com/api/health |

The health-check endpoint should return:

```json
{
  "success": true,
  "message": "CineQuest API is running"
}
```

The hosted application connects to MongoDB Atlas using environment variables configured in the hosting provider.

## Project Structure

```text
CINEQUEST/
├── config/
│   └── db.js
├── data/
│   ├── dataset.json
│   └── enriched/
├── middleware/
│   ├── auth.js
│   └── pageAuth.js
├── models/
│   ├── Movie.js
│   ├── User.js
│   ├── dossier.js
│   └── FilmLocation.js
├── public/
│   ├── css/
│   ├── js/
│   └── ...
├── routes/
│   ├── authRoutes.js
│   ├── resourceRoutes.js
│   ├── dossierRoutes.js
│   ├── filmLocationRoutes.js
│   └── analyticsRoutes.js
├── scripts/
├── views/
├── .env.example
├── .gitignore
├── API_DOCUMENTATION.md
├── package.json
└── server.js
```

## Local Setup

### Prerequisites

Install the following before running the project:

- [Node.js](https://nodejs.org/) and npm
- A [MongoDB Atlas](https://www.mongodb.com/atlas) account and database
- [Git](https://git-scm.com/)

### 1. Get the source code

Clone the CineQuest repository:

```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd CINEQUEST
```

Replace `<YOUR_GITHUB_REPOSITORY_URL>` with the URL of the submitted GitHub repository. If the project folder already exists locally, open that folder instead.

### 2. Install dependencies

Run this command from the project root:

```bash
npm install
```

### 3. Create your local environment file

Copy `.env.example` to a new file named `.env` in the project root.

Add your own MongoDB Atlas connection string and a private JWT signing secret:

```env
PORT=5000
MONGODB_URI=your_mongodb_atlas_connection_string
JWT_SECRET=replace_with_a_long_random_secret
```

Do not use the example values as production credentials. Do not commit `.env` to GitHub.

### 4. Start the application

Start the production-style Node process locally:

```bash
npm start
```

For development with automatic restart using Nodemon:

```bash
npm run dev
```

The application uses the `PORT` environment variable when available and defaults to port `5000`.

### 5. Verify the server

Open the following URL in a browser or API client:

```text
http://localhost:5000/api/health
```

A successful response confirms that the Express application is responding. The application also needs a successful MongoDB connection during startup.

## Environment Variables

The project includes an `.env.example` template with these variables:

| Variable | Purpose | Example |
|---|---|---|
| `PORT` | Port used by the Express server | `5000` |
| `MONGODB_URI` | MongoDB Atlas connection string | `your_mongodb_atlas_connection_string` |
| `JWT_SECRET` | Secret used to sign and verify JWTs | `replace_with_a_long_random_secret` |

Create your own `.env` file for local development. Configure the same required values in the deployed service's environment settings. Never publish real credentials, database connection strings, passwords, or JWT secrets.

## Database and Data Setup

CineQuest uses MongoDB Atlas for persistent movie, user, dossier, and filming-location data. The database connection is configured in `config/db.js` and reads `MONGODB_URI` from the environment.

The repository contains source data under `data/` and database utility scripts under `scripts/`. Review the relevant script and its input file before running it. Run import or seed scripts only when the target database is configured correctly and you intend to modify its contents.

The filming-location records reference existing movie documents. Ensure the movie data is imported before running a location import or seed operation that links locations to movies.

## API Reference

The full API route reference is maintained separately in **[API_DOCUMENTATION.md](./API_DOCUMENTATION.md)**. It includes endpoint methods, request parameters and bodies, authentication requirements, example responses, and relevant error responses.

### API route groups

| Route group | Base path | Purpose |
|---|---|---|
| Health | `/api/health` | Check API availability |
| Authentication | `/api/auth` | Register, log in, log out, and retrieve the current user |
| Movie resources | `/api/resources` | List, retrieve, create, update, and delete movies |
| Research dossiers | `/api/research-dossiers` | Manage authenticated users' own dossiers |
| Film locations | `/api/film-locations` | List locations, search nearby locations, and add locations |
| Analytics | `/api/analytics` | Retrieve dashboard, overview, genre, and yearly analytics |

## Authentication

The login endpoint returns a JWT in its JSON response. For protected API requests, include the token in the HTTP `Authorization` header:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

In Postman, choose **Authorization → Bearer Token** and paste the token value only. Do not share the token or include it in screenshots.

All routes under `/api/research-dossiers` require authentication. Dossier queries use the authenticated user's ID so that users can only access their own dossiers. Movie create, update, and delete operations, adding a filming location, the analytics dashboard endpoint, and the current-user endpoint also require authentication as described in `API_DOCUMENTATION.md`.

## Postman Testing

Use the CineQuest Postman collection included with the project submission.

1. Import the collection JSON into Postman.
2. Set the collection variable `baseUrl` to the deployed URL:

   ```text
   https://cinequest-f075.onrender.com
   ```

3. For local testing, use:

   ```text
   http://localhost:5000
   ```

4. Run the login request and use the returned JWT for protected requests.
5. Execute the requests and record the actual response status and outcome in the submitted API test matrix.

The test evidence should cover successful requests and relevant negative cases, including invalid input, malformed IDs, missing authentication, and records that cannot be found. Record actual results; do not mark a test as passed unless the observed result meets its expected result.

## Deployment Configuration

The deployed application is hosted at:

```text
https://cinequest-f075.onrender.com
```

Configure the following environment variables in the hosting provider's service settings:

- `MONGODB_URI` — connection string for the MongoDB Atlas database.
- `JWT_SECRET` — private secret used for JWT signing and verification.
- `PORT` — use the port supplied by the hosting platform when required; the application defaults to `5000` when no port is supplied.

The source code loads environment variables through `dotenv`. Production secrets must be stored in the hosting provider's environment configuration, not hard-coded into the repository.

## Security

- User passwords are hashed using `bcryptjs`.
- Protected API routes verify JWT Bearer tokens.
- Research dossier operations are scoped to the authenticated user's ID.
- Helmet configures HTTP security headers and the Content Security Policy.
- Registration and login endpoints use rate limiting.
- Express JSON and URL-encoded request bodies are limited to 100 KB.
- `.env` and other secret-bearing files must remain excluded from version control.

## Bonus Features

### Geospatial API
The FilmLocation model stores coordinates as GeoJSON `Point` values and defines a MongoDB `2dsphere` index. The nearby-location endpoint uses MongoDB's geospatial query capability to find filming locations within a requested distance of a coordinate.

### MongoDB Aggregation
The analytics routes use MongoDB aggregation pipelines to calculate movie statistics and group records for genre and release-year analysis. The Film Intelligence page presents these results as metrics and charts.

## Project Evidence and Deliverables

The Phase 4 project submission should include the required source code and supporting deliverables specified in the assignment instructions, including:

- GitHub repository containing the project source.
- `.env.example` with placeholder values only.
- This README with setup and deployment information.
- `API_DOCUMENTATION.md` with the API route reference.
- Postman collection JSON configured with a `baseUrl` variable.
- Executed API test matrix with at least 10 meaningful test cases and actual pass/fail results.
- Deployment and application screenshots required by the assignment.
- Trello project board evidence and final reflection.
- Narrated code walkthrough video and any required academic integrity / AI-use declaration.

