import type { Company } from "@prisma/client";
import type { CompanyDTO } from "./company.types";

export function toCompanyDTO(company: Company): CompanyDTO {
  return {
    id: company.id,
    name: company.name,
    website: company.website,
    industry: company.industry,
    location: company.location,
    contactName: company.contactName,
    contactEmail: company.contactEmail,
    contactPhone: company.contactPhone,
    notes: company.notes,
    createdAt: company.createdAt,
    updatedAt: company.updatedAt,
  };
}
