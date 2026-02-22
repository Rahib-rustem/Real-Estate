import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { createListing, generateUploadUrl, uploadFileToS3, completeMediaUpload, uploadVideoWithTus, isLoggedIn, getCurrentUser, getCurrentUserFromApi, getBusinessDashboard, requestOtp, verifyOtp, REFRESH_BALANCE_EVENT } from '@/shared/libs/api';
import { MediaType } from '@/lib/apartments-shared';
import { CreateListingDto, ListingType, PropertyCategory } from '@/lib/apartments-shared';
import { useToast } from '@/shared/contexts/ToastContext';
import { useI18n } from '@/shared/contexts/I18nContext';
import type { CreateListingFormData, Step, OwnerType, RentalType } from '../../types';
import { createListingValidationSchema } from '../../validation';
import { ZodError } from 'zod';
import { formatPhoneNumber } from '../../utils/phoneFormatter';

export function useCreateListing() {
  const router = useRouter();
  const { showToast } = useToast();
  const { t } = useI18n();
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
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
  const [otpSentTime, setOtpSentTime] = useState<number | null>(null);
  
  const [listingType, setListingType] = useState<ListingType | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<PropertyCategory | null>(null);
  const [selectedCategoryDisplay, setSelectedCategoryDisplay] = useState<string | null>(null);
  const [ownerType, setOwnerType] = useState<OwnerType>(null);
  const [rentalType, setRentalType] = useState<RentalType>(null);
  const [isResidentialComplexCreation, setIsResidentialComplexCreation] = useState(false);
  const [residentialComplexId, setResidentialComplexId] = useState<string | null>(null);

  const userDataLoadedRef = useRef(false);

  const [formData, setFormData] = useState<CreateListingFormData>({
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
    video: null,
    videoEdits: {
      trimStart: 0,
      trimEnd: 0,
      overlayText: '',
      textPosition: 'bottom-left',
      textStyle: 'subtitle',
      effect: 'none',
      muteOriginal: false,
      music: null,
      brightness: 0,
      contrast: 1,
      saturation: 1,
      rotate: 0,
      flip: 'none',
      speed: 1,
      aspectRatio: 'original',
    },
  });

  // Load user data on mount - validate user is actually logged in
  useEffect(() => {
    if (userDataLoadedRef.current) return;
    userDataLoadedRef.current = true;

    // Clean up invalid localStorage entries first
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('authToken');
      const refreshToken = localStorage.getItem('refreshToken');
      const user = localStorage.getItem('user');
      
      // If token is undefined/null string, clear everything
      if (!token || token === 'undefined' || token === 'null') {
        if (user || refreshToken) {
          console.warn('Found invalid authToken, clearing localStorage');
          localStorage.removeItem('authToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
        }
      }
    }

    const loggedInStatus = isLoggedIn();
    
    const loadUserData = async () => {
      // Always validate user from API if token exists
      if (loggedInStatus) {
        try {
          // First, try to get user from localStorage (faster, works even if API is slow)
          const cachedUser = getCurrentUser();
          if (cachedUser && cachedUser.mobileNumber) {
            setLoggedIn(true);
            setCurrentUser(cachedUser);
            
            const firstName = cachedUser.profileData?.firstName || '';
            const lastName = cachedUser.profileData?.lastName || '';
            const fullName = `${firstName} ${lastName}`.trim() || firstName || lastName;
            const userMobile = cachedUser.mobileNumber || '';
            const userEmail = cachedUser.profileData?.email || '';
            
            setFormData((prev) => ({
              ...prev,
              contactName: fullName || prev.contactName,
              contactPhone: userMobile ? formatPhoneNumber(userMobile) : prev.contactPhone,
              contactEmail: userEmail || prev.contactEmail,
            }));
          }
          
          // Then try to refresh from API (but don't fail if it doesn't work)
          try {
            const freshUser = await getCurrentUserFromApi();
            if (freshUser && freshUser.mobileNumber) {
              // User is valid and logged in - update with fresh data
              setLoggedIn(true);
              setCurrentUser(freshUser);
              
              const firstName = freshUser.profileData?.firstName || '';
              const lastName = freshUser.profileData?.lastName || '';
              const fullName = `${firstName} ${lastName}`.trim() || firstName || lastName;
              const userMobile = freshUser.mobileNumber || '';
              const userEmail = freshUser.profileData?.email || '';
              
              setFormData((prev) => ({
                ...prev,
                contactName: fullName || prev.contactName,
                contactPhone: userMobile ? formatPhoneNumber(userMobile) : prev.contactPhone,
                contactEmail: userEmail || prev.contactEmail,
              }));

              // Residential complex: skip steps 1–3, go straight to form (bina.az style)
              const dashboard = await getBusinessDashboard().catch(() => null);
              if (dashboard?.entity?.type === 'residential_complex' && dashboard?.entity?.id) {
                setIsResidentialComplexCreation(true);
                setResidentialComplexId(dashboard.entity.id);
                setListingType(ListingType.SALE);
                setSelectedCategory(PropertyCategory.NEW_CONSTRUCTION);
                setSelectedCategoryDisplay('Yeni tikili');
                setOwnerType('residential_complex');
                setFormData((prev) => ({
                  ...prev,
                  listingType: ListingType.SALE,
                  propertyCategory: PropertyCategory.NEW_CONSTRUCTION,
                  ownerType: 'residential_complex',
                  residentialComplexId: dashboard.entity.id,
                }));
                setCurrentStep(4);
              }
            }
          } catch (apiError: any) {
            // API call failed, but we have cached user - keep using cached data
            console.warn('Failed to refresh user from API, using cached data:', apiError);
            // Don't clear localStorage - token might still be valid
            // Only clear if we're certain the token is invalid
            if (apiError.response?.status === 401) {
              // Check if token still exists - if not, it was cleared by interceptor
              if (typeof window !== 'undefined') {
                const token = localStorage.getItem('authToken');
                if (!token || token === 'undefined' || token === 'null') {
                  // Token was cleared by interceptor, so user is definitely logged out
                  console.warn('Token was cleared by interceptor, user is logged out');
                  setLoggedIn(false);
                  setCurrentUser(null);
                } else {
                  // Token still exists - might be a temporary API issue or new user setup
                  console.warn('Token exists but API returned 401 - might be new user or API issue');
                  // Keep the cached user data
                }
              }
            }
          }
        } catch (error: any) {
          // Unexpected error - log but don't clear localStorage
          console.error('Unexpected error loading user data:', error);
          // Only clear if we're certain there's no valid token
          if (typeof window !== 'undefined') {
            const token = localStorage.getItem('authToken');
            if (!token || token === 'undefined' || token === 'null') {
              setLoggedIn(false);
              setCurrentUser(null);
            } else {
              // Token exists - keep cached user if available
              const cachedUser = getCurrentUser();
              if (cachedUser) {
                setLoggedIn(true);
                setCurrentUser(cachedUser);
              }
            }
          }
        }
      } else {
        // Not logged in - make sure localStorage is clean
        setLoggedIn(false);
        setCurrentUser(null);
      }
    };
    
    loadUserData();
  }, []);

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
          setOtpSentTime(Date.now()); // Track when OTP was sent
        } catch (err: any) {
          setError(err.response?.data?.messageAz || err.response?.data?.message || 'OTP göndərilməsində xəta baş verdi.');
        } finally {
          setLoading(false);
        }
      };
      requestOtpCode();
    }
  }, [showOtpModal, mobileNumber, otpRequested]);

  // Helper functions
  const isSimplifiedForm = selectedCategoryDisplay === 'Qaraj' || selectedCategoryDisplay === 'Torpaq' || selectedCategory === PropertyCategory.LAND;
  const isLandForm = selectedCategoryDisplay === 'Torpaq' || selectedCategory === PropertyCategory.LAND;
  const isHouseForm = selectedCategoryDisplay === 'Həyət evi/Bağ evi' || selectedCategory === PropertyCategory.HOUSES;
  const isOfficeForm = selectedCategoryDisplay === 'Ofis';
  const isObjectForm = selectedCategoryDisplay === 'Obyekt';

  // Step handlers
  const handleListingTypeSelect = (type: ListingType) => {
    setListingType(type);
    setFormData((prev) => ({ ...prev, listingType: type }));
    setCurrentStep(2);
  };

  const handleCategorySelect = (category: PropertyCategory, displayName: string) => {
    setSelectedCategory(category);
    setSelectedCategoryDisplay(displayName);
    const commercialType =
      category === PropertyCategory.COMMERCIAL
        ? displayName === 'Qaraj'
          ? 'garage'
          : displayName === 'Obyekt'
            ? 'object'
            : 'office'
        : undefined;
    if (isResidentialComplexCreation && residentialComplexId) {
      setOwnerType('residential_complex');
      setFormData((prev) => ({
        ...prev,
        propertyCategory: category,
        commercialType,
        ownerType: 'residential_complex',
        residentialComplexId,
      }));
      setCurrentStep(4);
    } else {
      setFormData((prev) => ({
        ...prev,
        propertyCategory: category,
        commercialType,
      }));
      setCurrentStep(3);
    }
  };

  const handleOwnerTypeSelect = (type: OwnerType) => {
    setOwnerType(type);
    setFormData((prev) => ({ ...prev, ownerType: type || undefined }));
    setCurrentStep(4);
  };

  // OTP handlers
  const handleOtpRequestAutomatically = async (phoneNumber: string) => {
    setError(null);
    setLoading(true);
    setOtp(''); // Clear previous OTP
    setOtpRequested(false); // Reset flag to allow new request

    try {
      const response = await requestOtp(phoneNumber);
      if (response.otp) {
        setReceivedOtp(response.otp);
      }
      setOtpStep('otp');
      setOtpRequested(true);
    } catch (err: any) {
      const errorMessage = err.response?.data?.messageAz || 
                          err.response?.data?.message || 
                          'OTP göndərilməsində xəta baş verdi. Zəhmət olmasa yenidən cəhd edin.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      // For OTP/account: residential_complex users are treated as owner (no agent account type)
      const listingUserType = ownerType === 'residential_complex' ? 'owner' : (ownerType || (formData.ownerType === 'agent' ? 'agent' : 'owner'));
      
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
      
      const authResponse = await verifyOtp(
        mobileNumber,
        otp,
        listingUserType,
        firstName,
        lastName,
        pendingListingData?.contactEmail,
      );
      
      // Verify token was saved correctly
      if (typeof window !== 'undefined') {
        const savedToken = localStorage.getItem('authToken');
        if (!savedToken || savedToken === 'undefined' || savedToken === 'null') {
          console.error('[useCreateListing] Token not saved correctly after OTP verification');
          throw new Error('Authentication token was not saved. Please try again.');
        }
        console.log('[useCreateListing] Token saved successfully, length:', savedToken.length);
      }
      
      setLoggedIn(true);
      setCurrentUser(authResponse.user);
      setOtp(''); // Clear OTP immediately to prevent re-submission
      setShowOtpModal(false);
      
      // Verify token is still available after modal close
      if (typeof window !== 'undefined') {
        const tokenAfterClose = localStorage.getItem('authToken');
        if (!tokenAfterClose || tokenAfterClose === 'undefined' || tokenAfterClose === 'null') {
          console.error('[useCreateListing] Token lost after modal close');
          setError('Autentifikasiya tokeni yadda saxlanılmadı. Zəhmət olmasa yenidən cəhd edin.');
          setLoading(false);
          setShowOtpModal(true); // Reopen modal
          return;
        }
        console.log('[useCreateListing] Token still available after modal close, length:', tokenAfterClose.length);
      }
      
      // Refresh user data from API to get latest info (but don't fail if this fails)
      try {
        const updatedUser = await getCurrentUserFromApi();
        if (updatedUser && typeof window !== 'undefined') {
          // getCurrentUserFromApi already saves to localStorage and dispatches event
          setCurrentUser(updatedUser);
          
          // Verify token is still there after user refresh
          const tokenAfterRefresh = localStorage.getItem('authToken');
          if (!tokenAfterRefresh || tokenAfterRefresh === 'undefined' || tokenAfterRefresh === 'null') {
            console.error('[useCreateListing] Token lost after user refresh');
            throw new Error('Token was cleared during user refresh');
          }
        } else if (authResponse.user && typeof window !== 'undefined') {
          // Fallback: if getCurrentUserFromApi didn't return user, use the one from verifyOtp
          // This ensures localStorage is updated even if API call fails
          localStorage.setItem('user', JSON.stringify(authResponse.user));
          window.dispatchEvent(new Event('authStateChanged'));
        }
      } catch (error: any) {
        console.error('Error refreshing user data:', error);
        // Check if token is still available
        if (typeof window !== 'undefined') {
          const token = localStorage.getItem('authToken');
          if (!token || token === 'undefined' || token === 'null') {
            console.error('[useCreateListing] Token lost, cannot proceed');
            setError('Autentifikasiya tokeni itirildi. Zəhmət olmasa yenidən giriş edin.');
            setLoading(false);
            setShowOtpModal(true); // Reopen modal
            setLoggedIn(false);
            setCurrentUser(null);
            return;
          }
        }
        // Token is still there, continue
        console.log('[useCreateListing] Token still available, continuing despite user refresh error');
      }
      
      // Final token verification before creating listing
      if (typeof window !== 'undefined') {
        const finalToken = localStorage.getItem('authToken');
        if (!finalToken || finalToken === 'undefined' || finalToken === 'null') {
          console.error('[useCreateListing] Token not available before listing creation');
          setError('Autentifikasiya tokeni yadda saxlanılmadı. Zəhmət olmasa yenidən cəhd edin.');
          setLoading(false);
          setShowOtpModal(true); // Reopen modal
          return;
        }
        console.log('[useCreateListing] Final token check passed, proceeding with listing creation');
      }
      
      // Small delay to ensure token is available for next request
      await new Promise(resolve => setTimeout(resolve, 100));
      
      if (pendingListingData) {
        await completeListingCreation(pendingListingData);
      }
    } catch (err: any) {
      // Extract error message - prefer Azerbaijani message
      const errorMessage = err.response?.data?.messageAz || 
                          err.response?.data?.message || 
                          'OTP kodu yanlışdır və ya müddəti bitib. Zəhmət olmasa yeni kod istəyin.';
      setError(errorMessage);
      
      // Clear any invalid localStorage data on error
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('authToken');
        if (!token || token === 'undefined' || token === 'null') {
          localStorage.removeItem('authToken');
          localStorage.removeItem('refreshToken');
          localStorage.removeItem('user');
        }
      }
      
      // Reset login state on error
      setLoggedIn(false);
      setCurrentUser(null);
      
      // Keep modal open on error so user can resend OTP
      // Don't close modal, just show error
      setOtp(''); // Clear OTP input so user can try again
      // Don't reset otpSentTime on error - keep countdown running
    } finally {
      setLoading(false);
    }
  };

  const completeListingCreation = async (cleanPayload: any) => {
    let listing: any = null;
    let listingCreated = false;
    let imageUploadErrors: string[] = [];
    
    try {
      setLoading(true);
      setError(null);
      
      // Verify token is available before creating listing
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem('authToken');
        if (!token || token === 'undefined' || token === 'null') {
          console.error('[completeListingCreation] No valid token found');
          setError('Autentifikasiya tokeni tapılmadı. Zəhmət olmasa yenidən giriş edin.');
          setLoading(false);
          // Reset login state
          setLoggedIn(false);
          setCurrentUser(null);
          // Show OTP modal again
          setShowOtpModal(true);
          setOtpRequested(false);
          setOtp('');
          return;
        }
        console.log('[completeListingCreation] Token available, creating listing');
      }
      
      // Create listing first
      listing = await createListing(cleanPayload);
      listingCreated = true;
      console.log('✅ Listing created:', listing.id, 'Status:', listing.status);
      
      if (formData.images && formData.images.length > 0) {
        try {
          for (let i = 0; i < formData.images.length; i++) {
            const imageFile = formData.images[i];
            try {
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
                const errorMessage = completeError.response?.data?.messageAz || 
                                    completeError.response?.data?.message || 
                                    'Şəkil yüklənərkən xəta baş verdi.';
                console.error(`Error completing media upload for image ${i + 1}:`, completeError);
                imageUploadErrors.push(`Şəkil ${i + 1}: ${errorMessage}`);
                // Don't throw - continue with other images
              }
            } catch (uploadError: any) {
              // Handle network errors specifically
              if (uploadError.code === 'ERR_NETWORK' || uploadError.message === 'Network Error') {
                const networkErrorMsg = 'Şəbəkə xətası: API server ilə əlaqə qurula bilmədi. Zəhmət olmasa internet bağlantınızı yoxlayın.';
                console.error(`❌ Network error uploading image ${i + 1}:`, uploadError);
                imageUploadErrors.push(`Şəkil ${i + 1}: ${networkErrorMsg}`);
              } else {
                const errorMessage = uploadError.response?.data?.messageAz || 
                                    uploadError.response?.data?.message || 
                                    'Şəkil yüklənərkən xəta baş verdi.';
                console.error(`Error uploading image ${i + 1}:`, uploadError);
                imageUploadErrors.push(`Şəkil ${i + 1}: ${errorMessage}`);
              }
              // Don't throw - continue with other images
            }
          }
          
          // If some images failed, show warning but don't fail the whole process
          if (imageUploadErrors.length > 0) {
            showToast(
              `Elan yaradıldı, lakin bəzi şəkillər yüklənə bilmədi: ${imageUploadErrors.join('; ')}`,
              'warning'
            );
          }
        } catch (uploadError: any) {
          // Only throw if it's a critical error that prevents all uploads
          console.error('Critical error during image upload:', uploadError);
          // Don't throw - listing is already created, just show warning
          showToast(
            'Elan yaradıldı, lakin şəkillər yüklənə bilmədi. Daha sonra şəkilləri əlavə edə bilərsiniz.',
            'warning'
          );
        }
      }

      // Upload video using TUS resumable upload if video is provided
      console.log('📹 Video check:', {
        hasVideo: !!formData.video,
        videoName: formData.video?.name,
        videoSize: formData.video?.size,
        videoType: formData.video?.type,
      });

      if (formData.video) {
        try {
          console.log('📹 Starting video upload with TUS...');

          // Prepare video edits for server-side processing (exclude music File)
          const videoEditsPayload = formData.videoEdits ? {
            trimStart: formData.videoEdits.trimStart,
            trimEnd: formData.videoEdits.trimEnd,
            overlayText: formData.videoEdits.overlayText,
            textPosition: formData.videoEdits.textPosition,
            textStyle: formData.videoEdits.textStyle,
            effect: formData.videoEdits.effect,
            muteOriginal: formData.videoEdits.muteOriginal,
            brightness: formData.videoEdits.brightness,
            contrast: formData.videoEdits.contrast,
            saturation: formData.videoEdits.saturation,
            rotate: formData.videoEdits.rotate,
            flip: formData.videoEdits.flip,
            speed: formData.videoEdits.speed,
            aspectRatio: formData.videoEdits.aspectRatio,
          } : undefined;

          const videoResult = await uploadVideoWithTus(
            listing.id,
            formData.video,
            (progress) => {
              console.log(`📹 Video upload progress: ${progress.percentage}%`);
            },
            undefined,
            videoEditsPayload
          );
          console.log('✅ Video uploaded successfully:', videoResult.mediaId);

          if (videoEditsPayload) {
            console.log('📹 Video edits will be processed server-side:', videoEditsPayload);
          }
        } catch (videoError: any) {
          console.error('❌ Video upload failed:', videoError);
          showToast(
            'Elan yaradıldı, lakin video yüklənə bilmədi. Daha sonra videonu əlavə edə bilərsiniz.',
            'warning'
          );
        }
      }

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
      
      // Show success message based on listing status
      if (listing.status === 'published' || listing.status === 'approved') {
        showToast(
          'Elanınız uğurla yaradıldı və dərc edildi!',
          'success'
        );
      } else if (listing.status === 'rejected') {
        const rejectionReason = listing.rejectionReason || 'Naməlum səbəb';
        showToast(
          `Elanınız rədd edildi: ${rejectionReason}`,
          'error'
        );
      } else {
        // PENDING status
        showToast(
          'Elanınız yaradıldı və moderator təsdiqinə göndərildi. Moderator tərəfindən təsdiqləndikdən sonra elanınız dərc olunacaq.',
          'success'
        );
      }
      
      // Refresh notifications to catch the new listing (and async rejections if any)
      if (typeof window !== 'undefined') {
        // Trigger refresh attempts to ensure we get the new listing
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('refreshNotifications'));
        }, 2000); // First refresh after 2 seconds
        setTimeout(() => {
          window.dispatchEvent(new CustomEvent('refreshNotifications'));
        }, 8000); // Second refresh after 8 seconds (for async rejections)
        // Refresh balance/quota displays (0/20 elan, trial banner, etc.)
        window.dispatchEvent(new CustomEvent(REFRESH_BALANCE_EVENT));
      }
      
      setTimeout(() => {
        router.push('/cabinet'); // Redirect to cabinet so user sees updated quota (0/20 → 1/20)
      }, 3000); // Increased delay to allow toast to be seen
    } catch (err: any) {
      console.error('❌ Error creating listing:', err);
      console.error('❌ Error response:', err.response?.data);
      
      // Check if listing was already created (partial success)
      // Capture variables before checking to avoid scope issues
      const wasListingCreated = listingCreated;
      const createdListing = listing;
      
      if (wasListingCreated && createdListing) {
        // Listing was created but something else failed
        const errorMessage = 
          err.response?.data?.messageAz || 
          err.response?.data?.message || 
          err.message || 
          'Elan yaradıldı, lakin bəzi əməliyyatlar tamamlanmadı.';
        
        const errorText = Array.isArray(errorMessage) 
          ? errorMessage.join(', ') 
          : errorMessage;
        
        console.warn('⚠️ Partial success - listing created but error occurred:', errorText);
        showToast(
          'Elan yaradıldı, lakin bəzi əməliyyatlar tamamlanmadı. Zəhmət olmasa elanı yoxlayın.',
          'warning'
        );
        
        // Still show success message and redirect
        if (createdListing.status === 'pending') {
          showToast(
            'Elanınız yaradıldı və moderator təsdiqinə göndərildi.',
            'success'
          );
        }
        
        // Still redirect to cabinet after delay so user sees updated quota
        setTimeout(() => {
          router.push('/cabinet');
        }, 3000);
        setLoading(false);
        return;
      }
      
      // Listing creation failed completely
      const errorMessage = 
        err.response?.data?.messageAz || 
        err.response?.data?.message || 
        err.message || 
        'Elan yaratmaq mümkün olmadı.';
      
      const errorText = Array.isArray(errorMessage) 
        ? errorMessage.join(', ') 
        : errorMessage;
      
      console.error('❌ Displaying error:', errorText);
      setError(errorText);
      showToast(errorText, 'error');
      setLoading(false);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (
    e: React.FormEvent,
    locationData?: { districts: any[]; townships: any[]; selectedCityId: string; selectedDistrictId: string; selectedTownshipId: string }
  ) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFieldErrors({});

    // Determine minimum images based on form type
    let minImages = 4;
    if (isSimplifiedForm) {
      minImages = 1;
    } else if (isOfficeForm || isObjectForm) {
      minImages = 3;
    }

    // Check if city has districts and townships
    const hasDistricts = !!(locationData?.districts && locationData.districts.length > 0);
    const hasTownships = !!(locationData?.townships && locationData.townships.length > 0 && locationData.selectedDistrictId);

    // Create validation schema with dynamic requirements
    const validationSchema = createListingValidationSchema({
      requireImages: true,
      requireContactPhone: true, // Always require phone for all listing types
      minImages,
      isSimplifiedForm,
      isOfficeForm,
      isObjectForm,
      isPhonePrefilled: loggedIn && !!formData.contactPhone, // Skip format validation for prefilled numbers
      hasDistricts: hasDistricts || false,
      hasTownships: hasTownships || false,
      selectedDistrictId: locationData?.selectedDistrictId || '',
      selectedTownshipId: locationData?.selectedTownshipId || '',
    });

    // Validate form data
    try {
      console.log('🔍 Validating form data:', {
        category: formData.propertyCategory,
        isSimplifiedForm,
        hasArea: !!formData.area,
        hasImages: formData.images?.length || 0,
        minImages,
      });
      validationSchema.parse(formData);
      console.log('✅ Validation passed');
    } catch (validationError) {
      if (validationError instanceof ZodError) {
        console.error('❌ Validation failed:', validationError.errors);
        const errors: Record<string, string> = {};
        
        validationError.errors.forEach((err) => {
          const path = err.path.join('.');
          errors[path] = err.message;
        });

        setFieldErrors(errors);
        
        // Scroll to first error field
        setTimeout(() => {
          const firstErrorPath = validationError.errors[0].path.join('.');
          const errorElement = document.querySelector(`[data-field-error="${firstErrorPath}"]`);
          if (errorElement) {
            errorElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 100);
        
        setLoading(false);
        return;
      }
    }

    try {
      // Debug: Check if video exists before extracting
      console.log('📤 handleSubmit - formData check:', {
        hasVideo: !!formData.video,
        videoName: formData.video?.name,
        videoSize: formData.video?.size,
        hasImages: formData.images?.length || 0,
      });

      const { images, video, videoEdits, ...payloadWithoutMedia } = formData;
      const cleanPayload: any = {};
      Object.keys(payloadWithoutMedia).forEach(key => {
        const value = payloadWithoutMedia[key as keyof typeof payloadWithoutMedia];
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

      if (!loggedIn) {
        setPendingListingData(cleanPayload);
        setMobileNumber(formData.contactPhone!.trim());
        setOtpStep('otp');
        setOtpRequested(false);
        setOtpSentTime(null); // Reset sent time when opening modal
        setShowOtpModal(true);
        setLoading(false);
        return;
      }

      console.log('📤 Submitting listing creation with payload:', {
        propertyCategory: cleanPayload.propertyCategory,
        hasImages: formData.images?.length || 0,
        price: cleanPayload.price,
        address: cleanPayload.address?.city,
      });
      await completeListingCreation(cleanPayload);
    } catch (err: any) {
      console.error('❌ Error in handleSubmit:', err);
      console.error('❌ Error response:', err.response?.data);
      
      // Extract error message from various possible locations
      const errorMessage = 
        err.response?.data?.messageAz || 
        err.response?.data?.message || 
        err.message || 
        'Elan yaratmaq mümkün olmadı.';
      
      const errorText = Array.isArray(errorMessage) 
        ? errorMessage.join(', ') 
        : errorMessage;
      
      console.error('❌ Displaying error:', errorText);
      setError(errorText);
      showToast(errorText, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    let minImages = 4;
    if (isSimplifiedForm) {
      minImages = 1;
    } else if (isOfficeForm || isObjectForm) {
      minImages = 3;
    }

    const currentImageCount = formData.images?.length || 0;
    const totalCount = currentImageCount + files.length;

    if (totalCount > 30) {
      setError('Maksimum 30 şəkil yükləyə bilərsiniz');
      return;
    }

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
    // Clear images error when user adds images
    setFieldErrors((prev) => {
      const newErrors = { ...prev };
      delete newErrors.images;
      return newErrors;
    });
    
    e.target.value = '';
  };

  const handleRemoveImage = (indexToRemove: number) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images?.filter((_, index) => index !== indexToRemove) || []
    }));
  };

  return {
    // State
    currentStep,
    setCurrentStep,
    loading,
    error,
    setError,
    fieldErrors,
    setFieldErrors,
    loggedIn,
    currentUser,
    showOtpModal,
    setShowOtpModal,
    mobileNumber,
    setMobileNumber,
    otp,
    setOtp,
    receivedOtp,
    otpStep,
    pendingListingData,
    otpRequested,
    setOtpRequested,
    otpSentTime,
    setOtpSentTime,
    listingType,
    selectedCategory,
    setSelectedCategory,
    selectedCategoryDisplay,
    setSelectedCategoryDisplay,
    ownerType,
    setOwnerType,
    rentalType,
    setRentalType,
    formData,
    setFormData,
    isResidentialComplexCreation,
    residentialComplexId,
    // Helpers
    isSimplifiedForm,
    isLandForm,
    isHouseForm,
    isOfficeForm,
    isObjectForm,
    // Handlers
    handleListingTypeSelect,
    handleCategorySelect,
    handleOwnerTypeSelect,
    handleOtpRequestAutomatically,
    handleOtpVerify,
    handleSubmit,
    handleImageChange,
    handleRemoveImage,
  };
}
