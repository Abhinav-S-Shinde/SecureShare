# SecureShare

SecureShare is a full-stack file sharing application with authenticated user accounts and guest uploads. It supports password protection, expiry dates, short share links, QR codes, file previews, download tracking, and email sharing.

## Features

- Register and log in with JWT authentication
- Upload files as an authenticated user or guest
- Share files through short `/f/` and `/g/` links
- Protect files with a hashed password
- Set automatic expiry for shared files
- Preview supported files before downloading
- Download files through time-limited signed URLs
- Track uploads and downloads from the user dashboard
- Generate QR codes and send share links by email
- Search, update, and delete uploaded files

## Tech Stack

### Frontend

- React 18
- Vite 5
- React Router
- Redux Toolkit
- Tailwind CSS
- Axios
- React Dropzone
- React Toastify
- React QR Code
- React Share

### Backend

- Node.js
- Express
- MongoDB and Mongoose
- JSON Web Tokens
- bcryptjs
- Multer
- Supabase Storage
- Nodemailer
- ShortID
- QR Code

## Architecture

```text
Browser / React client
        |
        | REST API and JWT
        v
Express server
        |
        +--> MongoDB
        |    - User accounts
        |    - File metadata
        |    - Guest file metadata
        |
        +--> Supabase Storage
             - Uploaded file objects
```

The React application handles authentication, dashboards, uploads, previews, and download pages. The Express API validates requests, manages user and file state, and creates signed download links. MongoDB stores application metadata, while Supabase Storage stores the uploaded file data.

## Project Structure

```text
client/
  src/
    components/       UI and authenticated/guest pages
    config/           Axios configuration
    redux/            Store, slices, and API thunks
    App.jsx           Application routes

server/
  src/
    config/           Supabase configuration
    controllers/      User and file request handlers
    db/               MongoDB connection
    middlewares/      Authentication and upload validation
    models/           Mongoose schemas
    routes/           Express API routes
    app.js            Express middleware setup
    index.js          Server entry point
```

## API Groups

- `/api/users` - registration, login, logout, and user management
- `/api/files/upload` - authenticated file uploads
- `/api/files/upload-guest` - guest file uploads
- `/api/files/f/:shortCode` - authenticated-user file download information
- `/api/files/g/:shortCode` - guest file download information

Protected routes require a JWT in the `Authorization: Bearer <token>` header or the HTTP-only `token` cookie.

## Requirements

- Node.js 18 or newer
- npm
- MongoDB local instance or MongoDB Atlas
- Supabase project with a Storage bucket
- Email account credentials only if email sharing is enabled

## Local Setup

### 1. Install dependencies

```powershell
cd client
npm install

cd ..\server
npm install
```

### 2. Configure the server

Create `server/.env` using `server/.env.sample` as a reference:

```env
MONGODB_URL=mongodb_connection_string
PORT=6600
SERVER_URL=http://localhost:6600/api/files
CLIENT_URL=http://localhost:5173
NODE_ENV=development

JWT_SECRET=replace_with_a_long_random_secret

SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
SUPABASE_BUCKET_NAME=vaultshare-files

MAIL_USER=your_email@gmail.com
MAIL_PASS=your_email_password
BASE_URL=http://localhost:6600
```

Create the configured Supabase bucket before starting the application.

### 3. Start the backend

```powershell
cd server
npm start
```

The API uses `http://localhost:6600` with the sample environment configuration. If `PORT` is omitted, the server falls back to port `5600`.

### 4. Start the frontend

```powershell
cd client
npm run dev
```

The Vite development server uses `http://localhost:5173` by default.

## Upload Limits

- Maximum file size: 10 MB
- Accepted extensions:
  - Images: `.jpg`, `.jpeg`, `.png`, `.webp`
  - Videos: `.mp4`, `.avi`, `.mov`, `.mkv`, `.mk3d`, `.mks`, `.mka`
  - Documents: `.pdf`
