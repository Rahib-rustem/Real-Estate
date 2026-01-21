# Real Estate Platform Documentation

**Platform Name**: Real Estate Listing Platform
**Version**: 2.0
**Last Updated**: January 21, 2026

---

## Quick Navigation

### Getting Started
**New to the project?** Start here:
1. [Setup & Troubleshooting](./setup/SETUP_AND_TROUBLESHOOTING.md) - Complete setup guide
2. [API Server Start Guide](./setup/API_SERVER_START_GUIDE.md) - How to start the API server
3. [Credentials](./setup/CREDENTIALS.md) - API keys and credentials

### For Developers
- [API Documentation](./api/API.md) - Complete API reference
- [Notification Types](./api/NOTIFICATION_TYPES_DOCUMENTATION.md) - All notification types
- [Database Schema](./database/DATABASE.md) - Database structure and relationships

### For Product Managers & Business
- [User Tier System](./features/USER_TIER_SYSTEM_EXPLAINED.md) - How user tiers work
- [Promotion System Analysis](./features/PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md) - Complete promotion system documentation
- [Content Moderation](./features/MODERATION_COMPLETE.md) - AI-powered moderation system

### For Designers & Frontend
- [Homepage Design Best Practices](./public/HOMEPAGE_DESIGN_BEST_PRACTICES.md) - Comprehensive homepage design guide
- [Design System Guide](./public/DESIGN_SYSTEM_GUIDE.md) - Complete design system documentation
- [SEO Optimization Guide](./public/SEO_OPTIMIZATION_GUIDE.md) - SEO implementation guide
- [Performance Optimization](./public/NEXTJS_PERFORMANCE_OPTIMIZATION.md) - Frontend performance tips

### For Admin Panel
- [Admin Panel Guide](./admin/ADMIN_PANEL_COMPREHENSIVE_GUIDE.md) - Complete admin panel documentation
- [Admin Panel Overview](./admin/ADMIN_PANEL.md) - Quick reference for routes and structure
- [Admin TODO](./admin/ADMIN_TODO.md) - Current admin panel tasks

### Priority Tasks
- [Priority Overview](./prioritets/README.md) - All prioritized tasks
- [Critical Tasks](./prioritets/criticals/) - Must complete before launch
- [Need To Do](./prioritets/needtodo/) - Important improvements
- [Optional](./prioritets/optionals/) - Nice-to-have features

---

## Documentation Structure

### [setup/](./setup/) - Setup & Installation
**Everything needed to get the platform running**

| File | Description | When to Use |
|------|-------------|-------------|
| [SETUP_AND_TROUBLESHOOTING.md](./setup/SETUP_AND_TROUBLESHOOTING.md) | Complete platform setup guide | First-time setup |
| [API_SERVER_START_GUIDE.md](./setup/API_SERVER_START_GUIDE.md) | How to start the API server | Starting the backend |
| [DATABASE_SETUP_FIX.md](./setup/DATABASE_SETUP_FIX.md) | Database connection troubleshooting | Database issues |
| [MINIO_SETUP.md](./setup/MINIO_SETUP.md) | MinIO (S3) storage setup | File upload setup |
| [SIGHTENGINE_SETUP.md](./setup/SIGHTENGINE_SETUP.md) | AI image/video moderation setup | Enabling content moderation |
| [CREDENTIALS.md](./setup/CREDENTIALS.md) | API keys and credentials | Setting up integrations |
| [MIGRATION_INSTRUCTIONS.md](./setup/MIGRATION_INSTRUCTIONS.md) | Database migration guide | Running migrations |
| [ARCHITECTURE_RECOMMENDATIONS.md](./setup/ARCHITECTURE_RECOMMENDATIONS.md) | Architecture best practices | Planning changes |
| [REFACTORING_EXAMPLE.md](./setup/REFACTORING_EXAMPLE.md) | Code refactoring examples | Code improvements |

---

### [api/](./api/) - API Documentation
**Backend API endpoints and usage**

| File | Description | When to Use |
|------|-------------|-------------|
| [API.md](./api/API.md) | Complete API reference | API integration, endpoint reference |
| [NOTIFICATION_TYPES_DOCUMENTATION.md](./api/NOTIFICATION_TYPES_DOCUMENTATION.md) | All notification types and categories | Implementing notifications |
| [NOTIFICATION_BEST_PRACTICES.md](./api/NOTIFICATION_BEST_PRACTICES.md) | Notification implementation guide | Best practices |
| [NOTIFICATION_MENU_REVIEW.md](./api/NOTIFICATION_MENU_REVIEW.md) | Notification menu analysis | UI implementation |

---

### [admin/](./admin/) - Admin Panel Documentation
**Administrative dashboard documentation**

| File | Description | When to Use |
|------|-------------|-------------|
| [ADMIN_PANEL_COMPREHENSIVE_GUIDE.md](./admin/ADMIN_PANEL_COMPREHENSIVE_GUIDE.md) | Complete admin panel guide & roadmap | Understanding admin features |
| [ADMIN_PANEL.md](./admin/ADMIN_PANEL.md) | Quick reference - routes & structure | Quick lookup |
| [ADMIN_PANEL_HEALTH_CHECK.md](./admin/ADMIN_PANEL_HEALTH_CHECK.md) | Admin panel health check report | System audit |
| [ADMIN_PANEL_STATUS.md](./admin/ADMIN_PANEL_STATUS.md) | Design system implementation status | Tracking progress |
| [ADMIN_TODO.md](./admin/ADMIN_TODO.md) | Current admin panel tasks | Task tracking |
| [AUDIT_LOG_ENHANCEMENT.md](./admin/AUDIT_LOG_ENHANCEMENT.md) | Audit log system documentation | Audit implementation |
| [AUDIT_LOG_FIXES.md](./admin/AUDIT_LOG_FIXES.md) | Audit log fixes and improvements | Debugging |
| [AUDIT_LOG_INTEGRATION_COMPLETE.md](./admin/AUDIT_LOG_INTEGRATION_COMPLETE.md) | Audit log integration guide | Integration |

---

### [features/](./features/) - Feature Documentation
**Detailed documentation for major features**

| File | Description | Status | When to Use |
|------|-------------|--------|-------------|
| [MODERATION_COMPLETE.md](./features/MODERATION_COMPLETE.md) | Complete moderation system | **ACTIVE** | Understanding AI moderation |
| [MODERATION_STATUS.md](./features/MODERATION_STATUS.md) | Moderation system overview | **ACTIVE** | Quick reference |
| [CONTENT_MODERATION_SYSTEM_COMPREHENSIVE_GUIDE.md](./features/CONTENT_MODERATION_SYSTEM_COMPREHENSIVE_GUIDE.md) | In-depth moderation analysis | **ACTIVE** | Deep dive into moderation |
| [PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md](./features/PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md) | Complete promotion system analysis | **ACTIVE** | Understanding VIP/Premium/Marked |
| [USER_TIER_SYSTEM_EXPLAINED.md](./features/USER_TIER_SYSTEM_EXPLAINED.md) | User tier system (NEW/VERIFIED/PREMIUM/AGENT) | **ACTIVE** | Understanding user approval flow |
| [KOMPLEKS_LISTINGS_GUIDE.md](./features/KOMPLEKS_LISTINGS_GUIDE.md) | Residential complex listings | **ACTIVE** | Complex/building management |
| [LISTING_APPROVAL_SYSTEM_INVESTIGATION.md](./features/LISTING_APPROVAL_SYSTEM_INVESTIGATION.md) | Listing approval system analysis | **ACTIVE** | Approval flow debugging |
| [METRO_LANDMARK_ANALYSIS.md](./features/METRO_LANDMARK_ANALYSIS.md) | Metro/landmark feature analysis | **ACTIVE** | Location features |

---

### [public/](./public/) - Public App (Frontend) Documentation
**User interface and experience documentation**

| File | Description | Priority | When to Use |
|------|-------------|----------|-------------|
| [HOMEPAGE_DESIGN_BEST_PRACTICES.md](./public/HOMEPAGE_DESIGN_BEST_PRACTICES.md) | Comprehensive homepage design guide | **HIGH** | Redesigning homepage |
| [DESIGN_SYSTEM_GUIDE.md](./public/DESIGN_SYSTEM_GUIDE.md) | Complete design system documentation | **HIGH** | Component development |
| [SEO_OPTIMIZATION_GUIDE.md](./public/SEO_OPTIMIZATION_GUIDE.md) | SEO implementation guide | **HIGH** | SEO improvements |
| [NEXTJS_PERFORMANCE_OPTIMIZATION.md](./public/NEXTJS_PERFORMANCE_OPTIMIZATION.md) | Frontend performance optimization | MEDIUM | Improving page speed |
| [SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md](./public/SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md) | How to display promoted listings | MEDIUM | Search results design |
| [HOMEPAGE_ANALYSIS.md](./public/HOMEPAGE_ANALYSIS.md) | Homepage comparison with bina.az | MEDIUM | Homepage planning |
| [FOOTER_ANALYSIS.md](./public/FOOTER_ANALYSIS.md) | Footer best practices | MEDIUM | Footer design |
| [FILTER_ANALYSIS.md](./public/FILTER_ANALYSIS.md) | Filter system analysis | MEDIUM | Filter improvements |
| [DESIGN_SYSTEM_IMPLEMENTATION_PROGRESS.md](./public/DESIGN_SYSTEM_IMPLEMENTATION_PROGRESS.md) | Implementation tracking | LOW | Progress tracking |
| [IMPLEMENTATION_SUMMARY.md](./public/IMPLEMENTATION_SUMMARY.md) | Implementation overview | LOW | Summary reference |
| [QUICK_START_GUIDE.md](./public/QUICK_START_GUIDE.md) | Quick start guide | LOW | Quick reference |

---

### [database/](./database/) - Database Documentation
**Database schema and structure**

| File | Description | When to Use |
|------|-------------|-------------|
| [DATABASE.md](./database/DATABASE.md) | Complete database schema | Understanding data models |

---

### [research/](./research/) - Research & Analysis
**Competitive analysis and business research**

| File | Description | When to Use |
|------|-------------|-------------|
| [BINA_AZ_DUPLICATE_RULES.md](./research/BINA_AZ_DUPLICATE_RULES.md) | Bina.az duplicate detection rules | Understanding competitor rules |
| [KOMPLEKS_STRUCTURE_COMPARISON.md](./research/KOMPLEKS_STRUCTURE_COMPARISON.md) | Complex listing structure analysis | Planning complex features |
| [NEXTJS_VS_LARAVEL_ANALYSIS.md](./research/NEXTJS_VS_LARAVEL_ANALYSIS.md) | Technology stack comparison | Architecture decisions |

---

### [prioritets/](./prioritets/) - Priority Tasks
**Organized task lists by priority level**

| Folder | Description | Tasks |
|--------|-------------|-------|
| [criticals/](./prioritets/criticals/) | Must complete before launch | 15 tasks |
| [needtodo/](./prioritets/needtodo/) | Important improvements | 30 tasks |
| [optionals/](./prioritets/optionals/) | Nice-to-have features | 47 tasks |

Each folder contains: `API.md`, `ADMIN.md`, `PUBLIC.md`

---

### [archive/](./archive/) - Archived Documentation
**Old documentation kept for reference (may be outdated)**

| File | Description | Archived Date |
|------|-------------|---------------|
| CURRENT_SERVER_STATUS.md | Old server status | Jan 15, 2026 |
| DUPLICATE_LISTING_FIXES.md | Old duplicate detection fixes | Jan 15, 2026 |
| KOMPLEKS_SCRAPING_FIXED.md | Old scraping fix documentation | Jan 15, 2026 |
| PROMOTION_IMPROVEMENTS_SUMMARY.md | Old promotion docs | Jan 15, 2026 |
| PROMOTION_SORTING_LOGIC_VERIFICATION.md | Old promotion sorting docs | Jan 15, 2026 |
| TEST_PROMOTED_LISTINGS.md | Temporary test documentation | Jan 15, 2026 |
| MASTER_PROJECT_STATUS.md | Historical project status | Jan 21, 2026 |
| FINAL_SYSTEM_STATUS.md | Old system status report | Jan 21, 2026 |
| IMPLEMENTATION_STATUS_REPORT.md | Old implementation report | Jan 21, 2026 |
| COMPLETE_ANSWERS_TO_YOUR_QUESTIONS.md | Q&A session archive | Jan 21, 2026 |
| INTEGRATION_COMPLETE.md | Integration completion report | Jan 21, 2026 |
| SYSTEM_STATUS_SUMMARY.md | System status snapshot | Jan 21, 2026 |
| MODERATION_SYSTEM_FINAL_STATUS.md | Moderation status snapshot | Jan 21, 2026 |
| ENABLE_IMAGE_MODERATION_NOW.md | Image moderation setup (old) | Jan 21, 2026 |
| FREE_MODERATION_QUICK_START.md | Free moderation setup (old) | Jan 21, 2026 |
| IMAGE_MODERATION_SETUP_GUIDE.md | Image moderation setup (old) | Jan 21, 2026 |
| INSTALL_FREE_MODERATION.md | Moderation install guide (old) | Jan 21, 2026 |
| SESSION_PROGRESS.md | Session progress snapshot | Jan 21, 2026 |
| IMPLEMENTATION_COMPLETE.md | Implementation snapshot | Jan 21, 2026 |
| HOMEPAGE_IMPLEMENTATION_SUMMARY.md | Homepage implementation snapshot | Jan 21, 2026 |
| DESIGN_SYSTEM_COMPLETE.md | Design system snapshot | Jan 21, 2026 |

---

## System Overview

### What This Platform Does
A comprehensive real estate listing platform with:
- Property listings (sale & rent)
- User tiers (NEW -> VERIFIED -> PREMIUM -> AGENT)
- AI-powered content moderation (text, images, videos)
- Promotion system (VIP, Premium, Marked)
- Duplicate detection (bina.az rules)
- Real-time notifications (WebSocket)
- Payment integration (Stripe)
- Residential complex management
- Advanced search and filters
- Multilingual support (AZ, EN, RU)

### Technology Stack

**Backend:**
- NestJS (TypeScript)
- PostgreSQL + TypeORM
- Redis caching
- WebSocket (Socket.IO)

**AI/ML Services:**
- OpenAI API (text moderation) - $0/month
- Sightengine API (image/video) - FREE tier: 500/month
- Local profanity detection - $0/month

**Frontend:**
- Next.js 14 (Public app) - Port 9004 dev, 9005 prod
- React 18 + Vite (Admin app) - Port 9000 dev, 9001 prod
- TailwindCSS
- TypeScript

**Backend API:**
- NestJS - Port 9002 dev, 9003 prod

**Storage:**
- MinIO (S3-compatible)
- Cloudinary (optional)

**Payments:**
- Stripe (production)
- Mock provider (development)

---

## Content Moderation Flow

```
User Creates Listing
        |
[1] Profanity Check (instant, local)
        |
[2] Image Moderation (Sightengine AI)
        |
[3] Video Moderation (Sightengine AI)
        |
[4] Text Moderation (OpenAI API)
        |
[5] Duplicate Detection (bina.az rules)
        |
[6] Validation (field checks)
        |
[7] User Tier Logic (auto-approve or pending)
        |
    RESULT: APPROVED or REJECTED
```

---

## Promotion Priority Flow

```
Search Results Ordered By:

1. VIP (TOP_PLACEMENT)
   |
2. Premium (FEATURED)
   |
3. Marked (HIGHLIGHT)
   |
4. Regular Listings
```

**Within each tier:** Sorted by user's preference (price, date, etc.)

---

## Documentation Standards

When adding new documentation:
1. Place in appropriate folder (setup/api/admin/features/database/public/research)
2. Use clear, descriptive filenames (UPPERCASE_WITH_UNDERSCORES.md)
3. Update this README with link and description
4. Include "Last Updated" date in document
5. Add to relevant section above

---

**Documentation Maintained By:** Development Team
**Last Major Update:** January 21, 2026
**Next Review:** February 21, 2026
