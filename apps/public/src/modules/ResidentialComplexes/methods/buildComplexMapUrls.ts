import type { ResidentialComplex } from "@/shared/libs/api";

export function buildComplexMapUrls(complex: ResidentialComplex | null) {
  if (!complex?.lat || !complex?.lng) {
    return { mapUrl: null, satelliteMapUrl: null };
  }

  const { lat, lng } = complex;
  const mapUrl = `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3000!2d${lng}!3d${lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2z${lat}%C2%B0${Math.floor((lat % 1) * 60)}%27${Math.floor(((lat % 1) * 60 % 1) * 60)}%22N%20${lng}%C2%B0${Math.floor((lng % 1) * 60)}%27${Math.floor(((lng % 1) * 60 % 1) * 60)}%22E!5e0!3m2!1sen!2s!4v1234567890`;

  const satelliteMapUrl = `https://www.google.com/maps/embed/v1/view?key=AIzaSyBFw0Qbyq9zTFTd-tUY6d-s6g4-hb1t3sg&center=${lat},${lng}&zoom=15&maptype=satellite`;

  return { mapUrl, satelliteMapUrl };
}
