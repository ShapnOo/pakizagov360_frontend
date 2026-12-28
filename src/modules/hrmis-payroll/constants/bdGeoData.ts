export interface BdGeoDivision {
  division: string;
  districts: Array<{
    district: string;
    upazilas: Array<{ upazila: string; postCode: string; postOffice: string }>;
  }>;
}

export const BD_GEO_DATA: BdGeoDivision[] = [
  {
    division: "Dhaka",
    districts: [
      {
        district: "Dhaka",
        upazilas: [
          { upazila: "Dhanmondi", postOffice: "Dhanmondi", postCode: "1209" },
          { upazila: "Shahbagh", postOffice: "GPO Dhaka", postCode: "1000" },
          { upazila: "Mirpur", postOffice: "Mirpur-1", postCode: "1216" },
          { upazila: "Uttara", postOffice: "Uttara Model Town", postCode: "1230" },
          { upazila: "Gulshan", postOffice: "Gulshan", postCode: "1212" },
          { upazila: "Motijheel", postOffice: "Motijheel", postCode: "1000" },
        ],
      },
      {
        district: "Gazipur",
        upazilas: [
          { upazila: "Gazipur Sadar", postOffice: "Gazipur", postCode: "1700" },
          { upazila: "Tongi", postOffice: "Tongi", postCode: "1710" },
        ],
      },
      {
        district: "Narayanganj",
        upazilas: [
          { upazila: "Narayanganj Sadar", postOffice: "Narayanganj", postCode: "1400" },
          { upazila: "Fatullah", postOffice: "Fatullah", postCode: "1420" },
        ],
      },
    ],
  },
  {
    division: "Chattogram",
    districts: [
      {
        district: "Chattogram",
        upazilas: [
          { upazila: "Kotwali", postOffice: "Agrabad", postCode: "4100" },
          { upazila: "Panchlaish", postOffice: "Panchlaish", postCode: "4203" },
          { upazila: "Nasirabad", postOffice: "Nasirabad", postCode: "4209" },
        ],
      },
      {
        district: "Cumilla",
        upazilas: [
          { upazila: "Cumilla Adarsha Sadar", postOffice: "Cumilla", postCode: "3500" },
          { upazila: "Daudkandi", postOffice: "Daudkandi", postCode: "3516" },
        ],
      },
      {
        district: "Rangamati",
        upazilas: [
          { upazila: "Rangamati Sadar", postOffice: "Rangamati", postCode: "4500" },
          { upazila: "Kaptai", postOffice: "Kaptai", postCode: "4530" },
        ],
      },
    ],
  },
  {
    division: "Rajshahi",
    districts: [
      {
        district: "Rajshahi",
        upazilas: [
          { upazila: "Boalia", postOffice: "Ghoramara", postCode: "6100" },
          { upazila: "Rajpara", postOffice: "Rajshahi Court", postCode: "6201" },
        ],
      },
      {
        district: "Bogura",
        upazilas: [
          { upazila: "Bogura Sadar", postOffice: "Bogura", postCode: "5800" },
        ],
      },
    ],
  },
  {
    division: "Sylhet",
    districts: [
      {
        district: "Sylhet",
        upazilas: [
          { upazila: "Sylhet Sadar", postOffice: "Sylhet", postCode: "3100" },
          { upazila: "Jalalabad", postOffice: "Jalalabad", postCode: "3107" },
        ],
      },
    ],
  },
  {
    division: "Khulna",
    districts: [
      {
        district: "Khulna",
        upazilas: [
          { upazila: "Sonadanga", postOffice: "Khulna GPO", postCode: "9100" },
          { upazila: "Khalishpur", postOffice: "Khalishpur", postCode: "9000" },
        ],
      },
    ],
  },
  {
    division: "Barishal",
    districts: [
      {
        district: "Barishal",
        upazilas: [
          { upazila: "Barishal Sadar", postOffice: "Barishal", postCode: "8200" },
        ],
      },
    ],
  },
  {
    division: "Rangpur",
    districts: [
      {
        district: "Rangpur",
        upazilas: [
          { upazila: "Rangpur Sadar", postOffice: "Rangpur", postCode: "5400" },
        ],
      },
    ],
  },
  {
    division: "Mymensingh",
    districts: [
      {
        district: "Mymensingh",
        upazilas: [
          { upazila: "Mymensingh Sadar", postOffice: "Mymensingh", postCode: "2200" },
        ],
      },
    ],
  },
];
