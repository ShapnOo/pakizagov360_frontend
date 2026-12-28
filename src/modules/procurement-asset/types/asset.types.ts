export interface FixedAsset {
  id: string;
  assetCode: string;
  name: string;
  assetClass: "IT_EQUIPMENT" | "FURNITURE" | "MACHINERY" | "VEHICLE" | "OFFICE_APPLIANCE";
  purchaseCostBdt: number;
  accumulatedDepBdt: number;
  netBookValueBdt: number;
  usefulLifeYears: number;
  purchaseDate: string;
  locationRoom: string;
  custodianName: string;
  serialNo: string;
  warrantyExpiry?: string;
  condition: "GOOD" | "NEEDS_REPAIR" | "UNSERVICEABLE" | "DISPOSED";
  status: "ACTIVE" | "IN_REPAIR" | "CONDEMNED" | "DISPOSED" | "WRITTEN_OFF";
  hrmisClearanceRef?: string;
}

export interface CustodyTransfer {
  id: string;
  assetId: string;
  assetCode: string;
  fromCustodian: string;
  toCustodian: string;
  handoverDate: string;
  condition: string;
  hrmisTransferClearanceRef?: string;
}

export interface AssetMaintenanceLog {
  id: string;
  assetId: string;
  assetCode: string;
  actionType: "VERIFICATION" | "REPAIR" | "WRITE_OFF";
  physicalStatus: "FOUND_GOOD" | "FOUND_DAMAGED" | "MISSING";
  costBdt: number;
  notes: string;
  loggedAt: string;
}

export interface DisposalAuction {
  id: string;
  caseNo: string;
  assetIds: string[];
  assetSummary: string;
  bookValueTotalBdt: number;
  reservePriceBdt: number;
  auctionDate?: string;
  winningBidder?: string;
  winningBidBdt?: number;
  treasuryChallanNo?: string;
  status: "CONDEMNED" | "AUCTION_PUBLISHED" | "AWARDED" | "CLOSED";
}
