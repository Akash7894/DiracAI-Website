export interface Certification {
  name: string;
  logo: string;
  certificateNo?: string;
  issuedBy?: string;
  validity?: string;
  description: string;
}

export const certifications: Certification[] = [
  {
    name: "StartUp India",
    logo: "/certifications/start-up-india.png",
    certificateNo: "DIPP116981",
    issuedBy: "Government of India",
    validity: "2022-2032",
    description: "Recognized by Startup India Initiative",
  },
  {
    name: "Start-Up Odisha",
    logo: "/certifications/startup-odisha.png",
    certificateNo: "OSP/SP/01569",
    issuedBy: "IED Odisha",
    validity: "2022-2029",
    description: "Odisha State Startup Recognition",
  },
  {
    name: "MSME",
    logo: "/certifications/MSME.png",
    certificateNo: "UDYAM-OD-19-0100961",
    issuedBy: "Ministry of MSME",
    validity: "Lifetime",
    description: "Registered Micro, Small & Medium Enterprise",
  },
  {
    name: "Certificate Of Incorporation",
    logo: "/certifications/incorporation.png",
    certificateNo: "U72900OR2022PTC039682",
    issuedBy: "Ministry of Corporate Affairs",
    validity: "Permanent",
    description: "Legal Entity Registration Certificate",
  },
  {
    name: "GEM",
    logo: "/certifications/gem.png",
    description: "Registered Government Vendor",
  },
  {
    name: "ISO 9001:2015",
    logo: "/certifications/iso.png",
    certificateNo: "INQ/AN-19004/126054/0325",
    issuedBy: "International Standards Organization",
    validity: "2022-2025",
    description: "Quality Management System Certification",
  },
  {
    name: "ISO 27001:2013",
    logo: "/certifications/iso2.png",
    certificateNo: "INQ/AN-19004/126054/0325",
    issuedBy: "International Standards Organization",
    validity: "2022-2025",
    description: "Information Security Management",
  },
];
