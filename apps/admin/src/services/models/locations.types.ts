export interface City {
  id: string;
  name: string;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface District {
  id: string;
  cityId: string;
  name: string;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface Township {
  id: string;
  cityId?: string;
  districtId?: string;
  name: string;
  latitude?: number;
  longitude?: number;
  createdAt?: string;
  updatedAt?: string;
}
