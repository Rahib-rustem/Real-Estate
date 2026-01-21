# Priority Tasks Overview

**Last Updated:** January 21, 2026

---

## Structure

```
docs/prioritets/
├── README.md           # This file
├── criticals/          # Must complete before launch
│   ├── API.md          # Backend critical tasks
│   ├── ADMIN.md        # Admin panel critical tasks
│   └── PUBLIC.md       # Public app critical tasks
├── needtodo/           # Should complete after criticals
│   ├── API.md          # Backend important tasks
│   ├── ADMIN.md        # Admin panel important tasks
│   └── PUBLIC.md       # Public app important tasks
└── optionals/          # Nice-to-have after launch
    ├── API.md          # Backend optional features
    ├── ADMIN.md        # Admin panel optional features
    └── PUBLIC.md       # Public app optional features
```

---

## Priority Levels

### CRITICAL (criticals/)
**Must complete before production launch**

These tasks are blocking issues that prevent the platform from being fully functional or secure.

| App | Tasks | Est. Days |
|-----|-------|-----------|
| API | 5 tasks | 5-7 days |
| Admin | 5 tasks | 4-5 days |
| Public | 5 tasks | 4-5 days |
| **Total** | **15 tasks** | **~15 days** |

### NEED TO DO (needtodo/)
**Should complete after critical tasks**

These are important improvements that enhance functionality and user experience.

| App | Tasks | Est. Days |
|-----|-------|-----------|
| API | 8 tasks | 7-10 days |
| Admin | 10 tasks | 10-15 days |
| Public | 12 tasks | 15-20 days |
| **Total** | **30 tasks** | **~35 days** |

### OPTIONAL (optionals/)
**Nice-to-have after launch**

These are enhancements and new features that would improve the platform but are not required.

| App | Tasks | Est. Days |
|-----|-------|-----------|
| API | 12 tasks | 30+ days |
| Admin | 15 tasks | 40+ days |
| Public | 20 tasks | 60+ days |
| **Total** | **47 tasks** | **130+ days** |

---

## Task Summary by Application

### API Backend
| Priority | Key Tasks |
|----------|-----------|
| Critical | Password endpoint, Email/SMS service, Payment testing, Error standardization |
| Need To Do | Rate limiting, Caching, Documentation, Sanitization, Logging, DB optimization |
| Optional | GraphQL, Elasticsearch, AI recommendations, Multi-currency |

### Admin Panel
| Priority | Key Tasks |
|----------|-----------|
| Critical | Real statistics data, Transaction verification, Moderation performance, RBAC testing |
| Need To Do | Export formats, Bulk notifications, Advanced search, Keyboard shortcuts |
| Optional | Dark mode, AI moderation, Admin chat, Mobile app, Report builder |

### Public App
| Priority | Key Tasks |
|----------|-----------|
| Critical | Password change, Transaction history, Error boundaries, Auth flow, Form validation |
| Need To Do | Real-time notifications, Search enhancement, Gallery, Maps, Comparison, Performance |
| Optional | PWA, Virtual tours, Mortgage calculator, AI chatbot, Voice search, AR features |

---

## Recommended Execution Order

### Phase 1: Critical (Week 1-2)
1. API Critical Tasks
2. Public Critical Tasks
3. Admin Critical Tasks

### Phase 2: Need To Do (Week 3-6)
1. API Security (rate limiting, sanitization)
2. Public UX (notifications, search, gallery)
3. Admin Productivity (exports, bulk actions)

### Phase 3: Optional (Post-Launch)
1. Based on user feedback
2. Based on business priorities
3. Based on resource availability

---

## How to Use These Documents

1. **Review tasks** in each priority folder
2. **Check status** of each task
3. **Mark completed** when done
4. **Update estimates** based on actual progress
5. **Move tasks** between priorities if needed

---

## Quick Links

### Critical Tasks
- [API Critical](./criticals/API.md)
- [Admin Critical](./criticals/ADMIN.md)
- [Public Critical](./criticals/PUBLIC.md)

### Need To Do Tasks
- [API Need To Do](./needtodo/API.md)
- [Admin Need To Do](./needtodo/ADMIN.md)
- [Public Need To Do](./needtodo/PUBLIC.md)

### Optional Tasks
- [API Optional](./optionals/API.md)
- [Admin Optional](./optionals/ADMIN.md)
- [Public Optional](./optionals/PUBLIC.md)

---

**Total Tasks:** 92
**Critical:** 15 tasks (~15 days)
**Need To Do:** 30 tasks (~35 days)
**Optional:** 47 tasks (130+ days)
