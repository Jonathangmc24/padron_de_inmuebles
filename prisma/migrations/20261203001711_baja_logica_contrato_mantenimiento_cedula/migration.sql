/*
  Warnings:

  - A unique constraint covering the columns `[username]` on the table `usuarios` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `actualizadoEn` to the `usuarios` table without a default value. This is not possible if the table is not empty.
  - Added the required column `passwordHash` to the `usuarios` table without a default value. This is not possible if the table is not empty.
  - Added the required column `username` to the `usuarios` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('ADMINISTRADOR', 'REGIONAL', 'GERENCIA_ESTATAL', 'OFICINA');

-- CreateEnum
CREATE TYPE "CategoriaReporte" AS ENUM ('ELECTRICA', 'ESTRUCTURAL', 'AGUA_DRENAJE', 'RED_TELECOM', 'OTRO');

-- CreateEnum
CREATE TYPE "EstatusReporte" AS ENUM ('PENDIENTE', 'EN_REVISION', 'RESUELTO');

-- AlterTable
ALTER TABLE "cedulas_riesgo" ADD COLUMN     "eliminado" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "contratos" ADD COLUMN     "eliminado" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "mantenimientos" ADD COLUMN     "eliminado" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "usuarios" ADD COLUMN     "activo" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "actualizadoEn" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "dirRegional" TEXT,
ADD COLUMN     "passwordHash" TEXT NOT NULL,
ADD COLUMN     "perfilSepomexCodigo" TEXT,
ADD COLUMN     "rol" "RolUsuario" NOT NULL DEFAULT 'OFICINA',
ADD COLUMN     "ultimoAcceso" TIMESTAMP(3),
ADD COLUMN     "username" TEXT NOT NULL,
ALTER COLUMN "email" DROP NOT NULL;

-- CreateTable
CREATE TABLE "reportes" (
    "id" TEXT NOT NULL,
    "inmuebleId" TEXT NOT NULL,
    "categoria" "CategoriaReporte" NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "estatus" "EstatusReporte" NOT NULL DEFAULT 'PENDIENTE',
    "reportadoPorId" TEXT,
    "mantenimientoId" TEXT,
    "eliminado" BOOLEAN NOT NULL DEFAULT false,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actualizadoEn" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "reportes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidencias_reporte" (
    "id" TEXT NOT NULL,
    "reporteId" TEXT NOT NULL,
    "clave" TEXT NOT NULL,
    "nombreArchivo" TEXT,
    "creadoEn" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidencias_reporte_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "reportes_inmuebleId_idx" ON "reportes"("inmuebleId");

-- CreateIndex
CREATE INDEX "reportes_estatus_idx" ON "reportes"("estatus");

-- CreateIndex
CREATE INDEX "evidencias_reporte_reporteId_idx" ON "evidencias_reporte"("reporteId");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_username_key" ON "usuarios"("username");

-- AddForeignKey
ALTER TABLE "reportes" ADD CONSTRAINT "reportes_inmuebleId_fkey" FOREIGN KEY ("inmuebleId") REFERENCES "inmuebles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reportes" ADD CONSTRAINT "reportes_reportadoPorId_fkey" FOREIGN KEY ("reportadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reportes" ADD CONSTRAINT "reportes_mantenimientoId_fkey" FOREIGN KEY ("mantenimientoId") REFERENCES "mantenimientos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidencias_reporte" ADD CONSTRAINT "evidencias_reporte_reporteId_fkey" FOREIGN KEY ("reporteId") REFERENCES "reportes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
