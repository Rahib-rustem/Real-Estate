export type {
  ResidentialComplex,
  CreateResidentialComplexDto,
  UpdateResidentialComplexDto,
  ApartmentType,
} from "@/api/residentialApi";
export type { ComplexFormData } from "./complex-form.types";
export { getInitialComplexFormData } from "./complex-form.types";

export interface ComplexModalProps {
  complex?: import("@/api/residentialApi").ResidentialComplex;
  onClose: () => void;
  onSubmit: (
    data:
      | import("@/api/residentialApi").CreateResidentialComplexDto
      | import("@/api/residentialApi").UpdateResidentialComplexDto,
  ) => void;
  title: string;
}
