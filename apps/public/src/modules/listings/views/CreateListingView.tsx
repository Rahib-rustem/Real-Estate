'use client';

import { useRouter } from 'next/navigation';
import { useI18n } from '@/shared/contexts/I18nContext';
import { ListingType } from '@/lib/apartments-shared';
import { useCreateListing, useLocationData } from '../hooks/create';
import { Button } from '@/design-system';
import { cn } from '@/design-system/utils';
import {
  ListingTypeSection,
  CategorySection,
  OwnerTypeSection,
  PropertyTypeSection,
  LocationSection,
  PropertyDetailsSection,
  ImagesSection,
  VideoSection,
  PriceSection,
  ContactSection,
} from '../components/create/sections';
import { OtpModal } from '../components/create';
import type { Step } from '../types';

export default function CreateListingView() {
  const { t } = useI18n();
  const router = useRouter();
  const {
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
    isSimplifiedForm,
    isLandForm,
    isHouseForm,
    isOfficeForm,
    isObjectForm,
    handleListingTypeSelect,
    handleCategorySelect,
    handleOwnerTypeSelect,
    handleOtpRequestAutomatically,
    handleOtpVerify,
    handleSubmit,
    handleImageChange,
    handleRemoveImage,
  } = useCreateListing();

  const {
    cities,
    districts,
    townships,
    selectedCityId,
    setSelectedCityId,
    selectedDistrictId,
    setSelectedDistrictId,
    selectedTownshipId,
    setSelectedTownshipId,
    showMap,
    setShowMap,
    selectedLocation,
    setSelectedLocation,
  } = useLocationData();

  const handleOtpClose = () => {
    setShowOtpModal(false);
    setMobileNumber('');
    setOtp('');
    setError(null); // Clear error when closing modal
    setOtpRequested(false); // Reset OTP requested flag so it can be requested again
    setOtpSentTime(null); // Reset sent time when closing modal
  };

  const handleOtpResend = async () => {
    setError(null); // Clear any previous errors
    setOtp(''); // Clear OTP input
    await handleOtpRequestAutomatically(mobileNumber);
  };

  // Wrapper for handleSubmit that passes location data
  const handleFormSubmit = async (e: React.FormEvent) => {
    await handleSubmit(e, {
      districts,
      townships,
      selectedCityId,
      selectedDistrictId,
      selectedTownshipId,
    });
  };

  return (
    <div className="bg-gradient-to-br from-gray-50 via-white to-gray-50 py-12 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Error Banner - Only show non-OTP errors here */}
        {error && 
         !error.toLowerCase().includes('otp') && 
         !error.toLowerCase().includes('kod') &&
         !error.toLowerCase().includes('təsdiq') &&
         !error.toLowerCase().includes('göndər') && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg shadow-sm">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              <span className="font-medium">{error}</span>
            </div>
          </div>
        )}

        {/* Step 1: Listing Type Selection */}
        {currentStep === 1 && (
          <ListingTypeSection onSelect={handleListingTypeSelect} />
        )}

        {/* Step 2: Property Category Selection */}
        {currentStep === 2 && (
          <CategorySection
            onBack={() => setCurrentStep(1)}
            onSelect={handleCategorySelect}
          />
        )}

        {/* Step 3: Owner Type Selection */}
        {currentStep === 3 && !isResidentialComplexCreation && (
          <OwnerTypeSection
            onBack={() => setCurrentStep(2)}
            onSelect={handleOwnerTypeSelect}
          />
        )}

        {/* Step 4: Full Form */}
        {currentStep === 4 && (
          <form onSubmit={handleFormSubmit} noValidate className="bg-white rounded-2xl shadow-lg border border-gray-200 p-8 md:p-10">
            {!isResidentialComplexCreation && (
              <Button
                type="button"
                variant="link"
                onClick={() => setCurrentStep(listingType === ListingType.SALE ? 3 : 2)}
                className="mb-6 text-blue-600 hover:text-blue-800 flex items-center gap-2 font-medium transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                {t('common.back')}
              </Button>
            )}

            <h2 className="text-3xl font-bold text-gray-900 mb-2">{t('listings.newListing')}</h2>
            <p className="text-gray-600 mb-8">{t('listings.createDescription')}</p>

            {/* Listing Type Display */}
            <div className="mb-8">
              <label className="block text-sm font-semibold text-gray-700 mb-3">
                {t('listings.listingType')} <span className="text-red-500">*</span>
              </label>
              <div className="inline-flex rounded-lg border-2 border-gray-200 bg-gray-50 p-1 gap-1">
                <Button
                  type="button"
                  variant={formData.listingType === ListingType.SALE ? 'primary' : 'ghost'}
                  onClick={() => setFormData((prev) => ({ ...prev, listingType: ListingType.SALE }))}
                  className={cn(
                    "px-6 py-2.5 rounded-md transition-all",
                    formData.listingType === ListingType.SALE 
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('listings.selling')}
                </Button>
                <Button
                  type="button"
                  variant={formData.listingType === ListingType.RENT ? 'primary' : 'ghost'}
                  onClick={() => setFormData((prev) => ({ ...prev, listingType: ListingType.RENT }))}
                  className={cn(
                    "px-6 py-2.5 rounded-md transition-all",
                    formData.listingType === ListingType.RENT 
                      ? "bg-blue-600 text-white shadow-sm" 
                      : "text-gray-700 hover:bg-white hover:text-gray-900"
                  )}
                >
                  {t('listings.renting')}
                </Button>
              </div>
            </div>

            <div className="space-y-6">
              {/* Property Type */}
              <div className="border border-gray-200 rounded-lg p-6 bg-white">
                <PropertyTypeSection
                  selectedCategoryDisplay={selectedCategoryDisplay}
                  selectedCategory={selectedCategory}
                  formData={formData}
                  setFormData={setFormData}
                  setSelectedCategory={setSelectedCategory}
                  setSelectedCategoryDisplay={setSelectedCategoryDisplay}
                />
              </div>

              {/* Location Section */}
              <div className="border border-gray-200 rounded-lg p-6 bg-white">
                <LocationSection
                  cities={cities}
                  districts={districts}
                  townships={townships}
                  selectedCityId={selectedCityId}
                  setSelectedCityId={setSelectedCityId}
                  selectedDistrictId={selectedDistrictId}
                  setSelectedDistrictId={setSelectedDistrictId}
                  selectedTownshipId={selectedTownshipId}
                  setSelectedTownshipId={setSelectedTownshipId}
                  showMap={showMap}
                  setShowMap={setShowMap}
                  selectedLocation={selectedLocation}
                  setSelectedLocation={setSelectedLocation}
                  formData={formData}
                  setFormData={setFormData}
                  fieldErrors={fieldErrors}
                  setFieldErrors={setFieldErrors}
                />
              </div>

              {/* Property Details Section */}
              <div className="border border-gray-200 rounded-lg p-6 bg-white">
                <PropertyDetailsSection
                  isSimplifiedForm={isSimplifiedForm}
                  isLandForm={isLandForm}
                  isHouseForm={isHouseForm}
                  isOfficeForm={isOfficeForm}
                  isObjectForm={isObjectForm}
                  formData={formData}
                  setFormData={setFormData}
                  fieldErrors={fieldErrors}
                  setFieldErrors={setFieldErrors}
                />
              </div>

              {/* Images */}
              <div className="border border-gray-200 rounded-lg p-6 bg-white">
                <ImagesSection
                  isSimplifiedForm={isSimplifiedForm}
                  isOfficeForm={isOfficeForm}
                  isObjectForm={isObjectForm}
                  formData={formData}
                  setFormData={setFormData}
                  handleImageChange={handleImageChange}
                  handleRemoveImage={handleRemoveImage}
                  fieldErrors={fieldErrors}
                  setFieldErrors={setFieldErrors}
                />
              </div>

              {/* Video (Optional) */}
              <div className="border border-gray-200 rounded-lg p-6 bg-white">
                <VideoSection
                  formData={formData}
                  setFormData={setFormData}
                />
              </div>

              {/* Price and Additional Info */}
              <div className="border border-gray-200 rounded-lg p-6 bg-white">
                <PriceSection
                  listingType={formData.listingType}
                  rentalType={rentalType}
                  setRentalType={setRentalType}
                  formData={formData}
                  setFormData={setFormData}
                  setRentalTypeInForm={(type) => {
                    setFormData((prev) => ({ ...prev, rentalType: type }));
                  }}
                  fieldErrors={fieldErrors}
                  setFieldErrors={setFieldErrors}
                />
              </div>

              {/* Contact Information */}
              <div className="border border-gray-200 rounded-lg p-6 bg-white">
                <ContactSection
                  loggedIn={loggedIn}
                  currentUser={currentUser}
                  ownerType={ownerType}
                  setOwnerType={(type) => {
                    setOwnerType(type);
                    setFormData((prev) => ({ ...prev, ownerType: type || undefined }));
                  }}
                  formData={formData}
                  setFormData={setFormData}
                  fieldErrors={fieldErrors}
                  setFieldErrors={setFieldErrors}
                  hideOwnerType={isResidentialComplexCreation}
                  agencyName={ownerType === 'agent' ? currentUser?.agencyName : undefined}
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="border border-gray-200 rounded-lg p-6 bg-white mt-6">
              <div className="flex gap-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  className="px-8 py-3"
                  size="lg"
                >
                  {t('common.cancel')}
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={loading}
                  isLoading={loading}
                  className="flex-1 px-8 py-3"
                  size="lg"
                >
                  {loading ? t('common.loading') : t('listings.continue')}
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* OTP Modal */}
      <OtpModal
        isOpen={showOtpModal}
        mobileNumber={mobileNumber}
        otp={otp}
        setOtp={setOtp}
        receivedOtp={receivedOtp}
        error={error}
        loading={loading}
        ownerType={ownerType}
        formData={formData}
        onClose={handleOtpClose}
        onVerify={handleOtpVerify}
        onResend={handleOtpResend}
        otpSentTime={otpSentTime}
        onErrorClear={() => setError(null)}
      />
    </div>
  );
}
