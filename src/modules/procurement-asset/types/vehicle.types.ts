import type { BeneficialOwner } from "./procurement.types";
import type {
  AppPackage,
  BidEntry,
  BidderComplaint,
  PurchaseRequisition,
  TenderClarification,
} from "./procurement.types";
import type { Contract, ContractVariation, VendorBill } from "./contract.types";
import type { GrnRecord, PhysicalStockCount, StockItem, StockVoucher } from "./store.types";
import type { AssetMaintenanceLog, CustodyTransfer, DisposalAuction, FixedAsset } from "./asset.types";

export interface VehicleRecord {
  id: string;
  regNo: string;
  model: string;
  vehicleClass: "ADMIN_POOL" | "ENTITLED_OFFICER" | "FIELD_UNO";
  fuelType: "OCTANE" | "PETROL" | "DIESEL" | "CNG";
  assignedDriver: string;
  currentOdometerKm: number;
  monthlyFuelUsed: number;
  fitnessExpiry: string;
  taxTokenExpiry: string;
  insuranceExpiry: string;
  status: "ACTIVE" | "IN_WORKSHOP" | "GROUNDED";
}

export interface TripLogEntry {
  id: string;
  vehicleId: string;
  driverName: string;
  tripDate: string;
  purpose: string;
  startOdometerKm: number;
  endOdometerKm: number;
  distanceKm: number;
}

export interface FuelIssueRecord {
  id: string;
  vehicleId: string;
  regNo: string;
  month: string;
  fuelType: VehicleRecord["fuelType"];
  quantityIssued: number;
  monthlyCeiling: number;
  overCeiling: boolean;
  approvalMemo?: string;
  issuedAt: string;
}

export interface VehicleMaintenanceRecord {
  id: string;
  vehicleId: string;
  regNo: string;
  workSummary: string;
  costBdt: number;
  oldPartsReturnedToStore: boolean;
  status: "OPEN" | "CLOSED";
  loggedAt: string;
}

export interface VendorProfile {
  id: string;
  vendorName: string;
  entityType: "PROPRIETORSHIP" | "LIMITED_COMPANY" | "JV" | "CONSULTANT";
  tradeLicenceNo: string;
  tradeLicenceExpiry: string;
  tin: string;
  bin: string;
  bankAccountMasked: string;
  isRegisteredStartup: boolean;
  debarmentStatus: "ACTIVE" | "DEBARRED";
  debarmentRef?: string;
  debarmentExpiry?: string;
  rating: number;
  beneficialOwners: BeneficialOwner[];
}

export interface ProcAuditLog {
  id: string;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  category: "GENERAL" | "BID_ACCESS" | "STATUTORY_BLOCK";
  entityRef: string;
  summary: string;
}

export interface ProcSettings {
  fiscalYear: string;
  activePprRegime: "PPR_2025" | "PPR_2008";
  austerityCutEnabled: boolean;
  capitalizationThresholdBdt: number;
  stockValuationMethod: "WEIGHTED_AVG" | "FIFO";
  rfqMaxBdt: number;
  ltmGoodsMaxBdt: number;
  ltmWorksMaxBdt: number;
}

export interface ProcMockDb {
  packages: AppPackage[];
  requisitions: PurchaseRequisition[];
  clarifications: TenderClarification[];
  bids: BidEntry[];
  complaints: BidderComplaint[];
  contracts: Contract[];
  variations: ContractVariation[];
  bills: VendorBill[];
  stockItems: StockItem[];
  grns: GrnRecord[];
  vouchers: StockVoucher[];
  stockCounts: PhysicalStockCount[];
  assets: FixedAsset[];
  custodyTransfers: CustodyTransfer[];
  assetLogs: AssetMaintenanceLog[];
  disposals: DisposalAuction[];
  vehicles: VehicleRecord[];
  trips: TripLogEntry[];
  fuelIssues: FuelIssueRecord[];
  vehicleRepairs: VehicleMaintenanceRecord[];
  vendors: VendorProfile[];
  auditLogs: ProcAuditLog[];
  settings: ProcSettings;
}
