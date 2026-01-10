# Audit Log Integration - Complete Implementation Guide

## ✅ **Completed**

### 1. **Fixed Notification Images**
- **Updated**: All notification methods in `admin-notification.service.ts`
- **Fix**: Enhanced image URL handling to:
  - Prioritize primary images
  - Use API proxy URL format: `${API_URL}/api/media/${mediaId}`
  - Fallback to thumbUrl if available
  - Handle both ID-based and URL-based media

### 2. **Audit Module Added**
- ✅ Added `AuditModule` to `app.module.ts`
- ✅ Added `AuditModule` to `listings.module.ts`
- ✅ Injected `AuditLogService` into `ListingsService`

---

## 🔧 **Remaining Integration Steps**

### Step 1: Update ListingsService Methods

#### A. Update `approveListing` method:

```typescript
// In apps/api/src/listings/listings.service.ts

async approveListing(id: string, userId?: string, request?: Request): Promise<ListingResponse> {
  const listing = await this.listingsRepository.findOne({ where: { id } });

  if (!listing) {
    throw new NotFoundException('Listing not found');
  }

  if (listing.status !== ListingStatus.PENDING) {
    throw new BadRequestException('Only pending listings can be approved');
  }

  const before = { status: listing.status };
  
  // Approve and immediately publish
  listing.status = ListingStatus.PUBLISHED;
  listing.publishedAt = new Date();
  const updated = await this.listingsRepository.save(listing);

  const after = { status: updated.status, publishedAt: updated.publishedAt };

  // Get admin user info for audit log
  let actorName: string | undefined;
  let actorEmail: string | undefined;
  
  if (userId && userId !== listing.ownerId) {
    try {
      const adminUser = await this.adminUsersRepository.findOne({ where: { id: userId } });
      if (adminUser) {
        const profileData = adminUser.profileData as any;
        actorName = profileData?.firstName && profileData?.lastName
          ? `${profileData.firstName} ${profileData.lastName}`
          : profileData?.firstName || profileData?.lastName || adminUser.mobileNumber;
        actorEmail = profileData?.email;
      }
    } catch (error) {
      console.warn('Could not fetch admin user info for audit log:', error);
    }

    // Log to new audit log service
    try {
      await this.auditLogService.logListingApproval(
        userId,
        updated.id,
        updated.title || 'Başlıqsız elan',
        {
          actorName,
          actorEmail,
          metadata: {
            previousStatus: ListingStatus.PENDING,
            ownerId: listing.ownerId,
          },
          request,
        },
      );
    } catch (error) {
      console.error('Error logging approval to audit log:', error);
    }
  }

  return this.findOne(updated.id);
}
```

#### B. Update `rejectListing` method:

```typescript
async rejectListing(id: string, reason: string, adminId?: string, request?: Request): Promise<ListingResponse> {
  const listing = await this.listingsRepository.findOne({ where: { id } });

  if (!listing) {
    throw new NotFoundException('Listing not found');
  }

  if (listing.status !== ListingStatus.PENDING) {
    throw new BadRequestException('Only pending listings can be rejected');
  }

  const before = { status: listing.status, rejectionReason: listing.rejectionReason };

  listing.status = ListingStatus.REJECTED;
  listing.rejectionReason = reason;
  const updated = await this.listingsRepository.save(listing);

  const after = { status: updated.status, rejectionReason: updated.rejectionReason };

  // Send notification
  try {
    await this.notificationService.sendListingRejectedNotification(updated.id, reason);
  } catch (error) {
    console.error('Error sending rejection notification:', error);
  }

  // Log to new audit log service
  if (adminId) {
    try {
      const adminUser = await this.adminUsersRepository.findOne({ where: { id: adminId } });
      let actorName: string | undefined;
      let actorEmail: string | undefined;
      
      if (adminUser) {
        const profileData = adminUser.profileData as any;
        actorName = profileData?.firstName && profileData?.lastName
          ? `${profileData.firstName} ${profileData.lastName}`
          : profileData?.firstName || profileData?.lastName || adminUser.mobileNumber;
        actorEmail = profileData?.email;
      }

      await this.auditLogService.logListingRejection(
        adminId,
        updated.id,
        updated.title || 'Başlıqsız elan',
        reason,
        {
          actorName,
          actorEmail,
          request,
        },
      );
    } catch (error) {
      console.error('Error logging rejection to audit log:', error);
    }
  }

  return this.findOne(updated.id);
}
```

#### C. Update `create` method:

```typescript
// After listing is created (around line 550)
try {
  const customer = await this.customersRepository.findOne({ where: { id: userId } });
  let actorName: string | undefined;
  let actorEmail: string | undefined;
  
  if (customer) {
    const profileData = customer.profileData as any;
    actorName = profileData?.firstName && profileData?.lastName
      ? `${profileData.firstName} ${profileData.lastName}`
      : profileData?.firstName || profileData?.lastName || customer.mobileNumber;
    actorEmail = profileData?.email;
  }

  await this.auditLogService.logCreate(
    AuditModule.LISTINGS,
    ActorType.CUSTOMER,
    userId,
    'listing',
    savedListing.id,
    {
      title: savedListing.title,
      status: savedListing.status,
      price: savedListing.price,
      propertyCategory: savedListing.propertyCategory,
    },
    {
      actorName,
      actorEmail,
      entityName: savedListing.title || 'Başlıqsız elan',
    },
  );
} catch (error) {
  console.error('Error logging listing creation to audit log:', error);
}
```

#### D. Update `update` method:

```typescript
async update(id: string, userId: string, dto: UpdateListingDto, request?: Request): Promise<ListingResponse> {
  const listing = await this.listingsRepository.findOne({
    where: { id },
    relations: ['address'],
  });

  if (!listing) {
    throw new NotFoundException('Listing not found');
  }

  // Check if user is super admin - super admins can update any listing
  const isSuperAdmin = await this.adminService.isUserSuperAdmin(userId);
  
  // Check ownership (unless super admin)
  if (!isSuperAdmin && listing.ownerId !== userId) {
    throw new ForbiddenException('You can only update your own listings');
  }

  // Capture before state
  const before = {
    title: listing.title,
    description: listing.description,
    price: listing.price,
    propertyCategory: listing.propertyCategory,
    status: listing.status,
  };

  // Update listing fields
  if (dto.title) listing.title = dto.title;
  if (dto.description) listing.description = dto.description;
  if (dto.price) listing.price = dto.price;
  if (dto.propertyCategory !== undefined) listing.propertyCategory = dto.propertyCategory;
  if (dto.ownerType !== undefined) listing.ownerType = dto.ownerType;

  // ... rest of update logic ...

  const updated = await this.listingsRepository.save(listing);

  // Capture after state
  const after = {
    title: updated.title,
    description: updated.description,
    price: updated.price,
    propertyCategory: updated.propertyCategory,
    status: updated.status,
  };

  // Determine actor type
  const actorType = isSuperAdmin ? ActorType.ADMIN : ActorType.CUSTOMER;
  
  // Get actor info
  let actorName: string | undefined;
  let actorEmail: string | undefined;
  
  try {
    if (isSuperAdmin) {
      const adminUser = await this.adminUsersRepository.findOne({ where: { id: userId } });
      if (adminUser) {
        const profileData = adminUser.profileData as any;
        actorName = profileData?.firstName && profileData?.lastName
          ? `${profileData.firstName} ${profileData.lastName}`
          : profileData?.firstName || profileData?.lastName || adminUser.mobileNumber;
        actorEmail = profileData?.email;
      }
    } else {
      const customer = await this.customersRepository.findOne({ where: { id: userId } });
      if (customer) {
        const profileData = customer.profileData as any;
        actorName = profileData?.firstName && profileData?.lastName
          ? `${profileData.firstName} ${profileData.lastName}`
          : profileData?.firstName || profileData?.lastName || customer.mobileNumber;
        actorEmail = profileData?.email;
      }
    }
  } catch (error) {
    console.warn('Could not fetch actor info for audit log:', error);
  }

  // Log update to audit log
  try {
    await this.auditLogService.logUpdate(
      AuditModule.LISTINGS,
      actorType,
      userId,
      'listing',
      updated.id,
      before,
      after,
      {
        actorName,
        actorEmail,
        entityName: updated.title || 'Başlıqsız elan',
        request,
      },
    );
  } catch (error) {
    console.error('Error logging update to audit log:', error);
  }

  return this.findOne(updated.id);
}
```

#### E. Update `delete` method:

```typescript
async delete(id: string, userId: string, request?: Request): Promise<void> {
  const listing = await this.listingsRepository.findOne({ where: { id } });

  if (!listing) {
    throw new NotFoundException('Listing not found');
  }

  // Check if user is super admin - super admins can delete any listing
  const isSuperAdmin = await this.adminService.isUserSuperAdmin(userId);
  
  // Check ownership (unless super admin)
  if (!isSuperAdmin && listing.ownerId !== userId) {
    throw new ForbiddenException('You can only delete your own listings');
  }

  // Capture entity data before deletion
  const entityData = {
    title: listing.title,
    status: listing.status,
    price: listing.price,
    propertyCategory: listing.propertyCategory,
  };

  await this.listingsRepository.remove(listing);

  // Log deletion to audit log
  try {
    const actorType = isSuperAdmin ? ActorType.ADMIN : ActorType.CUSTOMER;
    
    let actorName: string | undefined;
    let actorEmail: string | undefined;
    
    if (isSuperAdmin) {
      const adminUser = await this.adminUsersRepository.findOne({ where: { id: userId } });
      if (adminUser) {
        const profileData = adminUser.profileData as any;
        actorName = profileData?.firstName && profileData?.lastName
          ? `${profileData.firstName} ${profileData.lastName}`
          : profileData?.firstName || profileData?.lastName || adminUser.mobileNumber;
        actorEmail = profileData?.email;
      }
    } else {
      const customer = await this.customersRepository.findOne({ where: { id: userId } });
      if (customer) {
        const profileData = customer.profileData as any;
        actorName = profileData?.firstName && profileData?.lastName
          ? `${profileData.firstName} ${profileData.lastName}`
          : profileData?.firstName || profileData?.lastName || customer.mobileNumber;
        actorEmail = profileData?.email;
      }
    }

    await this.auditLogService.logDelete(
      AuditModule.LISTINGS,
      actorType,
      userId,
      'listing',
      id,
      entityData,
      {
        actorName,
        actorEmail,
        entityName: listing.title || 'Başlıqsız elan',
        request,
      },
    );
  } catch (error) {
    console.error('Error logging deletion to audit log:', error);
  }
}
```

### Step 2: Update Controllers to Pass Request Object

Update `listings.controller.ts` to pass `request` object:

```typescript
@Put(':id')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiOperation({ summary: 'Update listing' })
async update(
  @Param('id') id: string,
  @CurrentUser() user: Customer | AdminUser,
  @Body() dto: UpdateListingDtoClass,
  @Req() request: Request, // Add this
): Promise<ListingResponse> {
  return this.listingsService.update(id, user.id, dto, request); // Pass request
}

@Post(':id/approve')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
@ApiOperation({ summary: 'Approve listing' })
async approve(
  @Param('id') id: string,
  @CurrentUser() user: AdminUser,
  @Req() request: Request, // Add this
): Promise<ListingResponse> {
  return this.listingsService.approveListing(id, user.id, request); // Pass request
}

@Post(':id/reject')
@UseGuards(JwtAuthGuard, AdminGuard)
@ApiBearerAuth()
@ApiOperation({ summary: 'Reject listing' })
async reject(
  @Param('id') id: string,
  @Body() dto: RejectListingDto,
  @CurrentUser() user: AdminUser,
  @Req() request: Request, // Add this
): Promise<ListingResponse> {
  return this.listingsService.rejectListing(id, dto.reason, user.id, request); // Pass request
}

@Delete(':id')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
@ApiOperation({ summary: 'Delete listing' })
async delete(
  @Param('id') id: string,
  @CurrentUser() user: Customer | AdminUser,
  @Req() request: Request, // Add this
): Promise<void> {
  return this.listingsService.delete(id, user.id, request); // Pass request
}
```

### Step 3: Update AdminService

Update `admin.service.ts` to use `AuditLogService` instead of old `logAction`:

```typescript
// Add import
import { AuditLogService } from '../audit/audit-log.service';
import { AuditModule, AuditAction, ActorType } from '@apartments/database';

// Inject in constructor
constructor(
  // ... existing dependencies
  private readonly auditLogService: AuditLogService,
) {}

// Replace old logAction calls with new audit service
// Example:
await this.auditLogService.log({
  module: AuditModule.USERS,
  actorType: ActorType.ADMIN,
  actorId: adminId,
  action: AuditAction.UPDATED,
  entityType: 'user',
  entityId: userId,
  // ... other fields
});
```

### Step 4: Run Migration

```bash
npm run db:migrate
```

### Step 5: Update UI (Optional)

Update `apps/admin/src/pages/AuditLogs.tsx` to display:
- Module column
- Actor type and name
- Before/after values (expandable)
- IP address
- User agent
- Action description

---

## 📝 **Summary**

✅ **Completed:**
- Notification images fixed
- Audit module created and added to app
- Audit service created with comprehensive methods
- Migration created

⚠️ **Remaining:**
- Update ListingsService methods (approve, reject, create, update, delete)
- Update controllers to pass request object
- Update AdminService to use new audit service
- Run migration
- Update UI (optional)

---

## 🚀 **Quick Start**

1. **Run migration**: `npm run db:migrate`
2. **Update ListingsService**: Replace old `logAction` calls with new `auditLogService` methods
3. **Update controllers**: Add `@Req() request: Request` and pass to service methods
4. **Test**: Create/update/approve/reject a listing and check audit logs

