# Phase 5: Biznes Section Implementation Guide
## Step-by-Step Implementation

---

## 🎯 **Objective**

Add a "Biznes" section to the cabinet where users can:
1. Check if they have a Residential Complex or Agency page
2. If yes: Select and purchase packages
3. If no: See message to apply for business page

---

## 📋 **Step-by-Step Implementation**

### **Step 1: Add API Endpoints to Check User's Entities**

#### **Step 1.1: Create API Endpoint for User's Residential Complex**

**File:** `apps/api/src/residential-complexes/residential-complexes.controller.ts`

Add endpoint:
```typescript
@Get('my-complex')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiOperation({ summary: 'Get current user\'s residential complex' })
async getMyComplex(@CurrentUser() user: Customer) {
  return this.residentialComplexesService.findByUserId(user.id);
}
```

**File:** `apps/api/src/residential-complexes/residential-complexes.service.ts`

Add method:
```typescript
async findByUserId(userId: string): Promise<ResidentialComplex | null> {
  return this.residentialComplexesRepository.findOne({
    where: { userId },
    relations: ['user'],
  });
}
```

---

#### **Step 1.2: Create API Endpoint for User's Agency**

**File:** `apps/api/src/agencies/agencies.controller.ts`

Add endpoint (if not exists):
```typescript
@Get('my-agency')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiOperation({ summary: 'Get current user\'s agency' })
async getMyAgency(@CurrentUser() user: Customer) {
  return this.agenciesService.findByUserId(user.id);
}
```

**File:** `apps/api/src/agencies/agencies.service.ts`

Add method (if not exists):
```typescript
async findByUserId(userId: string): Promise<Agency | null> {
  return this.agenciesRepository.findOne({
    where: { userId },
    relations: ['user'],
  });
}
```

---

### **Step 2: Add Frontend API Client Functions**

**File:** `apps/public/src/shared/libs/api/index.ts`

Add functions:
```typescript
// Get user's residential complex
export async function getMyResidentialComplex(): Promise<ResidentialComplex | null> {
  try {
    const response = await api.get('/residential-complexes/my-complex');
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}

// Get user's agency
export async function getMyAgency(): Promise<Agency | null> {
  try {
    const response = await api.get('/agencies/my-agency');
    return response.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null;
    }
    throw error;
  }
}
```

---

### **Step 3: Update CabinetTabs Component**

**File:** `apps/public/src/modules/cabinet/components/CabinetTabs.tsx`

**Changes:**
1. Add 'biznes' to CabinetTab type
2. Add "Biznes" tab button

```typescript
export type CabinetTab = 'cabinet' | 'listings' | 'packages' | 'profile' | 'biznes';

// In the component, add new tab button:
<button
  onClick={() => setActiveTab('biznes')}
  className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
    activeTab === 'biznes'
      ? 'border-blue-600 text-blue-600'
      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
  }`}
>
  Biznes
</button>
```

---

### **Step 4: Create BiznesView Component**

**File:** `apps/public/src/modules/cabinet/views/BiznesView.tsx` (NEW)

```typescript
'use client';

import { useState, useEffect } from 'react';
import { getMyResidentialComplex, getMyAgency } from '@/shared/libs/api';
import { PackagesAndPromotionsView } from '@/modules/packages';
import { Alert, Button, Loading, Card } from '@/design-system';

// SVG Icons
const BuildingIcon = () => (
  <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);

const BriefcaseIcon = () => (
  <svg className="w-12 h-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

const MailIcon = () => (
  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

export function BiznesView() {
  const [loading, setLoading] = useState(true);
  const [residentialComplex, setResidentialComplex] = useState<any>(null);
  const [agency, setAgency] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadEntities() {
      try {
        setLoading(true);
        setError(null);
        
        const [complex, agencyData] = await Promise.all([
          getMyResidentialComplex(),
          getMyAgency(),
        ]);
        
        setResidentialComplex(complex);
        setAgency(agencyData);
      } catch (err: any) {
        setError(err.message || 'Failed to load business entities');
        console.error('Error loading business entities:', err);
      } finally {
        setLoading(false);
      }
    }

    loadEntities();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Loading />
      </div>
    );
  }

  if (error) {
    return (
      <Alert variant="error">
        Xəta baş verdi: {error}
      </Alert>
    );
  }

  // User has neither Residential Complex nor Agency
  if (!residentialComplex && !agency) {
    return (
      <div className="space-y-6">
        <Card className="p-8">
          <div className="text-center">
            <div className="flex justify-center mb-6">
              <div className="p-4 bg-gray-100 rounded-full">
                <BriefcaseIcon />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Biznes bölməsi
            </h2>
            <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
              Paket əldə etmək üçün sizin "Agentlik" və ya "Yaşayış kompleksi" səhifəniz olmalıdır.
            </p>
            <p className="text-gray-600 mb-8 max-w-2xl mx-auto">
              Əgər "Agentlik" və ya "Yaşayış kompleksi" səhifəniz yoxdursa, biznes səhifəsi yaratmaq üçün müraciət edə bilərsiniz:
            </p>
            <Button
              variant="primary"
              onClick={() => router.push('/business/apply')}
              className="mt-4 flex items-center gap-2"
            >
              <BriefcaseIcon />
              Biznes üçün müraciət et
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // User has Residential Complex
  if (residentialComplex) {
    return (
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <BuildingIcon />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Yaşayış Kompleksi
              </h2>
              <p className="text-gray-600">{residentialComplex.name}</p>
            </div>
          </div>
        </Card>

        <PackagesAndPromotionsView
          entityType="residential_complex"
          entityId={residentialComplex.id}
        />
      </div>
    );
  }

  // User has Agency
  if (agency) {
    return (
      <div className="space-y-6">
        <Card className="p-6">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <BriefcaseIcon />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Agentlik
              </h2>
              <p className="text-gray-600">{agency.name}</p>
            </div>
          </div>
        </Card>

        <PackagesAndPromotionsView
          entityType="agency"
          entityId={agency.id}
        />
      </div>
    );
  }

  return null;
}
```

---

### **Step 5: Export BiznesView from Cabinet Module**

**File:** `apps/public/src/modules/cabinet/views/index.ts`

Add export:
```typescript
export * from './BiznesView';
```

**File:** `apps/public/src/modules/cabinet/index.ts`

Add export:
```typescript
export * from './views/BiznesView';
```

---

### **Step 6: Integrate BiznesView into Cabinet Page**

**File:** `apps/public/src/app/cabinet/page.tsx`

**Changes:**
1. Import BiznesView
2. Add condition to render BiznesView when activeTab === 'biznes'

```typescript
import { BiznesView } from '@/modules/cabinet';

// In the component, add:
{activeTab === 'biznes' && (
  <BiznesView />
)}
```

---

## 📝 **Complete Implementation Checklist**

### **Backend (API)**
- [ ] Add `getMyResidentialComplex()` endpoint
- [ ] Add `getMyAgency()` endpoint
- [ ] Add `findByUserId()` method to ResidentialComplexesService
- [ ] Add `findByUserId()` method to AgenciesService (if not exists)
- [ ] Test API endpoints

### **Frontend (API Client)**
- [ ] Add `getMyResidentialComplex()` function
- [ ] Add `getMyAgency()` function
- [ ] Test API client functions

### **Frontend (Components)**
- [ ] Update CabinetTab type to include 'biznes'
- [ ] Add "Biznes" tab button to CabinetTabs
- [ ] Create BiznesView component
- [ ] Export BiznesView from cabinet module
- [ ] Integrate BiznesView into cabinet page

### **Testing**
- [ ] Test with user who has Residential Complex
- [ ] Test with user who has Agency
- [ ] Test with user who has neither
- [ ] Test package selection in Biznes section
- [ ] Test package purchase flow

---

## 🎨 **UI/UX Details**

### **When User Has No Entity:**
- Show centered card with icon
- Title: "Biznes bölməsi"
- Message explaining requirement
- Contact email: sales@bina.az (clickable mailto link)
- Professional, helpful design

### **When User Has Residential Complex:**
- Show card with building icon
- Display complex name
- Show PackagesAndPromotionsView below
- Entity type: "residential_complex"

### **When User Has Agency:**
- Show card with briefcase icon
- Display agency name
- Show PackagesAndPromotionsView below
- Entity type: "agency"

---

## 🔍 **Key Points**

1. **Entity Check:**
   - Must check both Residential Complex AND Agency
   - User can have one or the other (or both in future)
   - If neither exists, show contact message

2. **Package Selection:**
   - Reuse existing `PackagesAndPromotionsView` component
   - Pass correct entityType and entityId
   - All package functionality works the same

3. **User Experience:**
   - Clear messaging when no entity exists
   - Easy contact option (email link)
   - Seamless transition to package selection when entity exists

---

## ✅ **Expected Result**

After implementation:
- ✅ "Biznes" tab appears in cabinet
- ✅ Users without entities see contact message
- ✅ Users with entities see package selection
- ✅ Package purchase works from Biznes section
- ✅ Matches industry standard functionality

---

## 🚀 **Next Steps After Implementation**

1. Test all scenarios
2. Verify API endpoints work correctly
3. Check responsive design
4. Test package purchase flow
5. Verify entity detection logic

---

**Status:** 📋 **READY FOR IMPLEMENTATION**

**Estimated Time:** 2-3 hours

---

**Last Updated:** January 23, 2026
