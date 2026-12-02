# Architecture Overview

NEXUS AI is organized as a separate React/Vite frontend and FastAPI backend.
The frontend communicates with the versioned API through a shared Axios client.
The backend is divided into focused packages for API routes, domain models,
schemas, services, security, retrieval-augmented generation, agents, and utilities.

PostgreSQL with pgvector, Gemini, document parsing, and multi-agent workflows are
planned dependencies. Their application behavior will be added in later phases.
