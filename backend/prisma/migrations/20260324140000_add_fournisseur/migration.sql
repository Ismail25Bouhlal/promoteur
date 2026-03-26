-- CreateTable "fournisseurs"
CREATE TABLE "fournisseurs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "fournisseurs_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants" ("id") ON DELETE CASCADE
);

-- CreateIndex
CREATE INDEX "fournisseurs_tenantId_idx" ON "fournisseurs"("tenantId");

-- RedefineTables
PRAGMA foreign_keys=OFF;
CREATE TABLE "expenses_new" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" REAL NOT NULL,
    "category" TEXT NOT NULL,
    "fournisseurId" TEXT,
    "expenseDate" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "expenses_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenants" ("id") ON DELETE CASCADE,
    CONSTRAINT "expenses_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "projects" ("id") ON DELETE CASCADE,
    CONSTRAINT "expenses_fournisseurId_fkey" FOREIGN KEY ("fournisseurId") REFERENCES "fournisseurs" ("id") ON DELETE SET NULL
);
INSERT INTO "expenses_new" ("id", "tenantId", "projectId", "title", "amount", "category", "expenseDate", "createdAt", "updatedAt") SELECT "id", "tenantId", "projectId", "title", "amount", "category", "expenseDate", "createdAt", "updatedAt" FROM "expenses";
DROP TABLE "expenses";
ALTER TABLE "expenses_new" RENAME TO "expenses";
CREATE INDEX "expenses_tenantId_idx" ON "expenses"("tenantId");
CREATE INDEX "expenses_projectId_idx" ON "expenses"("projectId");
CREATE INDEX "expenses_fournisseurId_idx" ON "expenses"("fournisseurId");
PRAGMA foreign_keys=ON;
