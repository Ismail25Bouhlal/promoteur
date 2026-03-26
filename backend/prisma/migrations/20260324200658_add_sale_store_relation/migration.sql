-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_sales" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "apartmentId" TEXT,
    "storeId" TEXT,
    "clientId" TEXT NOT NULL,
    "salePrice" REAL NOT NULL,
    "paidAmount" REAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'SOLD',
    "paymentMethod" TEXT NOT NULL DEFAULT 'CASH',
    "chequeNumber" TEXT,
    "chequeDueDate" DATETIME,
    "saleDate" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "sales_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "sales_apartmentId_fkey" FOREIGN KEY ("apartmentId") REFERENCES "apartments" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "sales_storeId_fkey" FOREIGN KEY ("storeId") REFERENCES "stores" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "sales_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_sales" ("apartmentId", "chequeDueDate", "chequeNumber", "clientId", "createdAt", "id", "paidAmount", "paymentMethod", "saleDate", "salePrice", "status", "tenantId", "updatedAt") SELECT "apartmentId", "chequeDueDate", "chequeNumber", "clientId", "createdAt", "id", "paidAmount", "paymentMethod", "saleDate", "salePrice", "status", "tenantId", "updatedAt" FROM "sales";
DROP TABLE "sales";
ALTER TABLE "new_sales" RENAME TO "sales";
CREATE UNIQUE INDEX "sales_apartmentId_key" ON "sales"("apartmentId");
CREATE UNIQUE INDEX "sales_storeId_key" ON "sales"("storeId");
CREATE INDEX "sales_tenantId_idx" ON "sales"("tenantId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
