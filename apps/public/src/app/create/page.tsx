'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createListing, generateUploadUrl, uploadFileToS3, completeMediaUpload, isLoggedIn, getCurrentUser, getCurrentUserFromApi, requestOtp, verifyOtp, getAllCities, getDistrictsByCity, getTownshipsByDistrict, getTownshipsByCity, City, District, Township } from '@/shared/libs/api';
import { MediaType } from '@apartments/shared';
import { CreateListingDto, ListingType, PropertyCategory } from '@apartments/shared';
import { useToast } from '@/shared/contexts/ToastContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import { GooglePlacesAutocomplete } from '@/shared/components/GooglePlacesAutocomplete';
import { GoogleMap } from '@/shared/components/GoogleMap';

type Step = 1 | 2 | 3 | 4;
type OwnerType = 'owner' | 'agent' | null;
type RenovationStatus = 'renovated' | 'not_renovated' | null;
type RentalType = 'long_term' | 'daily' | null;

export default function CreateListingPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const { t } = useI18n();
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  // OTP flow states
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [mobileNumber, setMobileNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [receivedOtp, setReceivedOtp] = useState('');
  const [otpStep, setOtpStep] = useState<'mobile' | 'otp'>('mobile');
  const [pendingListingData, setPendingListingData] = useState<any>(null);
  const [otpRequested, setOtpRequested] = useState(false);
  
  const [listingType, setListingType] = useState<ListingType | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<PropertyCategory | null>(null);
  const [selectedCategoryDisplay, setSelectedCategoryDisplay] = useState<string | null>(null); // For tracking "Ofis" vs "Qaraj"
  const [ownerType, setOwnerType] = useState<OwnerType>(null);
  const [rentalType, setRentalType] = useState<RentalType>(null);

  // Location states
  const [cities, setCities] = useState<City[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [townships, setTownships] = useState<Township[]>([]);
  const [selectedCityId, setSelectedCityId] = useState<string>('');
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>('');
  const [selectedTownshipId, setSelectedTownshipId] = useState<string>('');
  const [showMap, setShowMap] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<{ lat: number; lng: number } | null>(null);
  
  const userDataLoadedRef = useRef(false);
  const citiesLoadedRef = useRef(false);

  useEffect(() => {
    // Prevent duplicate calls in React StrictMode
    if (userDataLoadedRef.current) return;
    userDataLoadedRef.current = true;

    const loggedInStatus = isLoggedIn();
    setLoggedIn(loggedInStatus);
    
    if (loggedInStatus) {
      // First, get user from localStorage for immediate display
      const cachedUser = getCurrentUser();
      setCurrentUser(cachedUser);
      
      // Then fetch fresh user data from API to ensure we have the latest profile data
      const loadUserData = async () => {
        try {
          const freshUser = await getCurrentUserFromApi();
          if (freshUser) {
            setCurrentUser(freshUser);
            
            // Pre-fill contact information from fresh user profile
            const firstName = freshUser.profileData?.firstName || '';
            const lastName = freshUser.profileData?.lastName || '';
            const fullName = `${firstName} ${lastName}`.trim() || firstName || lastName;
            const userMobile = freshUser.mobileNumber || '';
            const userEmail = freshUser.profileData?.email || '';
            
            setFormData((prev) => ({
              ...prev,
              // Pre-fill name if user has it in profile
              contactName: fullName || prev.contactName,
              // Always pre-fill and lock mobile number for logged-in users
              contactPhone: userMobile || prev.contactPhone,
              // Pre-fill email if user has it in profile
              contactEmail: userEmail || prev.contactEmail,
            }));
          }
        } catch (error) {
          console.error('Error loading user data:', error);
          // Fallback to cached user data if API call fails
          if (cachedUser) {
            const firstName = cachedUser.profileData?.firstName || '';
            const lastName = cachedUser.profileData?.lastName || '';
            const fullName = `${firstName} ${lastName}`.trim() || firstName || lastName;
            const userMobile = cachedUser.mobileNumber || '';
            const userEmail = cachedUser.profileData?.email || '';
            
            setFormData((prev) => ({
              ...prev,
              contactName: fullName || prev.contactName,
              contactPhone: userMobile || prev.contactPhone,
              contactEmail: userEmail || prev.contactEmail,
            }));
          }
        }
      };
      
      loadUserData();
    }
  }, []);

  // Load cities on mount
  useEffect(() => {
    // Prevent duplicate calls in React StrictMode
    if (citiesLoadedRef.current) return;
    citiesLoadedRef.current = true;

    const loadCities = async () => {
      try {
        const citiesData = await getAllCities();
        setCities(citiesData);
      } catch (error) {
        console.error('Error loading cities:', error);
      }
    };
    loadCities();
  }, []);

  // Load districts when city is selected
  useEffect(() => {
    if (selectedCityId) {
      const loadDistricts = async () => {
        try {
          const districtsData = await getDistrictsByCity(selectedCityId);
          setDistricts(districtsData);
          // Reset district and township when city changes
          setSelectedDistrictId('');
          setSelectedTownshipId('');
          setTownships([]);
        } catch (error) {
          console.error('Error loading districts:', error);
          setDistricts([]);
        }
      };
      loadDistricts();
    } else {
      setDistricts([]);
      setSelectedDistrictId('');
      setTownships([]);
      setSelectedTownshipId('');
    }
  }, [selectedCityId]);

  // Load townships when district is selected OR when city is selected (if no districts)
  useEffect(() => {
    if (selectedDistrictId) {
      const loadTownships = async () => {
        try {
          const townshipsData = await getTownshipsByDistrict(selectedDistrictId);
          setTownships(townshipsData);
          setSelectedTownshipId('');
        } catch (error) {
          console.error('Error loading townships:', error);
          setTownships([]);
        }
      };
      loadTownships();
    } else if (selectedCityId && districts.length === 0) {
      // If city has no districts, load townships directly for the city
      const loadTownships = async () => {
        try {
          const townshipsData = await getTownshipsByCity(selectedCityId);
          setTownships(townshipsData);
          setSelectedTownshipId('');
        } catch (error) {
          console.error('Error loading townships:', error);
          setTownships([]);
        }
      };
      loadTownships();
    } else {
      setTownships([]);
      setSelectedTownshipId('');
    }
  }, [selectedDistrictId, selectedCityId, districts.length]);

  // Automatically request OTP when modal opens with mobile number
  useEffect(() => {
    if (showOtpModal && mobileNumber && !otpRequested) {
      const requestOtpCode = async () => {
        setError(null);
        setLoading(true);
        try {
          const response = await requestOtp(mobileNumber);
          if (response.otp) {
            setReceivedOtp(response.otp);
          }
          setOtpStep('otp');
          setOtpRequested(true);
        } catch (err: any) {
          setError(err.response?.data?.messageAz || err.response?.data?.message || 'OTP göndərilməsində xəta baş verdi.');
        } finally {
          setLoading(false);
        }
      };
      requestOtpCode();
    }
  }, [showOtpModal, mobileNumber, otpRequested]);
  
  // Helper to check if category is Garage or Land (simplified forms)
  const isSimplifiedForm = selectedCategoryDisplay === 'Qaraj' || selectedCategoryDisplay === 'Torpaq' || selectedCategory === PropertyCategory.LAND;
  
  // Helper to check if category is Land (Torpaq)
  const isLandForm = selectedCategoryDisplay === 'Torpaq' || selectedCategory === PropertyCategory.LAND;
  
  // Helper to check if category is House (Yard/Garden house) - has special fields
  const isHouseForm = selectedCategoryDisplay === 'Həyət evi/Bağ evi' || selectedCategory === PropertyCategory.HOUSES;
  
  // Helper to check if category is Office - has special fields
  const isOfficeForm = selectedCategoryDisplay === 'Ofis';
  
  // Helper to check if category is Commercial Object (Obyekt) - simplified like Office
  const isObjectForm = selectedCategoryDisplay === 'Obyekt';
  
  const [formData, setFormData] = useState<CreateListingDto & {
    propertyCategory?: PropertyCategory;
    district?: string;
    roomCount?: number;
    area?: number;
    landAreaSot?: number; // Torpağın sahəsi, sot (Land area in sot)
    officeType?: 'business_center' | 'house_apartment' | 'villa'; // Biznes mərkəzi, Ev/Mənzil, Villa
    floor?: number;
    totalFloors?: number;
    renovationStatus?: RenovationStatus;
    hasTitleDeed?: boolean;
    hasMortgage?: boolean;
    rentalType?: RentalType;
    contactName?: string;
    contactEmail?: string;
    contactPhone?: string;
    additionalInfo?: string;
    images?: File[];
  }>({
    title: '',
    description: '',
    price: 0,
    listingType: ListingType.RENT,
    propertyCategory: undefined,
    address: {
      city: '',
      street: '',
      lat: undefined,
      lng: undefined,
    },
    district: '',
    roomCount: undefined,
    area: undefined,
    landAreaSot: undefined,
    officeType: undefined,
    floor: undefined,
    totalFloors: undefined,
    renovationStatus: null,
    hasTitleDeed: false,
    hasMortgage: false,
    rentalType: null,
    contactName: '',
    contactEmail: '',
    contactPhone: '',
    additionalInfo: '',
    images: [],
  });

  // Step 1: Listing Type Selection
  const handleListingTypeSelect = (type: ListingType) => {
    setListingType(type);
    setFormData((prev) => ({ ...prev, listingType: type }));
    setCurrentStep(2);
  };

  // Step 2: Property Category Selection
  const handleCategorySelect = (category: PropertyCategory, displayName: string) => {
    setSelectedCategory(category);
    setSelectedCategoryDisplay(displayName);
    setFormData((prev) => ({ ...prev, propertyCategory: category }));
    // Always go to owner type selection (step 3) for both SALE and RENT
    setCurrentStep(3);
  };

  // Step 3: Owner Type Selection (for both sale and rent)
  const handleOwnerTypeSelect = (type: OwnerType) => {
    setOwnerType(type);
    setFormData((prev) => ({ ...prev, ownerType: type || undefined }));
    setCurrentStep(4);
  };

  // Handle OTP request (with form event)
  const handleOtpRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    await handleOtpRequestAutomatically(mobileNumber);
  };

  // Handle OTP request (without form event - for automatic calls)
  const handleOtpRequestAutomatically = async (phoneNumber: string) => {
    setError(null);
    setLoading(true);

    try {
      const response = await requestOtp(phoneNumber);
      if (response.otp) {
        setReceivedOtp(response.otp);
      }
      setOtpStep('otp');
    } catch (err: any) {
      setError(err.response?.data?.message || 'OTP göndərilməsində xəta baş verdi.');
      setLoading(false);
    } finally {
      setLoading(false);
    }
  };

  // Handle OTP verification and complete listing creation
  const handleOtpVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // Use ownerType from the listing form (owner or agent)
      const listingUserType = ownerType || (formData.ownerType === 'agent' ? 'agent' : 'owner');
      
      // Extract name from contactName (split into firstName and lastName)
      let firstName: string | undefined;
      let lastName: string | undefined;
      if (pendingListingData?.contactName) {
        const nameParts = pendingListingData.contactName.trim().split(/\s+/);
        if (nameParts.length > 0) {
          firstName = nameParts[0];
          if (nameParts.length > 1) {
            lastName = nameParts.slice(1).join(' ');
          }
        }
      }
      
      // Send name and email during OTP verification to save to user profile
      await verifyOtp(
        mobileNumber,
        otp,
        listingUserType,
        firstName,
        lastName,
        pendingListingData?.contactEmail,
      );
      setLoggedIn(true);
      setShowOtpModal(false);
      
      // Refresh user data to get updated profile
      try {
        const updatedUser = await getCurrentUserFromApi();
        if (updatedUser && typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(updatedUser));
          setCurrentUser(updatedUser);
        }
      } catch (error) {
        console.error('Error refreshing user data:', error);
      }
      
      // Now create the listing with the authenticated user
      if (pendingListingData) {
        await completeListingCreation(pendingListingData);
      }
    } catch (err: any) {
      setError('OTP yanlışdır və ya müddəti bitib');
    } finally {
      setLoading(false);
    }
  };

  // Complete listing creation (called after authentication)
  const completeListingCreation = async (cleanPayload: any) => {
    try {
      const listing = await createListing(cleanPayload);
      
      // Upload images after listing is created
      if (formData.images && formData.images.length > 0) {
        try {
          for (let i = 0; i < formData.images.length; i++) {
            const imageFile = formData.images[i];
            const uploadData = await generateUploadUrl(
              listing.id,
              MediaType.IMAGE,
              imageFile.type
            );
            await uploadFileToS3(uploadData.uploadUrl, imageFile);
            try {
              await completeMediaUpload({
                listingId: listing.id,
                mediaId: uploadData.id,
                isPrimary: i === 0,
              });
            } catch (completeError: any) {
              // If completeMediaUpload fails (e.g., duplicate images), show error to user
              const errorMessage = completeError.response?.data?.messageAz || 
                                  completeError.response?.data?.message || 
                                  'Şəkillər yüklənərkən xəta baş verdi.';
              console.error('Error completing media upload:', completeError);
              showToast(errorMessage, 'error');
              // Don't continue uploading other images if one fails due to duplicates
              if (completeError.response?.status === 400) {
                throw completeError; // Re-throw to stop the process
              }
            }
          }
        } catch (uploadError: any) {
          console.error('Error uploading images:', uploadError);
          // Re-throw to prevent showing success message
          throw uploadError;
        }
      }
      
      // Refresh user data from API to get updated profile (name, email) if they were saved
      if (loggedIn) {
        try {
          const updatedUser = await getCurrentUserFromApi();
          if (updatedUser && typeof window !== 'undefined') {
            localStorage.setItem('user', JSON.stringify(updatedUser));
            setCurrentUser(updatedUser);
          }
        } catch (error) {
          console.error('Error refreshing user data:', error);
        }
      }
      
      showToast(t('listings.listingCreated'), 'success');
      // Delay navigation to show the toast
      setTimeout(() => {
        router.push('/');
      }, 1500);
    } catch (err: any) {
      const errorMessage = err.response?.data?.messageAz || err.response?.data?.message;
      if (Array.isArray(errorMessage)) {
        const errorText = errorMessage.join(', ');
        setError(errorText);
        showToast(errorText, 'error');
      } else {
        const errorText = errorMessage || 'Elan yaratmaq mümkün olmadı.';
        setError(errorText);
        showToast(errorText, 'error');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    // Validate minimum images
    let minImages = 4;
    if (isSimplifiedForm) {
      minImages = 1;
    } else if (isOfficeForm || isObjectForm) {
      minImages = 3;
    }

    if (!formData.images || formData.images.length < minImages) {
      setError(`Minimum ${minImages} şəkil tələb olunur`);
      setLoading(false);
      return;
    }

    try {
      // Prepare payload
      const { images, ...payloadWithoutImages } = formData;
      const cleanPayload: any = {};
      Object.keys(payloadWithoutImages).forEach(key => {
        const value = payloadWithoutImages[key as keyof typeof payloadWithoutImages];
        if (value === undefined || value === null) return;
        
        if (typeof value === 'object' && !Array.isArray(value) && value.constructor === Object) {
          const cleanedNested: any = {};
          Object.keys(value).forEach(nestedKey => {
            const nestedValue = (value as any)[nestedKey];
            if (key === 'address' && nestedKey === 'city') {
              cleanedNested[nestedKey] = typeof nestedValue === 'string' 
                ? (nestedValue.trim() || '') 
                : nestedValue || '';
            } else if (nestedValue !== undefined && nestedValue !== null && nestedValue !== '') {
              cleanedNested[nestedKey] = typeof nestedValue === 'string' 
                ? nestedValue.trim() 
                : nestedValue;
            }
          });
          if (key === 'address' || Object.keys(cleanedNested).length > 0) {
            cleanPayload[key] = cleanedNested;
          }
        } else {
          if (value !== '') {
            cleanPayload[key] = typeof value === 'string' ? value.trim() : value;
          }
        }
      });

      // Check if user is logged in
      if (!loggedIn) {
        // Validate that contactPhone is provided
        if (!formData.contactPhone || !formData.contactPhone.trim()) {
          setError('Mobil nömrə tələb olunur');
          setLoading(false);
          return;
        }
        
        // Store pending listing data and show OTP modal
        setPendingListingData(cleanPayload);
        // Use mobile number from form and go directly to OTP step
        setMobileNumber(formData.contactPhone.trim());
        setOtpStep('otp');
        setOtpRequested(false); // Reset to trigger OTP request
        setShowOtpModal(true);
        setLoading(false);
        return;
      }

      // User is logged in, proceed with creation
      await completeListingCreation(cleanPayload);
    } catch (err: any) {
      const errorMessage = err.response?.data?.messageAz || err.response?.data?.message;
      if (Array.isArray(errorMessage)) {
        const errorText = errorMessage.join(', ');
        setError(errorText);
        showToast(errorText, 'error');
      } else {
        const errorText = errorMessage || 'Elan yaratmaq mümkün olmadı.';
        setError(errorText);
        showToast(errorText, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    let minImages = 4;
    if (isSimplifiedForm) {
      minImages = 1; // Garage and Land
    } else if (isOfficeForm || isObjectForm) {
      minImages = 3; // Office and Object
    }

    const currentImageCount = formData.images?.length || 0;
    const totalCount = currentImageCount + files.length;

    if (totalCount > 30) {
      setError('Maksimum 30 şəkil yükləyə bilərsiniz');
      return;
    }

    // Validate file types
    const invalidFiles = files.filter(file => !file.type.startsWith('image/'));
    if (invalidFiles.length > 0) {
      setError('Yalnız şəkil faylları yüklənə bilər');
      return;
    }

    setFormData((prev) => ({ 
      ...prev, 
      images: [...(prev.images || []), ...files]
    }));
    setError(null);
    
    // Reset input to allow selecting the same files again
    e.target.value = '';
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images?.filter((_, index) => index !== indexToRemove) || []
    }));
  };

  return (
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">

        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-6 rounded-lg mb-8">
              <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Step 1: Listing Type Selection */}
        {currentStep === 1 && (
          <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
            <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
              Yeni elan
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              <button
                onClick={() => handleListingTypeSelect(ListingType.SALE)}
                className="p-8 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-5xl mb-4">🔑</div>
                <div className="font-bold text-xl text-gray-900">Satıram</div>
                <div className="text-sm text-gray-600 mt-2">Əmlakı satıram</div>
              </button>
              <button
                onClick={() => handleListingTypeSelect(ListingType.RENT)}
                className="p-8 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-5xl mb-4">🏠</div>
                <div className="font-bold text-xl text-gray-900">Kirayə verirəm</div>
                <div className="text-sm text-gray-600 mt-2">Əmlakı icarəyə verirəm</div>
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Property Category Selection */}
        {currentStep === 2 && (
          <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
            <button
              onClick={() => setCurrentStep(1)}
              className="mb-6 text-blue-600 hover:text-blue-800 flex items-center"
            >
              ← Geri
            </button>
            <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
              Əmlakın növünü seçin
              </h2>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <button
                onClick={() => handleCategorySelect(PropertyCategory.NEW_CONSTRUCTION, 'Yeni tikili')}
                className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-4xl mb-3">🏗️</div>
                <div className="font-semibold text-gray-900">Yeni tikili</div>
              </button>
              <button
                onClick={() => handleCategorySelect(PropertyCategory.APARTMENTS, 'Köhnə tikili')}
                className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-4xl mb-3">🏢</div>
                <div className="font-semibold text-gray-900">Köhnə tikili</div>
              </button>
              <button
                onClick={() => handleCategorySelect(PropertyCategory.HOUSES, 'Həyət evi/Bağ evi')}
                className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-4xl mb-3">🏡</div>
                <div className="font-semibold text-gray-900">Həyət evi/Bağ evi</div>
              </button>
              <button
                onClick={() => handleCategorySelect(PropertyCategory.COMMERCIAL, 'Ofis')}
                className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-4xl mb-3">🏢</div>
                <div className="font-semibold text-gray-900">Ofis</div>
              </button>
              <button
                onClick={() => handleCategorySelect(PropertyCategory.COMMERCIAL, 'Qaraj')}
                className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-4xl mb-3">🚗</div>
                <div className="font-semibold text-gray-900">Qaraj</div>
              </button>
              <button
                onClick={() => handleCategorySelect(PropertyCategory.COMMERCIAL, 'Obyekt')}
                className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-4xl mb-3">🏬</div>
                <div className="font-semibold text-gray-900">Obyekt</div>
              </button>
              <button
                onClick={() => handleCategorySelect(PropertyCategory.LAND, 'Torpaq')}
                className="p-6 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-4xl mb-3">🌾</div>
                <div className="font-semibold text-gray-900">Torpaq</div>
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Owner Type Selection (for both sale and rent) */}
        {currentStep === 3 && (
          <div className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
                    <button
              onClick={() => setCurrentStep(2)}
              className="mb-6 text-blue-600 hover:text-blue-800 flex items-center"
            >
              ← Geri
            </button>
            <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">
              Elanın sahibi
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-2xl mx-auto">
              <button
                onClick={() => handleOwnerTypeSelect('owner')}
                className="p-8 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-5xl mb-4">👤</div>
                <div className="font-bold text-xl text-gray-900">Elanın sahibi</div>
                <div className="text-sm text-gray-600 mt-2">Mən əmlakın sahibiyəm</div>
              </button>
              <button
                onClick={() => handleOwnerTypeSelect('agent')}
                className="p-8 border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:bg-blue-50 transition-all text-center"
              >
                <div className="text-5xl mb-4">🤝</div>
                <div className="font-bold text-xl text-gray-900">Mən vasitəçiyəm</div>
                <div className="text-sm text-gray-600 mt-2">Mən vasitəçiyəm</div>
              </button>
                      </div>
                      </div>
        )}

        {/* Step 4: Full Form */}
        {currentStep === 4 && (
          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
            <button
              type="button"
              onClick={() => setCurrentStep(listingType === ListingType.SALE ? 3 : 2)}
              className="mb-6 text-blue-600 hover:text-blue-800 flex items-center"
            >
              ← Geri
                    </button>

            <h2 className="text-2xl font-bold text-gray-900 mb-6">Yeni elan</h2>

            {/* Listing Type Display */}
            <div className="mb-6 flex gap-4">
                    <button
                      type="button"
                className={`px-6 py-3 rounded-lg font-semibold ${
                        formData.listingType === ListingType.SALE
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700'
                }`}
                onClick={() => setFormData((prev) => ({ ...prev, listingType: ListingType.SALE }))}
              >
                Satıram
              </button>
              <button
                type="button"
                className={`px-6 py-3 rounded-lg font-semibold ${
                  formData.listingType === ListingType.RENT
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-200 text-gray-700'
                }`}
                onClick={() => setFormData((prev) => ({ ...prev, listingType: ListingType.RENT }))}
              >
                Kirayə verirəm
                    </button>
                  </div>

            <div className="space-y-6">
              {/* Property Type */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Əmlakın növü <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedCategoryDisplay || formData.propertyCategory || selectedCategory || ''}
                  onChange={(e) => {
                    const value = e.target.value;
                    // Map display names back to categories
                    let category: PropertyCategory;
                    let displayName: string;
                    
                    if (value === 'Yeni tikili') {
                      category = PropertyCategory.NEW_CONSTRUCTION;
                      displayName = 'Yeni tikili';
                    } else if (value === 'Köhnə tikili') {
                      category = PropertyCategory.APARTMENTS;
                      displayName = 'Köhnə tikili';
                    } else if (value === 'Həyət evi/Bağ evi') {
                      category = PropertyCategory.HOUSES;
                      displayName = 'Həyət evi/Bağ evi';
                    } else if (value === 'Ofis') {
                      category = PropertyCategory.COMMERCIAL;
                      displayName = 'Ofis';
                    } else if (value === 'Qaraj') {
                      category = PropertyCategory.COMMERCIAL;
                      displayName = 'Qaraj';
                    } else if (value === 'Obyekt') {
                      category = PropertyCategory.COMMERCIAL;
                      displayName = 'Obyekt';
                    } else if (value === 'Torpaq') {
                      category = PropertyCategory.LAND;
                      displayName = 'Torpaq';
                    } else {
                      return;
                    }
                    
                    setFormData((prev) => ({
                      ...prev,
                      propertyCategory: category,
                    }));
                    setSelectedCategory(category);
                    setSelectedCategoryDisplay(displayName);
                  }}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Seçin</option>
                  <option value="Yeni tikili">Yeni tikili</option>
                  <option value="Köhnə tikili">Köhnə tikili</option>
                  <option value="Həyət evi/Bağ evi">Həyət evi/Bağ evi</option>
                  <option value="Ofis">Ofis</option>
                  <option value="Qaraj">Qaraj</option>
                  <option value="Obyekt">Obyekt</option>
                  <option value="Torpaq">Torpaq</option>
                </select>
                </div>

              {/* City */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Şəhər <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedCityId}
                  onChange={(e) => {
                    const cityId = e.target.value;
                    setSelectedCityId(cityId);
                    const selectedCity = cities.find(c => c.id === cityId);
                    setFormData((prev) => ({
                      ...prev,
                      address: { ...prev.address, city: selectedCity?.name || '' },
                    }));
                  }}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                >
                  <option value="">Seçin</option>
                  {cities.map((city) => (
                    <option key={city.id} value={city.id}>
                      {city.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* District - Show only if city has districts */}
              {districts.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Rayon <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={selectedDistrictId}
                    onChange={(e) => {
                      const districtId = e.target.value;
                      setSelectedDistrictId(districtId);
                      const selectedDistrict = districts.find(d => d.id === districtId);
                      setFormData((prev) => ({
                        ...prev,
                        district: selectedDistrict?.name || '',
                      }));
                    }}
                    required
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                  >
                    <option value="">Seçin</option>
                    {districts.map((district) => (
                      <option key={district.id} value={district.id}>
                        {district.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Township - Show only if a district is selected AND that district has townships */}
              {selectedDistrictId && townships.length > 0 && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Qəsəbə
                  </label>
                  <select
                    value={selectedTownshipId}
                    onChange={(e) => {
                      setSelectedTownshipId(e.target.value);
                    }}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none bg-white"
                  >
                    <option value="">Seçin</option>
                    {townships.map((township) => (
                      <option key={township.id} value={township.id}>
                        {township.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Address */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Ünvan (dəqiq yerləşmə) <span className="text-red-500">*</span>
                </label>
                <GooglePlacesAutocomplete
                  value={formData.address.street || ''}
                  onChange={(value) => {
                    setFormData((prev) => ({
                      ...prev,
                      address: { ...prev.address, street: value },
                    }));
                  }}
                  onPlaceSelect={(place) => {
                    setFormData((prev) => ({
                      ...prev,
                      address: {
                        ...prev.address,
                        street: place.formattedAddress || place.name,
                        lat: place.lat,
                        lng: place.lng,
                      },
                    }));
                    setSelectedLocation({ lat: place.lat, lng: place.lng });
                    setShowMap(true);
                  }}
                  placeholder="Ünvan axtarın və ya əl ilə daxil edin"
                  className="mb-2"
                />
                <p className="text-xs text-gray-500">
                  Google autocomplete istifadə edin və ya ünvanı əl ilə daxil edin
                </p>
              </div>

              {/* Map */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="block text-sm font-semibold text-gray-700">
                    Xəritədə yerləşmə seçin
                  </label>
                  {!showMap && (
                    <button
                      type="button"
                      onClick={() => setShowMap(true)}
                      className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Xəritəni aç
                    </button>
                  )}
                  {showMap && (
                    <button
                      type="button"
                      onClick={() => setShowMap(false)}
                      className="text-sm text-gray-600 hover:text-gray-700 font-medium"
                    >
                      Xəritəni bağla
                    </button>
                  )}
                </div>
                {showMap ? (
                  <GoogleMap
                    onLocationSelect={(location) => {
                      // Only update coordinates, do NOT change the address field
                      setFormData((prev) => ({
                        ...prev,
                        address: {
                          ...prev.address,
                          lat: location.lat,
                          lng: location.lng,
                        },
                      }));
                      setSelectedLocation({ lat: location.lat, lng: location.lng });
                    }}
                    initialCenter={
                      selectedLocation || (formData.address.lat && formData.address.lng)
                        ? selectedLocation || { lat: formData.address.lat!, lng: formData.address.lng! }
                        : { lat: 40.4093, lng: 49.8671 }
                    }
                    markerPosition={selectedLocation || (formData.address.lat && formData.address.lng ? { lat: formData.address.lat, lng: formData.address.lng } : null)}
                    height="400px"
                  />
                ) : (
                  <div className="w-full h-64 border-2 border-gray-200 rounded-xl overflow-hidden bg-gray-100 flex items-center justify-center">
                    <div className="text-center">
                      <svg className="w-12 h-12 text-gray-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <p className="text-sm text-gray-500">Xəritədə yerləşmə seçmək üçün xəritəni açın</p>
                    </div>
                  </div>
                )}
              </div>

              {/* Property Details Section */}
              <div className="border-t-2 border-gray-100 pt-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Əmlak haqqında *</h3>
                
                {/* Office Type Selector - Only for Office */}
                {isOfficeForm && (
                  <div className="mb-6">
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Ofis növü
                    </label>
                    <div className="flex gap-4 flex-wrap">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, officeType: 'business_center' }))
                        }
                        className={`px-6 py-3 rounded-lg font-semibold ${
                          formData.officeType === 'business_center'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        Biznes mərkəzi
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, officeType: 'house_apartment' }))
                        }
                        className={`px-6 py-3 rounded-lg font-semibold ${
                          formData.officeType === 'house_apartment'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        Ev/Mənzil
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({ ...prev, officeType: 'villa' }))
                        }
                        className={`px-6 py-3 rounded-lg font-semibold ${
                          formData.officeType === 'villa'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-200 text-gray-700'
                        }`}
                      >
                        Villa
                      </button>
                    </div>
                  </div>
                )}
                
                <div className={`grid gap-4 ${
                  isSimplifiedForm 
                    ? 'grid-cols-1' 
                    : isHouseForm 
                      ? 'grid-cols-1 md:grid-cols-3' 
                      : isOfficeForm || isObjectForm
                        ? 'grid-cols-1 md:grid-cols-2'
                        : 'grid-cols-2 md:grid-cols-4'
                }`}>
                  {/* Room Count - Optional for Houses, Required for others, Hide for Garage/Land/Office/Object */}
                  {!isSimplifiedForm && !isOfficeForm && !isObjectForm && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Otaq sayı {!isHouseForm && <span className="text-red-500">*</span>}
                  </label>
                      <input
                        type="number"
                        min="0"
                        value={formData.roomCount || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            roomCount: parseInt(e.target.value) || undefined,
                          }))
                        }
                        required={!isHouseForm}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                </div>
                  )}

                  {/* Area - Hide for Land (show sot instead) */}
                  {!isLandForm && (
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Sahə, m² <span className="text-red-500">*</span>
                  </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={formData.area || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          area: parseFloat(e.target.value) || undefined,
                        }))
                      }
                      required
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  )}

                  {/* Land Area in Sot - For Land category */}
                  {isLandForm && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Sahə, sot <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={formData.landAreaSot || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            landAreaSot: parseFloat(e.target.value) || undefined,
                          }))
                        }
                        required
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  )}

                  {/* Land Area in Sot - Only for Houses */}
                  {isHouseForm && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Torpağın sahəsi, sot <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                      min="0"
                        step="0.01"
                        value={formData.landAreaSot || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            landAreaSot: parseFloat(e.target.value) || undefined,
                          }))
                        }
                        required
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                    </div>
                  )}

                  {/* Floor - Hide for Garage, Land, Houses, Office, and Object */}
                  {!isSimplifiedForm && !isHouseForm && !isOfficeForm && !isObjectForm && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Mərtəbə <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formData.floor || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            floor: parseInt(e.target.value) || undefined,
                          }))
                        }
                        required
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                  </div>
                  )}

                  {/* Total Floors - Hide for Garage, Land, Houses, Office, and Object */}
                  {!isSimplifiedForm && !isHouseForm && !isOfficeForm && !isObjectForm && (
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Mərtəbələrin sayı <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={formData.totalFloors || ''}
                        onChange={(e) =>
                          setFormData((prev) => ({
                            ...prev,
                            totalFloors: parseInt(e.target.value) || undefined,
                          }))
                        }
                        required
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                      />
                </div>
                  )}
              </div>
            </div>

              {/* Renovation Status - Hide only for Garage and Land */}
              {!isSimplifiedForm && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Təmir
                  </label>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, renovationStatus: 'renovated' }))
                      }
                      className={`px-6 py-3 rounded-lg font-semibold ${
                        formData.renovationStatus === 'renovated'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      Təmirli
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({ ...prev, renovationStatus: 'not_renovated' }))
                      }
                      className={`px-6 py-3 rounded-lg font-semibold ${
                        formData.renovationStatus === 'not_renovated'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      Təmirsiz
                    </button>
                  </div>
                </div>
              )}

              {/* Images */}
                <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Şəkil <span className="text-red-500">*</span>
                </label>
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
                  <p className="text-red-700 font-semibold mb-2">Qadağandır!</p>
                  <p className="text-sm text-red-600">
                    Skrinşotlar, çərçivəli fotolar, loqo və ya yazılar olan fotolar, bulanıq fotolar.
                  </p>
                </div>

                {/* Image Upload Area */}
                <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center">
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                    id="image-upload"
                  />
                  <label
                    htmlFor="image-upload"
                    className="cursor-pointer flex flex-col items-center"
                  >
                    <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
                      <svg className="w-8 h-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    </div>
                    <span className="text-gray-700 font-semibold">Şəkil əlavə etmək</span>
                  </label>
                </div>

                <p className="mb-4 text-sm text-gray-500">
                  Minimum {
                    isSimplifiedForm 
                      ? '1' 
                      : isOfficeForm || isObjectForm
                        ? '3' 
                        : '4'
                  } şəkil, maksimum 30 şəkil
                </p>

                {/* Image Previews */}
                {formData.images && formData.images.length > 0 && (
                  <div className="mt-4">
                    <p className="text-sm text-green-600 font-medium mb-3">
                      {formData.images.length} şəkil seçildi
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                      {formData.images.map((image, index) => (
                        <div key={index} className="relative group">
                          <div className="relative aspect-square rounded-lg overflow-hidden border-2 border-gray-200 bg-gray-100">
                            <img
                              src={URL.createObjectURL(image)}
                              alt={`Preview ${index + 1}`}
                              className="w-full h-full object-cover"
                            />
                            {/* Remove button */}
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index)}
                              className="absolute top-2 right-2 w-8 h-8 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                              aria-label="Remove image"
                            >
                              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                              </svg>
                            </button>
                            {/* Primary badge */}
                            {index === 0 && (
                              <div className="absolute top-2 left-2 bg-blue-500 text-white text-xs px-2 py-1 rounded">
                                Əsas
                              </div>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-gray-500 truncate">{image.name}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                </div>

              {/* Additional Information */}
                <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Əlavə məlumat
                </label>
                <textarea
                  rows={6}
                  maxLength={3000}
                  value={formData.additionalInfo || ''}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, additionalInfo: e.target.value }))
                  }
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
                  placeholder="Daşınmaz əmlak barədə ətraflı məlumatı qeyd edin. Telefon nömrənizi, e-mail və şirkət şərtlərini qeyd etməyin."
                />
                <p className="mt-2 text-sm text-gray-500">
                  {3000 - (formData.additionalInfo?.length || 0)} simvol qalıb
                </p>
              </div>

              {/* Price */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Qiymət <span className="text-red-500">*</span>
                </label>
                
                {/* Rental Period Options (only for Rent) */}
                {formData.listingType === ListingType.RENT && (
                  <div className="mb-4 flex gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        setRentalType('long_term');
                        setFormData((prev) => ({ ...prev, rentalType: 'long_term' }));
                      }}
                      className={`px-6 py-3 rounded-lg font-semibold ${
                        rentalType === 'long_term'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      Uzunmüddətli
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRentalType('daily');
                        setFormData((prev) => ({ ...prev, rentalType: 'daily' }));
                      }}
                      className={`px-6 py-3 rounded-lg font-semibold ${
                        rentalType === 'daily'
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      Günlük
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price || ''}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        price: parseFloat(e.target.value) || 0,
                      }))
                    }
                    required
                    className="flex-1 px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Qiymət, ₼"
                  />
                </div>
                
                {/* Sale Checkboxes (only for Sale) */}
                {formData.listingType === ListingType.SALE && (
                  <div className="mt-4 flex gap-6">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formData.hasTitleDeed || false}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, hasTitleDeed: e.target.checked }))
                        }
                        className="w-5 h-5"
                      />
                      <span className="text-gray-700">Çıxarış var</span>
                  </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                  <input
                        type="checkbox"
                        checked={formData.hasMortgage || false}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, hasMortgage: e.target.checked }))
                        }
                        className="w-5 h-5"
                      />
                      <span className="text-gray-700">İpoteka var</span>
                    </label>
                  </div>
                )}
                </div>

              {/* Contact Information */}
              <div className="border-t-2 border-gray-100 pt-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">
                  Əlaqə məlumatları <span className="text-red-500">*</span>
                </h3>

                <div className="flex gap-4 mb-4">
                  <button
                    type="button"
                    onClick={() => {
                      setOwnerType('owner');
                      setFormData((prev) => ({ ...prev, ownerType: 'owner' }));
                    }}
                    className={`px-6 py-3 rounded-lg font-semibold ${
                      ownerType === 'owner' || formData.ownerType === 'owner'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    Elanın sahibi
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOwnerType('agent');
                      setFormData((prev) => ({ ...prev, ownerType: 'agent' }));
                    }}
                    className={`px-6 py-3 rounded-lg font-semibold ${
                      ownerType === 'agent'
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-200 text-gray-700'
                    }`}
                  >
                    Mən vasitəçiyəm
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Ad <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                      value={formData.contactName || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, contactName: e.target.value }))
                      }
                    required
                      readOnly={loggedIn && currentUser && (currentUser.profileData?.firstName || currentUser.profileData?.lastName)}
                      className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        loggedIn && currentUser && (currentUser.profileData?.firstName || currentUser.profileData?.lastName) ? 'bg-gray-100 cursor-not-allowed' : ''
                      }`}
                      title={loggedIn && currentUser && (currentUser.profileData?.firstName || currentUser.profileData?.lastName) ? 'Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür' : ''}
                  />
                  {loggedIn && currentUser && (currentUser.profileData?.firstName || currentUser.profileData?.lastName) && (
                    <p className="mt-1 text-xs text-gray-500">
                      Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür
                    </p>
                  )}
                </div>

                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      E-mail <span className="text-red-500">*</span>
                  </label>
                  <input
                      type="email"
                      value={formData.contactEmail || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, contactEmail: e.target.value }))
                      }
                      required
                      readOnly={loggedIn && currentUser && currentUser.profileData?.email}
                      className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        loggedIn && currentUser && currentUser.profileData?.email ? 'bg-gray-100 cursor-not-allowed' : ''
                      }`}
                      title={loggedIn && currentUser && currentUser.profileData?.email ? 'Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür' : ''}
                  />
                  {loggedIn && currentUser && currentUser.profileData?.email && (
                    <p className="mt-1 text-xs text-gray-500">
                      Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür
                    </p>
                  )}
                </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      Telefon nömrəsi <span className="text-red-500">*</span>
                  </label>
                  <input
                      type="tel"
                      value={formData.contactPhone || ''}
                      onChange={(e) =>
                        setFormData((prev) => ({ ...prev, contactPhone: e.target.value }))
                      }
                    required
                      readOnly={loggedIn}
                      className={`w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
                        loggedIn ? 'bg-gray-100 cursor-not-allowed' : ''
                      }`}
                      title={loggedIn ? 'Giriş etdiyiniz üçün bu sahə dəyişdirilə bilməz' : ''}
                  />
                  {loggedIn && (
                    <p className="mt-1 text-xs text-gray-500">
                      Giriş etdiyiniz üçün bu sahə profil məlumatlarınızdan götürülür
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Submit Button */}
              <div className="flex gap-4 pt-6 border-t-2 border-gray-100">
              <button
                type="button"
                onClick={() => router.back()}
                  className="px-8 py-4 border-2 border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50"
              >
                Ləğv et
              </button>
              <button
                type="submit"
                disabled={loading}
                  className="flex-1 bg-blue-600 text-white px-8 py-4 rounded-xl font-semibold hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Yüklənir...' : 'Davam etmək'}
              </button>
            </div>
          </div>
        </form>
        )}
      </div>

      {/* OTP Modal - shown when user tries to create listing without login */}
      {showOtpModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-8">
                {/* Show selected user type info */}
                {(ownerType || formData.ownerType) && (
              <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded-lg text-sm mb-4">
                    <p>
                  Siz <strong>{ownerType === 'agent' || formData.ownerType === 'agent' ? 'Vasitəçi (Agent)' : 'Mülkiyyətçi (Owner)'}</strong> olaraq giriş edəcəksiniz
                    </p>
            </div>
                )}

              <form onSubmit={handleOtpVerify} className="space-y-4">
                <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg">
                  <p className="text-sm mb-2">OTP kodu {mobileNumber} nömrəsinə göndərildi.</p>
                  {receivedOtp && (
                    <div className="mt-2 pt-2 border-t border-green-300">
                      <p className="text-xs text-green-600 mb-1">Development - OTP:</p>
                      <p className="text-2xl font-bold text-green-800 tracking-widest text-center">{receivedOtp}</p>
      </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    OTP Kodu
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-center text-2xl tracking-widest"
                    placeholder="000000"
                  autoFocus
                  />
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
                    {error}
                  </div>
                )}

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                    setShowOtpModal(false);
                    setMobileNumber('');
                      setOtp('');
                    setOtpStep('otp');
                    setOtpRequested(false);
                    }}
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50"
                  >
                  Ləğv et
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    setOtpRequested(false);
                    await handleOtpRequestAutomatically(mobileNumber);
                  }}
                  disabled={loading}
                  className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Yenidən göndər
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
                  >
                  {loading ? 'Gözləyin...' : 'Təsdiqlə'}
                  </button>
                </div>
              </form>
          </div>
        </div>
      )}
    </div>
  );
}
