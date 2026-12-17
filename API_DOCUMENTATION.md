# CineQuest API Documentation

**Base URL (deployed):** `https://cinequest-f075.onrender.com`  
**API prefix:** `/api`  
**Data store:** MongoDB Atlas  
**Authentication:** JWT Bearer token for protected endpoints.

> This document describes the routes implemented in the submitted CineQuest source code. Examples use placeholder IDs and values. Replace them with records from your own database when testing.

## 1. Authentication

Protected endpoints require this HTTP header:

```http
Authorization: Bearer <JWT_TOKEN>
```

The token is returned by `POST /api/auth/login` and expires after one hour. Do not commit real tokens, passwords, or database credentials.

### Route summary

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a user |
| POST | `/api/auth/login` | Public | Authenticate and issue JWT |
| POST | `/api/auth/logout` | Public | Clear the authentication cookie |
| GET | `/api/auth/me` | Bearer token | Return the current user |

### POST `/api/auth/register`

Registers a new account.

**JSON body**

```json
{
  "name": "Example User",
  "username": "example_user",
  "email": "example@example.com",
  "password": "ExamplePass123"
}
```

- `name`: non-empty string.
- `username`: 3–30 characters; letters, numbers and underscores.
- `email`: valid email address.
- `password`: string of at least 8 characters.

**Success — `201 Created`**

```json
{
  "success": true,
  "message": "Account registered successfully",
  "user": {
    "id": "USER_OBJECT_ID",
    "name": "Example User",
    "username": "example_user",
    "email": "example@example.com",
    "createdAt": "2026-12-16T12:00:00.000Z"
  }
}
```

**Relevant errors:** `400` invalid/missing fields; `409` email or username already exists; `500` registration failed.

### POST `/api/auth/login`

Authenticates an existing user.

**JSON body**

```json
{
  "email": "example@example.com",
  "password": "ExamplePass123"
}
```

**Success — `200 OK`**

```json
{
  "success": true,
  "message": "Login successful",
  "token": "<JWT_TOKEN>",
  "expiresIn": "1h",
  "user": {
    "id": "USER_OBJECT_ID",
    "name": "Example User",
    "username": "example_user",
    "email": "example@example.com",
    "createdAt": "2026-12-16T12:00:00.000Z"
  }
}
```

The route also sets the `cinequestToken` HTTP-only cookie.

**Relevant errors:** `400` email/password missing or wrong type; `401` invalid email or password; `500` login failed.

### POST `/api/auth/logout`

Clears the `cinequestToken` cookie. No request body is required.

**Success — `200 OK`**

```json
{
  "success": true,
  "message": "Logged out successfully."
}
```

### GET `/api/auth/me`

Returns the currently authenticated account.

**Authentication:** Bearer token required.

**Success — `200 OK`**

```json
{
  "success": true,
  "user": {
    "id": "USER_OBJECT_ID",
    "name": "Example User",
    "username": "example_user",
    "email": "example@example.com",
    "createdAt": "2026-12-16T12:00:00.000Z"
  }
}
```

**Relevant errors:** `401` missing, invalid or expired token, or user no longer exists; `500` account lookup failed.

## 2. Movie Resources

Base path: `/api/resources`

### Route summary

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/resources` | Public | List movies with pagination, filtering and sorting |
| GET | `/api/resources/:id` | Public | Retrieve one movie by numeric dataset ID |
| POST | `/api/resources` | Bearer token | Create a movie |
| PUT | `/api/resources/:id` | Bearer token | Update a movie |
| DELETE | `/api/resources/:id` | Bearer token | Delete a movie |

### GET `/api/resources`

**Query parameters**

| Parameter | Type | Description |
|---|---|---|
| `page` | number | Page number; defaults to 1 and is clamped to at least 1 |
| `limit` | number | Page size; defaults to 10 and is clamped between 1 and 100 |
| `genre` | string | Case-insensitive genre filter |
| `year` | integer | Exact release year; invalid non-integer values return `400` |
| `sortBy` | string | `year`, `rating` or `title`; defaults to `title` |
| `order` | string | `desc` for descending; otherwise ascending |

**Example:** `GET /api/resources?page=1&limit=5&genre=Drama&sortBy=year&order=desc`

**Success — `200 OK`**

```json
{
  "success": true,
  "page": 1,
  "limit": 5,
  "totalMovies": 156,
  "totalPages": 32,
  "count": 5,
  "data": [
    {
      "_id": "MONGOOSE_OBJECT_ID",
      "id": 101,
      "title": "Example Film",
      "genre": "Drama",
      "genres": ["Drama"],
      "year": 2024,
      "rating": 8.2,
      "director": "Example Director"
    }
  ]
}
```

**Relevant errors:** `400` invalid `year`; `500` could not retrieve movies.

### GET `/api/resources/:id`

Retrieves a movie using its numeric `id` field (not its MongoDB `_id`).

**Path parameter:** `id` — integer movie dataset ID.

**Success — `200 OK`**

```json
{
  "success": true,
  "data": {
    "_id": "MONGOOSE_OBJECT_ID",
    "id": 101,
    "title": "Example Film",
    "year": 2024,
    "rating": 8.2
  }
}
```

**Relevant errors:** `400` ID is not numeric; `404` movie not found; `500` retrieval failed.

### POST `/api/resources`

Creates a movie. Bearer token required.

**JSON body**

```json
{
  "id": 999999,
  "title": "Phase 4 Testing Movie",
  "genre": "Drama",
  "genres": ["Drama", "Mystery"],
  "year": 2026,
  "rating": 8.5,
  "director": "Test Director",
  "metadata": {
    "description": "Example movie record"
  },
  "imageUrl": "https://example.com/poster.jpg",
  "imageAlt": "Example movie poster",
  "imageSource": "Example source",
  "imageCreditUrl": "https://example.com"
}
```

Required: `id` (integer) and non-empty `title` (string). Optional supported fields: `year` (number), `rating` (number), `genre`, `genres`, `director`, `metadata`, `imageUrl`, `imageAlt`, `imageSource`, `imageCreditUrl`.

**Success — `201 Created`**

```json
{
  "success": true,
  "message": "Movie created successfully",
  "data": {
    "_id": "MONGOOSE_OBJECT_ID",
    "id": 999999,
    "title": "Phase 4 Testing Movie"
  }
}
```

**Relevant errors:** `400` missing/invalid fields or database validation error; `401` missing/invalid/expired token; `409` movie ID already exists.

### PUT `/api/resources/:id`

Updates an existing movie. Bearer token required.

**Path parameter:** `id` — integer movie dataset ID.

**JSON body:** Supply one or more supported fields: `title`, `genre`, `genres`, `year`, `rating`, `director`, `metadata`, `imageUrl`, `imageAlt`, `imageSource`, `imageCreditUrl`. The immutable dataset `id` is not updated.

**Example body**

```json
{
  "title": "Phase 4 Testing Movie - Updated",
  "rating": 9,
  "director": "Test Director"
}
```

**Success — `200 OK`**

```json
{
  "success": true,
  "message": "Movie updated successfully",
  "data": {
    "_id": "MONGOOSE_OBJECT_ID",
    "id": 999999,
    "title": "Phase 4 Testing Movie - Updated",
    "rating": 9
  }
}
```

**Relevant errors:** `400` invalid ID, no supported fields, or validation error; `401` authentication failure; `404` movie not found.

### DELETE `/api/resources/:id`

Deletes a movie by numeric dataset ID. Bearer token required.

**Success — `200 OK`**

```json
{
  "success": true,
  "message": "Movie deleted successfully"
}
```

**Relevant errors:** `400` invalid numeric ID; `401` authentication failure; `404` movie not found; `500` deletion failure.

## 3. Research Dossiers

Base path: `/api/research-dossiers`

**Authentication and ownership:** All five dossier routes require a valid Bearer token. The server assigns the authenticated user's ID on creation and scopes reads, updates and deletion to that user's records. A dossier belonging to another user is not returned; the route responds `404 Dossier not found`.

### Route summary

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/research-dossiers` | Bearer token | List the current user's dossiers |
| GET | `/api/research-dossiers/:id` | Bearer token + ownership | Retrieve one owned dossier |
| POST | `/api/research-dossiers` | Bearer token | Create a dossier for the current user |
| PUT | `/api/research-dossiers/:id` | Bearer token + ownership | Update an owned dossier |
| DELETE | `/api/research-dossiers/:id` | Bearer token + ownership | Delete an owned dossier |

### GET `/api/research-dossiers`

Returns dossiers belonging to the authenticated user and populates the linked movie.

**Success — `200 OK`**

```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "_id": "DOSSIER_OBJECT_ID",
      "title": "Example Research",
      "description": "Research notes",
      "movie": "POPULATED_MOVIE_DOCUMENT",
      "userId": "CURRENT_USER_OBJECT_ID",
      "researchQuestions": ["What themes appear in the film?"],
      "observations": ["Example observation"]
    }
  ]
}
```

**Relevant errors:** `401` authentication failure; `500` database error.

### GET `/api/research-dossiers/:id`

**Path parameter:** `id` — MongoDB ObjectId of the dossier.

**Success — `200 OK`**

```json
{
  "success": true,
  "data": {
    "_id": "DOSSIER_OBJECT_ID",
    "title": "Example Research",
    "description": "Research notes",
    "researchQuestions": [],
    "observations": []
  }
}
```

**Relevant errors:** `400` malformed ObjectId; `401` authentication failure; `404` dossier not found or not owned by the current user; `500` database error.

### POST `/api/research-dossiers`

Creates a dossier owned by the authenticated user. The server supplies `userId`; clients must not set ownership.

**JSON body**

```json
{
  "title": "Example Research",
  "description": "Research notes for a selected movie",
  "movie": "EXISTING_MOVIE_MONGOOSE_OBJECT_ID",
  "researchQuestions": ["What themes appear in the film?"],
  "observations": ["Example observation"]
}
```

`title` is required by the dossier model. `description` defaults to an empty string; `researchQuestions` and `observations` default to empty arrays; `movie` is optional.

**Success — `201 Created`**

```json
{
  "success": true,
  "data": {
    "_id": "DOSSIER_OBJECT_ID",
    "title": "Example Research",
    "description": "Research notes",
    "researchQuestions": [],
    "observations": [],
    "userId": "CURRENT_USER_OBJECT_ID"
  }
}
```

**Relevant errors:** `400` validation or database error; `401` authentication failure.

### PUT `/api/research-dossiers/:id`

Updates an owned dossier. Supported body fields: `title`, `description`, `movie`, `researchQuestions`, `observations`.

**Example body**

```json
{
  "title": "Updated Research",
  "description": "Updated research notes",
  "researchQuestions": ["Updated question"],
  "observations": ["Updated observation"]
}
```

**Success — `200 OK`**

```json
{
  "success": true,
  "data": {
    "_id": "DOSSIER_OBJECT_ID",
    "title": "Updated Research",
    "description": "Updated research notes"
  }
}
```

**Relevant errors:** `400` malformed ObjectId or validation error; `401` authentication failure; `404` dossier not found or not owned by current user.

### DELETE `/api/research-dossiers/:id`

Deletes an owned dossier.

**Success — `200 OK`**

```json
{
  "success": true,
  "message": "Dossier deleted successfully"
}
```

**Relevant errors:** `400` malformed ObjectId; `401` authentication failure; `404` dossier not found or not owned by current user.

## 4. Film Locations (Geospatial API)

Base path: `/api/film-locations`

Location coordinates use GeoJSON `Point` format. Coordinate order is **[longitude, latitude]**. The FilmLocation model defines a MongoDB `2dsphere` index on `coordinates`.

### Route summary

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/film-locations` | Public | List locations, optionally filtered by city/country |
| GET | `/api/film-locations/near` | Public | Find locations within a distance of a point |
| POST | `/api/film-locations` | Bearer token | Add a filming location |

### GET `/api/film-locations`

**Query parameters:** `city` (optional, case-insensitive partial match); `country` (optional, case-insensitive partial match).

**Example:** `GET /api/film-locations?city=Montreal&country=Canada`

**Success — `200 OK`**

```json
{
  "success": true,
  "count": 1,
  "data": [
    {
      "_id": "LOCATION_OBJECT_ID",
      "locationName": "Example filming site",
      "city": "Montreal",
      "country": "Canada",
      "coordinates": {
        "type": "Point",
        "coordinates": [-73.5673, 45.5017]
      },
      "movie": {
        "_id": "MOVIE_OBJECT_ID",
        "title": "Example Film",
        "year": 2024,
        "genre": "Drama",
        "rating": 8
      }
    }
  ]
}
```

**Relevant errors:** `500` unable to retrieve filming locations.

### GET `/api/film-locations/near`

Finds nearby locations using MongoDB geospatial `$near` against the `2dsphere` index. `maxDistance` is in kilometres and defaults to 50; accepted range is greater than 0 and no more than 500 km.

**Query parameters**

| Parameter | Required | Description |
|---|---|---|
| `longitude` | Yes | Longitude from -180 to 180 |
| `latitude` | Yes | Latitude from -90 to 90 |
| `maxDistance` | No | Search radius in kilometres; defaults to 50, maximum 500 |

**Example:** `GET /api/film-locations/near?longitude=-73.5673&latitude=45.5017&maxDistance=25`

**Success — `200 OK`**

```json
{
  "success": true,
  "search": {
    "longitude": -73.5673,
    "latitude": 45.5017,
    "maxDistanceKm": 25
  },
  "count": 1,
  "data": [
    {
      "_id": "LOCATION_OBJECT_ID",
      "locationName": "Example filming site",
      "city": "Montreal",
      "country": "Canada",
      "coordinates": {
        "type": "Point",
        "coordinates": [-73.5673, 45.5017]
      }
    }
  ]
}
```

**Relevant errors:** `400` missing/out-of-range coordinates or invalid distance; `500` geospatial search failure.

### POST `/api/film-locations`

Adds a filming location linked to an existing Movie document. Bearer token required.

**JSON body**

```json
{
  "movie": "EXISTING_MOVIE_MONGOOSE_OBJECT_ID",
  "locationName": "Example filming site",
  "city": "Montreal",
  "country": "Canada",
  "filmingYear": 2024,
  "description": "Example filming location",
  "coordinates": {
    "type": "Point",
    "coordinates": [-73.5673, 45.5017]
  }
}
```

Required: valid `movie` MongoDB ObjectId, non-empty `locationName`, `city`, `country`, and valid GeoJSON Point coordinates. Optional `filmingYear` must be an integer from 1888 through the next calendar year; `description` is optional. Longitude must be -180 to 180 and latitude -90 to 90.

**Success — `201 Created`**

```json
{
  "success": true,
  "message": "Filming location added successfully",
  "data": {
    "_id": "LOCATION_OBJECT_ID",
    "locationName": "Example filming site",
    "city": "Montreal",
    "country": "Canada",
    "coordinates": {
      "type": "Point",
      "coordinates": [-73.5673, 45.5017]
    },
    "movie": {
      "_id": "MOVIE_OBJECT_ID",
      "title": "Example Film",
      "year": 2024,
      "genre": "Drama",
      "rating": 8
    }
  }
}
```

**Relevant errors:** `400` invalid/missing fields or validation failure; `401` authentication failure; `404` linked movie not found.

## 5. Analytics and Aggregation

Base path: `/api/analytics`

### Route summary

| Method | Endpoint | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/analytics/dashboard` | Bearer token | Filtered analytics dashboard and paginated movie results |
| GET | `/api/analytics/overview` | Public | Overall movie KPIs and five highest-rated movies |
| GET | `/api/analytics/genres` | Public | Aggregate movie counts by genre |
| GET | `/api/analytics/years` | Public | Aggregate movie counts and average ratings by year |

### GET `/api/analytics/dashboard`

Runs a MongoDB aggregation dashboard. Bearer token required.

**Query parameters**

| Parameter | Description |
|---|---|
| `yearFrom`, `yearTo` | Numeric release-year lower/upper bounds |
| `minRating`, `maxRating` | Numeric rating lower/upper bounds |
| `director` | Case-insensitive director match |
| `search` | Case-insensitive title or director search |
| `genre` | Genre filter |
| `sortBy` | `title`, `year`, `rating` or `director`; defaults to `rating` |
| `order` | `asc` for ascending; otherwise descending |
| `page` | Page number; defaults to 1 |
| `limit` | Page size; defaults to 10; maximum 5000 |

**Example:** `GET /api/analytics/dashboard?genre=drama&yearFrom=2000&minRating=6&sortBy=rating&order=desc&page=1&limit=10`

**Success — `200 OK`** (illustrative shape; arrays and values depend on database contents)

```json
{
  "success": true,
  "data": {
    "summary": {
      "totalMovies": 156,
      "averageRating": 5.27,
      "highestRating": 10,
      "lowestRating": 1,
      "earliestYear": 1920,
      "latestYear": 2026
    },
    "genres": [
      { "genre": "drama", "count": 20 }
    ],
    "years": [
      { "year": 2024, "movieCount": 5, "averageRating": 7.2 }
    ],
    "directors": [
      { "director": "Example Director", "movieCount": 3, "averageRating": 7.5 }
    ],
    "ratings": [
      { "range": "6–8", "count": 12 }
    ],
    "movies": [
      {
        "_id": "MONGOOSE_OBJECT_ID",
        "id": 101,
        "title": "Example Film",
        "year": 2024,
        "genre": "Drama",
        "genres": ["Drama"],
        "director": "Example Director",
        "rating": 8
      }
    ],
    "pagination": {
      "currentPage": 1,
      "pageSize": 10,
      "totalMovies": 20,
      "totalPages": 2
    },
    "filters": {
      "genres": ["Drama"],
      "directors": ["Example Director"]
    }
  }
}
```

**Relevant errors:** `401` authentication failure; `500` dashboard aggregation failed. Numeric filter strings that cannot be parsed are ignored by the current filter helper rather than rejected.

### GET `/api/analytics/overview`

Returns overall summary statistics and the five highest-rated movies.

**Success — `200 OK`**

```json
{
  "success": true,
  "data": {
    "totalMovies": 156,
    "averageRating": 5.27,
    "highestRating": 10,
    "earliestYear": 1920,
    "latestYear": 2026,
    "highestRatedMovies": [
      {
        "title": "Example Film",
        "rating": 10,
        "year": 2024,
        "director": "Example Director"
      }
    ]
  }
}
```

**Relevant errors:** `500` overview aggregation failed.

### GET `/api/analytics/genres`

Returns movie counts grouped by normalized genre.

**Success — `200 OK`**

```json
{
  "success": true,
  "count": 2,
  "data": [
    { "genre": "drama", "count": 35 },
    { "genre": "comedy", "count": 21 }
  ]
}
```

**Relevant errors:** `500` genre aggregation failed.

### GET `/api/analytics/years`

Returns movie counts and average ratings grouped by numeric release year.

**Success — `200 OK`**

```json
{
  "success": true,
  "count": 2,
  "data": [
    { "year": 2023, "movieCount": 8, "averageRating": 6.75 },
    { "year": 2024, "movieCount": 12, "averageRating": 7.1 }
  ]
}
```

**Relevant errors:** `500` yearly aggregation failed.

## 6. Health Check

The health check is registered directly in `server.js`, outside the route modules.

### GET `/api/health`

Public endpoint used to verify that the deployed API process is responding.

**Success — `200 OK`**

```json
{
  "success": true,
  "message": "CineQuest API is running"
}
```

## 7. Common Authentication and Error Behaviour

- Protected endpoints use `Authorization: Bearer <JWT_TOKEN>`.
- Missing Bearer header returns `401` with `Authentication required. Provide a Bearer token.`
- Invalid or expired JWT returns `401` with `Invalid or expired token`.
- Dossier endpoints additionally restrict each operation to the authenticated user's own records.
- Duplicate movie dataset IDs return `409` on movie creation.
- A syntactically valid but nonexistent movie/dossier/location reference can return `404` where the route explicitly checks for it.
- Unexpected database/aggregation failures generally return `500`; validation failures commonly return `400`.

## 8. Implementation Notes

- Movie records use the numeric `id` field for `/api/resources/:id`; MongoDB `_id` is a separate identifier used for document references.
- Film locations store GeoJSON points in `[longitude, latitude]` order and the model declares a `2dsphere` index.
- The analytics endpoints use MongoDB aggregation stages such as `$match`, `$group`, `$facet`, `$unwind`, `$bucket`, `$sort`, `$project` and `$count`.
- Registration and login endpoints are rate-limited in `server.js` (10 attempts per 15-minute window).
- The deployed base URL documented above should be configured as the `baseUrl` variable in the Postman collection.

## 9. Source Files Covered

- `server.js`
- `routes/authRoutes.js`
- `routes/resourceRoutes.js`
- `routes/dossierRoutes.js`
- `routes/filmLocationRoutes.js`
- `routes/analyticsRoutes.js`
- `middleware/auth.js`
- `models/Movie.js`
- `models/User.js`
- `models/dossier.js`
- `models/FilmLocation.js`
