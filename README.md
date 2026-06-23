# Spring Boot Chat Application

🚀 **Live App**: [springboot-chatapp-iota.vercel.app](https://springboot-chatapp-iota.vercel.app)

## Overview
A modern real‑time chat application built with **Spring Boot** (WebSocket & STOMP) on the backend and a **React + Vite** frontend. The UI has been refreshed with a premium dark‑mode glass‑morphic design, ensuring high contrast and readability.

## Features
- Real‑time messaging with WebSocket
- Peer‑to‑peer file sharing (images, videos)
- Dark‑mode glass‑morphic UI with smooth micro‑animations
- Responsive layout for desktop and mobile
- Secure authentication flow

## Screenshots
### Login Screen
![Login Screen](login_screen.png)

### Global Chatroom Interface
![Chatroom Screen](chatroom_screen.png)

### Active Messaging Feed
![Active Chat](chat_active.png)

## Installation
### Backend (Spring Boot)
```bash
# Navigate to the backend directory
cd chatroom-backend

# Build and run the application (requires Java 21)
mvn clean install
mvn spring-boot:run
```
The backend will start on `http://localhost:8080`.

### Frontend (React Vite)
```bash
# Navigate to the UI directory
cd chatroom-ui

# Install dependencies
npm install

# Run the development server
npm run dev
```
The frontend will be available at `http://localhost:5173` and will automatically connect to the backend.

## Usage
1. Open the UI in a browser and log in with any username.
2. Join a chatroom and start sending messages.
3. Use the attachment button to share images or videos with other participants.

## License
This project is licensed under the MIT License.
