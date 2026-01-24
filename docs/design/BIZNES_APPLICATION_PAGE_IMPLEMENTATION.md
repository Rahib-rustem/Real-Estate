# Business Application Page - Implementation Guide
## Complete Guide with Link Placement Recommendations

---

## 🎯 **Objective**

Create a business application page where users can:
1. Learn about business pages (Agency/Residential Complex)
2. Fill out application form
3. Submit request to create business page

---

## 📋 **Implementation Steps**

### **Step 1: Create Business Application Page** ✅

**File:** `apps/public/src/app/business/apply/page.tsx` (CREATED)

**Features:**
- ✅ Detailed information about business pages
- ✅ Form with all required fields
- ✅ Validation
- ✅ Success/error handling
- ✅ Redirect after submission

---

### **Step 2: Create API Endpoint for Business Application**

**File:** `apps/api/src/business/business.controller.ts` (NEW)

```typescript
import { Controller, Post, Body } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { BusinessService } from './business.service';

@ApiTags('business')
@Controller('business')
export class BusinessController {
  constructor(private readonly businessService: BusinessService) {}

  @Post('apply')
  @ApiOperation({ summary: 'Submit business application' })
  async apply(@Body() dto: {
    name: string;
    mobileNumber: string;
    email: string;
    serviceType: 'agency' | 'residential_complex';
    companyName: string;
  }) {
    return this.businessService.createApplication(dto);
  }
}
```

**File:** `apps/api/src/business/business.service.ts` (NEW)

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BusinessApplication } from '@apartments/database';

@Injectable()
export class BusinessService {
  constructor(
    @InjectRepository(BusinessApplication)
    private readonly applicationRepository: Repository<BusinessApplication>,
  ) {}

  async createApplication(dto: {
    name: string;
    mobileNumber: string;
    email: string;
    serviceType: 'agency' | 'residential_complex';
    companyName: string;
  }): Promise<BusinessApplication> {
    const application = this.applicationRepository.create({
      ...dto,
      status: 'pending',
    });
    
    return await this.applicationRepository.save(application);
  }
}
```

**Note:** You'll need to create `BusinessApplication` entity first.

---

### **Step 3: Update Frontend API Client**

**File:** `apps/public/src/shared/libs/api/index.ts`

Add function:
```typescript
// Submit business application
export async function submitBusinessApplication(data: {
  name: string;
  mobileNumber: string;
  email: string;
  serviceType: 'agency' | 'residential_complex';
  companyName: string;
}): Promise<any> {
  const response = await api.post('/business/apply', data);
  return response.data;
}
```

---

### **Step 4: Update BiznesView Component**

**File:** `apps/public/src/modules/cabinet/views/BiznesView.tsx`

**Change:** Replace email contact with button to application page

```typescript
import { useRouter } from 'next/navigation';

// In the component:
const router = useRouter();

// Replace the email section with:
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
```

---

## 🔗 **Link Placement Recommendations**

### **Option 1: Cabinet - Biznes Tab** ✅ **RECOMMENDED**

**Location:** When user has no Residential Complex or Agency

**Implementation:**
- In `BiznesView` component
- Show button: "Biznes üçün müraciət et"
- Links to `/business/apply`

**Pros:**
- ✅ Contextual - user is already in business section
- ✅ Natural flow - user wants business page
- ✅ High visibility for target users

---

### **Option 2: Main Navigation Header** ✅ **RECOMMENDED**

**Location:** Top navigation bar

**Implementation:**
- Add "Biznes" link in main navigation
- Links to `/business/apply`
- Visible on all pages

**Pros:**
- ✅ Always accessible
- ✅ Good for discovery
- ✅ Professional appearance

**Example:**
```typescript
// In Header/Navigation component
<nav>
  <Link href="/">Ana səhifə</Link>
  <Link href="/listings">Elanlar</Link>
  <Link href="/business/apply">Biznes</Link> {/* New */}
  <Link href="/about">Haqqımızda</Link>
</nav>
```

---

### **Option 3: Footer** ✅ **RECOMMENDED**

**Location:** Footer section

**Implementation:**
- Add "Biznes üçün müraciət" link in footer
- Under "Xidmətlər" or "Biznes" section

**Pros:**
- ✅ Standard location for business links
- ✅ Always visible
- ✅ Good for SEO

**Example:**
```typescript
// In Footer component
<div>
  <h3>Biznes</h3>
  <Link href="/business/apply">Biznes üçün müraciət</Link>
  <Link href="/business/packages">Paketlər</Link>
</div>
```

---

### **Option 4: Homepage CTA Section** ⭐ **HIGHLY RECOMMENDED**

**Location:** Homepage hero or features section

**Implementation:**
- Add prominent CTA: "Biznes üçün müraciət"
- Show benefits/features
- Link to `/business/apply`

**Pros:**
- ✅ High visibility
- ✅ Great for conversion
- ✅ Can explain benefits clearly

**Example:**
```typescript
// In Homepage component
<section className="bg-blue-600 text-white py-16">
  <div className="max-w-4xl mx-auto text-center">
    <h2 className="text-3xl font-bold mb-4">
      Agentlik və ya Yaşayış Kompleksi üçün səhifə yaradın
    </h2>
    <p className="text-xl mb-8">
      Brendləşdirilmiş səhifə, xüsusi nişanlar və daha çox imkanlar
    </p>
    <Button
      variant="primary"
      onClick={() => router.push('/business/apply')}
      size="lg"
    >
      Biznes üçün müraciət et
    </Button>
  </div>
</section>
```

---

### **Option 5: Dashboard/Cabinet Sidebar** ✅ **RECOMMENDED**

**Location:** Cabinet sidebar or quick actions

**Implementation:**
- Add "Biznes səhifəsi yarat" button
- In sidebar or quick actions section
- Only show if user doesn't have business page

**Pros:**
- ✅ Contextual
- ✅ Easy access from user's dashboard
- ✅ Good conversion rate

---

### **Option 6: Listing Creation Flow** 💡 **OPTIONAL**

**Location:** When user creates listing

**Implementation:**
- Show banner: "Biznes səhifəsi ilə daha çox imkanlar"
- Link to `/business/apply`
- Only show for users without business page

**Pros:**
- ✅ Contextual - user is creating listings
- ✅ Can explain benefits (badges, priority, etc.)

---

## 📊 **Recommended Priority**

### **Must Have:**
1. ✅ **Cabinet - Biznes Tab** (Primary location)
2. ✅ **Main Navigation** (Always accessible)
3. ✅ **Footer** (Standard location)

### **Should Have:**
4. ⭐ **Homepage CTA Section** (High conversion)
5. ✅ **Dashboard Sidebar** (User-friendly)

### **Nice to Have:**
6. 💡 **Listing Creation Flow** (Contextual)

---

## 🎨 **UI/UX Recommendations**

### **Button Text Options:**
- "Biznes üçün müraciət et" (Recommended)
- "Biznes səhifəsi yarat"
- "Agentlik/Apartman kompleksi üçün müraciət"

### **Button Styles:**
- Primary button for main CTAs
- Outline button for secondary locations
- Icon with text for better visibility

### **Visual Indicators:**
- Use icons (Briefcase, Building) to make it clear
- Add "New" badge if it's a new feature
- Show benefits nearby (badges, priority, etc.)

---

## 📝 **Implementation Checklist**

### **Page Creation:**
- [x] Create `/business/apply` page
- [x] Add form with all fields
- [x] Add validation
- [x] Add info section
- [ ] Create API endpoint
- [ ] Create database entity
- [ ] Connect frontend to API

### **Link Placement:**
- [ ] Add link in BiznesView (Cabinet)
- [ ] Add link in main navigation
- [ ] Add link in footer
- [ ] Add CTA section on homepage
- [ ] Add link in dashboard sidebar (optional)
- [ ] Add banner in listing creation (optional)

### **Testing:**
- [ ] Test form submission
- [ ] Test validation
- [ ] Test redirect after submission
- [ ] Test all link locations
- [ ] Test responsive design

---

## ✅ **Summary**

**Created:**
- ✅ Business application page (`/business/apply`)
- ✅ Complete form with validation
- ✅ Info section explaining business pages

**Recommended Link Locations:**
1. **Cabinet - Biznes Tab** (Primary)
2. **Main Navigation** (Always accessible)
3. **Footer** (Standard)
4. **Homepage CTA** (High conversion)
5. **Dashboard Sidebar** (User-friendly)

**Next Steps:**
1. Create API endpoint for form submission
2. Create database entity for applications
3. Add links in recommended locations
4. Test complete flow

---

**Status:** 📋 **PAGE CREATED - READY FOR LINK PLACEMENT**

**Last Updated:** January 23, 2026
