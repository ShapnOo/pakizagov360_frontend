export interface StockItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  unit: string;
  qtyOnHand: number;
  reorderLevel: number;
  unitCostBdt: number;
  storeName: string;
  expiryDate?: string;
  lastMovedAt: string;
}

export interface GrnRecord {
  id: string;
  grnNo: string;
  contractNo: string;
  challanNo: string;
  storeName: string;
  itemSummary: string;
  orderedQty: number;
  receivedQty: number;
  acceptedQty: number;
  unitCostBdt: number;
  autoCapitalized: boolean;
  receivedAt: string;
}

export interface StockVoucher {
  id: string;
  voucherNo: string;
  voucherType: "ISSUE" | "RETURN" | "TRANSFER";
  itemId: string;
  itemName: string;
  qty: number;
  targetUnit: string;
  approvedBy: string;
  issuedAt: string;
}

export interface PhysicalStockCount {
  id: string;
  countNo: string;
  storeName: string;
  countDate: string;
  itemName: string;
  bookQty: number;
  physicalQty: number;
  variance: number;
  remarks?: string;
}
