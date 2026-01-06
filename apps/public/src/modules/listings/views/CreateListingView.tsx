'use client';

import { useRouter } from 'next/navigation';
import { ListingType } from '@apartments/shared';
import { useCreateListing, useLocationData } from '../hooks/create';
import {
  ListingTypeSection,
  CategorySection,
  OwnerTypeSection,
  PropertyTypeSection,
  LocationSection,
  PropertyDetailsSection,
  ImagesSection,
  PriceSection,
  ContactSection,
} from '../components/create/sections';
import { OtpModal } from '../components/create';
import type { Step } from '../types';

export default function CreateListingView() {
  const router = useRouter();
  const {
    currentStep,
    setCurrentStep,
    loading,
    error,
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
  };

  const handleOtpResend = async () => {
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
    <div className="bg-gradient-to-br from-gray-50 to-gray-100 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Error Banner */}
        {error && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-lg">
            <div className="flex items-center">
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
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
        {currentStep === 3 && (
          <OwnerTypeSection
            onBack={() => setCurrentStep(2)}
            onSelect={handleOwnerTypeSelect}
          />
        )}

        {/* Step 4: Full Form */}
        {currentStep === 4 && (
          <form onSubmit={handleFormSubmit} noValidate className="bg-white rounded-2xl shadow-xl p-8 md:p-10">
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
              <PropertyTypeSection
                selectedCategoryDisplay={selectedCategoryDisplay}
                selectedCategory={selectedCategory}
                formData={formData}
                setFormData={setFormData}
                setSelectedCategory={setSelectedCategory}
                setSelectedCategoryDisplay={setSelectedCategoryDisplay}
              />

              {/* Location Section */}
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

              {/* Property Details Section */}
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

              {/* Images */}
              <ImagesSection
                isSimplifiedForm={isSimplifiedForm}
                isOfficeForm={isOfficeForm}
                isObjectForm={isObjectForm}
                formData={formData}
                handleImageChange={handleImageChange}
                handleRemoveImage={handleRemoveImage}
                fieldErrors={fieldErrors}
                setFieldErrors={setFieldErrors}
              />

              {/* Price and Additional Info */}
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

              {/* Contact Information */}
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
              />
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
      />
    </div>
  );
}

