export { locationsApi } from './locations-api';
export { useGetAllCitiesQuery, useGetCityByIdQuery, useCreateCityMutation, useUpdateCityMutation, useDeleteCityMutation, useGetAllDistrictsQuery, useGetDistrictsByCityQuery, useGetDistrictByIdQuery, useCreateDistrictMutation, useUpdateDistrictMutation, useDeleteDistrictMutation, useGetTownshipsByDistrictQuery, useGetAllTownshipsQuery, useGetTownshipsByCityQuery, useCreateTownshipMutation, useUpdateTownshipMutation, useDeleteTownshipMutation } from './locations-api';
export type {
  CreateCityDto,
  UpdateCityDto,
  CreateDistrictDto,
  UpdateDistrictDto,
  CreateTownshipDto,
  UpdateTownshipDto,
} from './model';
