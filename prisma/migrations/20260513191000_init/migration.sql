CREATE TYPE "GlobalRole" AS ENUM ('SUPER_ADMIN', 'MANAGEMENT', 'NONE');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "KstStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "KstRole" AS ENUM ('ADMIN', 'OPERATOR', 'VIEWER');
CREATE TYPE "ProjectStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'DRAFT', 'CANCELLED');
CREATE TYPE "ResearchOutputType" AS ENUM ('PUBLICATION', 'HKI', 'PROTOTYPE', 'PATENT', 'OTHER');

CREATE TABLE "users" (
  "id" UUID NOT NULL,
  "username" TEXT NOT NULL,
  "email" TEXT,
  "passwordHash" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "pictureUri" TEXT,
  "globalRole" "GlobalRole" NOT NULL DEFAULT 'NONE',
  "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ksts" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "backendUrl" TEXT NOT NULL,
  "websiteUrl" TEXT,
  "iconUri" TEXT,
  "status" "KstStatus" NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ksts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "user_kst_roles" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "kstId" TEXT NOT NULL,
  "role" "KstRole" NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "user_kst_roles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "refresh_tokens" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "tokenHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "audit_logs" (
  "id" UUID NOT NULL,
  "userId" UUID,
  "action" TEXT NOT NULL,
  "targetType" TEXT,
  "targetId" TEXT,
  "kstId" TEXT,
  "description" TEXT NOT NULL,
  "metadata" JSONB,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "master_projects" (
  "id" UUID NOT NULL,
  "kstId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "status" "ProjectStatus" NOT NULL DEFAULT 'DRAFT',
  "year" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "master_projects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "master_partners" (
  "id" UUID NOT NULL,
  "kstId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "master_partners_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "master_products" (
  "id" UUID NOT NULL,
  "kstId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "commercializationStatus" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "master_products_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "master_research_outputs" (
  "id" UUID NOT NULL,
  "kstId" TEXT NOT NULL,
  "type" "ResearchOutputType" NOT NULL,
  "title" TEXT NOT NULL,
  "year" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "master_research_outputs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "master_sustainability_indicators" (
  "id" UUID NOT NULL,
  "kstId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "value" DOUBLE PRECISION NOT NULL,
  "unit" TEXT,
  "year" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "master_sustainability_indicators_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "user_kst_roles_userId_kstId_role_key" ON "user_kst_roles"("userId", "kstId", "role");

ALTER TABLE "user_kst_roles"
  ADD CONSTRAINT "user_kst_roles_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "user_kst_roles"
  ADD CONSTRAINT "user_kst_roles_kstId_fkey"
  FOREIGN KEY ("kstId") REFERENCES "ksts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "refresh_tokens"
  ADD CONSTRAINT "refresh_tokens_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "master_projects"
  ADD CONSTRAINT "master_projects_kstId_fkey"
  FOREIGN KEY ("kstId") REFERENCES "ksts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "master_partners"
  ADD CONSTRAINT "master_partners_kstId_fkey"
  FOREIGN KEY ("kstId") REFERENCES "ksts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "master_products"
  ADD CONSTRAINT "master_products_kstId_fkey"
  FOREIGN KEY ("kstId") REFERENCES "ksts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "master_research_outputs"
  ADD CONSTRAINT "master_research_outputs_kstId_fkey"
  FOREIGN KEY ("kstId") REFERENCES "ksts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "master_sustainability_indicators"
  ADD CONSTRAINT "master_sustainability_indicators_kstId_fkey"
  FOREIGN KEY ("kstId") REFERENCES "ksts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
