# Architecture

## Components

```mermaid
graph LR
    subgraph Clients
        C1["Agent chat /<br/>MCP client"]
        C2["Web app<br/>(React + Tailwind)"]
        C3["Mobile app<br/>(React Native)"]
    end

    subgraph Cloud
        A1["Agent<br/>(LangChain)"]
        API["REST API<br/>(FastAPI)"]
        DB[("Managed database<br/>(PostgreSQL)")]
        
        A1 -- "tools, user's token" --> API
        API --> DB
    end

    LLM["LLM provider<br/>(OpenAI)"]

    C1 --> A1
    C2 -- "HTTPS" --> API
    C3 -- "HTTPS + bearer token" --> API
    A1 --> LLM
```

Update this diagram as the system evolves.

## Layers (backend)
<!-- Presentation → business logic → data access. Name the main projects/modules. -->

## Authentication & authorization
<!-- How users log in, which token/cookie, which roles, where checks happen. -->

## Deployment
<!-- Cloud services used, how CI/CD deploys, where secrets live, where logs are. -->

```mermaid
graph LR
    D1["Push to main<br/>(GitHub)"] --> D2["GitHub Actions:<br/>build + test"]
    D2 --> D3["Container registry<br/>(Docker / GHCR)"]
    D3 --> D4["Cloud runtime<br/>(Render)"]
    D4 --> D5[("Managed database<br/>(Supabase)")]
```
