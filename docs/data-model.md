# Data Model

```mermaid
erDiagram
    USER }|--|{ MOUNTAIN : "priljubljeno / obiskano"
    MOUNTAIN ||--|{ ROUTE : "ima_smeri"

    USER {
        int id PK
        string email UK
        string username
    }
    
    MOUNTAIN {
        int id PK
        string name
        int elevation
        string description
    }
    
    ROUTE {
        int id PK
        string name
        string difficulty
        int mountain_id FK
    }
