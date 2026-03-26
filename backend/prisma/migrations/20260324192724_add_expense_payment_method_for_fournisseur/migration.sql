-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_expenses" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "category" TEXT NOT NULL,
    "paymentMethod" TEXT NOT NULL DEFAULT 'ESPECE',
    "chequeNumber" TEXT,
    "chequeDueDate" DATETIME,
    "fournisseurId" TEXT,
    "expenseDate" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "expenses_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "expenses_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "expenses_fournisseurId_fkey" FOREIGN KEY ("fournisseurId") REFERENCES "fournisseurs" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_expenses" ("amount", "category", "createdAt", "expenseDate", "fournisseurId", "id", "projectId", "tenantId", "title", "updatedAt") SELECT "amount", "category", "createdAt", "expenseDate", "fournisseurId", "id", "projectId", "tenantId", "title", "updatedAt" FROM "expenses";
DROP TABLE "expenses";
ALTER TABLE "new_expenses" RENAME TO "expenses";
CREATE INDEX "expenses_tenantId_idx" ON "expenses"("tenantId");
CREATE INDEX "expenses_projectId_idx" ON "expenses"("projectId");
CREATE INDEX "expenses_fournisseurId_idx" ON "expenses"("fournisseurId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
