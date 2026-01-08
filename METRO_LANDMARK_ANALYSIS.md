# Metro and Nişangah (Landmark) Filtering Analysis

## Current State

### What We Have ✅

1. **Database Entities:**
   - `metro_stations` table with 24 Baku metro stations
   - `landmarks` table with 99 landmarks
   - Both have `id`, `name`, `latitude`, `longitude`

2. **API Endpoints:**
   - `GET /locations/metro-stations` - Returns all metro stations
   - `GET /locations/landmarks` - Returns all landmarks

3. **Frontend Components:**
   - `LocationModal` component with tabs for "Rayon", "Metro", and "Nişangah"
   - Metro stations and landmarks are loaded and displayed
   - Users can select multiple metro stations and landmarks

4. **Filter State:**
   - Currently, selected metro/landmarks are stored in `filter.district` as comma-separated strings
   - This is a **temporary solution** and not ideal

### What's Missing ❌

1. **No Database Relationship:**
   - Listings don't have direct relationships to metro stations or landmarks
   - Listings only have `address` with `lat`/`lng` coordinates
   - No way to query "listings near Metro Station X"

2. **No Proximity-Based Filtering:**
   - Backend API doesn't filter listings by proximity to metro/landmarks
   - `listings.service.ts` doesn't have logic to calculate distances

3. **No URL Parameters:**
   - Metro/landmark selections are not reflected in URL
   - bina.az likely uses URL params like `?metro_ids[]=X&landmark_ids[]=Y`

4. **No Listing Creation Integration:**
   - When creating a listing, users can't select nearby metro/landmarks
   - This is likely **intentional** - bina.az probably calculates proximity automatically

## How bina.az Likely Works

### Filtering Mechanism

bina.az likely uses **proximity-based filtering**:

1. When a user selects a metro station or landmark, bina.az filters listings that are within a certain distance (e.g., 1-2 km) of that location
2. This is calculated using the `lat`/`lng` coordinates of:
   - The listing's address (`address.lat`, `address.lng`)
   - The metro station/landmark (`metro_stations.latitude`, `metro_stations.longitude`)

### URL Structure (Expected)

Based on bina.az patterns, metro/landmark filters likely appear as:
- `/baki/alqi-satqi/menziller?metro_ids[]=station-id-1&metro_ids[]=station-id-2`
- `/baki/alqi-satqi/menziller?landmark_ids[]=landmark-id-1`
- Or possibly as names: `?metro=28-May&metro=Gənclik`

### Implementation Approach

There are **two main approaches**:

#### Approach 1: Proximity-Based (Recommended - Like bina.az)
- **No database changes needed**
- Calculate distance on-the-fly when filtering
- Use Haversine formula or PostGIS for distance calculations
- Filter listings within X km radius (e.g., 1-2 km) of selected metro/landmarks

**Pros:**
- No need to update existing listings
- Works automatically for all listings
- Flexible - can adjust radius per metro/landmark

**Cons:**
- Slightly slower queries (distance calculation)
- Need to index `address.lat` and `address.lng` for performance

#### Approach 2: Pre-calculated Relationships
- Create junction tables: `listing_metro_stations` and `listing_landmarks`
- Pre-calculate which listings are near which metro/landmarks
- Store relationships in database

**Pros:**
- Faster queries (simple JOINs)
- Can store custom distances per listing

**Cons:**
- Requires migration to populate relationships
- Need to update relationships when listings are created/updated
- More complex to maintain

## Recommended Implementation Plan

### Phase 1: Backend - Proximity-Based Filtering

1. **Add Filter Parameters to `ListingFilters`:**
   ```typescript
   metroStationIds?: string[];  // Array of metro station IDs
   landmarkIds?: string[];      // Array of landmark IDs
   metroRadius?: number;         // Radius in km (default: 2)
   landmarkRadius?: number;      // Radius in km (default: 2)
   ```

2. **Implement Distance Calculation:**
   - Add Haversine formula helper function
   - Or use PostGIS if available: `ST_Distance_Sphere`

3. **Update `listings.service.ts`:**
   - Add filtering logic for metro stations
   - Add filtering logic for landmarks
   - Use subquery or JOIN to filter by proximity

4. **Example SQL Query:**
   ```sql
   SELECT * FROM listings
   WHERE EXISTS (
     SELECT 1 FROM metro_stations ms
     WHERE ms.id IN (:metroStationIds)
     AND (
       6371 * acos(
         cos(radians(ms.latitude)) * cos(radians(address.lat)) *
         cos(radians(address.lng) - radians(ms.longitude)) +
         sin(radians(ms.latitude)) * sin(radians(address.lat))
       )
     ) <= :radius
   )
   ```

### Phase 2: Frontend - Filter State & URL

1. **Update `FilterState` Type:**
   ```typescript
   metroStationIds?: string[];
   landmarkIds?: string[];
   ```

2. **Update `LocationModal`:**
   - Store selected metro/landmarks as IDs (not names)
   - Separate from `district` filter

3. **Update `pathname.ts`:**
   - Add `metro_ids[]` and `landmark_ids[]` to URL query params
   - Parse these params when loading page

4. **Update `buildApiFilters.ts`:**
   - Send `metroStationIds` and `landmarkIds` to API

### Phase 3: Listing Creation (Optional)

**Option A: Automatic (Recommended)**
- Don't add metro/landmark selection to creation form
- Calculate proximity automatically when listing is created
- Show "Nearby Metro/Landmarks" as read-only info

**Option B: Manual Selection**
- Add metro/landmark selection to creation form
- Store selected metro/landmarks in listing
- Still use proximity for filtering, but also allow manual override

## Database Considerations

### Indexes Needed

```sql
-- For proximity queries
CREATE INDEX idx_address_lat_lng ON addresses(lat, lng);

-- For metro/landmark lookups
CREATE INDEX idx_metro_stations_lat_lng ON metro_stations(latitude, longitude);
CREATE INDEX idx_landmarks_lat_lng ON landmarks(latitude, longitude);
```

### Performance Optimization

1. **Use PostGIS (if available):**
   - More efficient spatial queries
   - Better indexing with GIST indexes

2. **Cache Results:**
   - Cache metro/landmark lists (already done)
   - Consider caching proximity calculations for popular searches

3. **Limit Radius:**
   - Set reasonable default radius (2 km)
   - Allow users to adjust if needed

## Testing Checklist

- [ ] Select single metro station → filters listings within 2 km
- [ ] Select multiple metro stations → filters listings near any of them
- [ ] Select single landmark → filters listings within 2 km
- [ ] Select multiple landmarks → filters listings near any of them
- [ ] Combine metro + landmark → filters listings near any selected location
- [ ] Combine with other filters (price, rooms, etc.) → works correctly
- [ ] URL parameters persist on page refresh
- [ ] Filter chips show selected metro/landmarks
- [ ] Works for non-Bakı cities (if they have metro/landmarks)

## Next Steps

1. **Investigate bina.az URL structure** - Check actual URL when metro/landmark is selected
2. **Decide on radius** - What distance is reasonable? (1 km? 2 km?)
3. **Implement backend filtering** - Add proximity calculation to `listings.service.ts`
4. **Update frontend** - Add metro/landmark IDs to filter state and URL
5. **Test performance** - Ensure queries are fast with proper indexes


