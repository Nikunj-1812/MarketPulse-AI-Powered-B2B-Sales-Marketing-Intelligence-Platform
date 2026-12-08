# MarketPulse — Entity-Relationship Diagram (`docs/ER_DIAGRAM.md`)

```mermaid
erDiagram
    USERS {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string role
        string status
        int tokenVersion
        date lastLoginAt
        date createdAt
    }

    COMPANIES {
        ObjectId _id PK
        string name
        string website
        string industry
        string location
        int employeeCount
        number annualRevenue
        string size
        string status
        int intentScore
        string intentLevel
        string demoVisitorKey UK
        ObjectId assignedTo FK
        ObjectId createdBy FK
        boolean isArchived
        date createdAt
    }

    CONTACTS {
        ObjectId _id PK
        string firstName
        string lastName
        string email
        string phone
        string designation
        ObjectId companyId FK
        ObjectId createdBy FK
        date createdAt
    }

    LEADS {
        ObjectId _id PK
        string title
        ObjectId companyId FK
        ObjectId contactId FK
        ObjectId assignedTo FK
        ObjectId createdBy FK
        ObjectId campaignId FK
        string source
        string status
        number estimatedValue
        date followUpAt
        date convertedAt
        date createdAt
    }

    ACTIVITIES {
        ObjectId _id PK
        ObjectId companyId FK
        string visitorId
        string sessionId
        string eventType
        string page
        int pointsAwarded
        int repeatBonusAwarded
        string idempotencyKey UK
        boolean isSimulated
        date occurredAt
    }

    CAMPAIGNS {
        ObjectId _id PK
        string name
        string description
        string targetIndustry
        string targetLocation
        int minimumIntentScore
        int targetConversions
        date startDate
        date endDate
        string status
        ObjectId createdBy FK
        boolean isArchived
        date createdAt
    }

    CAMPAIGN_ACCOUNTS {
        ObjectId _id PK
        ObjectId campaignId FK
        ObjectId companyId FK
        ObjectId addedBy FK
        string selectionMode
        int intentScoreAtEntry
        int simulatedTouches
        date createdAt
    }

    TASKS {
        ObjectId _id PK
        string title
        string description
        ObjectId assignedTo FK
        ObjectId createdBy FK
        ObjectId companyId FK
        ObjectId leadId FK
        string priority
        date dueAt
        string status
        date completedAt
        date createdAt
    }

    NOTIFICATIONS {
        ObjectId _id PK
        ObjectId recipientId FK
        string type
        string title
        string message
        string relatedEntityType
        ObjectId relatedEntityId
        boolean isRead
        date readAt
        string dedupeKey
        date createdAt
    }

    USERS ||--o{ COMPANIES : "assigned_to / creates"
    USERS ||--o{ LEADS : "assigned_to / creates"
    USERS ||--o{ CAMPAIGNS : "creates"
    USERS ||--o{ TASKS : "assigned_to / creates"
    USERS ||--o{ NOTIFICATIONS : "receives"

    COMPANIES ||--o{ CONTACTS : "has"
    COMPANIES ||--o{ LEADS : "generates"
    COMPANIES ||--o{ ACTIVITIES : "tracks"
    COMPANIES ||--o{ CAMPAIGN_ACCOUNTS : "targeted_in"
    COMPANIES ||--o{ TASKS : "related_to"

    CONTACTS o|--o{ LEADS : "primary_contact"
    CAMPAIGNS ||--o{ CAMPAIGN_ACCOUNTS : "includes"
    CAMPAIGNS o|--o{ LEADS : "attributes"
    LEADS o|--o{ TASKS : "follow_up_for"
```

## Cardinality Summary

1. **Company → Contacts (`1:N`)**: One company can have multiple stakeholder contacts; every contact belongs to exactly one company.
2. **Company → Leads (`1:N`)**: One company can have multiple sales opportunities over time; each lead references a required `companyId` and an optional `contactId`.
3. **Company → Activities (`1:N`)**: Website events recorded from the Jewellery ERP Demo Website belong to the associated target company.
4. **Campaign ↔ Company via `CampaignAccounts` (`M:N`)**: A campaign targets multiple companies, and a company can belong to multiple campaigns. `{ campaignId, companyId }` is enforced as unique.
5. **User → Leads / Tasks / Notifications (`1:N`)**: Users own assigned leads, assigned tasks, and personal notification feeds.
