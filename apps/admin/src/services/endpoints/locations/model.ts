// City DTOs
export interface CreateCityDto {
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateCityDto {
  name?: string;
  latitude?: number;
  longitude?: number;
}

// District DTOs
export interface CreateDistrictDto {
  cityId: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateDistrictDto {
  name?: string;
  latitude?: number;
  longitude?: number;
}

// Township DTOs
export interface CreateTownshipDto {
  cityId?: string;
  districtId?: string;
  name: string;
  latitude?: number;
  longitude?: number;
}

export interface UpdateTownshipDto {
  name?: string;
  latitude?: number;
  longitude?: number;
  cityId?: string;
  districtId?: string;
}
