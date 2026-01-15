# 📚 Real Estate Platform Documentation

**Platform Name**: Real Estate Listing Platform
**Version**: 2.0
**Last Updated**: January 15, 2026

---

## 📖 Quick Navigation

### 🚀 Getting Started
**New to the project?** Start here:
1. [Setup & Troubleshooting](./setup/SETUP_AND_TROUBLESHOOTING.md) - Complete setup guide
2. [API Server Start Guide](./setup/API_SERVER_START_GUIDE.md) - How to start the API server
3. [Credentials](./setup/CREDENTIALS.md) - API keys and credentials

### 👨‍💻 For Developers
- [API Documentation](./api/API.md) - Complete API reference
- [Database Schema](./database/DATABASE.md) - Database structure and relationships

### 📦 For Product Managers & Business
- [User Tier System](./features/USER_TIER_SYSTEM_EXPLAINED.md) - How user tiers work
- [Promotion System Analysis](./features/PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md) - Complete promotion system documentation
- [Content Moderation](./features/MODERATION_COMPLETE.md) - AI-powered moderation system

### 🎨 For Designers & Frontend
- [Homepage Design Best Practices](./frontend/HOMEPAGE_DESIGN_BEST_PRACTICES.md) - **NEW** - Comprehensive homepage design guide
- [Performance Optimization](./frontend/NEXTJS_PERFORMANCE_OPTIMIZATION.md) - Frontend performance tips

---

## 🗂️ Documentation Structure

### 📁 [setup/](./setup/) - Setup & Installation
**Everything needed to get the platform running**

| File | Description | When to Use |
|------|-------------|-------------|
| [SETUP_AND_TROUBLESHOOTING.md](./setup/SETUP_AND_TROUBLESHOOTING.md) | Complete platform setup guide | First-time setup |
| [API_SERVER_START_GUIDE.md](./setup/API_SERVER_START_GUIDE.md) | How to start the API server | Starting the backend |
| [DATABASE_SETUP_FIX.md](./setup/DATABASE_SETUP_FIX.md) | Database connection troubleshooting | Database issues |
| [MINIO_SETUP.md](./setup/MINIO_SETUP.md) | MinIO (S3) storage setup | File upload setup |
| [SIGHTENGINE_SETUP.md](./setup/SIGHTENGINE_SETUP.md) | AI image/video moderation setup | Enabling content moderation |
| [CREDENTIALS.md](./setup/CREDENTIALS.md) | API keys and credentials | Setting up integrations |

---

### 📁 [api/](./api/) - API Documentation
**Backend API endpoints and usage**

| File | Description | When to Use |
|------|-------------|-------------|
| [API.md](./api/API.md) | Complete API reference | API integration, endpoint reference |

---

### 📁 [features/](./features/) - Feature Documentation
**Detailed documentation for major features**

| File | Description | Status | When to Use |
|------|-------------|--------|-------------|
| [MODERATION_COMPLETE.md](./features/MODERATION_COMPLETE.md) | ✅ **Complete moderation system** | **ACTIVE** | Understanding AI moderation |
| [MODERATION_STATUS.md](./features/MODERATION_STATUS.md) | Moderation system overview | **ACTIVE** | Quick reference |
| [PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md](./features/PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md) | Complete promotion system analysis | **ACTIVE** | Understanding VIP/Premium/Marked |
| [USER_TIER_SYSTEM_EXPLAINED.md](./features/USER_TIER_SYSTEM_EXPLAINED.md) | User tier system (NEW/VERIFIED/PREMIUM/AGENT) | **ACTIVE** | Understanding user approval flow |
| [KOMPLEKS_LISTINGS_GUIDE.md](./features/KOMPLEKS_LISTINGS_GUIDE.md) | Residential complex listings | **ACTIVE** | Complex/building management |

---

### 📁 [database/](./database/) - Database Documentation
**Database schema and structure**

| File | Description | When to Use |
|------|-------------|-------------|
| [DATABASE.md](./database/DATABASE.md) | Complete database schema | Understanding data models |

---

### 📁 [frontend/](./frontend/) - Frontend Documentation
**User interface and experience documentation**

| File | Description | Priority | When to Use |
|------|-------------|----------|-------------|
| [HOMEPAGE_DESIGN_BEST_PRACTICES.md](./frontend/HOMEPAGE_DESIGN_BEST_PRACTICES.md) | **🌟 NEW** - Comprehensive homepage design guide | **HIGH** | **Redesigning homepage** |
| [NEXTJS_PERFORMANCE_OPTIMIZATION.md](./frontend/NEXTJS_PERFORMANCE_OPTIMIZATION.md) | Frontend performance optimization | MEDIUM | Improving page speed |
| [SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md](./frontend/SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md) | How to display promoted listings | MEDIUM | Search results design |

---

### 📁 [research/](./research/) - Research & Analysis
**Competitive analysis and business research**

| File | Description | When to Use |
|------|-------------|-------------|
| [BINA_AZ_DUPLICATE_RULES.md](./research/BINA_AZ_DUPLICATE_RULES.md) | Bina.az duplicate detection rules | Understanding competitor rules |
| [KOMPLEKS_STRUCTURE_COMPARISON.md](./research/KOMPLEKS_STRUCTURE_COMPARISON.md) | Complex listing structure analysis | Planning complex features |
| [NEXTJS_VS_LARAVEL_ANALYSIS.md](./research/NEXTJS_VS_LARAVEL_ANALYSIS.md) | Technology stack comparison | Architecture decisions |

---

### 📁 [archive/](./archive/) - Archived Documentation
**Old documentation kept for reference (may be outdated)**

| File | Description | Archived Date |
|------|-------------|---------------|
| CURRENT_SERVER_STATUS.md | Old server status (see MODERATION_COMPLETE.md) | Jan 15, 2026 |
| DUPLICATE_LISTING_FIXES.md | Old duplicate detection fixes | Jan 15, 2026 |
| KOMPLEKS_SCRAPING_FIXED.md | Old scraping fix documentation | Jan 15, 2026 |
| PROMOTION_IMPROVEMENTS_SUMMARY.md | Old promotion docs (see comprehensive analysis) | Jan 15, 2026 |
| PROMOTION_SORTING_LOGIC_VERIFICATION.md | Old promotion sorting docs | Jan 15, 2026 |
| TEST_PROMOTED_LISTINGS.md | Temporary test documentation | Jan 15, 2026 |

---

## 🎯 Common Tasks

### Task 1: Set Up the Platform
1. Read [SETUP_AND_TROUBLESHOOTING.md](./setup/SETUP_AND_TROUBLESHOOTING.md)
2. Configure [CREDENTIALS.md](./setup/CREDENTIALS.md)
3. Start API with [API_SERVER_START_GUIDE.md](./setup/API_SERVER_START_GUIDE.md)

### Task 2: Enable AI Content Moderation
1. Read [MODERATION_COMPLETE.md](./features/MODERATION_COMPLETE.md)
2. Follow [SIGHTENGINE_SETUP.md](./setup/SIGHTENGINE_SETUP.md) (2 minutes)
3. Restart server and verify

### Task 3: Understand Promotions (VIP/Premium/Marked)
1. Read [PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md](./features/PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md)
2. Check [SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md](./frontend/SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md) for UI

### Task 4: Redesign Homepage
1. **Start here:** [HOMEPAGE_DESIGN_BEST_PRACTICES.md](./frontend/HOMEPAGE_DESIGN_BEST_PRACTICES.md) - Complete guide
2. Review [NEXTJS_PERFORMANCE_OPTIMIZATION.md](./frontend/NEXTJS_PERFORMANCE_OPTIMIZATION.md)
3. Check [BINA_AZ_DUPLICATE_RULES.md](./research/BINA_AZ_DUPLICATE_RULES.md) for competitor insights

### Task 5: Integrate with API
1. Read [API.md](./api/API.md) for endpoint reference
2. Check [DATABASE.md](./database/DATABASE.md) for data models
3. Review [USER_TIER_SYSTEM_EXPLAINED.md](./features/USER_TIER_SYSTEM_EXPLAINED.md) for business logic

---

## 📊 System Overview

### **What This Platform Does**
A comprehensive real estate listing platform with:
- ✅ Property listings (sale & rent)
- ✅ User tiers (NEW → VERIFIED → PREMIUM → AGENT)
- ✅ **AI-powered content moderation** (text, images, videos)
- ✅ **Promotion system** (VIP, Premium, Marked)
- ✅ Duplicate detection (bina.az rules)
- ✅ Real-time notifications (WebSocket)
- ✅ Payment integration (Stripe)
- ✅ Residential complex management
- ✅ Advanced search and filters
- ✅ Multilingual support (AZ, EN, RU)

### **Technology Stack**

**Backend:**
- NestJS (TypeScript)
- PostgreSQL + TypeORM
- Redis caching
- WebSocket (Socket.IO)

**AI/ML Services:**
- OpenAI API (text moderation) - **$0/month**
- Sightengine API (image/video) - **FREE tier: 500/month**
- Local profanity detection - **$0/month**

**Frontend:**
- Next.js 14 (Public app)
- React 18 + Vite (Admin app)
- TailwindCSS
- TypeScript

**Storage:**
- MinIO (S3-compatible)
- Cloudinary (optional)

**Payments:**
- Stripe (production)
- Mock provider (development)

---

## ✅ System Status (January 15, 2026)

### Fully Operational Features

| Feature | Status | Documentation |
|---------|--------|---------------|
| **Text Moderation (OpenAI)** | ✅ ACTIVE | [MODERATION_COMPLETE.md](./features/MODERATION_COMPLETE.md) |
| **Image Moderation (Sightengine)** | ✅ ACTIVE | [MODERATION_COMPLETE.md](./features/MODERATION_COMPLETE.md) |
| **Video Moderation (Sightengine)** | ✅ ACTIVE | [MODERATION_COMPLETE.md](./features/MODERATION_COMPLETE.md) |
| **Duplicate Detection** | ✅ ACTIVE | [BINA_AZ_DUPLICATE_RULES.md](./research/BINA_AZ_DUPLICATE_RULES.md) |
| **Promotion System** | ✅ ACTIVE | [PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md](./features/PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md) |
| **User Tier System** | ✅ ACTIVE | [USER_TIER_SYSTEM_EXPLAINED.md](./features/USER_TIER_SYSTEM_EXPLAINED.md) |
| **Payment Integration** | ✅ ACTIVE | [PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md](./features/PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md) |

### Known Gaps

| Gap | Priority | Details |
|-----|----------|---------|
| **No Auto-Renewal** | HIGH | Users must manually repurchase promotions |
| **No Expiration Notifications** | HIGH | Users not notified when promotions expire |
| **Profanity ESM Warning** | LOW | Non-blocking warning, OpenAI handles it |

---

## 🔄 Content Moderation Flow

```
User Creates Listing
        ↓
[1] Profanity Check (instant, local)
        ↓
[2] Image Moderation (Sightengine AI)
        ↓
[3] Video Moderation (Sightengine AI)
        ↓
[4] Text Moderation (OpenAI API)
        ↓
[5] Duplicate Detection (bina.az rules)
        ↓
[6] Validation (field checks)
        ↓
[7] User Tier Logic (auto-approve or pending)
        ↓
    RESULT: APPROVED or REJECTED
```

---

## 💎 Promotion Priority Flow

```
Search Results Ordered By:

1. VIP (TOP_PLACEMENT)
   ↓
2. Premium (FEATURED)
   ↓
3. Marked (HIGHLIGHT)
   ↓
4. Regular Listings
```

**Within each tier:** Sorted by user's preference (price, date, etc.)

**Homepage Sections:**
1. Hero search
2. VIP listings (top_placement)
3. Premium listings (featured)
4. Residential complexes
5. Agency marked listings
6. Regular newest listings

---

## 🆕 What's New (January 15, 2026)

### ✨ New Documentation
- **[HOMEPAGE_DESIGN_BEST_PRACTICES.md](./frontend/HOMEPAGE_DESIGN_BEST_PRACTICES.md)** - Comprehensive homepage design guide with:
  - Industry best practices (Zillow, Realtor.com, Rightmove)
  - Visual differentiation strategies (distinct from bina.az)
  - Complete color system with gradients
  - Section prioritization and organization
  - Performance optimization
  - 8-week implementation roadmap

### 📝 System Verification
- **Moderation System:** ✅ FULLY OPERATIONAL (duplicate detection + AI moderation)
- **Promotion System:** ✅ VERIFIED AND ESTABLISHED (payment, expiration, auto-boost working)

### 🗂️ Documentation Reorganized
- Moved all docs into organized folders
- Created clear categories (setup, api, features, database, frontend, research)
- Archived outdated documentation
- Updated this README as comprehensive index

---

## 📖 How to Use This Documentation

### If You're New
1. Start with [SETUP_AND_TROUBLESHOOTING.md](./setup/SETUP_AND_TROUBLESHOOTING.md)
2. Read [USER_TIER_SYSTEM_EXPLAINED.md](./features/USER_TIER_SYSTEM_EXPLAINED.md)
3. Check [API.md](./api/API.md) for endpoints

### If You're Implementing Features
1. Find relevant documentation in [features/](./features/)
2. Check [API.md](./api/API.md) for endpoints
3. Review [DATABASE.md](./database/DATABASE.md) for data models

### If You're Redesigning Frontend
1. **Read [HOMEPAGE_DESIGN_BEST_PRACTICES.md](./frontend/HOMEPAGE_DESIGN_BEST_PRACTICES.md)** - Essential reading
2. Review [NEXTJS_PERFORMANCE_OPTIMIZATION.md](./frontend/NEXTJS_PERFORMANCE_OPTIMIZATION.md)
3. Check [SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md](./frontend/SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md)

### If You're Debugging
1. Check [SETUP_AND_TROUBLESHOOTING.md](./setup/SETUP_AND_TROUBLESHOOTING.md)
2. Review [API.md](./api/API.md) for endpoint behavior
3. Check logs for error messages
4. Search this documentation for similar issues

---

## 🎓 Learning Path

### Week 1: Understanding the System
- Day 1-2: Setup and run locally
- Day 3-4: Understand user tier system
- Day 5: Explore API endpoints

### Week 2: Features Deep Dive
- Day 1-2: Content moderation system
- Day 3-4: Promotion system
- Day 5: Payment integration

### Week 3: Frontend
- Day 1-3: Homepage redesign research
- Day 4-5: Component implementation

---

## 📞 Support

### For Technical Issues
- Check [SETUP_AND_TROUBLESHOOTING.md](./setup/SETUP_AND_TROUBLESHOOTING.md)
- Search this documentation
- Check archived docs in [archive/](./archive/)

### For Business Questions
- Review [USER_TIER_SYSTEM_EXPLAINED.md](./features/USER_TIER_SYSTEM_EXPLAINED.md)
- Check [PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md](./features/PROMOTION_SYSTEM_COMPREHENSIVE_ANALYSIS.md)
- Read [BINA_AZ_DUPLICATE_RULES.md](./research/BINA_AZ_DUPLICATE_RULES.md)

### For Design Questions
- **Start with [HOMEPAGE_DESIGN_BEST_PRACTICES.md](./frontend/HOMEPAGE_DESIGN_BEST_PRACTICES.md)**
- Review [SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md](./frontend/SEARCH_RESULTS_VIP_DISPLAY_RECOMMENDATION.md)

---

## 📈 Roadmap

### Completed ✅
- User tier system with auto-approval
- AI content moderation (text + images + videos)
- Promotion system with payment integration
- Duplicate detection
- Real-time notifications
- Residential complex management

### In Progress 🔄
- Homepage redesign (design phase)
- Auto-renewal for promotions
- Expiration notifications

### Planned 📝
- Advanced analytics dashboard
- Mobile app
- Enhanced AI quality scoring
- SMS notifications
- Multi-language content moderation

---

**Documentation Maintained By:** Development Team
**Last Major Update:** January 15, 2026
**Next Review:** February 15, 2026

---

## 📝 Documentation Standards

When adding new documentation:
1. Place in appropriate folder (setup/api/features/database/frontend/research)
2. Use clear, descriptive filenames (UPPERCASE_WITH_UNDERSCORES.md)
3. Update this README with link and description
4. Include "Last Updated" date in document
5. Add to relevant "Common Tasks" section if applicable
