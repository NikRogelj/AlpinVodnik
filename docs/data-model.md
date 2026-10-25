# Data Model

Replace the example with your own model. Requirements: at least 3 entities, one 1:N and one M:N relationship.

```mermaid
erDiagram
    USER ||--o{ ORDER : places
    ORDER ||--|{ ORDER_ITEM : contains
    PRODUCT ||--o{ ORDER_ITEM : "appears in"

    USER {
        int id PK
        string email UK
        string role
        string username
    }
    MOUNTAIN {
        int id PK
        string ime 
    }

```

## Entities

| Entity | Description | Important rules / constraints |
|--------|-------------|-------------------------------|
| | | |

## Business rules
<!-- e.g. "A room cannot have two bookings that overlap in time." -->
